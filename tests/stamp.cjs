// Run from Hall/. Use the same public interactions as a visitor.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const key='rm.hall.desk.1';
(async()=>{
  const browser=await chromium.launch({channel:'msedge'});
  try{
    const page=await browser.newPage({viewport:{width:1672,height:941},hasTouch:true});
    const fx=require('./fixtures.cjs');
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(5000);
    await fx.setup(page);
    await page.goto(path.resolve('index.html'));
    await page.waitForSelector('body.ready');
    const frames=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const saved=id=>page.evaluate(([key,id])=>JSON.parse(localStorage.getItem(key)).items.find(i=>i.id===id),[key,id]);
    const mouse=page.mouse;
    const guide=page.locator('.desk-pieces>.tool-guide'),held=page.locator('.desk-pieces>.tool-held');
    const stamp=page.locator('.desk-pieces>div:has([data-entity=stamp])');
    const aim=async(x,y)=>{
      await mouse.move(x,y);await frames();
      const a=await guide.boundingBox(),b=await held.boundingBox();
      assert(a && b);
      assert(Math.hypot(a.x+a.width/2-x,a.y+a.height/2-y)<.1);
      assert(b.x>x && b.y+b.height<y && Math.hypot(b.x-x,y-b.y-b.height)>base/2);
      return b;
    };
    await frames();
    const base=await stamp.evaluate(el=>el.getBoundingClientRect().width);
    assert(Math.abs(base-107*.89)<.02);
    // Compose two angles in desk space. Every light gradient keeps its world
    // direction, while the design must turn along with its wooden cap.
    assert(await page.evaluate(()=>{
      const c=document.createElement('canvas').getContext('2d');
      const radial=c.createRadialGradient.bind(c),lights=[],marks=[];
      const direction=()=>Math.atan2(c.getTransform().b,c.getTransform().a);
      c.createRadialGradient=(...args)=>{lights.push(direction());return radial(...args);};
      for(const angle of [0,Math.PI/2]){
        c.save();c.rotate(angle);
        Hall.roundWood.top(c,{draw:()=>marks.push(direction())},angle);
        c.restore();
      }
      const half=lights.length/2;
      return half>=3 && lights.slice(half).every((v,i)=>Math.abs(v-lights[i])<.001) &&
        Math.abs(marks.at(-1)-marks[0]-Math.PI/2)<.001;
    }),'The knob highlight, shade and cast shadow stay fixed when the engraving turns');
    await mouse.click(1290,644);
    const b=await aim(788,490);
    assert(b.x>788 && b.y+b.height<490);
    const edge=await aim(1668,8);
    assert(edge.x>1672 && edge.y+edge.height<0);
    assert(Math.abs((edge.x-1668)-(b.x-788))<.01 && Math.abs((edge.y-8)-(b.y-490))<.01);
    assert(await stamp.isHidden());
    await mouse.click(788,490);await frames();
    assert.equal(await guide.evaluate(c=>c.style.opacity),'0');
    assert(await held.isVisible());
    await aim(800,490);
    assert.equal(await guide.evaluate(c=>Number(c.style.opacity)),.65);
    let first=(await saved('card')).marks[0];
    assert.equal(first.design,'rain-cloud-v1');
    assert(Math.abs(first.size*107-base)<.02);
    assert.equal(first.angle,0);
    assert.equal(first.type,'stamp');assert.equal(first.mirrored,false);
    let load=1,presses=0;
    while(load>=.10){
      if(presses)await mouse.click(550+presses%10*46,370);
      load*=.85;presses++;
    }
    await frames();
    const marks=(await saved('card')).marks;
    assert.equal(marks.length,presses);
    marks.forEach((m,i)=>assert(Math.abs(m.ink-.15*.85**i)<1e-8));
    assert(await page.evaluate(()=>{
      const marks=Hall.entities.get('card').marks;
      return Hall.ink.density(marks[4])>.5 && Hall.ink.density(marks.at(-1))>=.10 &&
        Hall.ink.density({kind:'paper',ink:.15})===.5 && Hall.ink.density({kind:'metal',ink:.11})===.5;
    }),'A slower fade must preserve the intensity of existing saves');
    assert(Math.abs((await saved('stamp')).state.ink-load)<1e-8);
    await mouse.move(762,450);await frames();
    assert.equal(await guide.evaluate(c=>c.style.opacity),'0');
    assert(await held.isVisible());
    await mouse.click(850,420);await mouse.click(900,420);
    assert.deepEqual((await saved('card')).marks,marks,'No invisible marks after exhaustion');
    assert(Math.abs((await saved('stamp')).state.ink-load)<1e-8,'Dry clicks cannot change ink');
    assert.equal((await saved('card')).marks.length,presses);
    await page.reload();await page.waitForSelector('body.ready');
    await mouse.click(1290,644);await mouse.click(702,442);
    assert.equal((await saved('card')).marks.length,presses);
    await mouse.click(1290,644);
    assert.deepEqual((await saved('tray')).marks,[],'A dry stamp can return without leaving ink');
    assert(Math.abs((await saved('stamp')).state.ink-load)<1e-8);
    await mouse.click(1290,644);
    await mouse.click(1488,799);await frames();
    assert.equal(await guide.evaluate(c=>Number(c.style.opacity)),.65);
    assert.equal((await saved('stamp')).state.ink,1);
    await mouse.click(685,430);
    assert.equal((await saved('card')).marks.at(-1).ink,.15);
    assert.deepEqual((await saved('card')).marks[0],first);
    await fx.putDown(page);await frames();
    assert(await stamp.isVisible() && await held.isHidden());
    await mouse.move(1290,644);await mouse.wheel(0,100);
    await page.waitForFunction(()=>Hall.entities.get('stamp').angle>.08);
    await mouse.down();await mouse.move(772,412,{steps:5});await frames();
    assert(await stamp.isHidden() && await held.isVisible());
    assert.equal(await guide.evaluate(c=>Number(c.style.opacity)),.65);
    await mouse.up();await frames();
    const last=(await saved('card')).marks.at(-1);
    assert(Math.abs(last.angle-.09)<.001);
    await mouse.click(772,412);await mouse.click(772,412);
    assert.equal((await saved('card')).marks.length,presses+3,'The lifted stamp cannot obstruct its old location');
    await fx.putDown(page);
    await mouse.move(183,210);await mouse.down();await mouse.move(780,385,{steps:6});await mouse.up();
    await fx.use(page,'passport');
    await page.waitForSelector('[data-entity=passport][data-fold=open]',{state:'attached'});
    assert(await page.locator('dialog').isHidden());
    await fx.use(page,'stamp');
    const [x,y,rotation]=await page.evaluate(()=>{
      const p=Hall.entities.get('passport'),a=p.angle-p.straighten*Math.PI/180;
      return [p.x-305*Math.cos(a),p.y-305*Math.sin(a),a];
    });
    await mouse.move(x,y);await frames();assert(await held.isVisible());
    await mouse.wheel(0,100);
    await page.waitForFunction(()=>testDesk.tool.angle()>.17);
    await mouse.click(x,y);
    const inside=(await saved('passport')).state.pages.lining[0];
    assert.equal(inside.design,first.design);
    assert(Math.abs(inside.angle+rotation-.18)<.001);
    await fx.putDown(page);
    await require('./fixtures.cjs').start(page);
    await page.setViewportSize({width:390,height:844});await frames();
    const center=id=>page.evaluate(id=>{
      const item=Hall.entities.get(id),scale=Hall.composition(innerWidth,innerHeight).scale;
      return {x:item.x*scale,y:item.y*scale,size:item.size*scale};
    },id);
    const s=await center('stamp'),card=await center('card');
    await page.touchscreen.tap(s.x,s.y);await page.touchscreen.tap(card.x,card.y);await frames();
    assert(await held.isVisible());
    assert.equal(await guide.evaluate(c=>c.style.opacity),'0');
    assert(Math.abs((await saved('card')).marks[0].size*107*card.size-107*s.size)<.1);
    await fx.putDown(page);await frames();
    assert(await held.isHidden());
    assert(await page.evaluate(()=>{
      const H=Hall,original=H.entities.get('stamp'),ink=original.state.ink;
      const pattern=H.stampDesign('test-dot',c=>c.fillRect(-10,-10,20,20));
      const second=H.createStamp({id:'test-stamp',name:'测试章',body:H.roundWood,design:pattern});
      Object.assign(second,{size:1,angle:0});
      const surface={properties:{},state:{},marks:[],invalidate(){}};
      H.bind(surface,{stampable:true});
      const hit={surface,point:{x:0,y:0},angle:0};
      second.interact({},{}).carry.begin({point:hit.point,hit},{edit:fn=>fn(),disk:()=>[hit]});
      return original.state.ink===ink && second.state.ink===.85 &&
        surface.marks[0].design==='test-dot' && H.imprints.get(undefined)===H.rainCloud;
    }),'A second design shares the body, not the ink or imprint identity');
    assert.deepEqual(errors,[]);
    console.log('Hall stamp OK: matching footprint, held view, depletion, refill, reload, rotation, open pages and independent designs.');
  }finally{await browser.close();}
})();
