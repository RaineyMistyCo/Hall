// Real desk gestures, with an isolated destination only in the link fixture.
const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:'msedge'});
  try{
    const page=await browser.newPage({viewport:{width:1672,height:941},hasTouch:true});
    const fx=require('./fixtures.cjs');
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(4000);
    const home=path.resolve('index.html');
    const ready=()=>page.waitForSelector('body.ready');
    const button=id=>page.locator('[data-entity="'+id+'"] > canvas').first();
    const press=id=>fx.use(page,id);
    const point=(x,y)=>page.evaluate(([x,y])=>{
      const i=Hall.entities.get('ink'),scale=Hall.composition(innerWidth,innerHeight).scale;
      const p=Hall.globalPoint(i,x==null?i.activationPoint():{x,y});
      return [p.x*scale,p.y*scale];
    },[x,y]);
    const marks=()=>page.evaluate(()=>Hall.entities.get('ink').state.pages?.label||[]);
    const drag=async()=>{
      const [x,y]=await point();
      await page.mouse.move(x,y);await page.mouse.down();
      await page.mouse.move(x+90,y-144,{steps:5});await page.mouse.up();
    };
    // Track the source of the signed paper even on file://, where reading pixels is restricted.
    await page.addInitScript(()=>{
      const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage;
      window.labelSources=new WeakMap();
      proto.drawImage=function(image,...args){
        if(image.src?.includes('/entities/ink/label.webp'))
          labelSources.set(this.canvas,[image.naturalWidth,image.naturalHeight]);
        return draw.call(this,image,...args);
      };
    });
    await fx.setup(page);
    await page.goto(home);await ready();
    assert.deepEqual(await page.evaluate(()=>{
      const ink=Hall.entities.get('ink');
      return [labelSources.has(ink.bitmap),labelSources.get(ink.face)];
    }),[false,[1402,1122]],'Render the original label directly on the desk, outside the bottle sprite');
    assert(await page.evaluate(()=>{
      const b=Hall.entities.get('ink'),tag=Hall.surfaceAt(b,b.activationPoint());
      const cap=Hall.surfaceAt(b,{x:68,y:16});
      return b.move && b.turn && b.thumbnail && !b.properties.flat &&
        tag.stamp && !cap.stamp && cap!==b && !b.stamp &&
        Hall.surfaceAt(b,{x:102,y:141})===tag && // For Lin. signature
        Hall.surfaceAt(b,{x:109,y:120})===tag && Hall.surfaceAt(b,{x:112,y:120})!==tag &&
        !Hall.contains(b,Hall.globalPoint(b,{x:14,y:10}));
    }));
    const homeUrl=page.url();
    await page.mouse.click(...await point());assert.equal(page.url(),homeUrl);
    await press('stamp');
    // The die centre misses the sticker but part of its circumference touches.
    await page.mouse.click(...await point(116,120));
    const [partial]=await marks();
    assert(partial.area>0 && partial.area<.5);
    await page.mouse.click(...await point(68,16));
    assert.deepEqual(await marks(),[partial],'The cap cannot receive a paper stamp');
    if(await page.locator('#desk.using-tool').count())await fx.putDown(page);
    await press('stamp');await page.mouse.click(...await point());
    const both=await marks();
    assert.equal(both.length,2);
    assert(both[1].area>partial.area && both[1].area<1);
    await fx.putDown(page);
    await drag();await fx.rotate(page,'ink');
    const pose=await point();
    await fx.store(page,'ink');assert(await button('ink').isHidden());
    await page.locator('#inventory-toggle').click();
    await page.locator('[data-take=ink]').click();await page.locator('#shelf-close').click();
    await page.reload();await ready();
    assert.deepEqual(await marks(),both);
    const [x,y]=await point();assert(Math.hypot(x-pose[0],y-pose[1])<.01);
    assert(await page.evaluate(()=>Hall.entities.get('ink').marks===undefined));
    await page.mouse.move(381,753);await page.mouse.down();await page.mouse.move(x,y,{steps:6});
    const lensSource=await page.waitForFunction(()=>{
      const glass=Hall.entities.get('lens').element.previousElementSibling;
      return labelSources.get(glass);
    });
    assert.deepEqual(await lensSource.jsonValue(),[1402,1122],'The lens samples the original after stamping and rotating');
    await page.mouse.up();
    // The test fixture supplies its own site. No request reaches an external site.
    const url='https://ink.example.test/profile';
    const label=fs.readFileSync('entities/ink/label.js','utf8')
      .replace('title:null',"title:'Midnight'").replace('subtitle:null',"subtitle:'A. Chen'")
      .replace("href:''","href:'"+url+"'");
    await page.route('**/entities/ink/label.js*',route=>route.fulfill({contentType:'text/javascript',body:label}));
    await page.route(url,route=>route.fulfill({contentType:'text/plain',body:'OK'}));
    await page.reload();await ready();
    assert.deepEqual(await marks(),both);
    await page.mouse.click(...await point(68,16));await drag();
    assert.equal(page.url(),homeUrl);
    await page.touchscreen.tap(...await point(102,141));await page.waitForURL(url);
    await page.goto(home);await ready();await page.mouse.click(...await point());await page.waitForURL(url);
    assert.deepEqual(errors,[]);
    console.log('Ink OK: full-resolution label on desk and under lens, silhouette, separate closed cap, partial label prints, movement, drawer, persistence and optional link.');
  }finally{await browser.close();}
})();
