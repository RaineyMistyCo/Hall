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
      assert(end.cx>x && end.cy<y);
      assert.equal(await page.locator('#desk').evaluate(el=>getComputedStyle(el).cursor),'none');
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
    await page.waitForFunction(()=>Math.abs(new DOMMatrix(getComputedStyle(document.querySelector('.tool-held')).transform).b)>.5);
    const mid=await held.boundingBox();
    assert(Math.hypot(mid.x+mid.width/2-pivot.cx,mid.y+mid.height/2-pivot.cy)<.1);
    await page.waitForTimeout(370);await checkEnd(820,570);
    await roll(280);await checkEnd(820,570); // Halfway belongs to the original end.
    for(let i=0;i<3;i++)await mouse.wheel(0,110);
    await page.waitForTimeout(380);await checkEnd(820,570,true);
    await mouse.click(820,570);assert.equal((await lines()).length,0);
    await roll(-360);await checkEnd(820,570);
    await page.keyboard.press('Control+z');
    assert.deepEqual((await lines())[0].points,points,'Flipping is not an undo step');
    await mouse.move(1667,10);await checkEnd(1667,10);
    await mouse.move(820,570);await mouse.wheel(0,-360);await mouse.click(820,570);
    assert.equal((await lines()).length,0,'Immediate contact resolves the pending turn');
    await mouse.wheel(0,360);await page.keyboard.press('Escape');await page.waitForTimeout(380);
    assert(await resting.isVisible() && await held.isHidden());
    assert.deepEqual(await pose(),original);
    await page.setViewportSize({width:390,height:844});await frames();
    const [x,y]=await page.evaluate(()=>{
      const i=Hall.entities.get('pencil'),scale=Hall.composition(innerWidth,innerHeight).scale;
      return [i.x*scale,i.y*scale];
    });
    await page.touchscreen.tap(x,y);await page.touchscreen.tap(174,468);
    await checkEnd(174,468);
    assert.equal((await lines()).length,1);
    await page.locator('#switch-tool').tap();await page.touchscreen.tap(174,468);
    await checkEnd(174,468,true);
    assert.equal((await lines()).length,0);
    await page.locator('#put-down').tap();
    assert.deepEqual(errors,[]);
    console.log('Pencil OK: contact, centre pivot, rebound, both ends, undo, viewport edges, release and touch.');
  }finally{await browser.close();}
})();
