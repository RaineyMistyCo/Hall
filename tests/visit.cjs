// Two entries on one origin, with isolated saves. No external destinations are opened.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {layout}=require('./fixtures.cjs');
(async()=>{
  const browser=await chromium.launch({channel:'msedge'});
  try{
    const p=await browser.newPage({viewport:{width:1440,height:810},hasTouch:true});
    const errors=[];
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
    p.setDefaultTimeout(5000);
    const goto=async file=>{
      await p.goto(path.resolve(file));
      await p.waitForSelector('body.ready');
    };
    const info=()=>p.evaluate(()=>{
      const items=[...Hall.entities.values()].filter(i=>i.element.getClientRects().length);
      return {ids:items.map(i=>i.id).sort(),sides:items.filter(i=>i.state.reverse).map(i=>i.id).sort(),
        fold:Hall.entities.get('passport').state.open,stored:document.querySelector('#tally').textContent};
    });
    const expected={ids:['card','lake','mill','passport','ticket','train'],sides:['card','lake','mill','ticket','train'],fold:true,stored:'16'};
    const shot=async name=>{if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,name+'.png')});};
    await goto('index.html');
    const daily=await info();assert.equal(daily.ids.length,21);
    await layout(p,'save-layout');
    await layout(p,'tidy');
    await p.waitForTimeout(210);await shot('tidying');
    await p.waitForTimeout(800);
    assert.deepEqual(await info(),expected);
    await shot('tidied');
    await p.reload();await p.waitForSelector('body.ready');
    assert.deepEqual(await info(),expected);
    // Existing five-item desks gain the Play ticket without a reset.
    await p.evaluate(()=>{
      const key='rm.hall.desk.1',data=JSON.parse(localStorage.getItem(key));
      delete data.visitVersion;
      Object.assign(data.items.find(i=>i.id==='ticket'),{stored:true,reverse:false});
      localStorage.setItem(key,JSON.stringify(data));
    });
    await p.reload();await p.waitForSelector('body.ready');
    assert.deepEqual(await info(),expected);
    // An untouched book in an existing six-piece desk moves into storage.
    await p.evaluate(()=>{
      const key='rm.hall.desk.1',data=JSON.parse(localStorage.getItem(key));
      Object.assign(data.items.find(i=>i.id==='book'),{stored:undefined,dx:0,dy:0,turn:0});
      localStorage.setItem(key,JSON.stringify(data));
    });
    await p.reload();await p.waitForSelector('body.ready');
    assert.deepEqual(await info(),expected);
    await layout(p);await p.waitForTimeout(360);
    assert.deepEqual(await info(),daily);
    await goto('visit/index.html');
    assert.deepEqual(await info(),expected);
    await layout(p,'save-layout');
    await layout(p,'default-layout');await p.waitForTimeout(380);
    assert.deepEqual(await info(),daily);
    await layout(p);await p.waitForTimeout(360);
    assert.deepEqual(await info(),expected);
    await p.setViewportSize({width:390,height:844});
    await p.waitForTimeout(300);await shot('visit-phone');
    assert.deepEqual(await info(),expected);
    const linkPoint=await p.evaluate(()=>{
      const link=Hall.printPages['ticket.back'].links[0];
      if(link.to!=='play')throw Error(link.to);
      const [x,y,w,h]=link.rect;
      const point=Hall.globalPoint(Hall.entities.get('ticket'),{x:x+w/2,y:y+h/2});
      const k=Hall.composition(innerWidth,innerHeight).scale;
      return [point.x*k,point.y*k];
    });
    await p.touchscreen.tap(...linkPoint);
    await p.waitForSelector('#departure[open]');
    assert.equal(await p.textContent('#departure-address'),'play.raineymisty.com');
    await p.locator('#departure button:first-child').tap();
    assert.deepEqual(await info(),expected);
    await p.click('#inventory-toggle');await p.waitForTimeout(230);await shot('visit-drawer');
    await p.emulateMedia({reducedMotion:'reduce'});
    await layout(p,'default-layout');await layout(p,'tidy');
    await p.waitForTimeout(120);assert.deepEqual(await info(),expected);
    await goto('index.html');assert.deepEqual(await info(),daily);
    await goto('visit/index.html');assert.deepEqual(await info(),expected);
    assert.deepEqual(errors,[]);
    console.log('Visit OK: two entries, live paper sides, passport, drawer, resize, animation, saves and reduced motion.');
  }finally{await browser.close();}
})();
