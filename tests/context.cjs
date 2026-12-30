// Real dispatch and placement, with rectangular hit paths and an in-memory save counter.
const assert=require('node:assert/strict');
global.window=global;
global.addEventListener=()=>{};
global.matchMedia=()=>({matches:true});
global.Image=class {decode(){return Promise.resolve();}};
global.Path2D=class {
  rect(){} arc(){} addPath(){} moveTo(){} lineTo(){} closePath(){} quadraticCurveTo(){}
};
const rect=(x,y,w,h)=>({x,y,w,h});
const notice={};
global.document={
  currentScript:{src:'file:///fixture.js'},addEventListener(){},getElementById:()=>notice,
  createElement:()=>({dataset:{},append(){},getContext:()=>({
    fill(){},setTransform(){},clearRect(){},getImageData:()=>({data:[]}),
    isPointInPath:(r,x,y)=>x>=r.x && x<=r.x+r.w && y>=r.y && y<=r.y+r.h,
    isPointInStroke(r,x,y){return y>=r.y && y<=r.y+r.h && Math.abs(x-r.x-r.w)<=this.lineWidth/2;}
  })})
};
let writes=0;
global.localStorage={setItem(){writes++;}};
global.setTimeout=()=>0;
for(const path of ['core/entity','core/properties','core/art','core/material','core/mark','core/surface',
  'materials/paper','materials/brass','marks/stamp','properties/ink','properties/stampable',
  'properties/movable','properties/rotatable','properties/storable','properties/writable','properties/erasable',
  'core/relations','desktop/spatial','desktop/placement','desktop/desktop','layout/arrangement',
  'core/persistence','entities/gear/gear','entities/stamp/press'])require('../'+path);
const H=Hall,drawer={items:[]};
const node={dataset:{},addEventListener(){},querySelector(){return node;}};
const view={show(item){
  item.lifted=true;
  return {root:node,viewer:node,signal:node,onClose(){}};
}};
const desk=H.createDesktop({style:{},classList:{toggle(){}}},{request(){}},view);
desk.layout={base:{},width:1600,height:900,scale:2};
Object.assign(desk,H.persistence(desk,drawer,H.entities,()=>{}));
const at=(item,x=500)=>Object.assign(item,{x,y:400,angle:0,size:1});
const piece=id=>at(H.entity({id,w:100,h:100,path:rect(0,0,100,100),properties:H.portable}));

// Spatial primitives don't change stacking or commit edits. The gear does both once.
const gear=at(H.entities.get('gear')),cover=piece('cover');
desk.items=[gear,cover];
const g=desk.context(gear);
for(const name of ['pickup','looseAt','placementOf','requestHost'])assert(!(name in g));
g.moveBy(5,0);g.rotate(.25);
assert.equal(gear.x,505);assert.equal(gear.angle,.25);
assert.equal(writes,0);assert.equal(desk.items.at(-1),cover);
g.edit(()=>g.rotate(-.25));
assert.equal(writes,1);assert.equal(desk.items.at(-1),cover);
gear.perform('primary',g);
assert.equal(writes,2);assert.equal(desk.items.at(-1),gear);
assert.equal(gear.angle,Math.PI*.54);

