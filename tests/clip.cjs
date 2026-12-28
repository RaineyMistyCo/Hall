// Exercise the actual cutouts, including their different angles and irregular edges.
const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
const key='rm.hall.desk.1';
(async()=>{
  const browser=await chromium.launch({channel:'msedge'});
  try{
    const page=await browser.newPage({viewport:{width:1672,height:941},hasTouch:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(4500);
    await page.goto(path.resolve('index.html'));
    await page.waitForSelector('body.ready');
    const mouse=page.mouse;
    const state=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
    const frames=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const positions=()=>page.evaluate(()=>Object.fromEntries([...Hall.entities.values()]
      .map(({id,x,y,angle})=>[id,{x,y,angle}])));
    async function drag(x,y,u,v){
      await mouse.move(x,y);await mouse.down();await mouse.move(u,v,{steps:4});await mouse.up();
    }
    async function rotate(x,y,...points){
      await mouse.move(x,y);await mouse.down({button:'right'});
      for(const [u,v] of points)await mouse.move(u,v,{steps:3});
      await mouse.up({button:'right'});
    }
    async function place(x,y,u,v,expected,preview){
      await mouse.move(x,y);await mouse.down();await mouse.move(u,v,{steps:4});
      const hover=page.locator('#hover');
      if(preview)assert.match(await hover.innerText(),preview);
      else assert(await hover.isHidden(),'Outer wire alone must not offer to clip');
      await mouse.up();
      assert.deepEqual((await state()).bundle,expected,`Drop at ${u},${v}`);
    }
    // Each outer wire brushes an edge before the inner hook reaches it.
    const one=['card','clip'];
    await place(888,786,788,692,[]);
    await place(788,692,788,672,one,/1 件/);
    await mouse.click(788,672);
    await place(788,672,788,241,[]);
    await place(788,241,788,267,one,/1 件/);
    await drag(788,267,748,297);
    const moved=await positions();
    assert.equal(moved.card.x,748);assert.equal(moved.card.y,496);
    assert.deepEqual((await state()).bundle,one);
    await mouse.click(748,297);
    assert.deepEqual((await state()).bundle,[]);
    await page.locator('#drawer').click();await page.locator('#reset').click();
    await place(888,786,1030,789,['leaf','clip'],/1 件/);
    await mouse.click(1030,789);
    // Only the outer loop overlaps the leaf at the notch between its lobes.
    await place(1030,789,1070,670,one,/1 件/);
    await mouse.click(1070,670);
    await place(1070,670,1000,663,['card','leaf','clip'],/两端共夹 2 件/);
    await mouse.click(1000,663);
    await drag(1000,663,75,380);
    // Opposite hooks span a gap. Each holds two independent layers.
    await drag(767,185,788,471);
    await drag(1214,795,788,731);
    await drag(1000,727,770,703);
    const both=['card','lake','note','leaf','clip'];
    await place(75,380,788,645,both,/两端共夹 4 件/);
    const held=await positions();
    await drag(770,710,835,680);
    const shifted=await positions();
    for(const id of both){
      assert.equal(shifted[id].x,held[id].x+65,id);
      assert.equal(shifted[id].y,held[id].y-30,id);
    }
    await page.reload();await page.waitForSelector('body.ready');
    assert.deepEqual((await state()).bundle,both);
    await mouse.click(853,615);
    assert.deepEqual((await state()).bundle,[]);
    await page.locator('#drawer').click();await page.locator('#reset').click();
    await drag(888,786,75,380);
    // Align the bottom edges, leaving each item's original angle intact.
    for(const p of [[1214,795,1140,625],[253,46,1150,625],[767,185,1140,534],
      [526,227,1140,527],[983,247,1140,532],[600,466,952,525],[214,778,1140,402]])await drag(...p);
    await drag(75,380,1140,482);
    assert.deepEqual((await state()).bundle,[],'A clip lying entirely on the paper cannot engage');
    await rotate(1164,458,[1174,482]);
    await drag(1140,482,1140,698);
    assert.deepEqual((await state()).bundle,[],'A sideways clip cannot engage');
    await rotate(1174,698,[1140,732],[1116,722]);
    await drag(1140,698,1140,704);
    const bundle=['note','ticket','lake','train','mill','card','map','clip'];
    assert.deepEqual((await state()).bundle,bundle,'The single bend can lead after a half turn');
    await mouse.click(1140,704);
    await rotate(1164,680,[1164,728],[1116,728]);
    // The train postcard spans both hooks until the clip moves closer to the edge.
    await place(1140,704,1140,698,['mill','card','map','clip'],/3 件/);
    await mouse.click(1140,698);
    await place(1140,698,1140,710,bundle,/7 件/);
    await frames();
    assert(await page.evaluate(()=>{
      const clip=Hall.entities.get('clip');
      window.joinedImage=clip.composite?.bitmap;
      return joinedImage && joinedImage!==clip.bitmap;
    }));
    const before=await positions();
    await drag(1140,710,990,595);
    const after=await positions();
    assert.deepEqual((await state()).bundle,bundle);
    for(const id of Object.keys(after)){
      const moves=bundle.includes(id)?1:0;
      assert(Math.abs(after[id].x-before[id].x+150*moves)<.01 && Math.abs(after[id].y-before[id].y+115*moves)<.01,id);
    }
    await mouse.wheel(0,100);
    await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).items.some(i=>i.id==='map' && i.turn>.08),key);
    const turned=await positions();
    for(const id of bundle)assert(Math.abs(turned[id].angle-after[id].angle-.09)<.001);
    assert(await page.evaluate(()=>Hall.entities.get('clip').composite.bitmap===joinedImage),'Rigid motion reuses the mask');
    const dock=await page.locator('#inventory-toggle').boundingBox();
    await drag(990,595,dock.x+dock.width/2,dock.y+dock.height/2);
    assert.deepEqual((await state()).bundle,bundle,'Dropping on the drawer must not detach the clip');
    await page.reload();await page.waitForSelector('body.ready');
    await page.setViewportSize({width:390,height:844});await frames();
    const center=async()=>{
      const r=await page.locator('[data-entity=clip]').evaluate(el=>el.parentElement.getBoundingClientRect().toJSON());
      return {x:r.x+r.width/2,y:r.y+r.height/2};
    };
    const session=await page.context().newCDPSession(page);
    const send=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
    const start=await center();
    await send('touchStart',start);
    await send('touchMove',{x:start.x-30,y:start.y+24});await send('touchEnd');await frames();
    assert.deepEqual((await state()).bundle,bundle);
    const end=await center();
    assert(Math.abs(end.x-start.x+30)<1);
    await page.touchscreen.tap(end.x,end.y);await frames();
    assert.deepEqual((await state()).bundle,[]);
    assert(await page.evaluate(()=>!Hall.entities.get('clip').composite));
    await page.keyboard.press('Control+z');await frames();
    assert.deepEqual((await state()).bundle,bundle);
    assert(await page.evaluate(()=>!!Hall.entities.get('clip').composite));
    assert.deepEqual(errors,[]);
    console.log('Hall clip OK: inner hooks, outer misses, leaf, simultaneous stacks, one and seven sheets, drag, rotation, storage, touch, release, undo.');
  }finally{await browser.close();}
})();
