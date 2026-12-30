// Run from Hall/ with Playwright and Edge. Each context owns its desk.
const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
const key='rm.hall.desk.1';
(async()=>{
  const browser=await chromium.launch({channel:'msedge'});
  try{
    const page=await browser.newPage({viewport:{width:1672,height:941},hasTouch:true});
    const fx=require('./fixtures.cjs');
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(4500);
    const ready=()=>page.waitForSelector('body.ready');
    const obj=id=>page.locator('[data-entity="'+id+'"] > canvas').first();
    const click=s=>page.locator(s).click();
    const sides=()=>page.evaluate(()=>['copper','penny'].map(id=>Hall.entities.get(id).state.reverse));
    const aloft=id=>page.waitForFunction(id=>{
      const coin=Hall.entities.get(id),node=coin.element;
      if(!coin.face.hidden || node.childElementCount!==2)return false;
      const rim=node.lastChild.getBoundingClientRect(),base=node.parentElement.getBoundingClientRect();
      return (base.top+base.bottom-rim.top-rim.bottom)/2>base.height;
    },id);
    const settled=()=>page.waitForFunction(()=>['copper','penny'].every(id=>{
      const i=Hall.entities.get(id);
      const shade=i.element.parentElement?.querySelector('.desk-shadow');
      return !i.face.hidden && i.element.childElementCount===1 && !shade?.style.opacity && !shade?.style.filter;
    }));
    const unpack=async()=>{
      await click('#inventory-toggle');await click('[data-group=coins]');
      await click('[data-take=penny]');await click('.detail button');await click('#shelf-close');
    };
    await fx.setup(page);
    await page.goto(path.resolve('index.html'));await ready();
    assert(await obj('copper').isVisible() && await obj('penny').isHidden());
    assert.deepEqual(await sides(),[false,false]);
    await unpack();
    assert(await page.evaluate(()=>{
      const a=Hall.entities.get('copper'),b=Hall.entities.get('penny');
      return Math.hypot(a.x-b.x,a.y-b.y)>a.w*.95 && [a,b].every(i=>
        i.bitmap.width>=i.w*4 && i.backBitmap.width===i.bitmap.width &&
        !i.properties.flat && !i.properties.stampable && i.bitmap!==i.backBitmap);
    }));
    await page.mouse.click(748,736);
    await page.waitForFunction(()=>Hall.entities.get('copper').face.hidden);
    assert.deepEqual(await sides(),[true,false]);
    await settled();await page.mouse.click(748,736);
    await page.waitForFunction(()=>Hall.entities.get('copper').face.hidden);await settled();
    assert.deepEqual(await sides(),[false,false]);
    // Force each outcome. A same-side landing must still rise and spin.
    const outcome=value=>page.evaluate(value=>{Math.random=()=>value;},value);
    await outcome(.75);
    await page.mouse.dblclick(748,736);await aloft('copper');
    await fx.use(page,'copper');
    assert.deepEqual(await sides(),[false,false],'A second action cannot turn a coin in flight');
    await settled();
    assert.deepEqual(await sides(),[false,false]);
    await outcome(.25);
    await page.mouse.click(748,736);
    await page.waitForFunction(()=>Hall.entities.get('copper').face.hidden);
    await page.mouse.click(750,735);await aloft('copper');await settled();
    assert.deepEqual(await sides(),[true,false]);
    await fx.use(page,'copper');
    await page.waitForFunction(()=>Hall.entities.get('copper').face.hidden);await settled();
    assert.deepEqual(await sides(),[false,false],'A landed coin flips again');
    await page.mouse.dblclick(792,825);await aloft('penny');
    await settled();await fx.use(page,'penny');
    await page.waitForFunction(()=>Hall.entities.get('penny').face.hidden);await settled();
    assert.deepEqual(await sides(),[false,false]);
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.mouse.dblclick(748,736);
    assert.deepEqual(await sides(),[true,false]);
    assert.equal(await page.locator('[data-entity=copper] canvas').count(),1);
    await fx.use(page,'copper');
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.mouse.move(748,736);
    await page.mouse.wheel(0,100);
    await page.waitForFunction(()=>Hall.entities.get('copper').angle>-.1);
    assert.deepEqual(await sides(),[false,false]);
    await fx.use(page,'penny');
    await page.waitForFunction(()=>Hall.entities.get('penny').face.hidden);
    await settled();await fx.use(page,'penny');
    await page.waitForFunction(()=>Hall.entities.get('penny').face.hidden);await settled();
    assert.deepEqual(await sides(),[false,false]);
    await page.setViewportSize({width:390,height:844});
    await page.waitForFunction(()=>Hall.entities.get('penny').x<720);
    const [x,y]=await page.evaluate(()=>{
      const i=Hall.entities.get('penny'),s=Hall.composition(innerWidth,innerHeight).scale;
      return [i.x*s,i.y*s];
    });
    await page.touchscreen.tap(x,y);
    await page.waitForFunction(()=>Hall.entities.get('penny').state.reverse);await settled();
    assert.deepEqual(await sides(),[false,true]);
    await outcome(.75);
    await page.touchscreen.tap(x,y);await page.touchscreen.tap(x+4,y-2);
    await aloft('penny');await settled();
    assert.deepEqual(await sides(),[false,false]);
    await outcome(.25);
    await page.touchscreen.tap(x,y);await page.touchscreen.tap(x,y);
    await aloft('penny');
    await fx.store(page,'penny');await page.reload();await ready();
    assert(await obj('penny').isHidden());
    await unpack();await page.reload();await ready();
    assert(await obj('penny').isVisible());
    assert.deepEqual(await sides(),[false,true]);
    const {layout}=require('./fixtures.cjs');
    await layout(page,'save-layout');await layout(page,'default-layout');
    assert(await obj('penny').isHidden() && await obj('copper').isVisible());
    assert.deepEqual(await sides(),[false,true]);
    await layout(page);
    assert(await obj('penny').isVisible());
    assert.deepEqual(await sides(),[false,true]);

    // Carry forward an existing placement, including the pre-upgrade angle.
    await page.setViewportSize({width:1672,height:941});
    const legacy=async dx=>{
      await page.evaluate(({key,dx})=>localStorage.setItem(key,JSON.stringify({
        items:[{id:'penny',dx,dy:0,turn:0,marks:[]}]
      })),{key,dx});
      await page.reload();await ready();
    };
    await legacy(.1);
    assert(await obj('penny').isVisible());
    assert.equal(await page.evaluate(()=>Hall.entities.get('penny').x),787+1672*.1);
    await legacy(0);
    assert(await obj('penny').isHidden());
    assert.deepEqual(errors,[]);
    console.log('Hall coins OK: single flip, both toss outcomes, touch, reduced motion, interruptions, layout, drawer and older saves.');
  }finally{await browser.close();}
})();
