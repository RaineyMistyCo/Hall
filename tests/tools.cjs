// Exercise the gesture contract without requiring a display or browser.
const assert=require('node:assert/strict');
global.window=global;
global.matchMedia=()=>({matches:true});
global.document={
  getElementById:()=>({dataset:{},style:{}}),
  addEventListener(){},
  createElement:()=>({dataset:{},append(){},insertAdjacentHTML(){}})
};
require('../core/entity');
require('../core/relations');
require('../core/art');
require('../desktop/placement');
require('../desktop/desktop');
const H=Hall;
H.pencilBody={w:12,h:110};
H.lensFrame={x:0,y:0};
H.shapes.circle=()=>{};
H.localPoint=H.globalPoint=(_,p)=>p;
H.surfaceAt=item=>item;
require('../entities/pencil/pencil');
require('../entities/lens/lens');
const scene=H.createDesktop({style:{},classList:{toggle(){}}},{request(){}});
const trace=[];
Object.assign(scene,{
  layout:{portrait:false},
  save:()=>trace.push('save'),edit:f=>f()
});
const sheet={
  snapshot(){trace.push('capture');return {state:{data:this.data}};},
  restore(record){this.data=record.state.data;trace.push('restore');},
  data:[1],
  size:1,write:width=>p=>trace.push([width,p?.x]),
  erase:p=>{sheet.data.pop();trace.push(['erase',p.x]);}
};
const point={x:8,y:6};
const owner=H.entities.get('pencil');
const pickup=y=>{
  let selected;
  owner.interact({x:6,y},{activate:tool=>{selected=tool;}}).tap('touch');
  return selected;
};
const pencil=pickup(0),eraser=pickup(110);
assert(!('tools' in owner));
const lens=H.entities.get('lens');
scene.items=[sheet,owner,lens];
scene.activate(pencil);
const stroke=scene.applyTool(sheet,point);
stroke.update({x:11,y:6});
stroke.end();
assert.deepEqual(trace.splice(0),['capture',[2.5,8],[2.5,11],[2.5,undefined],'save']);
scene.activate(eraser);
scene.applyTool(sheet,point).cancel();
assert.deepEqual(trace.splice(0),['capture',['erase',8],'restore']);
assert.deepEqual(sheet.data,[1]);
scene.applyTool(sheet,point,true);
assert.equal(scene.tool,null);
assert.equal(owner.lifted,false);
assert.deepEqual(trace,[]);
assert.equal(lens.interact({},scene.context(lens)).tap,undefined);
lens.perform('primary',scene.context(lens));
assert.equal(scene.tool,null);
assert.deepEqual(trace,[]);
// No accepts/apply, drop, or follow branch is required for a new tool.
const custom={owner,begin({hit,secondary,sample},ctx){
  assert.equal(hit.surface,sheet);
  assert.equal(sample.pressure,.35);
  if(secondary)ctx.putDown();
}};
scene.activate(custom);
scene.applyTool(sheet,point,true,{pressure:.35});
assert.equal(scene.tool,null);
assert.deepEqual(trace,['save']);
// A held tool may listen for motion without taking over pointer tracking.
require('../desktop/interaction');
const events={};
H.input({addEventListener(name,fn){events[name]=fn;}},scene,{});
scene.layout.scale=2;
let hovered;
scene.activate({owner,held:{},begin(){},hover(p){hovered=p;}});
scene.applyTool(sheet,point);
assert.deepEqual(scene.pointer,point);
events.pointermove({clientX:22,clientY:14});
assert.deepEqual(hovered,{x:11,y:7});
assert.deepEqual(scene.pointer,hovered);
assert(!('preview' in scene.context(owner)));
console.log('Hall OK: stroke lifecycle, cancel, right-click, lens, held pointer and isolated tool.');
