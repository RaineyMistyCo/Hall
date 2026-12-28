// Test the real pointer, drawer and keyboard routes, including the two
// independent faces and an off-centre contact at the edge of the lid.
const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:'msedge'});
  try{
    const page=await browser.newPage({viewport:{width:1672,height:941},hasTouch:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(5000);
    const ready=()=>page.waitForSelector('body.ready');
    const frame=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const end=()=>page.locator('#put-down').click();
    const press=key=>page.locator('#objects [data-id=pad]').press(key);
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
    await page.goto(path.resolve('index.html'));await ready();
    const well=await point('ink');
    const lid=await point('lid');
    assert((await state()).open);
    await tap('stamp');await tap('lid');
    const one=await state();
    assert(one.open && one.held && one.inside.length===1 && !one.outside.length);
    assert.equal(one.inside[0].kind,'metal');
    assert.equal(one.inside[0].ink,.11);
    assert.equal(one.ink,.89);
    await tap('ink');
    assert.equal((await state()).ink,1);
    assert.deepEqual((await state()).inside,one.inside);
    await end();
    await tap('ink');
    assert((await state()).open && (await state()).held);
    await end();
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
    await page.keyboard.press('Control+z'); // Lift the die back off its support.
    assert.equal((await state()).outside.length,2);
    await page.keyboard.press('Control+z');
    assert.equal((await state()).outside.length,1);
    await page.reload();await ready();
    const reloaded=await state();
    assert(!reloaded.open && reloaded.angle>two.angle);
    assert.deepEqual(reloaded.outside,two.outside);
    await page.emulateMedia({reducedMotion:'reduce'});
    await tap('lid');await frame();
    assert((await state()).open);
    assert.deepEqual((await state()).inside,one.inside);
    // Drag to storage while open. Restoring an old undo point should also
    // restore the open shape, not just the boolean on the saved object.
    const dock=await page.locator('#inventory-toggle').boundingBox();
    await page.mouse.move(...await point('lid'));await page.mouse.down();
    await page.mouse.move(dock.x+dock.width/2,dock.y+dock.height/2,{steps:6});
    await page.mouse.up();
    assert(!(await state()).open);
    await page.keyboard.press('Control+z');
    assert((await state()).open);
    await press('s');
    await page.reload();await ready();
    await page.locator('#inventory-toggle').click();
    const stored=page.locator('[data-take=pad]');
    assert(await stored.locator('canvas').evaluate(c=>c.width>c.height));
    await stored.click();await page.locator('#shelf-close').click();
    assert(!(await state()).open);
    assert.deepEqual((await state()).inside,one.inside);
    assert.deepEqual((await state()).outside,two.outside);
    await press('Enter');assert((await state()).open);
    await tap('stamp');await press('Enter');
    assert.equal((await state()).ink,1);
    await press('Shift+Enter');await end();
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
        Hall.drawOil(c,{marks:[lid.marks[0]]},angle);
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
        const mark={x:0,y:0,size:1,angle:0,ink,design:Hall.rainCloud.id};
        Hall.drawOil(c,{marks:[mark]},.35);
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
    await tap('ink');await tap('lid');await end();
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
    assert.equal(dry.outside.length,two.outside.length+transfers.length);
    dry.outside.slice(-transfers.length).forEach((m,i)=>assert(Math.abs(m.ink-transfers[i])<1e-8));
    await tap('lid');assert.deepEqual((await state()).outside,dry.outside);
    await end();await tap('lid');await tap('ink');await end();
    assert.equal((await state()).ink,.945);
    await page.setViewportSize({width:390,height:844});await frame();
    const touch=async part=>page.touchscreen.tap(...await point(part));
    await touch('lid');assert(!(await state()).open);
    await touch('lid');assert((await state()).open);
    await touch('stamp');await touch('lid');await end();
    assert.equal((await state()).inside.length,4);
    await page.evaluate(()=>localStorage.setItem('rm.hall.desk.1',JSON.stringify({items:[{id:'pad',stored:true}]})));
    await page.reload();await ready();
    assert(!(await state()).open,'An older stored pad should start closed');
    assert.deepEqual(errors,[]);
    console.log('Hall pad OK: two lid faces, partial print, dip, hinge, light, undo, drawer, reload, keyboard, touch and old saves.');
  }finally{await browser.close();}
})();
