// Playwright contexts are isolated. Start an independent scenario without
// asking the production layout controls to erase any visitor data.
const current='rm.hall.desk.1';
async function start(page,value=null){
  await page.evaluate(({key,value})=>{
    if(value===null)localStorage.removeItem(key);
    else localStorage.setItem(key,value);
  },{key:current,value});
  await page.reload();
  await page.waitForSelector('body.ready');
}
async function fixture(page){
  const data=await page.evaluate(key=>localStorage.getItem(key),current);
  return ()=>start(page,data);
}
async function layout(page,id='reset'){
  if(!await page.locator('#inventory').isVisible())await page.locator('#inventory-toggle').click();
  await page.locator('#'+id).click();
  await page.waitForSelector('#inventory',{state:'hidden'});
}
// Arrange isolated test scenarios without shipping a test API in the app.
// Only the factory result is captured. Pointer handling is unmodified.
async function setup(page){
  const src=require('node:fs').readFileSync(require.resolve('../desktop/desktop.js'),'utf8');
  await page.route('**/desktop/desktop.js*',route=>route.fulfill({
    contentType:'application/javascript',
    body:src+'\n{const create=Hall.createDesktop; Hall.createDesktop=(...args)=>(window.testDesk=create(...args));}'
  }));
}
async function use(page,id){
  await page.evaluate(id=>{
    const item=Hall.entities.get(id);
    if(!testDesk.items.includes(item))throw Error('Missing desk item '+id);
    if(testDesk.tool)testDesk.applyTool(item,item)?.end();
    else item.perform('primary',testDesk.context(item));
  },id);
}
async function store(page,id){
  if(!await page.locator('#inventory').isVisible())await page.locator('#inventory-toggle').click();
  await page.locator('#table-tab').click();
  await page.locator('[data-store="'+id+'"]').click();
  await page.locator('#shelf-close').click();
}
async function rotate(page,id){
  await page.evaluate(id=>{
    const item=Hall.entities.get(id);
    testDesk.edit(()=>{testDesk.raise(item);testDesk.turn(item,.1);});
  },id);
}
async function putDown(page){
  await page.evaluate(()=>{if(testDesk.tool)testDesk.putDown();});
}
async function turnPage(page,side){
  const figure=page.locator('dialog.sketch figure');
  const cover=await figure.getAttribute('data-cover');
  const box=await figure.boundingBox();
  await page.mouse.click(box.x+box.width*(cover ? .5 : side==='Right' ? .92 : .08),box.y+box.height*.4);
}
async function cancelDrag(page){
  await page.evaluate(()=>{
    const el=[...document.querySelectorAll('#desk,[data-take],[data-store]')].find(node=>node.hasPointerCapture(1));
    if(!el)throw Error('No active drag to cancel');
    el.dispatchEvent(new PointerEvent('pointercancel',{pointerId:1,pointerType:'mouse',isPrimary:true}));
    // A synthetic cancellation does not release the browser's real capture.
    if(el.hasPointerCapture(1))el.releasePointerCapture(1);
  });
}
module.exports={start,fixture,layout,setup,use,store,rotate,putDown,turnPage,cancelDrag};
