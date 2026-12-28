// Run from Hall/ with Playwright and Edge. Each context owns its desk.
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
    const ready=()=>page.waitForSelector('body.ready');
    const obj=id=>page.locator('#objects [data-id='+id+']');
    const click=s=>page.locator(s).click();
    const sides=()=>page.evaluate(()=>['copper','penny'].map(id=>Hall.entities.get(id).state.reverse));
    const settled=()=>page.waitForFunction(()=>['copper','penny'].every(id=>{
      const i=Hall.entities.get(id);
      return !i.face.hidden && i.element.childElementCount===1;
    }));
    const unpack=async()=>{
      await click('#inventory-toggle');await click('[data-group=coins]');
      await click('[data-take=penny]');await click('.detail button');await click('#shelf-close');
    };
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
    await page.mouse.click(748,736);await settled();
    assert.deepEqual(await sides(),[false,false]);
    await page.mouse.wheel(0,100);
    await page.waitForFunction(()=>Hall.entities.get('copper').angle>-.1);
    assert.deepEqual(await sides(),[false,false]);
    await obj('penny').press('Enter');
    await page.waitForFunction(()=>Hall.entities.get('penny').face.hidden);
    await page.keyboard.press('Control+z');await settled();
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
    await obj('penny').press('s');await page.reload();await ready();
    assert(await obj('penny').isHidden());
    await unpack();await page.reload();await ready();
    assert(await obj('penny').isVisible());
    assert.deepEqual(await sides(),[false,true]);
    await click('#drawer');await click('#reset');
    assert(await obj('penny').isHidden() && await obj('copper').isVisible());
    assert.deepEqual(await sides(),[false,false]);
    await page.keyboard.press('Control+z');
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
    console.log('Hall coins OK: initial drawer, rigid flip, retap, rotation, undo, touch, reload, reset and older saves.');
  }finally{await browser.close();}
})();
