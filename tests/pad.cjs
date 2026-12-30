// Test the real pointer and drawer routes, including the two
// independent faces and an off-centre contact at the edge of the lid.
const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:'msedge'});
  try{
    const page=await browser.newPage({viewport:{width:1672,height:941},hasTouch:true});
    const fx=require('./fixtures.cjs');
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(5000);
    const ready=()=>page.waitForSelector('body.ready');
    const frame=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const end=()=>fx.putDown(page);
    const click=(...p)=>page.mouse.click(...p);
    const state=()=>page.evaluate(()=>{
      const box=Hall.entities.get('pad'),stamp=Hall.entities.get('stamp');
      const {open,pages}=JSON.parse(JSON.stringify(box.state));
      return {open,inside:pages?.inside||[],outside:pages?.outside||[],
        angle:box.angle,ink:stamp.state.ink,held:!!stamp.lifted};
    });
    const point=(part,x)=>page.evaluate(([part,x])=>{
      const box=Hall.entities.get('pad'),{w,h}=Hall.padCase;
      const p=part==='stamp'?Hall.entities.get('stamp'):Hall.globalPoint(box,{
        x:x??w/2,y:part==='lid' && box.state.open?h/2:box.h-h/2
      });
      const {scale}=Hall.composition(innerWidth,innerHeight);
      return [p.x*scale,p.y*scale];
    },[part,x]);
    const tap=async(part,x)=>click(...await point(part,x));
    const settled=()=>page.waitForFunction(()=>!Hall.entities.get('pad').bleedTop);
    await fx.setup(page);
    await page.goto(path.resolve('index.html'));await ready();
    const well=await point('ink');
    const lid=await point('lid');
    assert((await state()).open);
    await tap('stamp');await tap('lid');
    const one=await state();
    assert(one.open && one.held && one.inside.length===1 && !one.outside.length);
    assert.equal(one.inside[0].type,'wet-ink');
    assert.equal(one.inside[0].ink,.11);
    assert.equal(one.ink,.89);
    await tap('ink');
    assert.equal((await state()).ink,1);
    assert.deepEqual((await state()).inside,one.inside);
    await end();
    const idle=await state();
    await tap('ink');
    assert.deepEqual(await state(),idle,'A bare tap cannot lift or refill a stamp');
    await tap('lid');await settled();
    assert(!(await state()).open);
    assert(Math.hypot(...(await point('lid')).map((v,i)=>v-well[i]))<.001,'Well shifted during closing');
    assert(await page.evaluate(p=>!Hall.contains(Hall.entities.get('pad'),{x:p[0],y:p[1]}),lid));
    await tap('stamp');await tap('lid',84);await end();
    const two=await state();
    assert(!two.open && two.outside.length===1);
    assert(Math.abs(two.ink-.945*.89*.945)<1e-8);
    assert.deepEqual(two.inside,one.inside);
    // Turn the closed case, then press with the centre just beyond its left edge.
    await page.mouse.move(...well);await page.mouse.wheel(0,120);
    await page.waitForFunction(a=>Hall.entities.get('pad').angle>a,two.angle);
    await tap('stamp');await tap('lid',-15);await end();
    assert.equal((await state()).outside.length,2);
    const partial=(await state()).outside[1];
    assert(partial.area>0 && partial.area<.5);
    assert(Math.abs((await state()).ink/.945+partial.ink-two.ink)<1e-8);
    const outside=(await state()).outside;
    await page.reload();await ready();
    const reloaded=await state();
    assert(!reloaded.open && reloaded.angle>two.angle);
    assert.deepEqual(reloaded.outside,outside);
    await page.emulateMedia({reducedMotion:'reduce'});
    await tap('lid');await frame();
    assert((await state()).open);
    assert.deepEqual((await state()).inside,one.inside);
    // Dragging to storage closes the lid and keeps both sides intact.
    const dock=await page.locator('#inventory-toggle').boundingBox();
    await page.mouse.move(...await point('lid'));await page.mouse.down();
    await page.mouse.move(dock.x+dock.width/2,dock.y+dock.height/2,{steps:6});
    await page.mouse.up();
    assert(!(await state()).open);
    await require('./fixtures.cjs').layout(page);
    assert(!(await state()).open);
    assert.deepEqual((await state()).outside,outside);
    await fx.store(page,'pad');
    await page.reload();await ready();
    await page.locator('#inventory-toggle').click();
    const stored=page.locator('[data-take=pad]');
    assert(await stored.locator('canvas').evaluate(c=>c.width>c.height));
    await stored.click();await page.locator('#shelf-close').click();
    assert(!(await state()).open);
    assert.deepEqual((await state()).inside,one.inside);
    assert.deepEqual((await state()).outside,outside);
    await tap('lid');await settled();assert((await state()).open);
    await tap('stamp');await tap('ink');
    assert.equal((await state()).ink,1);
    await tap('lid');await end();
    assert.equal((await state()).inside.length,2);
    // Light is stationary in world coordinates while the engraving turns.
    assert(await page.evaluate(()=>{
      const item=Hall.entities.get('pad');
      const c=document.createElement('canvas').getContext('2d'),angles=[];
      const gradient=c.createRadialGradient.bind(c);
      let turn;
      c.createRadialGradient=(x,y,...args)=>{
        angles.push(Math.atan2(y-Hall.padCase.h/2,x-item.w/2)+turn);
        return gradient(x,y,...args);
      };
      for(turn of [0,Math.PI/2])item.drawRelief(c,turn);
      return angles.length===2 && Math.cos(angles[1]-angles[0])>.999999;
    }));
    assert(await page.evaluate(()=>{
      const lid=Hall.entities.get('pad').regions[0].surface;
      const c=document.createElement('canvas').getContext('2d'),centres=[];
      c.drawImage=(_,x,y,w,h)=>centres.push(c.getTransform().transformPoint({x:x+w/2,y:y+h/2}));
      for(const angle of [0,1.3]){
        c.save();c.rotate(angle);
        Hall.drawMarks(c,{marks:[lid.marks[0]]},null,angle);
        c.restore();
      }
      const [b,a,e,d]=centres;
      return a.x<b.x && a.y<b.y && Math.hypot(a.x-b.x-d.x+e.x,a.y-b.y-d.y+e.y)<.001;
    }),'The wet edge must stay lit from the upper left');
    // Compare the actual deposit (including glints) against the original die.
    assert(await page.evaluate(()=>{
      // Use the same rasterizer as the die so antialiasing is identical.
      const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
      canvas.width=canvas.height=360;
      const alpha=()=>c.getImageData(0,0,360,360).data.filter((_,i)=>i%4===3);
      c.translate(180,180);c.scale(3,3);
      Hall.rainCloud.draw(c);
      const die=alpha();
      function deposit(ink){
        c.clearRect(-60,-60,120,120);
        const mark={type:'wet-ink',x:0,y:0,size:1,angle:0,ink,design:Hall.rainCloud.id};
        Hall.drawMarks(c,{marks:[mark]},null,.35);
        return alpha();
      }
      const full=deposit(1),low=deposit(.32);
      // A bead is under three desk units (nine texture pixels) across.
      // Fail if any join into a continuous stroke, even on a diagonal.
      const seen=new Uint8Array(full.length);
      for(let i=0;i<full.length;i++){
        if(!full[i] || seen[i])continue;
        const stack=[i];
        seen[i]=1;
        while(stack.length){
          const p=stack.pop();
          if(Math.hypot(p%360-i%360,Math.floor(p/360)-Math.floor(i/360))>10)return false;
          for(const q of [p-361,p-360,p-359,p-1,p+1,p+359,p+360,p+361]){
            if(full[q] && !seen[q]){seen[q]=1;stack.push(q);}
          }
        }
      }
      return full.some(v=>v>200) && full.every((v,i)=>!v || die[i]) &&
        full.some((v,i)=>!v && die[i]===255) &&
        low.filter(Boolean).length<full.filter(Boolean).length;
    }),'Beads should leave gaps in the original lines without widening them');
    // Compare the actual cached surface with the direct painter. Draw on
    // transparent pixels to see missing beads, stale light and residual ink.
    const comparison=await page.evaluate(()=>{
      const H=Hall,owner={state:{},addBehavior(){},invalidate(){}};
      const surface=H.surface(owner,'basin',{material:'brass',bounds:{x:0,y:0,w:130,h:130},
        properties:{stampable:true,wetInk:true}});
      function render(source,angle,scale){
        const canvas=document.createElement('canvas');
        canvas.width=canvas.height=Math.round(130*scale);
        const c=canvas.getContext('2d',{willReadFrequently:true});
        c.scale(scale,scale);
        c.imageSmoothingQuality='high';
        H.drawMarks(c,source,null,angle);
        return c.getImageData(0,0,canvas.width,canvas.height).data;
      }
      function compare(angle,scale=6){
        const a=render(surface,angle,scale),b=render({marks:surface.marks},angle,scale);
        let error=0,weight=0,contrast=0,original=0;
        for(let i=3;i<a.length;i+=4){
          weight+=b[i];
          error+=Math.abs(a[i]-b[i]);
          for(let k=1;k<=3;k++)error+=Math.abs(a[i-k]*a[i]-b[i-k]*b[i])/255;
          if(i>=7){
            contrast+=Math.abs(a[i]-a[i-4]);
            original+=Math.abs(b[i]-b[i-4]);
          }
        }
        return {error:error/weight,contrast:contrast/original};
      }
      const print={size:1,ink:.08,design:H.rainCloud.id,angle:.17};
      surface.stamp({x:65,y:65},print);
      render(surface,0,.45); // A small drawer icon must not fix the cache resolution.
      const lens=compare(0,4.4);
      surface.stamp({x:66,y:64},{...print,angle:-.5,mask:{n:2,spans:[0,0,1,1,0,1]}});
      const overlap=compare(0),turned=compare(1.3);
      const path=new Path2D();path.rect(0,0,130,130);
      const paper={absorb:{pickup:v=>v*.55,receive(){}}};
      surface.transferTo({x:65,y:65,w:130,h:130,angle:0,size:1},path,p=>p.x<42?paper:null);
      const repaired=compare(1.3);
      return {lens,overlap,turned,repaired,partial:surface.marks.some(m=>m.drops)};
    });
    assert(comparison.partial);
    for(const phase of ['overlap','turned','repaired'])
      assert(comparison[phase].error<.03,phase+' '+JSON.stringify(comparison));
    assert(comparison.lens.contrast>.88 && comparison.lens.contrast<1.12,JSON.stringify(comparison));
    await tap('stamp');await tap('ink');await tap('lid');await end();
    assert(Math.abs((await state()).ink-.89*.945)<1e-8);
    await tap('lid');await tap('stamp');
    let load=.89*.945;
    const transfers=[];
    while(load>=.10){
      await tap('lid');
      transfers.push(load*.11);load*=.89;
    }
    const dry=await state();
    assert(Math.abs(dry.ink-load)<1e-8);
    assert.equal(dry.outside.length,outside.length+transfers.length);
    dry.outside.slice(-transfers.length).forEach((m,i)=>assert(Math.abs(m.ink-transfers[i])<1e-8));
    await tap('lid');assert.deepEqual((await state()).outside,dry.outside);
    await end();await tap('lid');await tap('stamp');await tap('ink');await end();
    assert.equal((await state()).ink,.945);
    await page.setViewportSize({width:390,height:844});await frame();
    const touch=async part=>page.touchscreen.tap(...await point(part));
    const beforeTouch=await state();
    await touch('ink');assert.deepEqual(await state(),beforeTouch);
    await touch('lid');assert(!(await state()).open);
    await touch('lid');assert((await state()).open);
    await touch('stamp');await touch('lid');await end();
    assert.equal((await state()).inside.length,4);
    await page.evaluate(()=>localStorage.setItem('rm.hall.desk.1',JSON.stringify({items:[{id:'pad',stored:true}]})));
    await page.reload();await ready();
    assert(!(await state()).open,'An older stored pad should start closed');
    assert.deepEqual(errors,[]);
    console.log('Hall pad OK: two lid faces, partial print, dip, hinge, light, drawer, reload, touch and old saves.');
  }finally{await browser.close();}
})();
