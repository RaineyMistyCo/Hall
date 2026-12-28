// Press across live cutouts, then split and restore them.
const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
const key='rm.hall.desk.1';
(async()=>{
  const browser=await chromium.launch({channel:'msedge'});
  try{
    const page=await browser.newPage({viewport:{width:1672,height:941}});
    page.setDefaultTimeout(5000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const ready=()=>page.waitForSelector('body.ready');
    const frames=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const pose=id=>page.evaluate(id=>{
      const i=Hall.entities.get(id);
      return {x:i.x,y:i.y,angle:i.angle,turn:!!i.turn,...i.state};
    },id);
    const mouse=page.mouse,click=(x,y)=>mouse.click(x,y);
    async function drag(x,y,u,v){
      await mouse.move(x,y);await mouse.down();await mouse.move(u,v,{steps:6});await mouse.up();await frames();
    }
    const reset=async()=>{await page.locator('#drawer').click();await page.locator('#reset').click();await frames();};
    await page.goto(path.resolve('index.html'));await ready();
    const tray=await pose('tray');
    await click(1290,644);
    await mouse.move(451,576);
    await mouse.wheel(0,100);
    await page.waitForFunction(()=>Hall.entities.get('stamp').angle>.08);
    const heading=(await pose('stamp')).angle;
    assert.equal((await pose('map')).angle,12*Math.PI/180);
    assert.deepEqual(await pose('tray'),tray);
    // Compare the raised die and the guide in the same frame, on the paper.
    assert(await page.evaluate(()=>{
      const H=Hall,tool=H.entities.get('stamp').tools[0],matrices=[];
      const side=H.roundWood.held({draw:c=>matrices.push(c.getTransform())});
      const c=document.createElement('canvas').getContext('2d');
      const faceAt=angle=>{side.draw(c,angle);return matrices.at(-1);};
      const rest=faceAt(0);
      // Fold the face down along the handle (1485,211) -> (1239,662).
      // At zero, the rim tangent stays put and the handle direction flips.
      const follows=(x,y,sign)=>{
        const v=rest.transformPoint({x,y,w:0});
        return Math.abs(x*v.y-y*v.x)<.0001 && sign*(x*v.x+y*v.y)>0;
      };
      if(!follows(451,246,1) || !follows(-246,451,-1))return false;
      const guide=document.querySelector('.desk-pieces>.tool-guide');
      const g=new DOMMatrix(getComputedStyle(guide).transform);
      // Undo the fixed tilt, foreshortening and reflection at every angle.
      const toPaper=rest.inverse();
      const matches=(angle,expected)=>{
        const flat=toPaper.multiply(faceAt(angle));
        return Math.hypot(flat.e,flat.f)<.0001 &&
          ['a','b','c','d'].every(k=>Math.abs(flat[k]-expected[k])<.0001);
      };
      return Math.abs(Math.atan2(g.b,g.a)-tool.angle())<.001 &&
        matches(tool.angle(),g) && [-90,-45,45,90].every(deg=>
          matches(deg*Math.PI/180,new DOMMatrix().rotate(deg)));
    }),'The rubber folded down onto paper must match the rotated guide');
    const outside=await page.evaluate(()=>!Hall.contains(Hall.entities.get('card'),{x:451,y:576}));
    assert(outside,'The press centre must be outside the card');
    await click(451,576);
    const afterSeam=(await pose('stamp')).ink;
    const card=await pose('card'),map=await pose('map');
    assert.equal(card.marks.length,1);
    assert.equal(map.marks.length,1);
    const fragments=[card.marks[0],map.marks[0]];
    assert(Math.abs(fragments.reduce((s,m)=>s+m.ink,afterSeam)-1)<1e-8);
    assert(fragments.every(m=>m.area<1 && Math.abs(m.ink/m.area-.15)<1e-8));
    assert(afterSeam>=.85-1e-8 && afterSeam<1,'Two surfaces share a single load');
    assert(Math.abs(map.angle+map.marks[0].angle-heading)<.0001);
    assert(Math.abs(card.angle+card.marks[0].angle-heading)<.0001);
    assert(map.marks[0].mask?.spans.length);
    await page.keyboard.press('Control+z');
    for(const id of ['map','card'])assert.equal((await pose(id)).marks.length,0);
    assert.equal((await pose('stamp')).ink,1);
    await click(451,576);
    await click(1000,724);
    assert.equal((await pose('leaf')).marks.length,1);
    await click(1220,586);await frames();
    const lying=await pose('stamp');
    assert(lying.lying && !lying.turn && lying.angle===0);
    assert.equal(lying.heading,heading);
    assert(Math.abs(lying.ink+(await pose('leaf')).marks[0].ink-afterSeam)<1e-8);
    assert.deepEqual(await pose('tray'),tray);
    await mouse.wheel(0,120);await frames();
    await page.locator('[data-id=stamp]').press(']');
    assert.deepEqual(await pose('stamp'),lying);
    await drag(786,466,963,265);
    await page.reload();await ready();
    assert.deepEqual(await pose('stamp'),lying);
    assert.deepEqual((await pose('map')).marks,map.marks);
    // Draw the detached lower mark by itself. Nothing should emerge on the
    // right where the card covered the rim at the moment of contact.
    assert(await page.evaluate(()=>{
      const H=Hall,s=H.entities.get('map'),mark=s.marks[0];
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=240;
      const c=canvas.getContext('2d');
      H.seal(c,{...mark,x:120,y:120,size:2,angle:s.angle+mark.angle});
      const inkAt=x=>c.getImageData(x,115,18,10).data.some((v,i)=>i%4===3 && v>0);
      return inkAt(10) && !inkAt(212);
    }));
    await click(1220,586);await mouse.move(1290,644);
    await mouse.wheel(0,100);
    await page.waitForFunction(()=>Hall.entities.get('stamp').tools[0].angle()>.16);
    await click(1290,644);
    const seated=await pose('stamp');
    assert(!seated.lying && seated.turn && seated.angle>.16);
    assert.equal(seated.x,tray.x);assert.equal(seated.y,tray.y);
    const returned=await pose('tray'),mark=returned.marks[0];
    assert(mark.kind==='metal' && mark.x===65 && mark.y===65 && mark.angle===seated.angle);
    assert(Math.abs(mark.ink-lying.ink*.055)<1e-8 && Math.abs(seated.ink+mark.ink-lying.ink)<1e-8);
    assert(!await page.evaluate(()=>!!Hall.entities.get('tray').stamp),'The tray cannot be stamped like a lid');
    await page.keyboard.press('Control+z');
    assert.deepEqual(await pose('tray'),tray);
    assert.equal((await pose('stamp')).ink,lying.ink);
    await click(1220,586);await click(1290,644);
    assert.deepEqual(await pose('tray'),returned);
    await page.reload();await ready();
    assert.deepEqual(await pose('stamp'),seated);
    assert.deepEqual(await pose('tray'),returned);
    await reset();
    await drag(1290,644,1180,603);
    assert((await pose('stamp')).lying);
    await drag(1180,603,1290,644);
    assert(!(await pose('stamp')).lying);
    assert.equal((await pose('tray')).marks.length,1);
    await drag(1343,644,1373,635);
    for(const id of ['tray','stamp'])assert.equal((await pose(id)).x,1320);
    assert.equal((await pose('tray')).marks.length,1);
    const object=id=>page.locator('#objects [data-id="'+id+'"]');
    const shelf=page.locator('#inventory-toggle'),close=page.locator('#shelf-close');
    const stored=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).items
      .filter(i=>i.stored && ['stamp','tray'].includes(i.id)).map(i=>i.id).sort(),key);
    const together=async()=>{
      assert.deepEqual(await stored(),['stamp','tray']);
      assert.equal(await page.locator('[data-take=stamp], [data-take=tray]').count(),1);
      assert.equal(await page.locator('[data-take=tray] canvas').count(),1);
      assert(await page.evaluate(()=>Hall.entities.get('stamp').support===Hall.entities.get('tray')));
    };
    // Pick up the rim. Neither transfer creates another metal imprint.
    const bowl=await pose('tray'),die=await pose('stamp');
    const dock=await shelf.boundingBox();
    await drag(1373,635,dock.x+dock.width/2,dock.y+dock.height/2);
    assert(await object('stamp').isHidden() && await object('tray').isHidden());
    await shelf.click();await together();
    await page.locator('#shelf-undo').click();
    assert.deepEqual(await stored(),[]);
    await page.locator('#table-tab').click();await page.locator('[data-store=tray]').click();
    await page.reload();await ready();await shelf.click();await together();
    await page.locator('[data-take=tray]').click();await close.click();
    assert.deepEqual(await stored(),[]);
    assert.deepEqual(await pose('tray'),bowl);
    assert.deepEqual(await pose('stamp'),die);
    await click(1320,635);await click(1180,603);
    assert.equal((await pose('tray')).x,1320);
    assert.equal((await pose('stamp')).x,1180);
    // The drawer pairs the two in either order, even when they started apart.
    for(const [first,second] of [['tray','stamp'],['stamp','tray']]){
      await object(first).press('s');await shelf.click();
      assert.deepEqual(await stored(),[first]);
      assert(await page.locator('[data-take='+first+']').isVisible());
      assert(await object(second).isVisible());
      await close.click();await object(second).press('s');await shelf.click();await together();
      await page.locator('#shelf-undo').click();
      assert.deepEqual(await stored(),[first]);
      assert(await page.locator('[data-take='+first+']').isVisible());
      await close.click();await object(second).press('s');await shelf.click();await together();
      const icon=await page.locator('[data-take=tray]').boundingBox();
      await drag(icon.x+icon.width/2,icon.y+icon.height/2,1320,635);
      await close.click();
      assert.deepEqual(await stored(),[]);
      assert.deepEqual(await pose('tray'),bowl);
      assert.deepEqual(await pose('stamp'),die);
      await click(1320,635);await click(1180,603);
    }
    await page.evaluate(key=>localStorage.setItem(key,JSON.stringify({
      items:[{id:'stamp',dx:0,dy:0,turn:.2,marks:[],state:{ink:.32}}]
    })),key);
    await page.reload();await ready();
    assert.equal((await pose('stamp')).ink,.32);
    await click(1290,644);
    assert(await page.evaluate(()=>Hall.entities.get('stamp').lifted),'A legacy stamp stays above the new tray');
    assert.deepEqual(errors,[]);
    console.log('Hall press OK: one projected rotation, two visible surfaces, frozen masks, leaf, lying, reseating, movable tray and older saves.');
  }finally{await browser.close();}
})();
