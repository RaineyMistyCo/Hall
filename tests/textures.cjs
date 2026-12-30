// Run from Hall/ with Playwright + Edge. Serve the checked-out images on a
// fresh origin, without involving a network, a saved layout or a disk cache.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
(async()=>{
  const browser=await chromium.launch({channel:'msedge'});
  try{
    const page=await browser.newPage({viewport:{width:1194,height:834},
      deviceScaleFactor:2,isMobile:true,hasTouch:true,serviceWorkers:'block'});
    const errors=[],retry=new Set(['entities/map/map.webp','entities/ink/label.webp',
      'entities/postcards/cards.webp','entities/passport/cover.webp','art/original.webp']);
    const requests=new Map();
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',route=>{
      const u=new URL(route.request().url()),key=u.pathname.slice(1);
      const file=path.resolve(key);
      if(u.origin!=='http://hall.test'||!file.startsWith(process.cwd()+path.sep)||!fs.existsSync(file))
        return route.abort();
      if(retry.has(key)){
        requests.set(key,(requests.get(key)||0)+1);
        if(!u.searchParams.has('hall-retry'))return route.abort();
      }
      return route.fulfill({path:file});
    });
    // Simulate a backend accepting the drawing command but losing its pixels.
    await page.addInitScript(()=>{
      const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage;
      proto.drawImage=function(...args){
        if(this.globalCompositeOperation==='multiply'&&this.filter!=='none')return;
        return draw.apply(this,args);
      };
    });
    async function visit(query){
      await page.goto('http://hall.test/index.html'+query);
      await page.waitForSelector('body.ready');
      return page.evaluate(()=>{
        const result={};
        for(const id of ['map','train','mill','lake','book','card','passport','ink']){
          const item=Hall.entities.get(id);
          const canvas=id==='ink'?item.face:item.bitmap;
          const {width:w,height:h}=canvas;
          const bytes=canvas.getContext('2d').getImageData(0,0,w,h).data;
          let dark=0;
          for(let i=0;i<bytes.length;i+=16)if(bytes[i]<160&&bytes[i+3]>128)dark++;
          result[id]=dark;
        }
        return result;
      });
    }
    const fixed=await visit('');
    for(const file of retry)assert.equal(requests.get(file),2,file);
    assert.equal(await page.locator('aside pre').count(),0);
    const missing=await visit('?debug=1&ink=native');
    for(const key of Object.keys(fixed))assert(fixed[key]>missing[key]+15,key+' lost artwork');
    const checked=await visit('?debug=1');
    await page.locator('aside button').nth(1).click();
    const report=await page.locator('aside pre').innerText();
    assert.match(report,/兼容 postcards\/cards\.webp/);
    assert.match(report,/兼容 ink\/label\.webp/);
    assert.doesNotMatch(report,/⚠|重试失败/);
    for(const key of Object.keys(fixed))assert(checked[key]>missing[key]+15,key);
    assert.deepEqual(errors,[]);
    console.log('Tablet OK: cold requests, retries, lost filter passes, 8 illustrated objects and diagnostic report.');
  }finally{await browser.close();}
})();
