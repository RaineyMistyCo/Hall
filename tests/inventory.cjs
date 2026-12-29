// Run in Hall/ with Playwright + Edge. Optional output directory for visual review.
const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
const folder=process.argv[2];
const key='rm.hall.desk.1';
const home=path.resolve('index.html');
(async()=>{
  const browser=await chromium.launch({channel:'msedge'});
  const errors=[];
  const watch=page=>{
    page.setDefaultTimeout(3800);
    page.on('pageerror',e=>{errors.push(String(e));console.error(e);});
  };
  try{
    const page=await browser.newPage({viewport:{width:1672,height:941},reducedMotion:'reduce'});
    watch(page);
    async function capture(name,p=page){
      if(folder)await p.screenshot({path:path.join(folder,name+'.png')});
    }
    const ready=p=>p.waitForSelector('body.ready');
    const obj=id=>page.locator('#objects [data-id="'+id+'"]');
    const state=async id=>page.evaluate(({key,id})=>JSON.parse(localStorage.getItem(key)).items.find(i=>i.id===id),{key,id});
    const count=async()=>page.locator('#tally').textContent();
    const flipPencil=async()=>{
      await page.mouse.wheel(0,560);
      await page.waitForTimeout(380);
    };
    const click=s=>page.locator(s).click();
    const bounds=async(node,dx=.5,dy=.5)=>{
      const box=await node.boundingBox();
      return [box.x+box.width*dx,box.y+box.height*dy];
    };
    async function drag(from,to,abort=false){
      await page.mouse.move(...from);await page.mouse.down();
      await page.mouse.move(...to,{steps:8});
      if(abort)await page.keyboard.press('Escape');
      await page.mouse.up();
    }
    const escape=async()=>{
      await page.keyboard.press('Escape');
      await page.waitForSelector('dialog',{state:'hidden'});
    };
    const inventory='#inventory-toggle';
    await page.goto(home);await ready(page);
    assert(await obj('copper').isVisible() && await obj('penny').isHidden());
    assert.equal(await count(),'1');
    await click(inventory);
    await click('[data-group=coins]');await click('[data-take=penny]');
    await click('.detail button');
    assert.equal(await count(),'');
    assert(await obj('penny').isVisible());
    await capture('empty');
    await click('#pick-items');
    assert.equal(await page.locator('[data-store]').count(),21);
    await capture('all');
    await click('#shelf-close');
    await page.evaluate(()=>window.identities=[...Hall.entities.values()].map(i=>[i,i.element,i.face]));
    const same=async()=>assert(await page.evaluate(()=>identities.every(([i,root,canvas])=>
      i===Hall.entities.get(i.id) && i.element===root && i.face===canvas)));
    const dock=()=>bounds(page.locator(inventory));
    await page.mouse.click(1281,677);
    await page.mouse.click(500,225);
    await page.keyboard.press('Escape');
    const stamped=await state('train');
    assert.equal(stamped.marks.length,1);
    await drag([500,225],await dock(),true);
    assert.equal(await count(),'');
    await drag([500,225],await dock());
    assert.equal(await count(),'1');
    assert.equal((await state('train')).stored,true);
    assert.equal((await state('train')).dx,stamped.dx);
    assert(await obj('train').isHidden());
    for(const id of ['mill','lake','penny','copper','leaf','note','map','clip'])
      await obj(id).press('s');
    assert.equal(await count(),'9');
    await same();
    await click(inventory);
    assert.equal(await page.locator('[data-group=postcards] b').textContent(),'3');
    assert.equal(await page.locator('[data-group=coins] b').textContent(),'2');
    await capture('drawer');
    await click('[data-group=coins]');
    await capture('coins');
    await click('[data-take=copper]');
    await click('.detail button');
    assert(!(await state('copper')).stored);
    assert((await state('penny')).stored);
    await click('#pocket-back');
    await click('[data-group=postcards]');
    await capture('postcards');
    await click('[data-take=train]');
    await capture('postcard-detail');
    await click('#pocket-back');
    await drag(await bounds(page.locator('[data-take=train]')),[410,320],true);
    assert((await state('train')).stored);
    await drag(await bounds(page.locator('[data-take=train]')),[410,320]);
    assert(!(await state('train')).stored);
    assert(Math.abs((await state('train')).dx-(410-526)/1672)<.001);
    assert.deepEqual((await state('train')).marks,stamped.marks);
    assert.equal(await page.locator('#pockets button').count(),2);
    await click('#shelf-undo');
    assert((await state('train')).stored);
    await click('#pocket-back');
    await click('[data-group=clips]');
    assert(!(await state('clip')).stored);
    await same();
    await page.reload();await ready(page);
    assert.equal(await count(),'7');
    await page.setViewportSize({width:390,height:844});
    await click(inventory);await capture('phone-drawer');
    await click('[data-group=postcards]');await capture('phone-cards');
    await click('[data-take=train]');await capture('phone-detail');
    await click('.detail button');
    assert.deepEqual((await state('train')).marks,stamped.marks);
    await click('#shelf-close');
    await page.setViewportSize({width:1672,height:941});
    await page.evaluate(()=>window.identities=[...Hall.entities.values()].map(i=>[i,i.element,i.face]));
    // Work directly on both exposed pages using the ordinary desk tools.
    await drag([180,240],[850,470]);
    await obj('passport').press(']');
    await obj('passport').press('Enter');
    const spread=async()=>{
      await page.waitForSelector('[data-entity=passport][data-fold=open]',{state:'attached'});
      assert(await page.locator('dialog').isHidden());
      assert.equal(await page.locator('.paper-tools').count(),0);
    };
    await spread();
    const point=(x,y)=>page.evaluate(([x,y])=>{
      const item=Hall.entities.get('passport');
      const p=Hall.globalPoint(item,new DOMMatrix().translate(item.w/2,item.h/2)
        .rotate(-item.straighten).transformPoint({x:x-152.5,y:y-202.5}));
      return [p.x,p.y];
    },[x,y]);
    await obj('stamp').press('Enter');
    for(const [side,x] of [['lining',-140],['identity',165]]){
      await page.mouse.click(...await point(x,152));
      const marks=(await state('passport')).state.pages[side];
      assert.equal(marks.length,1);
      assert(Math.abs(marks[0].x-165)<1 && Math.abs(marks[0].y-152)<1);
    }
    await page.keyboard.press('Escape');
    await obj('pencil').press('Enter');
    const from=await point(-230,195);
    await drag(from,await point(-155,260));
    assert.equal((await state('passport')).state.pages.lining.length,2);
    const right=await point(169,275);
    await drag(right,await point(230,300));
    assert.equal((await state('passport')).state.pages.identity.length,2);
    await drag(await point(-77,115),await point(110,135));
    const cross=(await state('passport')).state.pages;
    assert.equal(cross.lining.at(-1).points.at(-2),305);
    assert.equal(cross.identity.at(-1).points[0],0);
    assert.equal(cross.identity.at(-1).points[1],cross.lining.at(-1).points.at(-1));
    await flipPencil();
    await page.mouse.click(...await point(2,123));
    const rubbed=(await state('passport')).state.pages;
    for(const side of ['lining','identity'])assert(rubbed[side].at(-1).cuts?.length);
    await page.keyboard.press('Control+z');
    assert.deepEqual((await state('passport')).state.pages,cross,'Undo the entire rub across the fold');
    await flipPencil();
    await page.keyboard.press('Control+z');
    for(const side of ['lining','identity'])assert.equal((await state('passport')).state.pages[side].length,2);
    await flipPencil();
    await page.mouse.click(...right);
    assert((await state('passport')).state.pages.identity[1].cuts.length);
    await page.mouse.click(...from);
    const erased=(await state('passport')).state.pages;
    for(const side of ['lining','identity']){
      assert.deepEqual(erased[side][0],cross[side][0],'The stamp stays on the page');
      assert(erased[side][1].cuts.length);
      assert.deepEqual(erased[side][1].points,cross[side][1].points);
    }
    await page.keyboard.press('Escape');
    await capture('passport-marks');
    await same();
    const stamps=(await state('passport')).state.pages;
    await obj('passport').press('s');
    assert.equal((await state('passport')).state.open,false);
    await click(inventory);await click('[data-take=passport]');await click('#shelf-close');
    await obj('passport').press('Enter');await spread();
    assert.deepEqual((await state('passport')).state.pages,stamps);
    await escape();
    await obj('book').press('Enter');
    const turn=async key=>{await page.keyboard.press(key);await page.waitForSelector('.sketch-leaf',{state:'detached'});};
    assert.equal(await page.locator('.sketch .paper-tools').count(),0);
    await turn('ArrowRight');
    await escape();
    await page.waitForFunction(()=>!Hall.entities.get('book').lifted);
    await obj('stamp').press('Enter');
    await obj('book').press('Enter');
    await page.keyboard.press('Escape');
    assert.equal((await state('book')).state.pages.lines.length,1);
    await obj('book').press('Enter');
    await turn('ArrowRight');
    assert.equal((await state('book')).state.page,2);
    await turn('ArrowLeft');
    await capture('book-lines');await escape();
    await page.waitForFunction(()=>!Hall.entities.get('book').lifted);
    await obj('book').press('s');
    assert.equal((await state('book')).state.cover,'front');
    await page.keyboard.press('i');
    assert(await page.locator('[data-take=book] canvas').evaluate(c=>c.width<c.height));
    await click('[data-take=book]');await click('#shelf-close');
    assert.equal((await state('book')).state.cover,'front');
    assert.equal((await state('book')).state.page,0);
    await same();
    await page.reload();await ready(page);
    assert.equal((await state('book')).state.cover,'front');
    await obj('book').press('Enter');
    await page.locator('.sketch figure>canvas').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)));
    assert.equal((await state('book')).state.cover,'front');
    await page.keyboard.press('ArrowRight');
    await page.waitForSelector('.sketch-hard',{state:'detached'});
    assert.equal((await state('book')).state.page,0);
    await turn('ArrowRight');
    assert.equal((await state('book')).state.page,1);
    assert.equal((await state('book')).state.pages.lines.length,1);
    await escape();

    // Migrate a partial old save, preserving the rotated card, pencil marks and ink.
    await page.evaluate(key=>localStorage.setItem(key,JSON.stringify({ink:.58,bundle:[],items:[
      {id:'retired',dx:0,dy:0,turn:0,marks:[]},
      {id:'card',dx:.04,dy:.03,turn:.2,marks:[{points:[32,32,52,60],width:2}]}
    ]})),key);
    await page.reload();await ready(page);
    assert.equal(await page.locator('#objects button:not([hidden])').count(),20);
    assert(await obj('penny').isHidden());
    await obj('card').press('s');
    assert.equal((await state('card')).marks.length,1);
    assert.equal((await state('stamp')).state.ink,.58);
    assert.equal((await state('card')).turn,.2);
    await page.keyboard.press('Control+z');
    assert(!(await state('card')).stored);

    // A rigid object blocks the covered part but leaves any exposed paper available.
    await click('#drawer');await click('#reset');
    await drag([733,715],[788,466]);
    await drag([1290,644],[803,486]);
    const edgeMarks=(await state('card')).marks;
    assert.equal(edgeMarks.length,1);
    assert(edgeMarks[0].mask?.spans.length,'The coin should mask the middle of the impression');
    await drag([803,486],[702,480]);
    assert.equal((await state('card')).marks.length,edgeMarks.length+1);
    await page.goto(path.resolve('previews/objects.html'));
    await page.getByText('独立翻阅').first().click();
    assert(await page.locator('dialog').isHidden());
    assert(await page.evaluate(()=>Hall.entities.get('passport').state.open));
    assert(await page.evaluate(()=>!Hall.createDesktop && !Hall.createInventory));
    await escape();
    await page.getByText('独立翻阅').last().click();await turn('ArrowRight');
    assert.equal(await page.locator('.sketch figure').getAttribute('data-page'),'1');
    await escape();

    const phone=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:390,height:844},deviceScaleFactor:2});
    watch(phone);await phone.goto(home);await ready(phone);
    await phone.locator(inventory).tap();await phone.locator('#table-tab').tap();
    await capture('touch-all',phone);
    for(const id of ['train','mill','lake'])await phone.locator('[data-store="'+id+'"]').tap();
    await phone.locator('#shelf-tab').tap();
    await phone.locator('[data-group=postcards]').tap();
    const cd=await phone.context().newCDPSession(phone);
    const touch=(type,x,y)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y,id:1}]:[]});
    const [x,y]=await bounds(phone.locator('[data-take=mill]'));
    await touch('touchStart',x,y);
    await touch('touchMove',x,y-50);await touch('touchMove',x,280);await touch('touchEnd');
    await phone.waitForFunction(()=>document.querySelector('#tally').textContent==='3');
    await capture('touch-drag',phone);
    assert.deepEqual(errors,[]);
    console.log('Hall OK: drawer, groups, transfer, cancel, undo, identity, inner-page marks, eraser, notebook, old saves, occlusion, standalone and touch.');
  }finally{await browser.close();}
})();
