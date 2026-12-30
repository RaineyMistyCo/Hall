// Test the painted pixels and the two independent desk objects on the same origin.
const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:'msedge'});
  try{
    const page=await browser.newPage({viewport:{width:1672,height:941},reducedMotion:'reduce',hasTouch:true});
    const fx=require('./fixtures.cjs');
    page.setDefaultTimeout(5000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('http://hall.test/**',route=>{
      const file=new URL(route.request().url()).pathname.slice(1);
      return file==='favicon.ico'?route.fulfill({status:204}):route.fulfill({path:path.resolve(file)});
    });
    await fx.setup(page);
    await page.goto('http://hall.test/index.html');
    const ready=()=>page.waitForSelector('body.ready');
    await ready();
    const obj=id=>page.locator('[data-entity="'+id+'"] > canvas').first();
    const click=s=>page.locator(s).click();
    const state=id=>page.evaluate(id=>{
      const i=Hall.entities.get(id);
      return [i.state.reverse,i.marks.map(m=>m.back)];
    },id);
    const sample=id=>page.evaluate(id=>{
      const i=Hall.entities.get(id),img=i.state.reverse?i.backBitmap:i.bitmap;
      const data=img.getContext('2d').getImageData(0,0,img.width,img.height).data;
      let area=0,miss=0,green=0;
      for(let v=4;v<img.height;v+=8)for(let u=4;u<img.width;u+=8){
        const x=(u+.5)*i.w/img.width,y=(v+.5)*i.h/img.height;
        const index=4*(v*img.width+u);
        const covered=Hall.covers(i,Hall.globalPoint(i,{x,y}));
        if(covered!==(data[index+3]>=128))miss++;
        if(covered){area++;green+=data[index+1];}
      }
      return {area,miss,green:green/area};
    },id);
    for(const id of ['leaf','maple']){
      const front=await sample(id);
      await fx.use(page,id);
      const back=await sample(id);
      for(const face of [front,back]){
        assert(face.area>1900);
        assert(face.miss/face.area<.012,id+' hit region must follow the painted edge');
      }
      assert(Math.abs(front.area-back.area)<front.area*.02);
      if(id==='maple')assert(back.green>front.green+40,'The underside is warmer and lighter');
      else assert(Math.abs(back.green-front.green)<4,'Both sides of the fan use the gold painting');
      await fx.use(page,id);
    }
    const point=()=>page.evaluate(()=>{
      const i=Hall.entities.get('maple'),p=Hall.globalPoint(i,{x:96,y:97});
      const s=Hall.composition(innerWidth,innerHeight).scale;
      return [p.x*s,p.y*s];
    });
    const press=async()=>{
      await fx.use(page,'stamp');await page.mouse.click(...await point());await fx.putDown(page);
    };
    await press();await page.mouse.click(...await point());await press();
    assert.deepEqual(await state('maple'),[true,[false,true]]);
    assert.deepEqual(await state('leaf'),[false,[]]);
    for(const id of ['maple','leaf'])await fx.store(page,id);
    await page.reload();await ready();
    await click('#inventory-toggle');
    assert.equal(await page.locator('[data-group=leaves] b').innerText(),'2');
    await click('[data-group=leaves]');await click('[data-take=maple]');await click('.detail button');
    await click('#shelf-close');
    assert(await obj('leaf').isHidden());
    assert.deepEqual(await state('maple'),[true,[false,true]]);
    await page.setViewportSize({width:390,height:844});
    await page.waitForFunction(()=>Hall.entities.get('maple').x<200);
    await page.touchscreen.tap(...await point());
    assert.deepEqual(await state('maple'),[false,[false,true]]);
    assert.deepEqual(errors,[]);
    console.log('Leaves OK: both silhouettes, colour, independent front and back stamps, collection, reload, touch.');
  }finally{await browser.close();}
})();
