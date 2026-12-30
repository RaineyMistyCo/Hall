// Run on an isolated browser profile. Never save to the author's live proof sheet.
'use strict';
const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const os=require('node:os');
async function live(page){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'hall-review-'));
  const cwd=path.join(root,'Hall');
  let server,exit;
  try{
    for(const dir of ['core','press','publishing','entities','art','marks','materials'])
      fs.cpSync(dir,path.join(cwd,dir),{recursive:true});
    server=spawn(process.execPath,['publishing/build.cjs','--preview'],{cwd,windowsHide:true});
    exit=once(server,'exit');
    const [line]=await Promise.race([once(server.stdout,'data'),exit.then(()=>{throw Error('preview exited');})]);
    await page.goto(String(line).trim().split(' ').at(-1));
    await page.waitForSelector('#sheet.ready');
    await page.click('#prints [data-print="postcards.lake.back"]');
    await page.click('#compare');
    await page.waitForSelector('.sample[data-commit]');
    // On the preview server, block one uncached image. Never silently
    // substitute a second current copy when an archive file is missing.
    await page.route('**/press/history/9e43fb8/note.front.webp',route=>route.abort(),{times:1});
    await page.selectOption('#page','note.front');
    await page.waitForFunction(()=>document.querySelector('#stage').innerText.includes('旧书桌样张未载入'));
    assert.equal(await page.locator('.sample').count(),0);
    await page.selectOption('#page','postcards.lake.back');
    await page.waitForSelector('.sample[data-commit]');
    await page.selectOption('#baseline','desk');
    await page.waitForSelector('.sample:not([data-commit])');
    assert.match(await page.locator('figcaption').last().innerText(),/当前书桌/);
    await page.click('#read');
    await page.click('#pencil');
    const box=await page.locator('#stage .piece').boundingBox();
    await page.mouse.move(box.x+box.width*.1,box.y+box.height*.3);
    await page.mouse.down();
    await page.mouse.move(box.x+box.width*.65,box.y+box.height*.46);
    await page.mouse.up();
    await page.fill('#entries textarea','核对标题');
    await page.click('#entries .primary');
    await page.waitForFunction(()=>!document.querySelector('#slip').open||document.querySelector('#info').innerText.includes('没有保存'));
    assert(!await page.isVisible('#slip'),await page.innerText('#info'));
    await page.waitForSelector('#stage .badge');
    const file=path.join(cwd,'entities/postcards/pages/lake.md');
    fs.writeFileSync(file,fs.readFileSync(file,'utf8').replace('雾中的湖','晨雾里的湖'));
    await page.click('#source');
    await page.waitForFunction(()=>document.querySelector('#detail').innerText.includes('晨雾里的湖'));
    await page.reload();await page.waitForSelector('#sheet.ready',{state:'attached'});
    await page.click('#recheck');await page.click('.entry .locate');
    await page.waitForSelector('.sample');await page.click('#source');
    assert.match(await page.innerText('#detail ins'),/晨雾/);
    await page.click('#resolve');
    await page.waitForFunction(()=>document.querySelector('#resolve').textContent==='重新打开');
    await page.click('#confirm');await page.click('#entries .primary');
    await page.waitForFunction(()=>document.querySelector('#confirm').textContent==='撤回定稿');
    assert.equal(JSON.parse(fs.readFileSync(path.join(root,'.hall-proof','notes.json'),'utf8')).approved.ids.length,1);
    await page.click('#approve');await page.click('#entries .primary');
    await page.waitForFunction(()=>document.querySelector('#approve').textContent==='已定稿');
    const sheet=JSON.parse(fs.readFileSync(path.join(root,'.hall-proof','notes.json'),'utf8'));
    assert.equal(sheet.approved.ids.length,19);
    assert.equal(sheet.notes[0].kind,'circle');
    assert.notEqual(sheet.approved.revision,sheet.notes[0].revision);
    await page.click('#read');await page.click('#reject');
    await page.fill('#entries textarea','请重排');await page.click('#entries .primary');
    await page.waitForSelector('#slip',{state:'hidden'});
    await page.click('#approve');await page.waitForSelector('#slip .ledger');
    assert.equal(await page.locator('.ledger .entry span').filter({hasText:'已驳回'}).count(),1);
    await page.getByRole('button',{name:'整套驳回'}).click();
    await page.getByRole('button',{name:'驳回全部 18 版'}).click();await page.waitForSelector('#slip',{state:'hidden'});
    assert.equal(await page.innerText('#approve'),'已驳回');
  }finally{
    if(server&&server.exitCode===null)server.kill();
    await exit;
    if(path.dirname(root)===path.resolve(os.tmpdir())&&path.basename(root).startsWith('hall-review-'))
      fs.rmSync(root,{recursive:true,force:true,maxRetries:3});
  }
}
(async()=>{
  const browser=await chromium.launch({channel:'msedge'});
  try{
    const page=await browser.newPage({viewport:{width:1152,height:720}});
    page.setDefaultTimeout(4500);
    const errors=[];
    page.on('pageerror',error=>{errors.push(error.message);console.error(error);});
    const shot=async name=>{
      if(process.env.REVIEW_SHOTS)await page.screenshot({path:path.join(process.env.REVIEW_SHOTS,name+'.png')});
    };
    const click=selector=>page.locator(selector).click();
    const select=id=>page.selectOption('#page',id);
    const text=id=>page.locator(id).innerText();
    const ready=()=>page.waitForSelector('#sheet.ready',{state:'attached'});
    const sample=()=>page.waitForSelector('.sample');
    await page.goto(path.resolve('press/index.html'));await ready();
    assert.equal(await page.locator('#prints .piece').count(),19);
    assert.equal(await page.locator('.piece.error').count(),0);
    await shot('sheet');
    await click('#blank');
    await shot('blank');
    const stock=await page.evaluate(()=>Object.fromEntries([...document.querySelectorAll('#prints .piece')]
      .map(b=>[b.dataset.print,b.dataset.stock])));
    for(const [id,type] of Object.entries(stock))assert.equal(type,/^(card\.|postcards\.|guide\.cover)/.test(id)?'厚卡纸':'普通纸');
    assert.equal(await page.locator('#prints canvas.bare:visible').count(),18);
    assert(!await page.isVisible('.fold'));
    assert(await page.isDisabled('#pencil'));
    assert(await page.evaluate(()=>{
      const sample=id=>document.querySelector('[data-print="'+id+'"] .bare').getContext('2d')
        .getImageData(50,50,90,90).data.join(',');
      const [r,,b]=document.querySelector('[data-print="passport.visas"] .bare').getContext('2d')
        .getImageData(300,520,1,1).data;
      return b>r+20&&sample('card.front')===sample('postcards.lake.back')&&
        sample('ticket.front')===sample('ticket.back')&&sample('card.front')!==sample('ticket.front');
    }));
    await click('#base');await shot('base');
    assert.equal(await page.locator('#prints canvas.base:visible').count(),18);
    assert(!await page.isVisible('.fold'));
    await click('#type');await shot('type');
    assert.equal(await page.locator('#prints canvas.type:visible').count(),18);
    assert(await page.isVisible('.fold'));
    assert(await page.evaluate(()=>{
      const white=(id,x,y,w,h)=>{
        const ctx=document.querySelector('[data-print="'+id+'"] .type').getContext('2d');
        const s=PressPrinter.scale;
        return ctx.getImageData(x*s,y*s,w*s,h*s).data.every(v=>v===255);
      };
      return white('card.front',120,45,400,125)&&!white('card.front',100,195,450,70)&&
        white('passport.identity',30,100,90,140)&&white('ticket.front',40,12,120,20)&&
        white('postcards.lake.back',190,40,40,40)&&
        getComputedStyle(document.querySelector('.fold').parentNode).backgroundColor==='rgb(255, 255, 255)';
    }));
    assert(await page.evaluate(()=>{
      const p=PressBook.pages.find(p=>p.id==='card.front');
      return [{css:p.css+'.plate{background:red}'},{html:p.html+'<img>'}].every(change=>{
        try{PressPrinter.layout({...p,...change});return false;}
        catch(e){return e.message.includes('文字印版不能包含底图');}
      });
    }));
    await click('#blank');
    await click('#prints [data-print="card.front"]');
    await shot('blankcard');
    assert.match(await text('figcaption'),/厚卡纸/);
    await click('#base');await shot('basecard');
    await click('#type');await shot('typecard');
    await click('#turn');await shot('typeback');
    await click('#base');await shot('baseback');
    await select('ticket.front');await shot('baseticket');
    await click('#base');await shot('ticket');
    await select('card.front');
    await shot('card');
    for(const id of ['card.back','guide.cover','guide.inside','postcards.train.back','postcards.lake.back','postcards.mill.back','ticket.back','note.front','note.back','map.front','map.back','ink.label','book.bird','book.lines','book.grid']){
      await select(id);
      assert.equal(new URL(page.url()).hash,'#'+id);
      await shot(id);
    }
    await page.reload();await ready();
    await page.waitForSelector('#stage [data-print="book.grid"]');
    await select('book.bird');
    await click('#type');
    assert(await page.locator('#stage canvas.type').evaluate(c=>{
      const s=PressPrinter.scale,ctx=c.getContext('2d');
      const white=(x,y,w,h)=>ctx.getImageData(x*s,y*s,w*s,h*s).data.every(v=>v===255);
      return c.width===916*s&&white(90,140,280,150)&&!white(500,148,300,150);
    }));
    await select('map.front');
    assert.equal(await page.locator('#stage canvas.type').evaluate(c=>c.width),798*3);
    await click('#turn');
    assert.equal(await page.inputValue('#page'),'map.back');
    await click('#type');
    await select('guide.cover');await click('#turn');
    assert.equal(await page.inputValue('#page'),'guide.inside');
    await click('#overview');
    await click('#prints [data-print="card.front"]');
    await click('#turn');
    assert.equal(await page.inputValue('#page'),'card.back');
    await click('#source');
    await shot('copy');
    assert.match(await text('#detail'),/GitHub/);
    await click('#grid');
    await click('#detail button:first-of-type');
    assert(await page.isVisible('.area.chosen'));
    await shot('grid');
    await click('#dismiss');
    await select('passport.identity');
    assert.equal(await page.locator('.spread .piece').count(),2);
    const visaRegions=await page.locator('#prints [data-print="passport.visas"]').evaluate(b=>b.proof.regions);
    assert(visaRegions.find(r=>r.role==='body').rect[1]>=170,'Keep the introduction below the arrival stamp');
    assert(visaRegions.find(r=>r.role==='title').rect[0]>15,'Keep the heading inside the passport frame');
    await shot('passport');
    await click('#blank');await shot('blankpassport');
    assert.match(await text('figcaption'),/普通纸 · 浅蓝花纹/);
    await click('#base');await shot('basepassport');
    await click('#type');await shot('typepassport');
    assert.equal(await page.locator('.spread .type').count(),2);
    await click('#turn');
    await page.waitForSelector('.mat canvas[aria-label="护照封面"]');
    assert.match(await text('figcaption'),/无编辑文字/);
    await click('#type');
    await click('#turn');
    await select('postcards.lake.back');
    await click('#turn');assert(await page.isVisible('.mat>canvas'));await click('#turn');
    await click('#actual');
    assert.equal(Math.round((await page.locator('.mat').boundingBox()).width),266);
    await click('#compare');await sample();await shot('compare');
    assert(await page.isDisabled('#confirm'));
    assert(await page.isHidden('#baseline'));
    const sources={print:0,desk:0};
    for(const id of await page.locator('#page option').evaluateAll(nodes=>nodes.map(n=>n.value))){
      await select(id);await sample();
      assert.equal(new URL(page.url()).hash,'#compare/'+id);
      const [newer,older]=await page.locator('figcaption').allTextContents();
      assert.match(older,/旧样/);assert.match(newer,/新样/);
      const source=await page.locator('#stage .sample').evaluate((el,id)=>{
        const prior=el.proof.imprint,current=document.querySelector('#stage .piece').proof.imprint;
        if(el.dataset.commit!==PressBaseline.commit||el.dataset.commit.slice(0,7)!=='9e43fb8')return;
        if(prior.snapshot){
          const face=el.querySelector('img');
          if(face.naturalWidth&&face.getAttribute('src')===PressBaseline.pages[id].snapshot)return 'desk';
        }else if(el.original===PressBaseline.originals[id]&&(
          prior.file?prior.file===PressBaseline.pages[id].file&&prior.file!==current.file:
          prior.html!==current.html&&prior.html===PressBaseline.pages[id].html
        ))return 'print';
      },id);
      assert(source,'Missing or duplicated baseline for '+id);
      sources[source]++;
      if(['card.front','map.front','book.bird','note.front','guide.inside','ink.label'].includes(id))await shot('pair-'+id);
    }
    assert.deepEqual(sources,{print:10,desk:9});
    await page.reload();await ready();await sample();
    assert.equal(await page.inputValue('#page'),'book.grid');
    await click('#next');await sample();
    assert.equal(new URL(page.url()).hash,'#compare/card.front');
    await click('#source');
    assert.match(await page.locator('#detail summary').first().innerText(),/改版前原稿/);
    await click('#dismiss');
    await select('map.front');await sample();
    await click('#source');assert.match(await text('#detail'),/改版前书桌/);
    await click('#dismiss');
    await page.setViewportSize({width:390,height:844});
    await page.waitForTimeout(260);await sample();
    const [upper,lower]=await page.locator('#stage figure').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().top));
    assert(upper<lower);await shot('mobile-compare');
    await page.setViewportSize({width:1152,height:720});
    await page.waitForTimeout(260);await sample();
    await select('postcards.lake.back');await sample();
    await click('button[data-layout=overlay]');await sample();
    assert(await page.isVisible('#blend'));
    await click('button[data-layout=difference]');await sample();await shot('diff');
    await click('button[data-layout=alternate]');await page.waitForSelector('.sample',{state:'attached'});
    await click('#swap');
    assert(!await page.isVisible('#stage .piece'));
    await click('#read');
    await click('#pencil');
    await click('#stage .piece');
    await page.fill('#entries textarea','标题下移 3 像素');
    await click('#entries .primary');
    await page.waitForSelector('#slip',{state:'hidden',timeout:10000}).catch(async e=>{
      throw Error(await text('#info')+' '+e.message);
    });
    await page.waitForSelector('#stage .badge');
    await click('#approve');
    assert(await page.isDisabled('#entries .primary'));await click('#close');
    // A revised layout should not replace either the desk or the pinned sample.
    const catalog=fs.readFileSync('publishing/catalog.js','utf8');
    await page.route('**/publishing/catalog.js*',route=>route.fulfill({contentType:'text/javascript',
      body:catalog.replaceAll('雾中的湖','晨雾里的湖')+'\nPressBook.revision="0123456789abcdef";'}));
    await page.reload();await ready();
    await click('#recheck');await click('.entry .locate');await sample();
    assert.match(await text('#feedback'),/标题下移/);
    await shot('recheck');
    await click('#source');
    assert.match(await text('#detail ins'),/晨雾/);
    await click('#source');
    await click('button[data-layout=difference]');await sample();await shot('changes');
    await click('button[data-layout=pair]');await sample();
    await click('#feedback');
    await click('#resolve');
    assert.equal(await text('#resolve'),'重新打开');
    await click('#approve');await shot('approve');
    await click('#entries .primary');
    assert.equal(await text('#approve'),'已定稿');
    await page.setViewportSize({width:390,height:844});
    await click('#fit');await shot('mobile');
    await click('#read');await click('#source');await shot('mobilecopy');
    await click('#overview');await shot('mobilesheet');
    await page.setViewportSize({width:320,height:640});
    await click('#blank');await shot('mobileblank');
    assert(!await page.isVisible('.mark'));
    assert(await page.evaluate(()=>document.getElementById('modes').getBoundingClientRect().left>=0));
    await page.unrouteAll();
    await page.reload();await ready();
    await click('#approve');assert.match(await text('#entries'),/全部驳回/);
    assert.equal(await page.locator('.ledger .entry span').filter({hasText:'已驳回'}).count(),19);
    await click('#close');await click('#compare');await sample();
    await click('#comment');await page.fill('#entries textarea','整版批注测试');await click('#entries .primary');
    await page.waitForSelector('#slip',{state:'hidden'});
    await page.reload();await ready();await sample();await click('#notes');
    assert.match(await text('#entries'),/整版批注测试/);await click('#close');
    await click('#reject');await page.fill('#entries textarea','驳回意见测试');await click('#entries .primary');
    await page.waitForSelector('#slip',{state:'hidden'});
    await click('#notes');assert.match(await text('#entries'),/驳回意见测试/);await click('#close');
    await live(page);
    assert.deepEqual(errors,[]);
    console.log('Press review OK: sheet, reading, guides, originals, imprints, annotation snapshots and approval.');
  }finally{await browser.close();}
})();
