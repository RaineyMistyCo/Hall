// Two anchors, independent movement, old saves and restoration with missing items.
const assert=require('node:assert/strict');
global.window=global;
global.addEventListener=()=>{};
global.document={addEventListener(){},createElement:()=>({dataset:{},append(){},getContext:()=>({fill(){},getImageData:()=>({data:[]})})})};
global.localStorage={setItem(){}};
require('../core/entity');
Hall.shapes={circle(){}};
for(const path of ['core/relations','core/history','desktop/spatial','desktop/placement',
  'properties/marks','properties/writable','properties/stampable','properties/movable','properties/rotatable']){
  require('../'+path);
}
const H=Hall;
const layout={base:{},width:900,height:600};
const [a,b,c,d,e]=['a','b','c','d','e'].map((id,n)=>{
  layout.base[id]={x:100+n*80,y:300,angle:0,size:1};
  return H.entity({id,w:50,h:50,thumbnail(){},properties:{movable:true,rotatable:true}});
});
const scene={items:[],layout,say(){}},shelf={items:[],repack(){}};
const links=scene.relations=H.relations(scene);
Object.assign(scene,H.placement(scene),H.history(scene,shelf,H.entities,()=>{}));
const save=()=>JSON.parse(scene.snapshot());
const ids=i=>scene.group(i).map(o=>o.id);
const line={points:[32,32,52,60],width:2};
const ink={x:9,y:6,size:1,angle:0,ink:.4};
scene.restore({bundle:['a','b'],items:[{id:'gone'},{id:'a',marks:[line,ink],reverse:true},
  {id:'c',marks:[{...line,pressure:[2]}],state:{pages:{one:[line]}}},
  {id:'d',state:{pages:{one:[{...ink,kind:'invalid'}]}}}]});
assert.deepEqual(a.marks,[line,ink]);
assert.equal(a.state.reverse,true);
assert.deepEqual(c.marks,[]);
assert.deepEqual(c.state.pages.one,[line]);
assert.equal(d.state.pages,undefined);
assert.deepEqual(ids(b),['a','b']);
assert.equal(save().bundles,undefined);
scene.join(d,[c,a]);
assert.deepEqual(ids(d),['c','d']);
scene.join(b,[e]);
assert.deepEqual(ids(a),['a','e','b']);
scene.move(a,120,280);scene.turn(e,.4);
assert.deepEqual([c.x,c.y,d.x,d.y,d.angle],[260,300,340,300,0]);
const both=save();
assert.deepEqual(both.bundles,[['a','e','b'],['c','d']]);
layout.width=600;
scene.restore(both,true);
for(const {id,joint} of both.items.filter(i=>i.joint)){
  const item=H.entities.get(id),anchor=links.anchor(item),p=H.globalPoint(item,joint);
  assert(Math.hypot(p.x-anchor.x,p.y-anchor.y)<1e-8);
}
scene.edit(()=>{
  const members=scene.pickup(e);
  scene.take(members);shelf.items.push(...members);
});
assert.deepEqual(save().bundle,['c','d']);
assert(!links.joined(b));
scene.undo();
assert.deepEqual(ids(a),['a','e','b']);
links.detach(c);
assert.deepEqual(ids(d),['d']);
assert.deepEqual(ids(e),['a','e','b']);
scene.restore({...both,bundles:[['gone','e'],['a','a'],['c','d'],['d','b']]});
assert.deepEqual(save().bundle,['c','d']);
assert(!links.joined(b));
console.log('Hall OK: old marks, validation, multiple groups, anchors, layout, storage and undo.');
