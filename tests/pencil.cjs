// Measure the rendered end of the real held sprite, independent of hit testing.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
  const browser=await chromium.launch({channel:'msedge'});
  try{
    const page=await browser.newPage({viewport:{width:1672,height:941},hasTouch:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(5000);
    const mouse=page.mouse;
    const frames=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const pose=()=>page.evaluate(()=>{
      const {x,y,angle}=Hall.entities.get('pencil');
      return {x,y,angle};
    });
    const lines=()=>page.evaluate(()=>Hall.entities.get('card').marks.filter(m=>m.points));
    // Read just the graphite rendered in card space, without the illustration.
    const graphiteAt=(...spots)=>page.evaluate(spots=>{
      const c=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
      c.canvas.width=652;c.canvas.height=384;
      Hall.drawMarks(c,Hall.entities.get('card'));
      return spots.map(([x,y])=>c.getImageData(x-2,y-2,5,5).data
        .reduce((sum,v,i)=>i%4===3?sum+v:sum,0));
    },spots);
    async function checkInk(spots,expected,reason){
      const actual=await graphiteAt(...spots);
      // Clipped paths can round antialiasing by a few alpha units. A gap
      // must still be completely clear, including its paper-grain samples.
      assert(actual.every((n,i)=>Math.abs(n-expected[i])<=expected[i]*.015),
        reason+' '+JSON.stringify({actual,expected}));
    }
    const held=page.locator('.desk-pieces>.tool-held');
    const resting=page.locator('.desk-pieces>div:has([data-entity=pencil])');
    async function checkEnd(x,y,rubber=false){
      await frames();
      const end=await held.evaluate((node,rubber)=>{
        const box=node.getBoundingClientRect(),m=new DOMMatrix(getComputedStyle(node).transform);
        const cx=box.left+box.width/2,cy=box.top+box.height/2;
        const r=parseFloat(node.style.height)*(rubber ? .5 : -.5);
        return {x:cx+m.c*r,y:cy+m.d*r,cx,cy};
      },rubber);
      assert(Math.hypot(x-end.x,y-end.y)<.1,JSON.stringify({x,y,end}));
      assert(end.cx>x && end.cy>y);
      assert.equal(await page.locator('#desk').evaluate(el=>getComputedStyle(el).cursor),'default');
      return end;
    }
    const roll=async pixels=>{await mouse.wheel(0,pixels);await page.waitForTimeout(380);};
    await page.goto(path.resolve('index.html'));await page.waitForSelector('body.ready');
    const original=await pose();
    assert(await page.evaluate(()=>{
      // Test the lighting alone on identical neutral paint.
      const body=Hall.pencilBody,c=document.createElement('canvas').getContext('2d');
      c.canvas.width=body.w;c.canvas.height=body.h;
      const tone=x=>c.getImageData(x,150,1,1).data[0];
      const contrast=angle=>{
        c.fillStyle='#888';c.fillRect(0,0,body.w,body.h);
        body.light(c,angle);
        return tone(4)-tone(body.w-5);
      };
      return contrast(0)>0 && contrast(Math.PI)<0;
    }),'A half-turn must swap which local facet receives light');
    await mouse.click(1195,363);await checkEnd(1195,363);
    assert(await resting.isHidden() && await page.locator('.tool-guide').isHidden());
    await mouse.move(710,540);await mouse.down();await mouse.move(820,570,{steps:8});
    await checkEnd(820,570);await mouse.up();
    const pivot=await checkEnd(820,570);
    const points=(await lines())[0].points;
    assert.deepEqual(points.slice(-2),[358,296]);
    await mouse.wheel(0,100);
    await page.waitForFunction(()=>Math.abs(new DOMMatrix(getComputedStyle(document.querySelector('.tool-held')).transform).b)<.65);
    const mid=await held.boundingBox();
    assert(Math.hypot(mid.x+mid.width/2-pivot.cx,mid.y+mid.height/2-pivot.cy)<.1);
    await page.waitForTimeout(370);await checkEnd(820,570);
    await roll(280);await checkEnd(820,570); // Halfway belongs to the original end.
    // Unwrap the rendered angle, since a frozen sprite and a full turn have
    // exactly the same final transform. Drive the real wheel listener.
    const spin=steps=>held.evaluate(async (node,steps)=>{
      const canvas=document.getElementById('desk');
      const angle=()=>{
        const m=new DOMMatrix(getComputedStyle(node).transform);
        return Math.atan2(m.b,m.a);
      };
      const frames=[];
      let previous=angle(),total=0,until=0;
      for(let i=0;i<steps.length || performance.now()<until;i++){
        if(i<steps.length){
          canvas.dispatchEvent(new WheelEvent('wheel',{
            deltaY:steps[i],clientX:820,clientY:570,cancelable:true
          }));
          until=performance.now()+450;
        }
        await new Promise(requestAnimationFrame);
        const a=angle(),d=a-previous;
        total+=Math.atan2(Math.sin(d),Math.cos(d));
        previous=a;frames.push(total*180/Math.PI);
      }
      return frames;
    },steps);
    const forward=await spin(Array(20).fill(112));
    assert(Math.abs(forward.at(-1)-720)<1,'Keep turning past the first half-turn');
    assert(forward.slice(4,20).every((a,i)=>a>forward[i+3]),'Steady scrolling must not stall');
    await checkEnd(820,570);
    const reverse=await spin([...Array(12).fill(-112),...Array(12).fill(112)]);
    assert(Math.min(...reverse)<-190 && Math.abs(reverse.at(-1))<1,'Reverse without losing travel');
    await checkEnd(820,570);
    await roll(-840);await checkEnd(820,570,true); // Three quarters, exactly on the second threshold.
    await roll(1680);await checkEnd(820,570); // Three half-turns from the eraser.
    for(let i=0;i<3;i++)await mouse.wheel(0,110);
    await page.waitForTimeout(380);await checkEnd(820,570,true);
    const probes=[[248,266],[303,281],[358,296]],before=await graphiteAt(...probes);
    assert(before.every(v=>v>0));
    await mouse.click(765,555);
    await checkInk(probes,[before[0],0,before[2]],'Erase only the middle of a stroke');
    assert.deepEqual((await lines())[0].points,points);
    await roll(-360);await checkEnd(765,555);
    await page.keyboard.press('Control+z');
    await checkInk(probes,before,'Undo restores the original line');
    assert.deepEqual((await lines())[0].points,points,'Flipping is not an undo step');
    await mouse.move(1667,10);await checkEnd(1667,10);
    await mouse.move(820,570);await mouse.wheel(0,-1480);await mouse.click(820,570);
    await checkInk(probes,[before[0],before[1],0],'Immediate contact uses the new end');
    await mouse.down();await mouse.move(710,540);await mouse.up();
    assert.equal((await lines()).length,0,'A full sweep can erase the entire line');
    await mouse.wheel(0,360);await page.keyboard.press('Escape');await page.waitForTimeout(380);
    assert(await resting.isVisible() && await held.isHidden());
    assert.deepEqual(await pose(),original);
    const blank=()=>page.evaluate(()=>{
      const {scale}=Hall.composition(innerWidth,innerHeight);
      for(let y=40;y<innerHeight*.7;y+=10)for(let x=40;x<innerWidth*.7;x+=10){
        const p={x:x/scale,y:y/scale};
        if(![...Hall.entities.values()].some(i=>!i.lifted && Hall.contains(i,p,4)))return [x,y];
      }
    });
    async function checkDrop(x,y,rubber=false){
      await frames();
      assert(await held.isHidden() && await resting.isVisible());
      const end=await page.evaluate(rubber=>{
        const i=Hall.entities.get('pencil'),s=Hall.composition(innerWidth,innerHeight).scale;
        const p=Hall.globalPoint(i,{x:i.w/2,y:rubber?i.h:0});
        return [p.x*s,p.y*s];
      },rubber);
      assert(Math.hypot(end[0]-x,end[1]-y)<.15,'Set down at the working end');
    }
    await mouse.click(1195,363);
    const wood=await blank();
    await mouse.click(...wood);await checkDrop(...wood);
    const placed=await pose();
    await mouse.click(placed.x,placed.y);await roll(360);
    await mouse.click(820,570,{button:'right'});await checkDrop(820,570,true);
    assert.equal((await lines()).length,0);
    await page.keyboard.press('Control+z');await checkDrop(...wood);
    await page.keyboard.press('Control+z');assert.deepEqual(await pose(),original);
    const cd=await page.context().newCDPSession(page);
    const pen=(type,x,force)=>cd.send('Input.dispatchMouseEvent',{
      type,x,y:440,force,pointerType:'pen',button:'left',buttons:type==='mouseReleased'?0:1,clickCount:1
    });
    await mouse.click(1195,363);
    await pen('mousePressed',620,.06);
    await pen('mouseMoved',700,.4);
    await pen('mouseMoved',780,.95);
    await pen('mouseMoved',860,.15);
    await pen('mouseReleased',860,0);
    const [pressureLine]=await lines();
    assert(pressureLine.pen && pressureLine.pressure.length===pressureLine.points.length/2);
    assert.equal(pressureLine.pressure[0],.06);
    assert.equal(Math.max(...pressureLine.pressure),.95);
    assert.equal(pressureLine.pressure.at(-1),.15);
    assert(await page.evaluate(()=>{
      const c=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
      const density=p=>{
        c.clearRect(0,0,300,150);
        Hall.graphite(c,{points:[10,40,290,40],width:3,pressure:[p,p],pen:true});
        const a=c.getImageData(0,30,300,20).data;
        return a.reduce((sum,v,i)=>sum+(i%4===3?v:0),0);
      };
      const light=density(.07),heavy=density(.92);
      return heavy>light*3 && heavy===density(.92);
    }),'Pressure controls graphite deposition and the grain stays fixed');
    await page.reload();await page.waitForSelector('body.ready');
    assert.deepEqual((await lines())[0],pressureLine);
    await mouse.click(1195,363);
    await mouse.move(740,375);await mouse.down();await mouse.move(740,510);await mouse.up();
    const crossing=[[238,166],[278,166],[318,166],[278,136],[278,196]];
    const ink=await graphiteAt(...crossing);
    assert(ink.every(v=>v>0));
    await roll(560);
    await mouse.move(704,404);await mouse.down();await mouse.move(776,476);await mouse.up();
    const gap=[ink[0],0,ink[2],ink[3],ink[4]];
    await checkInk(crossing,gap,'One fast sweep cuts both sparse lines');
    assert.deepEqual((await lines())[0].pressure,pressureLine.pressure);
    await page.reload();await page.waitForSelector('body.ready');
    await checkInk(crossing,gap,'Cuts survive a reload');
    await mouse.click(1195,363);await mouse.click(740,440);
    assert((await graphiteAt([278,166]))[0]>0,'Writing on an erased patch is visible');
    assert.deepEqual(await page.evaluate(()=>{
      const line={points:[5,20,165,20],width:3};
      const s={marks:[line,{...line,back:true}],state:{},invalidate(){}};
      Hall.properties.erasable(s);
      for(const x of [85,85,90])s.erase({x,y:20});
      const c=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
      function visible(reverse){
        c.clearRect(0,0,300,150);s.state.reverse=reverse;
        Hall.drawMarks(c,s);
        return [40,87,140].map(x=>c.getImageData(x,20,1,1).data[3]>0);
      }
      return [visible(false),visible(true),line.cuts.length];
    }),[[true,false,true],[true,true,true],2],'Overlapping rubs on old strokes leave the reverse intact');
    await page.keyboard.press('Escape');
    await page.locator('#drawer').click();await page.locator('#reset').click();
    await page.setViewportSize({width:390,height:844});await frames();
    const [x,y]=await page.evaluate(()=>{
      const i=Hall.entities.get('pencil'),scale=Hall.composition(innerWidth,innerHeight).scale;
      return [i.x*scale,i.y*scale];
    });
    const finger=(type,x,y)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y,id:1}]:[]});
    await page.touchscreen.tap(x,y);
    await finger('touchStart',97,396);
    // Reproduce a viewport notification on the first frame after pickup.
    await page.evaluate(()=>window.dispatchEvent(new Event('resize')));
    for(let i=0;i<32;i++)await finger('touchMove',101+4*i,396+(i%2 ? .5 : -.5));
    await finger('touchEnd');await frames();
    const [first]=await lines();
    assert(first.smooth && first.points.length>30);
    assert(!first.pen && first.pressure.length===first.points.length/2);
    assert.deepEqual(first.points.slice(0,2),[140,75.6]);
    const end=await page.evaluate(points=>{
      const s=Hall.composition(innerWidth,innerHeight).scale;
      const p=Hall.globalPoint(Hall.entities.get('card'),{x:points.at(-2),y:points.at(-1)});
      return [p.x*s,p.y*s];
    },first.points);
    assert(Math.hypot(end[0]-225,end[1]-396.5)<.1);
    await page.keyboard.press('Control+z');
    assert.deepEqual(await lines(),[]);
    // The free end is over the same writable card. Its tap must not mark it.
    await page.touchscreen.tap(96,388);
    const tip=await checkEnd(96,388);
    const freeEnd=[2*tip.cx-tip.x,2*tip.cy-tip.y];
    const turnDone=rubber=>page.waitForFunction(rubber=>{
      const m=new DOMMatrix(getComputedStyle(document.querySelector('.tool-held')).transform);
      return Math.abs(m.b-(rubber?1:-1)*Math.cos(35*Math.PI/180))<.00001;
    },rubber);
    const dot=await lines();
    assert.equal(dot.length,1);
    await finger('touchStart',...freeEnd);
    await finger('touchMove',freeEnd[0]-4,freeEnd[1]+1);
    await finger('touchEnd');await turnDone(true);
    await checkEnd(96,388,true);
    assert.deepEqual(await lines(),dot);
    await page.touchscreen.tap(96,388);
    assert.deepEqual(await lines(),[]);
    await page.touchscreen.tap(...freeEnd);await turnDone(false);
    await checkEnd(96,388);
    await page.touchscreen.tap(96,388);
    await page.touchscreen.tap(...freeEnd);
    await page.touchscreen.tap(96,388);
    assert.deepEqual(await lines(),[],'The first contact during the flip uses the new end');
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.touchscreen.tap(...freeEnd);await checkEnd(96,388);
    await finger('touchStart',...freeEnd);await finger('touchCancel');
    await checkEnd(96,388);assert.deepEqual(await lines(),[]);
    await finger('touchStart',...freeEnd);
    await finger('touchMove',159,470);await finger('touchEnd');
    assert((await lines())[0].points.length>=4,'A swipe under the free end still draws');
    await page.keyboard.press('Control+z');
    assert.deepEqual(await lines(),[]);
    await page.touchscreen.tap(174,468);
    const lastTip=await checkEnd(174,468);
    assert.equal((await lines()).length,1);
    await page.touchscreen.tap(2*lastTip.cx-lastTip.x,2*lastTip.cy-lastTip.y);
    await page.touchscreen.tap(174,468);
    await checkEnd(174,468,true);
    assert.equal((await lines()).length,0);
    const free=await blank();
    await page.touchscreen.tap(...free);await checkDrop(...free,true);
    await page.reload();await page.waitForSelector('body.ready');await checkDrop(...free,true);
    const rubber=await page.evaluate(()=>{
      const i=Hall.entities.get('pencil'),s=Hall.composition(innerWidth,innerHeight).scale;
      const p=Hall.globalPoint(i,{x:i.w/2,y:i.h-10});
      return [Math.round(p.x*s),Math.round(p.y*s)];
    });
    await page.touchscreen.tap(...rubber);await checkEnd(...rubber,true);
    assert.deepEqual(errors,[]);
    console.log('Pencil OK: both ends, pivot, continuous turns, reversal, rebound, first touch, smoothing, drop, undo and reload.');
  }finally{await browser.close();}
})();
