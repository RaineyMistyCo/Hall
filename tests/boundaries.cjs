// Change the cast, not the production desktop. The test intercepts only the
// entry scripts, registering a new page with no authored pose or custom handler.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const read=f=>fs.readFileSync(f,'utf8');
const ids=['passport','book','card','map','gear','copper','penny','stamp','pad','pencil',
  'leaf','maple','lens','note','clip','ticket','train','lake','mill','tray','ink'];
const quote='["\'\x60]';
const itemName=new RegExp(quote+'('+ids.join('|')+')'+quote);
for(const f of fs.globSync(['desktop/*.js','app.js','inventory/inventory.js'])){
  assert.doesNotMatch(read(f),itemName,f+' knows an entity by name');
}
for(const f of fs.globSync(['entities/**/*.js','properties/*.js'])){
  assert.doesNotMatch(read(f),/\.(interact|reset)\s*=(?!=)/,f+' replaces a shared dispatcher');
  assert.doesNotMatch(read(f),/\b(?:desk|inventory|localStorage)\.\w|\b(?:Hall|H)\.entities\.get\(/,f+' depends on a container');
}
for(const f of ['app.js','desktop/keyboard.js','previews/objects.html']){
  assert.doesNotMatch(read(f),/\.setSide\(|\.state\.(reverse|open)\b/,f+' bypasses an entity action');
}
assert.doesNotMatch(read('core/history.js'),/\b(marks|pages|pressure|drops|reverse|support|visibleMask)\b/);
assert.doesNotMatch(read('desktop/desktop.js'),/tool\.(apply|place|accepts|blocked|follow)\b/);
assert.doesNotMatch(read('core/art.js'),/['"](?:book|cards|map)['"]/);
assert.doesNotMatch(read('index.html'),/id="(?:tools|switch-tool|put-down|undo-mark|usage)"/);
if(process.argv.includes('--static')){
  console.log('Hall OK: static entity, input, persistence, tool and asset boundaries.');
  process.exit(0);
}
const {chromium}=require('playwright');
const fixture=`
  Hall.shapes.piece('test-paper','测试纸',230,180,Hall.shapes.deckle(230,180),
    c=>c.fillRect(0,0,230,180),{properties:{flat:{rest:{height:.7}},movable:true,stampable:true,storable:true}});
`;
(async()=>{
  const browser=await chromium.launch({channel:'msedge'});
  try{
    const page=await browser.newPage({viewport:{width:1672,height:941}});
    const errors=[];
    page.on('pageerror',e=>errors.push(String(e)));
    page.setDefaultTimeout(3500);
    await page.route('**/entities/passport/passport.js*',route=>route.fulfill({contentType:'application/javascript',body:fixture}));
    await page.goto(path.resolve('index.html'));
    await page.waitForSelector('body.ready');
    assert(await page.evaluate(()=>!Hall.entities.has('passport') && Hall.entities.has('test-paper')));
    assert(await page.evaluate(()=>{
      const paper=Hall.entities.get('test-paper'),book=Hall.entities.get('book');
      return paper.shadow && !paper.write && book.write && !book.properties.flat;
    }),'Flatness and writing must be independent');
    await page.locator('#inventory-toggle').click();
    await page.locator('[data-take=test-paper]').click();
    await page.locator('#shelf-close').click();
    assert(await page.evaluate(()=>{
      const node=Hall.entities.get('test-paper').element.parentElement;
      const shade=node.querySelector('.desk-shadow');
      const a=node.getBoundingClientRect(),b=shade.getBoundingClientRect();
      return Math.abs((b.left+b.right-a.left-a.right)/2-3.5)<.1 &&
        Math.abs((b.top+b.bottom-a.top-a.bottom)/2-5.6)<.1 &&
        shade.getContext('2d').getImageData(shade.width/2,shade.height/2,1,1).data[3]>0;
    }),'A flat, non-writable item must cast a visible shadow');
    const paper=page.locator('[data-id=test-paper]');
    const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('rm.hall.desk.1')).items.find(i=>i.id==='test-paper'));
    await paper.press('ArrowLeft');
    await paper.press(']');
    assert((await state()).dx<0);
    assert.equal((await state()).turn,0);
    await page.mouse.click(1281,677);await page.mouse.click(825,473);
    assert.equal((await state()).marks.length,1);
    await page.keyboard.press('Escape');
    await page.reload();await page.waitForSelector('body.ready');
    assert(await paper.isVisible());
    assert(await page.evaluate(()=>Hall.entities.get('test-paper').marks.length===1));
    // A rigid cover blocks the edge. The flat fixture can be clipped even without writing.
    const bundle=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('rm.hall.desk.1')).bundle);
    const stored=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('rm.hall.desk.1')).items
      .filter(i=>i.stored).map(i=>i.id));
    const previous=await stored();
    async function drag(x,y,u,v){
      await page.mouse.move(x,y);await page.mouse.down();
      await page.mouse.move(u,v,{steps:5});await page.mouse.up();
    }
    await drag(767,185,825,390);
    await drag(580,466,580,378);
    await drag(1568,300,825,473);
    await drag(888,786,825,548);
    assert.deepEqual(await bundle(),[],'Cannot reach a stack through the book');
    await drag(825,473,1568,300);
    await drag(825,548,825,556);
    const clipped=['test-paper','lake','card','clip'];
    assert.deepEqual(await bundle(),clipped);
    await page.reload();await page.waitForSelector('body.ready');
    assert.deepEqual(await bundle(),clipped);
    await page.mouse.click(825,556);
    assert.deepEqual(await bundle(),[]);
    await page.keyboard.press('Control+z');
    assert.deepEqual(await bundle(),clipped);
    await paper.press('s');
    assert.deepEqual(await bundle(),[],'Storing any sheet releases the whole stack');
    assert.deepEqual(await stored(),[...previous,...clipped]);
    await page.keyboard.press('Control+z');
    assert.deepEqual(await bundle(),clipped);
    await page.mouse.click(825,556);
    await paper.press('s');
    assert((await state()).stored);
    assert.deepEqual(await bundle(),[]);
    assert.deepEqual(errors,[]);
    console.log('Hall OK: removed passport, inserted isolated paper, moved, refused rotation, stamped, restored, stored.');
  }finally{await browser.close();}
})();
