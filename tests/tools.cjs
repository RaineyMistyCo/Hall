// Exercise the gesture contract without requiring a display or browser.
const assert=require('node:assert/strict');
global.window=global;
global.matchMedia=()=>({matches:true});
global.document={
  getElementById:()=>({}),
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
  remember:()=>trace.push('remember'),save:()=>trace.push('save'),
  rollback:()=>trace.push('rollback'),edit:f=>f()
});
const sheet={
  size:1,write:width=>p=>trace.push([width,p?.x]),
  erase:p=>trace.push(['erase',p.x])
};
const point={x:8,y:6};
const owner=H.entities.get('pencil'),[pencil,eraser]=owner.tools;
const lens=H.entities.get('lens');
scene.items=[sheet,owner,lens];
scene.activate(pencil);
const stroke=scene.applyTool(sheet,point);
stroke.update({x:11,y:6});
stroke.end();
assert.deepEqual(trace.splice(0),['remember',[2.5,8],[2.5,11],[2.5,undefined],'save']);
scene.activate(eraser);
scene.applyTool(sheet,point).cancel();
assert.deepEqual(trace.splice(0),['remember',['erase',8],'rollback']);
scene.applyTool(sheet,point,true);
assert.equal(scene.tool,null);
assert.equal(owner.lifted,false);
assert.deepEqual(trace,[]);
lens.perform('primary',scene.context(lens));
scene.applyTool(lens,point);
assert.equal(scene.tool,null);
assert.deepEqual(trace.splice(0),['remember','save']);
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
console.log('Hall OK: stroke lifecycle, cancel, right-click, lens and isolated tool.');
