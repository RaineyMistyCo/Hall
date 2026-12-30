// Drag the real paper in both directions. No toolbar or separate reader state.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const home=path.resolve('index.html');
(async()=>{
  const browser=await chromium.launch({channel:'msedge'});
  try{
    const errors=[];
    const page=await browser.newPage({viewport:{width:1280,height:850},hasTouch:true});
    const fx=require('./fixtures.cjs');
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(4000);
    const ready=()=>page.waitForSelector('body.ready');
    const original=()=>page.evaluate(()=>Hall.entities.get('book').state);
    const saved=()=>page.evaluate(()=>localStorage.getItem('rm.hall.desk.1'));
    const frame=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const figure=page.locator('dialog.sketch figure');
    const curl=page.locator('.sketch-leaf');
    const hard=page.locator('.sketch-hard');
    const open=async(cover=null)=>{
      await fx.use(page,'book');
      await figure.waitFor();
      await page.locator('dialog').evaluate(el=>Promise.all(el.getAnimations({subtree:true}).map(a=>a.finished)));
      assert.equal(await hard.count(),0,'Pickup never starts a hard-cover turn');
      assert.equal((await original()).cover,cover);
      assert(await page.locator('#close').isHidden());
      assert.equal(await page.locator('.sketch .paper-tools,.sketch [data-entity] button').count(),0);
      return figure.boundingBox();
    };
    const close=async()=>{
      await page.keyboard.press('Escape');
      await figure.waitFor({state:'hidden'});await frame();
      assert.equal(await curl.count(),0);
    };
    const settled=async index=>{
      await curl.waitFor({state:'detached'});
      await hard.waitFor({state:'detached'});
      assert.equal((await original()).page,index);
      assert.equal(await figure.getAttribute('data-page'),String(index));
    };
    const held=async name=>{
      await hard.waitFor({state:'detached'});
      assert(await figure.isVisible());
      assert(await page.evaluate(()=>Hall.entities.get('book').lifted));
      assert.equal(await figure.getAttribute('data-cover'),name);
      assert.equal((await original()).cover,name);
      const face=await figure.locator(':scope > canvas').boundingBox();
      assert(Math.abs(face.width-b.width/2)<1 && Math.abs(face.x-b.x-b.width/4)<1);
    };
    const closed=async name=>{
      await figure.waitFor({state:'hidden'});
      await page.waitForFunction(()=>!Hall.entities.get('book').lifted);
      const state=await original();
      assert.equal(state.cover,name);
      assert.equal(state.page,name==='front'?0:2);
      assert(await page.evaluate(()=>{
        const b=Hall.entities.get('book');
        return b.w===458 && !b.face.getAnimations().length && b.thumbnail().width<b.thumbnail().height &&
          !Hall.contains(b,Hall.globalPoint(b,{x:550,y:300}));
      }));
    };
    await fx.setup(page);
    await page.goto(home);await ready();
    // Distinct asymmetric ink on the two halves identifies both the reverse
    // of the turning leaf and the page exposed underneath it.
    assert(await page.evaluate(()=>{
      const book=Hall.entities.get('book');
      const target=document.createElement('canvas');
      target.width=book.w;target.height=book.h;
      const c=target.getContext('2d');
      return [1,-1].every(side=>{
        c.fillStyle='lime';c.fillRect(0,0,book.w,book.h);
        c.fillStyle='red';c.fillRect(458-side*320-10,270,20,20);
        c.fillStyle='blue';c.fillRect(458-side*260-10,270,20,20);
        const wrap={clientWidth:book.w,append(node){this.canvas=node;}};
        const leaf=Hall.bookPaper.turn(wrap,book,target,side);
        leaf.draw(.75,0,0);
        const ctx=wrap.canvas.getContext('2d');
        const sample=offset=>{
          const p=ctx.getTransform().transformPoint({x:offset,y:0});
          return ctx.getImageData(p.x,p.y,1,1).data;
        };
        const ok=sample(-110)[0]>240 && sample(-50)[2]>240 && sample(240)[1]>240;
        leaf.remove();return ok;
      });
    }),'The paper back must be the correct half, without flipped lettering');
    let b=await open();
    const point=(x,y)=>[b.x+x*b.width,b.y+y*b.height];
    const mouse=page.mouse,move=(x,y)=>mouse.move(...point(x,y));
    const begin=async(x,y)=>{await move(x,y);await mouse.down();};
    const first=await saved();
    await begin(.92,.83);await move(.55,.64);await frame();
    assert(await curl.isVisible());
    const half=await figure.screenshot();
    await move(.55,.82);await frame();
    assert(!half.equals(await figure.screenshot()),'Vertical movement must reshape the curl');
    assert.equal(await saved(),first);
    assert.equal((await original()).page,0);
    await move(.89,.81);await mouse.up();await settled(0);
    assert.equal(await saved(),first,'Returning the edge cannot change the save');
    await begin(.89,.2);await move(.24,.4);await frame();
    await close();await mouse.up();
    assert.equal(await saved(),first,'Closing mid-drag must cancel');
    b=await open();
    await begin(.9,.21);await move(.21,.42);await mouse.up();await settled(1);
    await begin(.08,.7);await move(.77,.6);await mouse.up();await settled(0);
    // Both faces contract to zero at the spine. The woven tab is a single
    // unscaled strip running underneath the book, never a gap or a second edge.
    const checkHinge=async side=>{
      const origin=.5+side*.42;
      await begin(origin,.25);
      for(const t of [.03,.25,.5,.75,1]){
        await move(origin-side*.67*t,.2);await frame();
        const [block,lining,cloth,tab]=await Promise.all(
          ['block','lining','board','ribbon'].map(cls=>hard.locator('.sketch-'+cls).boundingBox()));
        const unit=b.width/916;
        assert(Math.abs(tab.width-24*unit)<1);
        assert(tab.y<block.y+block.height && tab.y+tab.height>block.y+block.height);
        if(t>=.5)assert(tab.x>=block.x-1 && tab.x+tab.width<=block.x+block.width+1);
        const span=(1-2*t)*b.width/2;
        assert(Math.abs((lining?.width||0)-Math.max(0,span))<1);
        assert(Math.abs((cloth?.width||0)-Math.max(0,-span))<1);
      }
      const tab=await hard.locator('.sketch-ribbon').boundingBox();
      await mouse.up();await held(side<0?'front':'back');
      const face=await figure.locator(':scope > canvas').boundingBox();
      assert(Math.abs(tab.x-face.x-(side<0?8:426)*b.width/916)<1);
    };
    // Rigid boards are independent of the vertical grab position.
    await begin(.08,.25);await move(.4,.2);await frame();
    const plane=hard.locator('.sketch-lining');
    const angle=await plane.evaluate(el=>el.style.transform);
    assert(angle.includes('scaleX') && !await curl.count());
    await move(.4,.73);await frame();
    assert.equal(await plane.evaluate(el=>el.style.transform),angle);
    await move(.1,.4);await mouse.up();await settled(0);
    assert.equal((await original()).cover,null);
    await checkHinge(-1);
    const folded=await saved();
    await begin(.69,.54);await move(.61,.52);await mouse.up();await held('front');
    assert.equal(await saved(),folded,'An unfinished opening stays folded in hand');
    await begin(.69,.54);await move(.14,.52);await mouse.up();await settled(0);
    await fx.turnPage(page,'Left');await held('front');
    await mouse.click(...point(.24,.48));await closed('front');
    const stampCover=async name=>{
      await fx.use(page,'stamp');
      await fx.use(page,'book');
      await fx.putDown(page);
      const state=await original();
      assert.equal(state.pages[name].length,1);
      assert.equal(state.marks.length,0);
    };
    await stampCover('front');
    await page.reload();await ready();await closed('front');
    const beforePickup=await saved();
    b=await open('front');await held('front');
    assert.equal(await saved(),beforePickup);
    await mouse.click(...point(.76,.5));await closed('front');
    b=await open('front');await held('front');
    await mouse.click(...point(.5,.48));await settled(0);
    await mouse.click(...point(.24,.48));await settled(0);
    await mouse.click(...point(.92,.4));await settled(1);
    await fx.turnPage(page,'Right');await settled(2);
    await checkHinge(1);
    // The hinge drag already closed the back. Open it before closing by tap.
    await fx.turnPage(page,'Left');await settled(2);
    await fx.turnPage(page,'Right');await held('back');
    await fx.turnPage(page,'Left');await settled(2);
    await fx.turnPage(page,'Right');await held('back');
    await mouse.click(...point(.5,.48));await settled(2);
    await fx.turnPage(page,'Right');await held('back');
    await mouse.click(...point(.76,.48));await closed('back');
    await stampCover('back');
    assert.equal((await original()).pages.front.length,1);
    b=await open('back');await held('back');
    await fx.turnPage(page,'Left');await settled(2);
    await fx.turnPage(page,'Right');await held('back');await close();await closed('back');
    await fx.store(page,'book');
    assert.equal((await original()).cover,'front');
    assert.equal((await original()).pages.back.length,1);
    await require('./fixtures.cjs').layout(page);
    await closed('front');
    b=await open('front');
    await fx.turnPage(page,'Right');await settled(0);
    await fx.turnPage(page,'Right');await settled(1);
    await fx.turnPage(page,'Right');await settled(2);
    await fx.turnPage(page,'Left');await settled(1);
    await fx.turnPage(page,'Right');await settled(2);
    await fx.turnPage(page,'Left');await settled(1);
    await close();await require('./fixtures.cjs').layout(page);
    assert.equal((await original()).page,1,'Tidying keeps the current spread');
    await page.reload();await ready();
    await page.setViewportSize({width:390,height:844});
    await page.emulateMedia({reducedMotion:'reduce'});
    b=await open();await settled(1);
    const cd=await page.context().newCDPSession(page);
    const send=(type,u,v)=>cd.send('Input.dispatchTouchEvent',{
      type,touchPoints:u?[{x:point(u,v)[0],y:point(u,v)[1],id:1}]:[]
    });
    await send('touchStart',.91,.76);await send('touchMove',.38,.6);await frame();
    assert(await curl.isVisible());
    await send('touchCancel');await settled(1);
    await send('touchStart',.91,.76);await send('touchMove',.24,.6);await send('touchEnd');
    await settled(2);
    await send('touchStart',.08,.3);await send('touchMove',.76,.35);await send('touchEnd');
    await settled(1);
    await fx.turnPage(page,'Left');await settled(0);
    await send('touchStart',.09,.66);await send('touchMove',.71,.55);await send('touchEnd');
    await held('front');
    await page.touchscreen.tap(...point(.22,.5));await closed('front');
    b=await open('front');await held('front');
    await send('touchStart',.7,.52);await send('touchMove',.2,.5);await send('touchEnd');
    await settled(0);
    await page.touchscreen.tap(...point(.4,.97));
    await figure.waitFor({state:'hidden'});
    assert.equal((await original()).cover,null);
    assert.deepEqual(errors,[]);
    console.log('Hall book OK: curl, hold and reopen both covers, distinct marks, drawer, interruptions, layout, reload and touch.');
  }finally{await browser.close();}
})();
