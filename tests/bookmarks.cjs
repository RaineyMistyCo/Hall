// Exercise real drops, partial turns, both stem axes and the two page stacks.
const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
const near=(a,b)=>assert(Math.abs(a-b)<.02,a+' != '+b);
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
    const figure=page.locator('dialog.sketch figure');
    const settle=()=>page.locator('.sketch-hard,.sketch-leaf').waitFor({state:'detached'});
    const open=async(byClick=false)=>{
      if(byClick)await page.mouse.click(...await xy('book'));
      else await fx.use(page,'book');
      await figure.waitFor();
      await page.locator('dialog').evaluate(el=>Promise.all(el.getAnimations({subtree:true}).map(a=>a.finished)));
    };
    const turn=async direction=>{await fx.turnPage(page,direction);await settle();};
    const close=async()=>{
      await page.keyboard.press('Escape');
      await page.waitForFunction(()=>!Hall.entities.get('book').lifted);await frame();
    };
    const xy=(id,x,y)=>page.evaluate(([id,x,y])=>{
      const i=Hall.entities.get(id),p=x===undefined?i:Hall.globalPoint(i,{x,y});
      const s=Hall.composition(innerWidth,innerHeight).scale;
      return [s*p.x,s*p.y];
    },[id,x,y]);
    const drag=async(a,b)=>{
      await page.mouse.move(...a);await page.mouse.down();
      await page.mouse.move(...b,{steps:5});await page.mouse.up();
    };
    const state=id=>page.evaluate(id=>{
      const i=Hall.entities.get(id),b=Hall.entities.get('book'),p=i.state.bookmark;
      const local=q=>Hall.localPoint(b,Hall.globalPoint(i,q));
      const result={...i.state,under:!!i.under};
      if(!p)return result;
      const axis=i.properties.reversible.mirrorAxis;
      const tip=local(axis),end=local({x:axis.x+axis.dx,y:axis.y+axis.dy});
      const xs=i.insert.edge(i.state.reverse).map(q=>local(q).x);
      return {...result,tip,end,left:Math.min(...xs),right:Math.max(...xs)};
    },id);
    const mirror=(a,b,dir)=>{
      assert.equal(b.reverse,!a.reverse);
      near(b.tip.y,a.tip.y);near(b.end.y,a.end.y);
      near(b.end.x-b.tip.x,a.tip.x-a.end.x);
      near(dir<0?b.left:b.right,458-dir*3);
      near(b.right-b.left,a.right-a.left);
    };
    const tip=()=>page.evaluate(()=>{
      const i=Hall.entities.get('maple'),book=Hall.entities.get('book');
      for(let y=12;y<90;y+=3)for(let x=35;x<160;x+=3){
        const p=Hall.globalPoint(i,{x,y});
        if(!Hall.covers(i,p) || Hall.localPoint(book,p).y>-12)continue;
        if([[4,0],[-4,0],[0,4],[0,-4]].every(([dx,dy])=>Hall.covers(i,{x:p.x+dx,y:p.y+dy})))return [p.x,p.y];
      }
      throw Error('No exposed tip');
    });
    await fx.setup(page);
    await page.goto(path.resolve('index.html'));await ready();
    const reset=async()=>{await page.evaluate(()=>localStorage.clear());await page.reload();await ready();};
    const lifted=id=>page.evaluate(id=>!!Hall.entities.get(id).lifted,id);
    // Removing a note leaves the maple on the page without a new leaf drop.
    const spot=await xy('book',250,210);
    await drag(await xy('note'),spot);await drag(await xy('maple'),spot);
    await open();assert(!await lifted('maple'));await close();
    await fx.store(page,'note');
    await open(true);
    assert(await lifted('maple'));
    const {fixture,layout}=require('./fixtures.cjs');
    const original=(await state('maple')).bookmark;
    await close();await layout(page,'save-layout');await open();
    const reader=await figure.boundingBox();
    // Outside the reader, but over the book's original footprint.
    await drag([reader.x+250*reader.width/916,reader.y+210*reader.height/610],[1530,320]);
    assert(!(await state('maple')).bookmark);
    const dropped=await xy('maple');
    await close();
    assert(!(await state('maple')).bookmark);
    const [mx,my]=await xy('maple');near(mx,dropped[0]);near(my,dropped[1]);
    assert(await page.evaluate(()=>{
      const ids=JSON.parse(localStorage.getItem('rm.hall.desk.1')).items.map(i=>i.id);
      return ids.indexOf('maple')<ids.indexOf('book');
    }),'The extracted leaf stays on the table under the returning book');
    await open();assert(!await lifted('maple'));
    await close();await layout(page);await frame();
    assert.deepEqual((await state('maple')).bookmark,original,'A saved layout restores the insert to its book and page');
    await reset();
    // Start with an empty spread. The grip, face and ink survive both directions.
    await drag(await xy('maple'),[130,442]);
    await drag(await xy('leaf',112,55),[1574,635]);
    await drag([1568,300],[876,386]);
    await fx.use(page,'maple');await frame();
    await fx.use(page,'stamp');await page.mouse.click(...await xy('maple',96,97));
    await fx.putDown(page);
    const loose=await state('maple'),grip=await xy('maple',110,93);
    assert(loose.reverse && loose.marks.length===1);
    await open();await turn('Right');
    const boxIn=await figure.boundingBox();
    const onto=(x,y)=>[boxIn.x+boxIn.width*x/916,boxIn.y+boxIn.height*y/610];
    const dropAt=onto(265,230);
    await page.mouse.move(...grip);await page.mouse.down();await page.mouse.move(...dropAt,{steps:5});await frame();
    assert(await page.locator('.sketch-carried').isVisible());
    assert(await lifted('maple'));assert(!(await state('maple')).bookmark);
    await page.mouse.up();await frame();
    const added=await state('maple');
    assert.equal(added.bookmark.page,1);assert.equal(added.reverse,loose.reverse);
    assert.deepEqual(added.marks,loose.marks);near(added.bookmark.angle,25*Math.PI/180);
    const heldPoint=await page.evaluate(()=>Hall.localPoint(Hall.entities.get('book'),
      Hall.globalPoint(Hall.entities.get('maple'),{x:110,y:93})));
    near(heldPoint.x,265);near(heldPoint.y,230);
    await drag([1574,635],onto(675,246));await frame();
    const companion=await state('leaf');
    assert.equal(companion.bookmark.page,1);
    await drag(dropAt,[136,493]);await frame();
    assert(!(await state('maple')).bookmark);
    const [gx,gy]=await xy('maple',110,93);near(gx,136);near(gy,493);
    await drag([gx,gy],dropAt);await frame();
    assert.deepEqual(await state('leaf'),companion);
    assert.equal((await state('maple')).bookmark.page,1);
    assert(await figure.isVisible());
    await turn('Right');assert((await state('maple')).under && (await state('leaf')).under);
    await turn('Left');await close();
    await page.reload();await ready();
    assert.equal((await state('maple')).bookmark.page,1);
    assert.equal((await state('leaf')).bookmark.page,1);
    await reset();
    await drag([1568,300],[567,395]);
    await open();assert(!await lifted('maple'),'The book is above the maple');await close();
    await reset();
    await drag([888,786],[1030,789]);await drag([1030,789],[1515,352]);
    await drag(await xy('maple'),[130,442]);await drag(await xy('note'),[130,442]);
    await open();assert(!await lifted('leaf'),'The ginkgo still belongs to the clip');
    const canGrab=async (x,y)=>{
      await page.mouse.move(x,y);await frame();
      return figure.evaluate(el=>getComputedStyle(el).cursor==='grab');
    };
    assert(!await canGrab(130,442),'Cannot grab through a note');
    assert(!await canGrab(1485,290),'Cannot borrow a clipped leaf');
    await close();await fx.store(page,'note');await open();assert(await canGrab(130,442));
    await page.mouse.down();await page.mouse.move(633,476,{steps:6});await frame();
    assert(await lifted('maple'));await page.keyboard.press('Escape');await page.mouse.up();
    await page.waitForFunction(()=>!Hall.entities.get('book').lifted);await frame();
    assert(!await lifted('maple'));assert(!(await state('maple')).bookmark);
    assert.deepEqual(await xy('maple'),[130,442]);
    await fx.use(page,'clip');
    await drag([1310,290],[1110,390]);
    assert.equal((await state('leaf')).bookmark.page,0);
    assert.deepEqual(await xy('leaf'),[1285,452]);
    assert.deepEqual(await xy('clip'),[1515,352]);
    await reset();
    await drag([1568,300],[876,386]);
    await open();await turn('Right');await close();
    await fx.use(page,'stamp');
    await page.mouse.click(...await xy('maple',96,97));await fx.putDown(page);
    await drag(await xy('maple'),await xy('book',162,53));
    await drag(await xy('leaf',112,55),await xy('book',699,315));
    const initialSpread=await fixture(page);
    const left=await state('maple'),right=await state('leaf');
    assert.equal(left.bookmark.page,1);assert.equal(right.bookmark.page,1);
    assert.deepEqual(left.marks.map(m=>m.back),[false]);
    await open();
    const b=await figure.boundingBox(),y=b.y+b.height*.36;
    const pull=t=>page.mouse.move(b.x+(48+830*t)*b.width/916,y,{steps:4});
    const rewind=async()=>{
      await close();await initialSpread();await frame();
      assert.deepEqual((await state('maple')).bookmark,left.bookmark);
      await open();
    };
    // Pick up the stamped blade off-centre and keep that grip across the gutter.
    const at=(x,y)=>[b.x+x*b.width/916,b.y+y*b.height/610];
    const start=at(155,47),end=at(653,160);
    await page.mouse.click(...start);await frame();
    assert.deepEqual(await state('maple'),left);
    await page.mouse.move(...start);await page.mouse.down();
    await page.mouse.move(...end,{steps:5});await frame();
    assert(await page.locator('.sketch-carried').isVisible());
    assert.equal(await page.locator('.sketch-leaf,.sketch-hard').count(),0);
    await page.mouse.up();await frame();
    const movedSpread=await fixture(page);
    const moved=await state('maple');
    near(moved.bookmark.x,left.bookmark.x+498);near(moved.bookmark.y,left.bookmark.y+113);
    assert(!moved.reverse && !moved.under);assert.equal(moved.bookmark.page,1);
    assert.deepEqual(moved.marks,left.marks);assert.deepEqual(await state('leaf'),right);
    await drag(end,[124,444]);await frame();
    assert(await figure.isVisible());
    const free=await state('maple');
    assert(!free.bookmark && !free.under);assert.deepEqual(free.marks,left.marks);
    assert(await page.evaluate(()=>{
      const item=Hall.entities.get('maple');
      return !item.lifted && !item.support && Hall.covers(item,{x:124,y:444});
    }));
    await close();await movedSpread();await frame();
    assert.deepEqual((await state('maple')).bookmark,moved.bookmark);
    await initialSpread();await frame();await open();
    await pull(0);await page.mouse.down();await pull(.02);await pull(0);
    await page.mouse.up();await settle();
    assert.deepEqual(await state('maple'),left,'The curl has not reached the maple yet');
    await pull(0);await page.mouse.down();await pull(.65);await frame();
    assert.deepEqual(await state('maple'),left,'No writes while holding the paper');
    await pull(.2);await page.mouse.up();await settle();
    const landed=await state('maple');
    assert.equal((await state('book')).page,1);
    assert(!landed.under);mirror(left,landed,-1);
    assert.deepEqual(landed.marks,left.marks);
    assert.deepEqual(await state('leaf'),right,'Reversing the curl must not lift the opposite page');
    await rewind();
    // A slow sweep moves the same stamped leaf across the binding face up.
    await pull(0);await page.mouse.down();
    for(let i=1;i<=8;i++){
      await page.waitForTimeout(145);
      await page.mouse.move(b.x+(48+830*i/8)*b.width/916,y);
    }
    await pull(0);await page.mouse.up();await settle();
    const slid=await state('maple');
    assert(!slid.reverse && !slid.under);
    near(slid.left,461);near(slid.bookmark.angle,left.bookmark.angle);
    assert.deepEqual(slid.marks,left.marks);
    await rewind();
    await pull(0);await page.mouse.down();await pull(.73);await page.mouse.up();await settle();
    const tuckedSpread=await fixture(page);
    const tucked=await state('maple');
    assert(tucked.under);mirror(left,tucked,-1);
    assert.deepEqual(tucked.marks,left.marks);
    assert.deepEqual((await state('leaf')).bookmark,right.bookmark,'Stationary page must stay still');
    const exposed=await page.evaluate(([x,y])=>Hall.localPoint(Hall.entities.get('book'),{x,y}),await tip());
    await drag(at(exposed.x,exposed.y),[1515,514]);await frame();
    assert(await figure.isVisible());assert.equal((await state('book')).page,0);
    assert(!(await state('maple')).bookmark && (await state('maple')).reverse);
    await close();await tuckedSpread();await frame();await open();
    assert.deepEqual((await state('maple')).bookmark,tucked.bookmark);
    await close();await initialSpread();await frame();
    const reloadedSpread=await state('maple');
    assert.deepEqual(reloadedSpread.bookmark,left.bookmark);assert(!reloadedSpread.reverse && !reloadedSpread.under);
    await page.emulateMedia({reducedMotion:'reduce'});
    await open();await turn('Left');await turn('Left');await close();
    assert.equal((await state('book')).cover,'front');
    await drag(await xy('book'),[761,438]);
    await fx.rotate(page,'book');
    await page.reload();await ready();await frame();
    assert.deepEqual((await state('maple')).bookmark,tucked.bookmark);
    await page.mouse.click(...await tip());await figure.waitFor();
    assert.equal((await state('book')).page,1);
    assert(!(await state('maple')).under);
    await turn('Right');
    const turned=await state('leaf');
    mirror(right,turned,1);
    await turn('Left');
    assert.equal((await state('leaf')).reverse,true,'Revealing the gap must not flip it again');
    await turn('Right');await turn('Right');await close();
    assert.equal((await state('book')).cover,'back');
    await open();await turn('Left');
    assert.equal((await state('book')).page,1,'Open the back directly at the marked spread');
    await turn('Right');assert.equal((await state('book')).page,2);
    await turn('Right');await close();
    await fx.store(page,'book');
    await page.reload();await ready();
    await page.locator('#inventory-toggle').click();
    assert.equal(await page.locator('[data-group=leaves],[data-take=maple],[data-take=leaf]').count(),0);
    await page.locator('[data-take=book]').click();await page.locator('#shelf-close').click();
    assert.equal((await state('book')).cover,'front');
    await drag(await tip(),[246,424]);
    assert(!(await state('maple')).bookmark);
    assert((await state('leaf')).under);
    await page.setViewportSize({width:390,height:844});await frame();
    await open();await turn('Right');await close();
    const returned=await state('leaf');
    assert(!returned.under && returned.bookmark.page===1);
    await page.touchscreen.tap(...await xy('leaf',116,61));
    assert.notEqual((await state('leaf')).reverse,returned.reverse);
    await open();
    const finger=await figure.evaluate(el=>{
      const i=Hall.entities.get('leaf'),p=Hall.globalPoint(i,{x:116,y:61});
      const q=Hall.localPoint(Hall.entities.get('book'),p),r=el.getBoundingClientRect();
      return {x:r.left+q.x*r.width/916,y:r.top+q.y*r.height/610};
    });
    const session=await page.context().newCDPSession(page);
    const touch=(type,point)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]});
    await touch('touchStart',finger);await touch('touchMove',{x:265,y:174});await frame();
    assert(await page.locator('.sketch-carried').isVisible());
    await touch('touchCancel');await frame();
    assert.deepEqual((await state('leaf')).bookmark,returned.bookmark);
    assert.equal(await page.locator('.sketch-carried').count(),0);
    await touch('touchStart',finger);await touch('touchMove',{x:265,y:174});await touch('touchEnd');
    await frame();assert(await figure.isVisible());
    assert(!(await state('leaf')).bookmark);
    const [fingerX,fy]=await xy('leaf',116,61);
    near(fingerX,265);near(fy,174);
    const looseFinger={x:fingerX,y:fy};
    await touch('touchStart',looseFinger);await touch('touchMove',finger);await frame();
    assert(await page.locator('.sketch-carried').isVisible());
    await touch('touchCancel');await frame();
    assert(!await lifted('leaf'));assert(!(await state('leaf')).bookmark);
    assert.deepEqual(await xy('leaf',116,61),[fingerX,fy]);
    await touch('touchStart',looseFinger);await touch('touchMove',finger);await touch('touchEnd');await frame();
    assert.equal((await state('leaf')).bookmark.page,1);
    assert(await figure.isVisible());
    // The very first tap outside after a touch drag should return the book.
    await page.touchscreen.tap(64,695);
    await page.waitForFunction(()=>!Hall.entities.get('book').lifted);await frame();

    // One insert crosses the gutter, the second marks a different gap.
    await page.setViewportSize({width:1672,height:941});
    await page.evaluate(()=>localStorage.clear());await page.reload();await ready();
    await drag([1568,300],[876,386]);
    await drag(await xy('maple'),await xy('book',440,53));
    await open();await turn('Right');await close();
    const across=await state('maple');
    assert(!across.reverse && across.under);near(across.right,455);
    await drag(await xy('leaf',112,55),await xy('book',699,315));
    await open();await turn('Right');await turn('Right');
    assert.equal((await state('book')).cover,'back');
    await turn('Left');
    assert.equal((await state('book')).page,1,'From the back, encounter the later of the two gaps first');
    assert((await state('maple')).under && !(await state('leaf')).under);
    await turn('Right');await turn('Right');
    const [tx,ty]=await tip();
    const local=await page.evaluate(([x,y])=>Hall.localPoint(Hall.entities.get('book'),{x,y}),[tx,ty]);
    const box=await figure.boundingBox();
    await page.mouse.click(box.x+(229+local.x)*box.width/916,box.y+local.y*box.height/610);
    assert.equal((await state('book')).page,0);
    assert.equal((await state('book')).cover,null);
    assert(!(await state('maple')).under && (await state('leaf')).under);
    await turn('Right');await close();
    assert((await state('maple')).under && !(await state('leaf')).under);

    // Both leaves on the right page. A short curl reaches only the outer one.
    await page.evaluate(()=>localStorage.clear());await page.reload();await ready();
    await drag([1568,300],[876,386]);
    await drag(await xy('maple'),await xy('book',770,146));
    await drag(await xy('leaf',112,55),await xy('book',565,380));
    const outer=await state('maple'),inner=await state('leaf');
    assert.equal(outer.bookmark.page,0);assert.equal(inner.bookmark.page,0);
    await open();
    const box2=await figure.boundingBox();
    const fold=t=>page.mouse.move(box2.x+(868-830*t)*box2.width/916,box2.y+280*box2.height/610);
    // At 36% the free edge and the start of the curl have already passed
    // the ginkgo, but the visible crease is still outside its silhouette.
    await fold(0);await page.mouse.down();await fold(.36);await fold(0);
    await page.mouse.up();await settle();
    const pushed=await state('maple');
    assert(pushed.left<outer.left && pushed.left>458 && !pushed.reverse);
    const seam=await page.evaluate(()=>{
      const {distance,edge}=Hall.bookPaper.fold(.36,0,0);
      return 458+distance+edge;
    });
    assert(inner.right<seam && inner.right>seam-50);
    assert(Math.abs(pushed.right-seam)<3,'Only the crease pushes the maple');
    assert.deepEqual(await state('leaf'),inner);
    // Finish a real turn, then expose the same gap again without another flip.
    await turn('Right');await turn('Left');
    const resting=await state('leaf');
    assert(resting.reverse && !resting.under);near(resting.right,455);
    await close();await page.reload();await ready();
    assert.deepEqual((await state('leaf')).bookmark,resting.bookmark);

    // Use same-origin artwork to inspect the actual curl canvas before release.
    await page.route('http://hall.test/**',route=>{
      const file=new URL(route.request().url()).pathname.slice(1);
      return file==='favicon.ico'?route.fulfill({status:204}):route.fulfill({path:path.resolve(file)});
    });
    await fx.setup(page);
    await page.goto('http://hall.test/index.html');await ready();
    // An insert beneath the top sheet crosses the fore-edge and boards.
    await drag([1568,300],[876,386]);await open();await turn('Right');await close();
    await drag(await xy('maple'),await xy('book',600,58));
    await drag(await xy('leaf',112,55),await xy('book',853,308));
    await open();await turn('Left');
    const rimAlpha=()=>page.locator('.sketch-inserts canvas').evaluate(canvas=>{
      const ctx=canvas.getContext('2d');
      return [[600,5],[600,42],[894,300],[856,300]].map(([x,y])=>{
        const p=ctx.getTransform().transformPoint({x:x-458,y});
        return ctx.getImageData(p.x,p.y,1,1).data[3]>128;
      });
    });
    assert.deepEqual(await rimAlpha(),[true,false,true,false]);
    await close();
    // An older save stacked hidden leaves below the entire cover.
    await page.evaluate(()=>{
      const key='rm.hall.desk.1',data=JSON.parse(localStorage.getItem(key));
      const i=data.items.findIndex(i=>i.id==='book');
      data.items.splice(i+2,0,data.items.splice(i,1)[0]);
      localStorage.setItem(key,JSON.stringify(data));
    });
    await page.reload();await ready();await frame();
    assert(await page.evaluate(()=>{
      const book=Hall.entities.get('book');
      return [['leaf',894,300,856,300],['maple',600,5,600,42]].every(([id,x,y,u,v])=>{
        const item=Hall.entities.get(id);
        return +item.element.parentElement.style.zIndex>+book.element.parentElement.style.zIndex &&
          Hall.contains(item,Hall.globalPoint(book,{x,y})) && !Hall.contains(item,Hall.globalPoint(book,{x:u,y:v}));
      });
    }));
    await page.mouse.click(...await xy('book',894,300));await figure.waitFor();
    assert.equal((await state('book')).page,1);
    await turn('Left');
    const rimBox=await figure.boundingBox();
    await page.mouse.click(rimBox.x+600*rimBox.width/916,rimBox.y+5*rimBox.height/610);
    assert.equal((await state('book')).page,1);
    await close();await reset();
    const redPixels=()=>page.locator('.sketch-leaf').evaluate(canvas=>{
      const ctx=canvas.getContext('2d'),m=ctx.getTransform();
      const a=m.transformPoint({x:35,y:-260}),b=m.transformPoint({x:360,y:-20});
      const {data}=ctx.getImageData(Math.min(a.x,b.x),a.y,Math.abs(b.x-a.x),b.y-a.y);
      let n=0;
      for(let i=0;i<data.length;i+=4)
        if(data[i+3]>200 && data[i]-data[i+1]>100 && data[i]-data[i+2]>100)n++;
      return n;
    });
    for(const side of [1,-1]){
      await drag([1568,300],[876,386]);
      await open();await turn('Right');await close();
      await drag(await xy('maple'),await xy('book',458+195*side,146));
      await open();await turn(side===1?'Left':'Right');
      const rect=await figure.boundingBox();
      const reveal=async t=>{
        await page.mouse.move(rect.x+(458+side*(410-830*t))*rect.width/916,
          rect.y+(280+(side<0?45*t:0))*rect.height/610);
        await frame();
      };
      await reveal(0);await page.mouse.down();await reveal(.12);
      const hidden=await redPixels();
      await reveal(.4);const partial=await redPixels();
      await reveal(1);const full=await redPixels();
      assert(hidden<50 && partial>500 && full>partial*1.5,
        'Expected the maple to emerge progressively: '+[side,hidden,partial,full]);
      assert((await state('maple')).under,'The page has not been released');
      await reveal(.12);assert.equal(await redPixels(),hidden);
      const pixels=canvas=>{
        const {x,y,width,height}=canvas.getBoundingClientRect();
        return [x,y,width,height,canvas.width,canvas.height];
      };
      await reveal(1);
      const held=await page.locator('.sketch-leaf').evaluate(pixels);
      await page.mouse.up();await settle();
      assert(!(await state('maple')).under);
      assert.deepEqual(await page.locator('.sketch-inserts canvas').evaluate(pixels),held,
        'The exposed and resting leaf must have the same pixel grid');
      if(side===1){
        // Two bookmarks, neither on the first spread. Preview the nearest
        // one during the board turn, then cancel before committing the jump.
        await turn('Right');await close();
        await drag(await xy('leaf',112,55),await xy('book',675,324));
        assert.equal((await state('leaf')).bookmark.page,2);
        await open();await turn('Left');await turn('Left');
        assert.equal((await state('book')).page,0,'Ordinary turns cannot stop at a bookmark');
        await turn('Left');
        const cover=await figure.boundingBox();
        const pullCover=x=>page.mouse.move(cover.x+x*cover.width,cover.y+.57*cover.height,{steps:4});
        await pullCover(.69);await page.mouse.down();await pullCover(.14);await frame();
        assert(await page.locator('.sketch-hard .sketch-inserts canvas').evaluate(canvas=>{
          const {data}=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height);
          return data.some((v,i)=>i%4===0 && data[i+3]>200 && v-data[i+1]>100);
        }),'The marked spread is visible under the opening cover before release');
        await pullCover(.68);await page.mouse.up();await settle();
        assert.equal((await state('book')).cover,'front');
        assert((await state('maple')).under && (await state('leaf')).under);
        await page.mouse.click(cover.x+.5*cover.width,cover.y+.5*cover.height);await settle();
        assert.equal((await state('book')).page,1);
        assert(!(await state('maple')).under && (await state('leaf')).under);
      }
      await close();await page.evaluate(()=>localStorage.clear());await page.reload();await ready();
    }
    assert.deepEqual(errors,[]);
    console.log('Bookmarks OK: two-way dragging, paper rim, legacy stacking, pickup, occlusion, unclipping, touch return and cancellation, separate contacts, slide, turnover, stamps, covers, layout, tips, drawer and reload.');
  }finally{await browser.close();}
})();
