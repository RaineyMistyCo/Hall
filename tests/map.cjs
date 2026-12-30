const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:'msedge'});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:850},hasTouch:true});
    const fx=require('./fixtures.cjs');
    page.setDefaultTimeout(9000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const ready=()=>page.waitForSelector('body.ready');
    const fig=page.locator('dialog.atlas figure');
    const pose=()=>page.evaluate(()=>{
      const i=Hall.entities.get('map');
      return [i.w,i.h,i.state.reverse,i.state.folds.map(op=>op.edge)];
    });
    const wait=()=>page.waitForFunction(()=>!document.querySelector('figure[data-turn]'));
    const frame=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const open=async()=>{
      await fx.use(page,'map');await fig.waitFor();
      await page.locator('dialog').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)));
      assert(await page.locator('#close').isHidden());
      assert.equal(await fig.locator('button').count(),0);
    };
    const close=async()=>{
      await page.keyboard.press('Escape');await fig.waitFor({state:'hidden'});await frame();
    };
    let box;
    const xy=(x,y)=>[box.x+box.width*x/798,box.y+box.height*y/598];
    const pull=async(x,y,u,v,hold=false)=>{
      await page.mouse.move(...xy(x,y));await page.mouse.down();
      await page.mouse.move(...xy(u,v),{steps:6});
      if(!hold){await page.mouse.up();await wait();}
    };
    const tap=async(x,y)=>{await page.mouse.click(...xy(x,y));await wait();};
    await fx.setup(page);
    await page.goto(path.resolve('index.html'));await ready();
    const full=[798,598,false,[]];
    await open();box=await fig.boundingBox();
    const links=fig.locator('a:visible');
    assert.equal(await links.count(),5);
    await fig.evaluate(f=>f.addEventListener('click',e=>{
      if(e.target.closest('a')){e.preventDefault();f.dataset.port=e.target.hostname.split('.')[0];}
    }));
    await links.first().click();assert.equal(await fig.getAttribute('data-port'),'profile');
    await pull(400,300,754,300);
    assert.deepEqual(await pose(),full,'A pull across the middle never folds');
    await pull(6,110,92,110);
    assert.deepEqual(await pose(),full,'Short pull returns to the starting pose');
    await pull(6,110,360,120,true);await frame();
    assert.deepEqual(await pose(),full,'A held turn has no side effects');
    await close();await page.mouse.up();await open();
    // Fold the right third over the middle. Its old bottom-right corner
    // now sits at x=399. The outside corner at x=665 is the hinge.
    const right=[532,598,false,['right']];
    await pull(789,580,390,580);
    assert.deepEqual(await pose(),right);
    await pull(656,585,787,584);
    assert.deepEqual(await pose(),right,'The outside hinge cannot lift the visible flap');
    await pull(408,582,317,580);
    assert.deepEqual(await pose(),right,'Dragging away from the hinge leaves the flap down');
    await pull(408,582,475,580);
    assert.deepEqual(await pose(),right,'A short pull returns to the same seam');
    await pull(408,582,716,579);
    assert.deepEqual(await pose(),full,'The folded corner opens from the middle');
    await pull(790,322,390,324);
    await pull(406,581,404,120);
    assert.deepEqual(await pose(),[532,299,false,['right','bottom']],'The same point can fold the bottom vertically');
    await pull(480,157,478,553);
    assert.deepEqual(await pose(),right);
    await pull(407,286,700,289);
    assert.deepEqual(await pose(),full,'The full exposed edge lifts, not just the corner');
    await pull(6,90,411,92);
    await pull(393,11,104,15);
    assert.deepEqual(await pose(),full,'The left flap opens from its reflected upper corner');
    await pull(6,110,400,120);
    assert.deepEqual(await pose(),[532,598,false,['left']]);
    assert.equal(await links.count(),1);
    await pull(658,380,256,380);
    assert.deepEqual(await pose(),[266,598,false,['left','right']]);
    await pull(276,590,288,100);
    assert.deepEqual(await pose(),[266,299,false,['left','right','bottom']]);
    await tap(400,305);
    const packed=await pose();
    assert.deepEqual(packed,[266,299,true,['left','right','bottom']]);
    await tap(112,99);await fig.waitFor({state:'hidden'});await frame();
    await fx.store(page,'map');await page.reload();await ready();
    await page.locator('#inventory-toggle').click();await page.locator('[data-take=map]').click();
    await page.locator('#shelf-close').click();assert.deepEqual(await pose(),packed);
    await page.emulateMedia({reducedMotion:'reduce'});
    await open();box=await fig.boundingBox();
    await pull(395,441,395,582);
    assert.deepEqual(await pose(),[266,598,true,['left','right']]);
    await pull(270,255,115,255);await pull(656,255,786,255);
    assert.deepEqual(await pose(),[798,598,true,[]]);
    await tap(411,315);assert.deepEqual(await pose(),full);
    await pull(6,10,25,471);assert.deepEqual(await pose(),[798,299,false,['top']]);
    const topFold=await require('./fixtures.cjs').fixture(page);
    await pull(790,260,16,265);
    assert.deepEqual(await pose(),[266,299,false,['top','right','left']]);
    await close();await topFold();await frame();
    assert.deepEqual(await pose(),[798,299,false,['top']]);
    // Ink and graphite land on the exposed material and stay there.
    const ink=await page.evaluate(()=>{
      const map=Hall.entities.get('map'),s=map.surface;
      const trace=s.write(2);
      trace({x:245,y:125});trace({x:320,y:125});trace(null);
      s.stamp({x:470,y:135},{angle:0,ink:.15,design:'test',size:1});
      const pieces=Object.entries(map.state.pages).filter(([,v])=>v.length);
      const result=pieces.map(([id,marks])=>[id,marks.length]);
      s.erase({x:255,y:125},{x:275,y:125});
      return [result,pieces.some(([,v])=>v.some(m=>m.cuts))];
    });
    assert.deepEqual(ink,[[['b0',1],['b1',2]],true]);
    await open();box=await fig.boundingBox();await pull(395,441,395,10);await close();
    assert.deepEqual(await pose(),full);
    await page.setViewportSize({width:390,height:844});await frame();await open();
    box=await fig.boundingBox();
    const client=await page.context().newCDPSession(page);
    const touch=(type,coords)=>client.send('Input.dispatchTouchEvent',{type,
      touchPoints:coords?[{x:coords[0],y:coords[1],id:1}]:[]});
    await touch('touchStart',xy(790,390));await touch('touchMove',xy(622,390));
    await touch('touchMove',xy(388,400));await touch('touchEnd');await wait();
    assert.deepEqual(await pose(),[532,598,false,['right']]);
    await touch('touchStart',xy(421,574));await touch('touchMove',xy(539,569));
    await touch('touchMove',xy(685,567));await touch('touchEnd');await wait();
    assert.deepEqual(await pose(),full,'Touch can lift the corner on the interior seam');
    await pull(9,280,420,280);
    await page.touchscreen.tap(...xy(45,250));await fig.waitFor({state:'hidden'});
    assert.deepEqual(errors,[]);
    console.log('Map OK: six panels, corners, centre, links, cancellation, reverse, drawer, reload, graphite, ink and touch.');
  }finally{await browser.close();}
})();
