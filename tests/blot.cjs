const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
const near=(a,b)=>assert(Math.abs(a-b)<1e-6,a+' != '+b);
(async()=>{
  const browser=await chromium.launch({channel:'msedge'});
  try{
    const page=await browser.newPage({viewport:{width:1672,height:941},reducedMotion:'reduce'});
    const fx=require('./fixtures.cjs');
    page.setDefaultTimeout(5000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const ready=()=>page.waitForSelector('body.ready');
    const mouse=page.mouse;
    const click=(...p)=>mouse.click(...p);
    const drag=async(from,to,release=true)=>{
      await mouse.move(...from);await mouse.down();await mouse.move(...to,{steps:6});
      if(!release)await fx.cancelDrag(page);
      await mouse.up();
    };
    const read=()=>page.evaluate(()=>{
      const item=id=>Hall.entities.get(id);
      const pad=item('pad'),note=item('note');
      const source=pad.state.pages[pad.state.open?'inside':'outside'][0];
      return {source,beads:source?Hall.oilDrops(source):[],tray:item('tray').marks,
        remaining:item('stamp').state.ink,marks:note.marks,reversed:note.state.reverse,
        card:item('card').marks};
    });
    const {fixture,start,layout}=require('./fixtures.cjs');
    const note=[1214,795],lid=[1535,670],offset=[1521,662];
    await fx.setup(page);
    await page.goto(path.resolve('index.html'));await ready();
    await click(1290,644);await mouse.move(...lid);await mouse.wheel(0,130);
    await page.waitForFunction(()=>Hall.entities.get('stamp').angle>.05);
    await click(...lid);await fx.putDown(page);
    const full=await read();
    near(full.remaining+full.source.ink+full.tray[0].ink,1);
    near(full.tray[0].ink,.89*.055);
    await drag(note,offset,false);
    assert.deepEqual(await read(),full,'Pointer cancellation must not blot');
    await drag(note,offset);
    const wet=await read(),back=wet.marks[0];
    assert(!wet.reversed && back.back && back.mirrored && back.type==='blot');
    // The hidden face keeps the same bead pattern at every light angle.
    assert(await page.evaluate(()=>{
      const note=Hall.entities.get('note'),m=note.marks[0];
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=256;
      const c=canvas.getContext('2d',{willReadFrequently:true});
      function pixels(angle){
        c.clearRect(0,0,256,256);
        c.save();c.translate(128-m.x,128-m.y);
        Hall.drawMarks(c,note,null,angle,true);
        c.restore();
        return c.getImageData(0,0,256,256).data;
      }
      const a=pixels(0),b=pixels(1.4);
      return a.some(v=>v>0) && a.every((v,i)=>v===b[i]);
    }),'Absorbed ink must stay matte when the paper turns');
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
    await layout(page);
    assert.deepEqual(await read(),wet,'Tidying does not transfer ink again or erase a blot');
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
    // The rim keeps the large card away from the wet floor. It still blocks the note.
    const uncovered=await fixture(page);
    await drag([788,466],lid);
    const covered=await read();
    assert.deepEqual(covered.card,[]);
    assert.deepEqual(covered.source,partial.source);
    await drag([1178,814],[1499,689]);
    assert.deepEqual((await read()).marks,covered.marks);
    assert.deepEqual((await read()).source,covered.source);
    await uncovered();
    // A ticket fits in the open lid. Repeated contact takes the last trace,
    // and the former film can no longer be picked up or restored by reload.
    await drag([253,46],[1545,644]); // Grab the strip peeking out above the passport.
    assert(await page.evaluate(()=>Hall.entities.get('ticket').marks[0]?.mirrored));
    await uncovered();
    for(let i=0;i<3;i++){await drag(note,lid);await drag(lid,note);}
    const clean=await read();
    assert(!clean.source);
    near(clean.marks.reduce((s,m)=>s+m.ink,0),full.source.ink);
    await drag(note,lid);
    assert.deepEqual((await read()).marks,clean.marks);
    await page.reload();await ready();
    assert(!(await read()).source);
    // The outside of the closed lid has no rim. Even the card can pick up oil.
    await start(page);
    const outside=[1481,815];
    await click(...lid);await click(1290,644);await click(...outside);
    await fx.putDown(page);
    await drag([788,466],outside);
    const exterior=await read();
    assert(exterior.card[0].back && exterior.card[0].mirrored);
    near(exterior.source.ink+exterior.card[0].ink,.11);
    // A transfer is only visible when the receiving face is turned up.
    await drag([1260,706],[563,357]);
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
    assert.deepEqual((await read()).card,exterior.card);
    // Uncover the tray. The ordinary note bridges its rim.
    await start(page);
    const tray=[1290,644];
    await click(...tray);await click(...tray);
    await click(...tray);await click(1180,590);
    const beforeTray=await fixture(page);
    await drag(note,tray);
    const basin=()=>page.evaluate(()=>({
      marks:Hall.entities.get('tray').marks,prints:Hall.entities.get('note').marks
    }));
    const untouched=await basin();
    assert.equal(untouched.marks.length,1);
    assert.equal(untouched.prints.length,0);
    await beforeTray();
    // Substitute a smaller sheet in this test only. It can reach the floor.
    await page.route('**/entities/note/note.js*',route=>route.fulfill({contentType:'application/javascript',
      body:"Hall.shapes.piece('note','slip',100,100,Hall.shapes.deckle(100,100),c=>c.fillRect(0,0,100,100),{properties:Hall.sheet});"}));
    await page.reload();await ready();
    await drag(note,tray);
    const picked=await basin();
    assert(picked.prints[0].mirrored && picked.prints[0].back && picked.prints[0].type==='blot');
    near(picked.prints[0].ink+picked.marks[0].ink,untouched.marks[0].ink);
    await drag(tray,note);
    for(let i=0;i<2;i++){await drag(note,tray);await drag(tray,note);}
    const empty=await basin();
    assert.equal(empty.marks.length,0);
    near(empty.prints.reduce((sum,m)=>sum+m.ink,0),untouched.marks[0].ink);
    assert.deepEqual(errors,[]);
    console.log('Hall blot OK: conservation, mirrored beads, both faces, partial cover, occlusion, layout and reload.');
  }finally{await browser.close();}
})();