// Observe the pickup before the book computes the turn and paints its layers.
H.bookCover={w:458,h:610};H.bookPaper={local:()=>({y:0})};
H.manuscript=[{print:()=>({assets:{}})}];
require('../entities/book/bookmarks');
require('../entities/book/book');
const book=at(H.entities.get('book')),insert=piece('insert'),loose=piece('loose');
book.path=rect(0,0,book.w,book.h);
insert.insert=loose.insert={};
let landings=0;
loose.onLand=below=>{landings++;below(loose)?.binding.rest(loose);};
desk.items=[book,loose,insert];
const reader=desk.context(book);
book.state.page=1;
book.binding.rest(insert);
book.state.page=0;
insert.under=true;
assert.deepEqual(reader.members(),[book,insert]);
assert.deepEqual(reader.members(),[book,insert]);
assert.equal(landings,0);
assert(!loose.support);
let beforeTurn;
book.binding.prepare=members=>{beforeTurn=members;return ()=>{};};
H.bookInserts=()=>({});
const bookmark=desk.context(insert);
bookmark.requestHost('openAt',1);
assert.equal(book.state.page,1);
assert.deepEqual(beforeTurn,[book,loose,insert]);
assert.equal(loose.state.bookmark.page,0);
assert.equal(landings,1);
assert.equal(writes,3);
assert(!('forItem' in reader));
assert.equal(reader.placementOf(cover),undefined);
const other=piece('other-volume');
other.addBehavior({interact(){return {openAt(){assert.fail('stale host action');}};}});
desk.items.push(other);
insert.support=other;bookmark.requestHost('openAt',2);
insert.support=book;desk.take([other]);
const grip=reader.placementOf(insert);
assert.deepEqual(Object.keys(grip).sort(),['moveBy','origin','raise','redraw']);
desk.take([insert]);drawer.items.push(insert);
const oldX=insert.x;
grip.moveBy(33,0);grip.raise();desk.raise(insert);
bookmark.requestHost('openAt',2);
assert.equal(book.state.page,1);
assert.equal(grip.origin(),null);
assert.equal(insert.x,oldX);
assert(!desk.items.includes(insert));
assert.equal(reader.placementOf(insert),undefined);
assert.equal(desk.arrangement.capture().items.filter(i=>i.id===insert.id).length,1);

// A five CSS pixel finger margin is independent of both scale factors.
loose.support=null;
for(const scale of [.6,1,2])for(const size of [.5,.84,1,1.6]){
  desk.layout.scale=scale;loose.size=size;
  const hit=dx=>reader.looseAt({pointerType:'touch',
    clientX:(loose.x+loose.w*size/2)*scale+dx,clientY:loose.y*scale});
  assert.equal(hit(4.9),loose);
  assert.equal(hit(5.1),undefined);
}
desk.items.push(cover);
assert.equal(reader.looseAt({pointerType:'touch',clientX:1000,clientY:800}),undefined);
desk.join(cover,[loose]);
assert.equal(reader.placementOf(loose),undefined);
const copy=desk.context(cover).members();
copy.length=0;
assert.equal(desk.group(cover).length,2);

// The pad is passive. Only the stamp that actually touches it picks up ink.
H.padCase={w:234,h:148,gap:8,panel:(y=0)=>rect(0,y,234,148),outline:()=>rect(0,0,234,304)};
require('../entities/pad/pad');
const pad=at(H.entities.get('pad'),900);
const makeStamp=id=>at(H.createStamp({id,design:{id},body:{diameter:107,held:()=>({w:1,h:1,draw(){}})}}));
const one=makeStamp('first'),two=makeStamp('second');
const well=pad.regions[1].surface;
const padCtx=desk.context(pad);
assert(!('tools' in padCtx) && !('toolActions' in padCtx));
const point=H.globalPoint(pad,{x:80,y:200});
const before=writes;
one.state.ink=.3;two.state.ink=.4;
for(const items of [[pad],[one,pad],[one,two,pad]]){
  desk.items=items;
  assert.equal(desk.interact(pad,point).tap,undefined);
  assert.equal(desk.tool,null);
  assert.equal(one.state.ink,.3);assert.equal(two.state.ink,.4);
}
assert.equal(writes,before);
two.perform('primary',desk.context(two));
assert.equal(desk.tool.accepts({surface:{supply:'liquid'}}),false);
desk.applyTool(pad,point);
assert.equal(two.state.ink,1);assert.equal(one.state.ink,.3);
assert.equal(writes,before+1);
desk.putDown();
two.state.ink=.4;
desk.interact(one,one).drop({point,hit:{surface:well}});
assert.equal(desk.tool.owner,one);
assert.equal(one.state.ink,1);assert.equal(two.state.ink,.4);
console.log('Hall OK: one gear save, pure queries, host actions, stale grips, touch scale and contact-only dipping.');
