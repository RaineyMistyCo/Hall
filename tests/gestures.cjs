// Run from Hall/ with Playwright and Edge. All storage belongs to fresh contexts.
const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
const home=path.resolve('index.html');
const key='rm.hall.desk.1';
(async()=>{
  const browser=await chromium.launch({channel:'msedge'});
  try{
    const errors=[];
    const page=await browser.newPage({viewport:{width:1672,height:941}});
    const fx=require('./fixtures.cjs');
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(4000);
    const ready=()=>page.waitForSelector('body.ready');
    const pose=()=>page.evaluate(()=>{
      const {x,y,angle}=Hall.entities.get('card');
      return {x,y,angle};
    });
    const frames=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
    async function shadowOffset(id){
      await frames();
      const {dx,dy}=await page.evaluate(id=>{
        const item=Hall.entities.get(id);
        const node=item.element.parentElement;
        const shadow=node.querySelector('.desk-shadow');
        const a=node.getBoundingClientRect(),b=shadow.getBoundingClientRect();
        return {dx:(b.left+b.right-a.left-a.right)/2,dy:(b.top+b.bottom-a.top-a.bottom)/2};
      },id);
      assert(dx>0 && dy>0 && Math.abs(dy-1.6*dx)<.1,id+' shadow must point down-right in desk space');
      return dy;
    }
    const {layout}=require('./fixtures.cjs');
    await fx.setup(page);
    await page.goto(home);await ready();
    const rest=await shadowOffset('card');
    await shadowOffset('map');
    assert(await page.evaluate(()=>['card','lake','leaf','maple','map','mill','note','ticket','train']
      .every(id=>Hall.entities.get(id).properties.flat) && !Hall.entities.get('passport').properties.flat));
    assert(await page.evaluate(()=>{
      const leaf=Hall.entities.get('leaf');
      return leaf.properties.stampable && !leaf.properties.writable && !leaf.properties.erasable;
    }));
    const leafPose=()=>page.evaluate(()=>{
      const i=Hall.entities.get('leaf');
      const hit=(x,y)=>Hall.contains(i,Hall.globalPoint(i,{x,y}));
      // The asymmetric scallop and its reflection across the petiole.
      return [i.state.reverse,i.angle,hit(7,220),hit(73,124),hit(176,142),hit(20,35)];
    });
    const front=await leafPose();
    assert.deepEqual(front.slice(2),[true,true,true,false]);
    await page.mouse.click(1000,727);await frames();
    assert.deepEqual(await leafPose(),[true,front[1],true,true,false,true]);
    // Sample the actual transforms, including the fixed desk-light offset.
    assert(await page.evaluate(()=>{
      const leaf=Hall.entities.get('leaf'),face=leaf.face,old=face.nextElementSibling;
      const node=leaf.element.parentElement,shadow=node.querySelector('.desk-shadow');
      const animations=node.getAnimations({subtree:true});
      for(const a of animations)a.pause();
      const at=(canvas,x,y)=>{
        const matrix=new DOMMatrix(getComputedStyle(canvas).transform);
        const p=matrix.transformPoint({x:x-leaf.w/2,y:y-leaf.h/2});
        return [p.x/p.w+leaf.w/2,p.y/p.w+leaf.h/2];
      };
      for(const t of [12,85,126,145,205,270]){
        for(const a of animations)a.currentTime=t;
        const visible=t<145?old:face;
        for(const [x,y] of [[7.25,220],[73.25,124]]){
          const [u,v]=at(visible,x,y),[sx,sy]=at(shadow,x,y);
          if(Math.hypot(u-x,v-y)>.05 || Math.hypot(sx-u-5.25,sy-v-8.4)>.05)return false;
        }
      }
      return animations.length>0;
    }),'Both stem endpoints must stay fixed while the shadow follows the light');
    await fx.use(page,'leaf');await frames();
    assert.deepEqual(await leafPose(),front);
    await page.waitForFunction(()=>Hall.entities.get('leaf').element.childElementCount===1);
    // Rays through the bore, between spokes and between teeth must reach the desk.
    const mesh=()=>page.evaluate(()=>{
      const gear=Hall.entities.get('gear');
      const probe=(r,a,metal)=>{
        const p=Hall.globalPoint(gear,{x:59+r*Math.cos(a),y:59+r*Math.sin(a)});
        return Hall.contains(gear,p)===metal && Hall.covers(gear,p)===metal;
      };
      if(!probe(0,0,false) || !probe(12,0,true))return false;
      for(let i=0;i<16;i++){
        const a=i*Math.PI/8;
        if(!probe(53,a,true) || !probe(53,a+Math.PI/16,false) ||
           !probe(27,a,i%2===0))return false;
      }
      return true;
    });
    assert(await mesh());
    await page.mouse.click(1049,858);await frames();
    assert(await page.evaluate(()=>Hall.entities.get('gear').angle>1));
    assert(await mesh());await shadowOffset('gear');
    await layout(page);await frames();
    // Sample just the lighting layer in desk coordinates, without scenery.
    assert(await page.evaluate(()=>{
      const lens=Hall.entities.get('lens'),{x,y}=lens.underlay;
      const c=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
      c.canvas.width=c.canvas.height=220;
      const sample=angle=>{
        c.clearRect(0,0,220,220);c.save();
        c.translate(110,110);c.rotate(angle);c.translate(-x,-y);
        lens.drawRelief(c,angle);c.restore();
        // Window centre, opposite edge, then two points in the reading area.
        return [[80,48],[140,172],[110,110],[145,101]].map(([x,y])=>c.getImageData(x,y,1,1).data[3]);
      };
      const reference=sample(0);
      return reference[0]>reference[1]+80 && reference[0]<135 &&
        reference[2]===0 && reference[3]===0 && [.47,Math.PI/2,Math.PI,-2.6].every(a=>
        sample(a).every((v,i)=>Math.abs(v-reference[i])<3));
    }),'Keep the reading area clear and the subdued reflection fixed in desk coordinates');
    // The exposed part of the lake postcard can turn while its bottom stays under the card.
    const stack=()=>page.evaluate(()=>[...Hall.entities.values()]
      .filter(i=>i.element.isConnected && !i.element.parentElement.hidden)
      .sort((a,b)=>a.element.parentElement.style.zIndex-b.element.parentElement.style.zIndex)
      .map(i=>i.id));
    const original=await stack();
    assert(original.indexOf('lake')<original.indexOf('card'));
    await page.mouse.move(733,135);await page.mouse.wheel(0,100);
    await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key))?.items
      .some(i=>i.id==='lake' && Math.abs(i.turn-.09)<1e-6),key);
    assert.deepEqual(await stack(),original,'Wheel rotation must preserve the displayed stack');
    assert.deepEqual(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).items.filter(i=>!i.stored).map(i=>i.id),key),
      original,'Wheel rotation must preserve the saved stack');
    await layout(page);await frames();
    const cd=await page.context().newCDPSession(page);
    const mouse=(type,x,y=466)=>cd.send('Input.dispatchMouseEvent',{
      type,x,y,button:'left',buttons:type==='mouseReleased'?0:1,clickCount:1
    });
    await page.evaluate(()=>{
      window.metrics={reads:0,writes:0};
      const toggle=document.getElementById('inventory-toggle');
      const measure=toggle.getBoundingClientRect.bind(toggle);
      toggle.getBoundingClientRect=()=>{metrics.reads++;return measure();};
      const save=Storage.prototype.setItem;
      Storage.prototype.setItem=function(...args){metrics.writes++;return save.apply(this,args);};
    });
    const metric=name=>page.evaluate(name=>metrics[name],name);
    await mouse('mousePressed',1088);
    for(let x=1093;x<=1138;x+=5)await mouse('mouseMoved',x);
    await frames();
    const anchor=await page.locator('[data-entity=card]').evaluate(el=>{
      const r=el.parentElement.getBoundingClientRect();
      return r.left+r.width*(.5+300/652);
    });
    assert(Math.abs(anchor-1138)<.1,'Lifting from the edge must keep the grip fixed');
    await mouse('mouseReleased',1156);
    assert.equal((await pose()).x,856,'Release uses the last pointerup coordinate');
    assert.equal(await metric('reads'),1,'One measurement per drag');
    await layout(page);
    await page.mouse.move(791,466);await page.mouse.down({button:'right'});
    await page.mouse.move(785,466);await page.mouse.up({button:'right'});
    assert.equal((await pose()).angle,0,'Crossing the centre must not flip the item');
    await page.mouse.move(888,466);await page.mouse.down({button:'right'});
    await page.mouse.move(788,566);
    const held=await shadowOffset('card');
    assert(held>rest,'Lifting a sheet increases the shadow offset');
    await page.mouse.up({button:'right'});
    assert(Math.abs((await pose()).angle-Math.PI/2)<1e-6);
    assert(Math.abs(await shadowOffset('card')-rest)<.1);
    await page.mouse.down({button:'right'});await page.mouse.move(688,466);
    assert(Math.abs(await shadowOffset('card')-held)<.1);
    await page.mouse.up({button:'right'});
    assert(Math.abs((await pose()).angle-Math.PI)<1e-6);
    assert(Math.abs(await shadowOffset('card')-rest)<.1);
    await layout(page);
    const before=await metric('writes');
    await page.mouse.move(820,465);
    for(let i=0;i<12;i++)await page.mouse.wheel(0,10);
    await page.waitForFunction(()=>metrics.writes>0 && Math.abs(Hall.entities.get('card').angle-.108)<.00001);
    await page.waitForTimeout(320);
    assert.equal(await metric('writes')-before,1,'A wheel burst saves once');
    await layout(page);assert.equal((await pose()).angle,0);
    await page.mouse.move(820,465);await page.mouse.wheel(0,100);
    await page.waitForFunction(()=>Hall.entities.get('card').angle>.08);
    await layout(page);await page.waitForTimeout(320);
    assert.equal((await pose()).angle,0,'Tidying cancels a pending save');
    await page.mouse.move(820,465);await page.mouse.wheel(0,100);
    await page.waitForFunction(()=>Hall.entities.get('card').angle>.08);
    await page.reload();await ready();
    assert(Math.abs((await pose()).angle-.09)<1e-6,'Flush pending rotation on pagehide');
    await mouse('mousePressed',788);await mouse('mouseMoved',1);await mouse('mouseReleased',1);
    const edge=await pose();
    await page.reload();await ready();
    assert.deepEqual(await pose(),edge,'Reload must preserve a pose on the boundary');
    await fx.layout(page);await frames();
    await page.evaluate(()=>{
      window.draws=0;
      const lens=Hall.entities.get('lens').underlay;
      const draw=lens.draw;
      lens.draw=(ctx,item,...args)=>{
        draws++;
        const scale=ctx.scale;
        ctx.scale=function(x,y){
          // The first scale maps desk units into the glass.
          ctx.scale=scale;
          window.zoom=x*item.size;
          scale.call(ctx,x,y);
        };
        draw(ctx,item,...args);
      };
    });
    await page.mouse.click(1281,677);await page.mouse.click(500,225);await frames();
    assert.equal(await page.evaluate(()=>draws),0,'A distant seal cannot affect the lens');
    await fx.putDown(page);
    await page.evaluate(()=>{const m=Hall.entities.get('map');testDesk.move(m,m.x+15,m.y);testDesk.redraw([m]);});await frames();
    assert.equal(await page.evaluate(()=>draws),1,'The map leaving the lens must clear it');
    await page.evaluate(()=>{const m=Hall.entities.get('map');testDesk.move(m,m.x-15,m.y);testDesk.redraw([m]);});await frames();
    assert.equal(await page.evaluate(()=>draws),2,'Returning the map restores the lens image');
    const checkZoom=async expected=>{
      await frames();
      assert(Math.abs(await page.evaluate(()=>window.zoom)-expected)<1e-6);
    };
    await checkZoom(1.81);
    await page.mouse.click(381,753);await checkZoom(1.81);
    assert.equal(await page.locator('#desk.using-tool').count(),0);
    const lensPose=()=>page.evaluate(()=>{const i=Hall.entities.get('lens');return [i.x,i.y];});
    const fixed=await lensPose();
    await page.mouse.move(788,466);await frames();
    assert.deepEqual(await lensPose(),fixed);
    await page.mouse.move(381,753);await page.mouse.down();
    await page.mouse.move(855,490,{steps:6});await checkZoom(2.2);
    await page.mouse.up();await checkZoom(1.81);
    await page.mouse.click(855,490);await checkZoom(1.81);

    const touch=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
    touch.on('pageerror',e=>errors.push(e.message));
    await touch.goto(home);await touch.waitForSelector('body.ready');
    await touch.evaluate(()=>{
      window.fingers=[];
      document.addEventListener('pointerdown',e=>fingers.push(e.pointerId));
    });
    const session=await touch.context().newCDPSession(touch);
    const send=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
    const a={x:170,y:445,id:1},b={x:240,y:450,id:2};
    const r=await touch.locator('#inventory-toggle').boundingBox();
    await send('touchStart',a);await send('touchStart',a,b);
    await send('touchMove',a,{...b,y:480});
    // CDP touchEnd releases all contacts. Deliver just the second release first.
    await touch.evaluate(()=>document.getElementById('desk').dispatchEvent(new PointerEvent('pointerup',{
      pointerType:'touch',pointerId:fingers[1],clientX:240,clientY:480
    })));
    await send('touchMove',{...a,x:r.x+r.width/2,y:r.y+r.height/2});
    await send('touchEnd');
    await touch.waitForFunction(key=>JSON.parse(localStorage.getItem(key))?.items.some(i=>i.id==='card'&&i.stored),key,{timeout:3000});
    await layout(touch);
    assert(await touch.locator('[data-entity=card] > canvas').isVisible());
    assert.deepEqual(errors,[]);
    console.log('Hall gestures OK: grip, final sample, pivot, fixed shadow direction, 12 wheel events to 1 write, layout, reload, edge, lens, touch handoff.');
  }finally{await browser.close();}
})();
