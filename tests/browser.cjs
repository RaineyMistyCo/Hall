// Run from Hall/ with Playwright and Edge available. Optional argument: directory for captures.
const { chromium } = require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
const home=path.resolve('index.html');
const {shared}=require('../publishing/build.cjs').catalog();
const key='rm.hall.desk.1';
const folder=process.argv[2];
(async()=>{
  const browser=await chromium.launch({channel:'msedge'});
  try {
    const errors=[];
    const page=await browser.newPage({viewport:{width:1672,height:941},deviceScaleFactor:1});
    const fx=require('./fixtures.cjs');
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
    async function enter(p,expectedPose){
      // Hold startup to check the otherwise very short pre-render frame.
      let resume;
      const gate=new Promise(resolve=>{resume=resolve;});
      await p.route('**/app.js*',async route=>{await gate;await route.continue();},{times:1});
      try{
        if(expectedPose)await p.reload({waitUntil:'commit'});
        else await p.goto(home,{waitUntil:'commit'});
        await p.waitForSelector('#desk',{state:'attached'});
        assert.equal(await p.locator('main img[src="art/original.webp"]').count(),0);
        assert(await p.locator('#desk').isHidden());
        assert(await p.locator('#desk-status strong').isVisible());
        assert(await p.locator('#sites a').first().isVisible());
        assert(await p.locator('#desk-status small').isHidden());
        await p.evaluate(()=>{
          const observer=new MutationObserver(()=>{
            if(!document.body.classList.contains('ready'))return;
            window.firstPose=document.querySelector('[data-entity=card]')?.parentElement.style.transform;
            observer.disconnect();
          });
          observer.observe(document.body,{attributes:true,attributeFilter:['class']});
        });
      }finally{resume();}
      await p.waitForSelector('body.ready');
      assert(await p.locator('#sites').isHidden());
      const pose=await p.locator('[data-entity=card]').evaluate(el=>el.parentElement.style.transform);
      assert(pose && pose===await p.evaluate(()=>window.firstPose));
      if(expectedPose)assert.equal(pose,expectedPose);
    }
    async function dialog(x,y,type) {
      await page.mouse.click(x,y);
      await page.waitForSelector('dialog.'+type+'[open]');
      if(type==='atlas') {
        const destinations=await page.locator('dialog figure a').evaluateAll(links=>links.map(a=>a.hostname.split('.')[0]));
        assert.deepEqual(destinations.sort(),['guest','museum','play','profile','world']);
        await page.locator('#viewer figure a').first().evaluate(a=>a.click());
        await page.locator('#departure button:first-child').click();
        assert(await page.locator('#viewer').isVisible());
      }
      await capture(type);
      await page.keyboard.press('Escape');
      await page.waitForSelector('dialog',{state:'hidden'});
    }
    await fx.setup(page);
    await enter(page);
    assert.equal(await page.evaluate(()=>Hall.entities.size),22);
    assert.equal(await page.locator('#drawer,#objects,#directory').count(),0);
    await page.keyboard.press('i');
    assert(await page.locator('#inventory').isHidden());
    await capture('desktop');
    const folded=async (p,phase)=>{
      await p.waitForSelector('[data-entity=passport][data-fold="'+phase+'"]',{state:'attached'});
      assert(await p.locator('dialog').isHidden());
      assert(!await p.evaluate(()=>Hall.entities.get('passport').lifted));
    };
    const spot=(p,x,y)=>p.evaluate(([x,y])=>{
      const book=Hall.entities.get('passport'),scale=Hall.composition(innerWidth,innerHeight).scale;
      const point=Hall.globalPoint(book,new DOMMatrix().translate(book.w/2,book.h/2)
        .rotate(-book.straighten).transformPoint({x:x-152.5,y:y-202.5}));
      return [point.x*scale,point.y*scale];
    },[x,y]);
    const pose=p=>p.evaluate(()=>{
      const b=Hall.entities.get('passport');return [b.x,b.y,b.size,b.angle];
    });
    const homePose=await pose(page);
    const canvasSizes=()=>page.evaluate(()=>{
      const p=Hall.entities.get('passport');
      return [p.face.width,p.element.parentNode.querySelector('.desk-shadow').width];
    });
    const compact=await canvasSizes();
    await page.mouse.click(176,236);await folded(page,'open');
    assert.deepEqual(await pose(page),homePose);
    assert((await spot(page,-290,202))[0]<0,'The left page is allowed off screen');
    await capture('passport');
    await page.evaluate(()=>{
      const p=Hall.entities.get('passport');
      const observer=new MutationObserver(()=>{
        if(p.element.dataset.fold!=='closed')return;
        window.closedSizes=[p.face.width,p.element.parentNode.querySelector('.desk-shadow').width];
        observer.disconnect();
      });
      observer.observe(p.element,{attributes:true,attributeFilter:['data-fold']});
    });
    await page.mouse.click(176,236);await folded(page,'closed');
    assert.deepEqual(await page.evaluate(()=>window.closedSizes),compact,'No stale spread shadow on the first closed frame');
    // A right-edge drag can be reversed before release without changing the desk.
    const savedPose=await state();
    await page.mouse.move(354,242);
    await page.mouse.down();await page.mouse.move(168,275,{steps:5});
    await folded(page,'dragging');
    await page.mouse.move(317,250,{steps:4});await page.mouse.up();
    await folded(page,'closed');
    assert.deepEqual(await state(),savedPose);
    await drag(354,242,90,292);await folded(page,'open');
    await page.mouse.click(176,236);await folded(page,'closed');
    assert.deepEqual(await pose(page),homePose);
    const {layout,start}=require('./fixtures.cjs');
    // A completed rotation persists until the visitor rearranges the desk.
    await page.mouse.move(790,462);
    await page.mouse.wheel(0,20);
    await page.mouse.wheel(0,20);
    await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key))?.items.find(i=>i.id==='card').turn>.03,key);
    await layout(page);
    assert.equal((await item('card')).turn,0);
    // The sheet and its marks follow the same fixed hinge after a move and a turn.
    await drag(176,236,489,432);
    await fx.rotate(page,'passport');
    await page.mouse.click(1281,677);
    await page.mouse.click(489,432);
    await fx.putDown(page);
    const savedBook=await item('passport');
    assert(savedBook.dx>0 && savedBook.turn>0 && savedBook.marks.length===1);
    await page.mouse.click(489,432);
    await folded(page,'open');
    const [edge,mid]=await spot(page,-278,202);
    await drag(edge,mid,edge+45,mid);await folded(page,'open');
    await page.mouse.move(edge,mid);await page.mouse.down();
    await page.mouse.move(edge+390,mid,{steps:6});await folded(page,'dragging');
    await capture('passport-turn');await page.mouse.up();await folded(page,'closed');
    assert.deepEqual(await item('passport'),savedBook);
    await fx.layout(page);
    async function flip(id,x,y){
      const before=await item(id);
      await page.mouse.click(x,y);
      assert(await page.locator('dialog').isHidden());
      assert.deepEqual(await item(id),{...before,reverse:!before.reverse});
      await capture(id+(before.reverse?'-front':'-back'));
    }
    await flip('card',790,462);
    const vcf=shared.vcard;
    assert(require('node:fs').readFileSync(vcf,'utf8').includes('FN:'+shared.name.replace(/[\\,;]/g,'\\$&')));
    // The middle of the back now lands on the printed email link.
    await flip('card',790,420);
    await flip('ticket',253,46);
    await dialog(83,702,'atlas');
    await dialog(1421,235,'sketch');
    await flip('lake',733,135);
    await page.locator('#inventory-toggle').click();
    await page.locator('[data-take=guide]').click();
    await page.locator('#shelf-close').click();
    await page.mouse.click(836,470);
    await page.waitForSelector('dialog.foldout[open]');
    assert.deepEqual(await page.locator('.itinerary a').evaluateAll(links=>links.map(a=>a.href)),
      await page.evaluate(ids=>ids.map(id=>document.querySelector('#sites [data-id="'+id+'"]').href),
        require('../entities/guide/pages/inside.json').destinations.map(d=>d.site)));
    await capture('guide');
    await page.locator('.itinerary a').first().click();
    await page.keyboard.press('Escape');
    assert(await page.locator('#viewer').isVisible());
    await page.locator('#close').click();
    await page.waitForFunction(()=>!Hall.entities.get('guide').lifted);
    await fx.store(page,'guide');
    assert((await item('guide')).stored);
    await page.mouse.move(764,435);
    await page.mouse.down();
    await page.mouse.move(770,458);
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
      const proto=CanvasRenderingContext2D.prototype;
      const draw=proto.drawImage;
      let calls=0;
      proto.drawImage=function(...args){calls++;return draw.apply(this,args);};
      window.endDrawCount=()=>{proto.drawImage=draw;return calls;};
      resolve();
    }))));
    await page.mouse.move(824,732,{steps:8});
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>resolve())));
    assert.equal(await page.evaluate(()=>window.endDrawCount()),0,'Card drag should only move the layer');
    await page.mouse.up();
    // Release commits immediately but the resting transform is painted next frame.
    // The optional screenshot delay must not be required to observe that pose.
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(resolve)));
    const moved=await item('card');
    assert(moved.dy>.3);
    await capture('revealed');
    await enter(page,await page.locator('[data-entity=card]').evaluate(el=>el.parentElement.style.transform));
    assert.deepEqual(await item('card'),moved);
    await page.mouse.click(1281,677);
    await page.mouse.click(498,234);
    assert.equal((await item('train')).marks.length,1);
    await fx.putDown(page);
    await page.mouse.click(1195,363);
    await drag(641,700,788,750);
    assert((await item('card')).marks[0].points.length>=4);
    await fx.putDown(page);
    await capture('marks');
    const written=await item('card');
    await page.keyboard.press('Control+z');
    assert.deepEqual(await item('card'),written,'The site no longer handles Ctrl+Z');
    await fx.layout(page);
    assert.deepEqual((await item('card')).marks,written.marks);
    assert.equal((await item('card')).dy,0);
    await drag(365,754,830,430);
    await capture('lens');
    await layout(page);
    // Leave the lower inner hook clear of the train postcard's corner.
    await drag(862,824,454,462);
    assert.deepEqual((await state()).bundle,['train','card','clip']);
    const joints=async()=> (await state()).items.filter(i=>i.joint).map(i=>i.joint);
    const savedJoints=await joints();
    assert.equal(savedJoints.length,2);
    for(const [width,height] of [[390,844],[1672,941]]){
      await page.setViewportSize({width,height});
      await page.waitForFunction(w=>document.querySelector('#desk').width===w,width);
      await fx.putDown(page);
      const current=await joints();
      savedJoints.forEach((p,i)=>assert(Math.hypot(p.x-current[i].x,p.y-current[i].y)<0.01));
    }
    await drag(778,467,702,367);
    assert((await item('train')).dy<0);
    await layout(page);
    await drag(1208,815,796,294);
    await page.mouse.click(796,294);
    assert((await item('note')).reverse);
    await page.mouse.click(1281,677);
    await page.mouse.click(796,294);
    await fx.putDown(page);
    assert((await item('note')).marks[0].back);
    await page.mouse.click(796,294);
    assert.equal((await item('note')).reverse,false);
    await fx.layout(page);
    assert.equal((await item('note')).marks.length,1);
    await start(page);
    await drag(788,466,773,466);
    await fx.rotate(page,'card');
    await page.mouse.click(773,466);
    assert((await item('card')).reverse);
    // Exercise the printed links with the card moved and turned. Do not leave the test page.
    await page.evaluate(()=>{
      window.visits=[];
      HTMLAnchorElement.prototype.click=function(){visits.push(this.getAttribute('href'));};
    });
    await fx.use(page,'passport');
    await folded(page,'open');
    const printed=await page.evaluate(()=>Hall.printPages);
    const center=({rect:[x,y,w,h]})=>[x+w/2,y+h/2];
    await page.mouse.click(...await spot(page,...center(printed['passport.identity'].links[0])));
    assert.deepEqual(await page.evaluate(()=>visits),[]);
    await page.keyboard.press('Escape');
    assert.deepEqual(await page.evaluate(()=>visits),[]);
    await page.mouse.click(...await spot(page,...center(printed['passport.identity'].links[0])));
    const confirm=()=>page.locator('#departure button:last-child').click();
    await confirm();
    assert.deepEqual(await page.evaluate(()=>visits.splice(0)),['https://profile.raineymisty.com/']);
    await page.mouse.click(176,236);await folded(page,'closed');
    const point=async(id,x,y)=>page.evaluate(([id,x,y])=>{
      const p=Hall.globalPoint(Hall.entities.get(id),{x,y});
      return [p.x,p.y];
    },[id,x,y]);
    const contacts=printed['card.back'].links;
    assert.equal(contacts[0].href,'mailto:'+shared.email);
    const expected=[];
    for(const link of contacts){
      await page.mouse.click(...await point('card',...center(link)));
      await confirm();
      expected.push(link.href);
    }
    const email=await point('card',...center(contacts[0]));
    await drag(...email,email[0],email[1]+85);
    assert((await item('card')).reverse);
    for(const id of ['train','lake','mill','ticket']){
      await fx.use(page,id);
      const plate=printed[id==='ticket'?'ticket.back':'postcards.'+id+'.back'];
      for(const link of plate.links){
        await page.mouse.click(...await point(id,...center(link)));
        await confirm();
        expected.push(link.href||await page.evaluate(site=>document.querySelector('#sites [data-id="'+site+'"]').href,link.to));
      }
    }
    assert.deepEqual(await page.evaluate(()=>visits),expected);
    await fx.store(page,'card');
    assert((await item('card')).stored);
    await page.locator('#inventory-toggle').click();await page.locator('[data-take=card]').click();
    assert(!(await item('card')).stored && (await item('card')).reverse);
    await page.reload();await page.waitForSelector('body.ready');
    assert((await item('card')).reverse);
    assert.equal(await page.locator('[data-entity=card] canvas').count(),1);
    await start(page);
    await page.setViewportSize({width:1440,height:900});
    await capture('wide');
    await page.setViewportSize({width:844,height:390});
    await capture('short');
    const touch=await browser.newPage({hasTouch:true,isMobile:true,reducedMotion:'reduce',viewport:{width:390,height:844},deviceScaleFactor:2});
    touch.setDefaultTimeout(3000);
    touch.on('pageerror',e=>errors.push(String(e)));
    await enter(touch);
    await capture('phone',touch);
    await touch.touchscreen.tap(80,110);
    await folded(touch,'open');
    await capture('passport-mobile',touch);
    await touch.touchscreen.tap(80,110);await folded(touch,'closed');
    await touch.touchscreen.tap(198,446);
    assert(await touch.locator('dialog').isHidden());
    assert(await touch.evaluate(()=>Hall.entities.get('card').state.reverse));
    await capture('phone-contact',touch);
    assert.equal(await touch.locator('[data-entity=card]').evaluate(el=>el.getAnimations({subtree:true}).length),0);
    await touch.touchscreen.tap(198,446);
    assert(!await touch.evaluate(()=>Hall.entities.get('card').state.reverse));
    await touch.locator('#inventory-toggle').tap();
    await touch.locator('[data-take=guide]').tap();await touch.locator('#shelf-close').tap();
    await touch.touchscreen.tap(195,422);await touch.waitForSelector('dialog.foldout[open]');
    await capture('phone-menu',touch);
    await touch.locator('#close').tap();await layout(touch);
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
    await touch.emulateMedia({reducedMotion:'no-preference'});
    await send('touchStart',[{x:144,y:115,id:1}]);
    await send('touchMove',[{x:117,y:120,id:1}]);
    await folded(touch,'dragging');
    await send('touchMove',[{x:35,y:126,id:1}]);
    await send('touchEnd',[]);await folded(touch,'open');
    // Move an opened passport without closing, then drag the exposed left edge.
    await send('touchStart',[{x:80,y:112,id:1}]);
    await send('touchMove',[{x:300,y:330,id:1}]);await send('touchEnd',[]);
    await folded(touch,'open');
    const [tx,ty]=await spot(touch,-282,200);
    await send('touchStart',[{x:tx,y:ty,id:1}]);
    await send('touchMove',[{x:tx+41,y:ty,id:1}]);await folded(touch,'dragging');
    await send('touchMove',[{x:tx+164,y:ty,id:1}]);await send('touchEnd',[]);
    await folded(touch,'closed');
    const plain=await browser.newPage({javaScriptEnabled:false});
    await plain.goto(home);
    assert(await plain.locator('#sites a').first().isVisible());
    assert(await plain.locator('#desk-status strong').isHidden());
    assert(await plain.locator('#desk-status small').isVisible());
    const failed=await browser.newPage();
    await failed.route('**/app.js*',r=>r.abort());
    await failed.goto(home);
    assert(await failed.locator('#desk-status small').isVisible());
    assert(await failed.locator('#desk-status strong').isHidden());
    await failed.close();
    await page.goto(path.resolve('previews/objects.html'));
    await page.waitForSelector('figure:nth-child(22) canvas');
    assert.equal(await page.locator('figure').count(),22);
    assert.deepEqual(errors,[]);
    console.log('Hall OK: 22 objects, reversible passport, all views, wheel, stamp, pencil, layout, lens, clip, foldout, persistence, touch, no JS.');
  }finally{await browser.close();}
})();
