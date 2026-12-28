// Run from Hall/ with Playwright and Edge available. Optional argument: directory for captures.
const { chromium } = require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
const home=path.resolve('index.html');
const key='rm.hall.desk.1';
const folder=process.argv[2];
(async()=>{
  const browser=await chromium.launch({channel:'msedge'});
  try {
    const errors=[];
    const page=await browser.newPage({viewport:{width:1672,height:941},deviceScaleFactor:1});
    page.on('pageerror',e=>errors.push(String(e)));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    page.setDefaultTimeout(3000);
    const state=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
    const item=async id=>(await state()).items.find(i=>i.id===id);
    async function capture(name,p=page){
      if (!folder)return;
      await p.waitForTimeout(380);
      await p.screenshot({path:path.join(folder,name+'.png')});
    }
    async function drag(x,y,u,v){
      await page.mouse.move(x,y);
      await page.mouse.down();await page.mouse.move(u,v,{steps:6});await page.mouse.up();
    }
    async function dialog(x,y,type) {
      await page.mouse.click(x,y);
      await page.waitForSelector('dialog.'+type+'[open]');
      if(type==='atlas') {
        const destinations=await page.locator('dialog figure a').evaluateAll(links=>links.map(a=>a.hostname.split('.')[0]));
        assert.deepEqual(destinations.sort(),['guest','museum','play','profile','world']);
      }
      if(type==='calling'){
        const vcf=await page.locator('dialog [download]').getAttribute('href');
        assert(require('node:fs').readFileSync(vcf,'utf8').includes('FN:Tingxu Chen'));
      }
      await capture(type);
      await page.keyboard.press('Escape');
      await page.waitForSelector('dialog',{state:'hidden'});
    }
    await page.goto(home);
    await page.waitForSelector('body.ready');
    assert.equal(await page.locator('#objects button').count(),18);
    await capture('desktop');
    await dialog(790,462,'calling');
    await dialog(176,236,'passport');
    await dialog(253,46,'rail');
    await dialog(83,702,'atlas');
    await dialog(1421,235,'sketch');
    await dialog(733,135,'postcard');
    await page.locator('#drawer').click();
    assert.equal(await page.locator('#links a').count(),6);
    await capture('directory');
    await page.locator('#contact').click();
    assert(await page.locator('dialog.calling').isVisible());
    await page.keyboard.press('Escape');
    await drag(764,435,824,732);
    const moved=await item('card');
    assert(moved.dy>.3);
    await capture('revealed');
    await page.reload(); await page.waitForSelector('body.ready');
    assert.deepEqual(await item('card'),moved);
    await page.mouse.click(1281,677);
    await page.mouse.click(498,234);
    assert.equal((await item('train')).marks.length,1);
    await page.locator('#put-down').click();
    await page.mouse.click(1195,363);
    await drag(641,700,788,750);
    assert((await item('card')).marks[0].points.length>=4);
    await page.locator('#put-down').click();
    await capture('marks');
    await page.keyboard.press('Control+z');
    assert.equal((await item('card')).marks.length,0);
    await page.locator('#drawer').click(); await page.locator('#reset').click();
    await drag(365,754,830,430);
    await capture('lens');
    await page.keyboard.press('Control+z');
    await drag(862,824,559,347);
    assert.equal((await state()).bundle.length,3);
    const joints=async()=> (await state()).items.filter(i=>i.joint).map(i=>i.joint);
    const savedJoints=await joints();
    assert.equal(savedJoints.length,2);
    for(const [width,height] of [[390,844],[1672,941]]){
      await page.setViewportSize({width,height});
      await page.waitForFunction(w=>document.querySelector('#desk').width===w,width);
      await page.keyboard.press('Escape');
      const current=await joints();
      savedJoints.forEach((p,i)=>assert(Math.hypot(p.x-current[i].x,p.y-current[i].y)<0.01));
    }
    await drag(778,467,702,367);
    assert((await item('train')).dy<0);
    await page.keyboard.press('Control+z');
    await page.keyboard.press('Control+z');
    await drag(1208,815,796,294);
    await page.mouse.click(796,294);
    assert((await item('note')).reverse);
    await page.mouse.click(1281,677);
    await page.mouse.click(796,294);
    await page.locator('#put-down').click();
    assert((await item('note')).marks[0].back);
    await page.mouse.click(796,294);
    assert.equal((await item('note')).reverse,false);
    await page.locator('#drawer').click(); await page.locator('#reset').click();
    await page.keyboard.press('Control+z');
    assert.equal((await item('note')).marks.length,1);
    await page.locator('#drawer').click(); await page.locator('#reset').click();
    for (const [id,site] of [['mill','guest'],['lake','world'],['train','museum'],['passport','profile'],['ticket','play']]){
      await page.locator('#objects button[data-id="'+id+'"]').press('Enter');
      assert.equal(await page.locator('dialog[open] .go').getAttribute('href'),'https://'+site+'.raineymisty.com/');
      await page.keyboard.press('Escape');
    }
    await page.locator('#objects button').first().focus();
    await page.keyboard.press('ArrowLeft');
    assert((await item('card')).dx<0);
    await page.keyboard.press(']');
    assert((await item('card')).turn>0);
    await page.keyboard.press('Enter');
    await page.waitForSelector('dialog.calling[open]');
    await page.keyboard.press('Escape');
    await page.locator('#drawer').click(); await page.locator('#reset').click();
    await page.setViewportSize({width:1440,height:900});
    await capture('wide');
    await page.setViewportSize({width:844,height:390});
    await capture('short');
    const touch=await browser.newPage({hasTouch:true,isMobile:true,reducedMotion:'reduce',viewport:{width:390,height:844},deviceScaleFactor:2});
    touch.setDefaultTimeout(3000);
    touch.on('pageerror',e=>errors.push(String(e)));
    await touch.goto(home);await touch.waitForSelector('body.ready');
    await capture('phone',touch);
    await touch.touchscreen.tap(198,446);
    assert(await touch.locator('dialog.calling').isVisible());
    assert.equal(await touch.locator('dialog').evaluate(d=>getComputedStyle(d).animationName),'none');
    await touch.locator('#close').tap();
    await touch.locator('#drawer').tap();
    await capture('phone-menu',touch);
    await touch.locator('#close').tap();
    const cd=await touch.context().newCDPSession(touch);
    const send=(type,touchPoints)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints});
    await send('touchStart',[{x:172,y:448,id:1}]);
    await send('touchMove',[{x:194,y:523,id:1}]);
    await send('touchStart',[{x:194,y:523,id:1},{x:254,y:532,id:2}]);
    await send('touchMove',[{x:194,y:523,id:1},{x:240,y:570,id:2}]);
    await send('touchEnd',[]);
    await touch.waitForTimeout(160);
    const card=await touch.evaluate(key=>JSON.parse(localStorage.getItem(key)).items.find(i=>i.id==='card'),key);
    assert(card.dy>0 && card.turn>0);
    const plain=await browser.newPage({javaScriptEnabled:false});
    await plain.goto(home);
    assert(await plain.locator('#links a').first().isVisible());
    await page.goto(path.resolve('previews/objects.html'));
    await page.waitForSelector('figure:nth-child(18) canvas');
    assert.equal(await page.locator('figure').count(),18);
    assert.deepEqual(errors,[]);
    console.log('Hall OK: 18 objects, all views, stamp, pencil, undo, lens, clip, keyboard, persistence, touch, no JS.');
  }finally{await browser.close();}
})();
