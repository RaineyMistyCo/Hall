const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
const near=(a,b)=>assert(Math.abs(a-b)<1e-6,a+' != '+b);
(async()=>{
  const browser=await chromium.launch({channel:'msedge'});
  try{
    const page=await browser.newPage({viewport:{width:1672,height:941},reducedMotion:'reduce'});
    page.setDefaultTimeout(5000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const ready=()=>page.waitForSelector('body.ready');
    const mouse=page.mouse;
    const click=(...p)=>mouse.click(...p);
    const drag=async(from,to,release=true)=>{
      await mouse.move(...from);await mouse.down();await mouse.move(...to,{steps:6});
      if(!release)await page.keyboard.press('Escape');
      await mouse.up();
    };
    const read=()=>page.evaluate(()=>{
      const item=id=>Hall.entities.get(id);
      const pad=item('pad'),note=item('note');
      const source=pad.state.pages[pad.state.open?'inside':'outside'][0];
      return {source,angle:source.angle+pad.angle,beads:Hall.oilDrops(source),
        remaining:item('stamp').state.ink,marks:note.marks,reversed:note.state.reverse,
        card:item('card').marks};
    });
    const undo=()=>page.keyboard.press('Control+z');
    const note=[1214,795],lid=[1535,670],offset=[1521,662];
    await page.goto(path.resolve('index.html'));await ready();
    await click(1290,644);await mouse.move(...lid);await mouse.wheel(0,130);
    await page.waitForFunction(()=>Hall.entities.get('stamp').angle>.05);
    await click(...lid);await page.locator('#put-down').click();
    const full=await read();
    near(full.remaining+full.source.ink,1);
    await drag(note,offset,false);
    assert.deepEqual(await read(),full,'Pointer cancellation must not blot');
    await drag(note,offset);
    const wet=await read(),back=wet.marks[0];
    assert(!wet.reversed && back.back && back.mirrored && back.kind==='metal');
    near(wet.remaining,full.remaining);
    near(back.ink,full.source.ink*.55);
    near(back.ink+wet.source.ink,full.source.ink);
    assert.equal(back.drops.length,full.beads.length);
    // Undo the horizontal flip, then verify every physical bead in desk space.
    assert(await page.evaluate(()=>{
      const sheet=Hall.entities.get('note'),pad=Hall.entities.get('pad');
      const source=pad.state.pages.inside[0],back=sheet.marks[0];
      function position(item,m,[u,v]){
        const x=m.mirrored?-u:u;
        const px=m.x+m.size*(x*Math.cos(m.angle)-v*Math.sin(m.angle));
        const py=m.y+m.size*(x*Math.sin(m.angle)+v*Math.cos(m.angle));
        return Hall.globalPoint(item,{x:m.back?item.w-px:px,y:py});
      }
      return back.drops.every((drop,i)=>{
        const a=position(sheet,back,drop),b=position(pad,source,source.drops[i]);
        return Math.hypot(a.x-b.x,a.y-b.y)<.001;
      });
    }));
    await undo();assert.deepEqual(await read(),full);
    await drag(note,offset);await drag(offset,note);
    await click(...note);await page.reload();await ready();
    const restored=await read();
    assert(restored.reversed);
    assert.deepEqual(restored.marks,wet.marks);
    assert.deepEqual(restored.source,wet.source);
    // Put the lined side up: only the hidden front receives the new partial print.
    const half=[1455,687];
    await drag(note,half);
    const partial=await read(),second=partial.marks[1];
    assert(!second.back && second.mirrored);
    assert(second.drops.length>0 && second.drops.length<back.drops.length);
    near(partial.source.ink+second.ink,wet.source.ink);
    assert.equal(partial.beads.filter((d,i)=>d[3]<wet.beads[i][3]).length,second.drops.length);
    await drag(half,note);
    // The card can receive ink on its underside and blocks the next sheet.
    await drag([788,466],lid);
    const covered=await read();
    assert(covered.card[0].back && covered.card[0].mirrored);
    near(covered.card[0].ink+covered.source.ink,partial.source.ink);
    await drag([1178,814],[1499,689]);
    assert.deepEqual((await read()).marks,covered.marks);
    assert.deepEqual((await read()).source,covered.source);
    // A transfer is only visible when the receiving face is turned up.
    await drag([1310,540],[563,336]);
    const visibleInk=()=>page.evaluate(()=>{
      const i=Hall.entities.get('card'),mark=i.marks[0];
      const c=document.createElement('canvas').getContext('2d');
      c.canvas.width=c.canvas.height=128;
      c.translate(64-mark.x,64-mark.y);
      Hall.drawMarks(c,i.surface,i.path,i.angle);
      return c.getImageData(0,0,128,128).data.some(v=>v>0);
    });
    assert(!await visibleInk());
    await click(730,402);
    assert(await visibleInk());
    await page.reload();await ready();
    assert(await visibleInk());
    await click(730,402);
    assert(!await visibleInk());
    assert.deepEqual((await read()).card,covered.card);
    // Repeat on the exterior after closing the box.
    await page.locator('#drawer').click();await page.locator('#reset').click();
    const outside=[1481,815];
    await click(...lid);await click(1290,644);await click(...outside);
    await page.locator('#put-down').click();
    await drag(note,outside);
    const exterior=await read();
    assert(exterior.marks[0].back && exterior.marks[0].mirrored);
    near(exterior.source.ink+exterior.marks[0].ink,.22);
    assert.deepEqual(errors,[]);
    console.log('Hall blot OK: conservation, mirrored beads, both faces, partial cover, occlusion, undo and reload.');
  }finally{await browser.close();}
})();
