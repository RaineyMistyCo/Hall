// Real entity, bookmark, stamp and storage logic with inert drawing primitives.
const assert=require('node:assert/strict');
global.window=global;
global.addEventListener=()=>{};
global.document={
  currentScript:{src:'file:///leaf.js'},addEventListener(){},
  createElement:()=>({dataset:{},append(){},getContext:()=>({
    fill(){},getImageData:()=>({data:[]}),isPointInPath(){return false;},setTransform(){},clearRect(){}
  })})
};
global.Path2D=class {arc(){} rect(){} addPath(){}};
global.DOMMatrix=class {
  translate(){return this;} rotate(){return this;} scale(){return this;}
  multiply(){return this;} inverse(){return this;} transformPoint(p){return p;}
};
global.Image=class {decode(){return Promise.resolve();}};
const disk=new Map(),messages=[];
global.localStorage={getItem:k=>disk.get(k),setItem:(k,v)=>disk.set(k,v)};
const current='rm.hall.desk.1',preferred='rm.hall.layout.1';
const read=key=>JSON.parse(disk.get(key));
for(const path of ['core/entity','core/properties','core/art','core/relations','core/persistence',
  'layout/arrangement','desktop/spatial','properties/movable','properties/rotatable',
  'properties/storable','properties/flat','core/material','core/mark','core/mark-cache','core/surface','materials/paper','properties/ink',
  'marks/graphite','marks/stamp','properties/stampable',
  'properties/writable','properties/reversible','entities/stamp/press','entities/leaf/leaf'])
  require('../'+path);
const H=Hall;
H.bookCover={w:100,h:150};
H.bookPaper={sheets:{}};
require('../entities/book/bookmarks');
function volume(id){
  const book=H.entity({id,w:200,h:150,state:{page:1},properties:{writable:true}});
  book.binding=H.bookBinding(book,[{},{}]);
  return book;
}
const a=volume('A'),b=volume('B');
const page=H.surface(b,'second',{properties:{writable:true}});
H.leafOutlines={test:'0,0'};
const leaf=H.leaf({id:'marker',name:'test',w:30,h:40,art:{file:'test',scale:1,x:0,y:0},
  stem:{x:0,y:0,dx:1,dy:-1},spine:20});
const tray=H.entity({id:'dish',w:100,h:100,properties:{stampable:{restOnly:true}}});
const stamp=H.createStamp({id:'seal',tray,design:{},body:{diameter:70,
  held:()=>({w:40,h:60,draw(){}})}});
const base={};
for(const [index,id] of [...H.entities.keys()].entries())
  base[id]={x:160+index*120,y:200,angle:0,size:1};
const desk={items:[],layout:{width:900,height:600,base},say:m=>messages.push(m)};
const shelf={items:[],repack(){}};
desk.relations=H.relations(desk);
const storage=H.persistence(desk,shelf,H.entities,()=>{});
storage.load();
const ink={type:'stamp',back:false,x:1,y:2,angle:0,ink:.2,size:1};
leaf.addMark({...ink});
b.binding.place(leaf,32,68,.42);
assert(!a.binding.restore(leaf),'Even the same page number cannot bind the wrong volume');
a.binding.prepare([leaf],{page:0})();
assert.equal(leaf.support,b);
stamp.releaseSupport();
stamp.x=500;
stamp.state.ink=.46;
a.x=100;
storage.save();
storage.saveLayout();
const layout=read(preferred),pose=id=>layout.items.find(i=>i.id===id);
assert.deepEqual(pose(leaf.id).attachment,{host:'B',page:1,x:32,y:68,angle:.42});
assert(!/"(marks|pages|state|ink|reverse)"/.test(disk.get(preferred)));
const trace=page.write(2);
trace({x:15,y:25});trace({x:50,y:32});trace(null);
const line=structuredClone(page.marks);
a.binding.place(leaf,-16,60,.7);
leaf.setSide(true);
stamp.state.ink=.23;
tray.addMark({...ink});
a.x=245;
b.state.page=0;
storage.save();
storage.load();
assert.equal(leaf.support,a);
assert.equal(a.x,245);
assert.deepEqual(page.marks,line);
const latest=page.marks;
storage.arrange();
assert.equal(page.marks,latest);
assert.equal(a.x,100);
assert.equal(leaf.support,b);
assert.equal(leaf.state.bookmark.page,1);
assert(leaf.under && leaf.visibleMask && leaf.state.reverse);
assert.deepEqual(leaf.marks,[ink]);
assert.equal(stamp.support,null);
assert.equal(stamp.state.ink,.23);
assert.deepEqual(tray.marks,[ink]);
storage.load();
assert.equal(leaf.support,b);
assert.equal(b.state.page,0);
assert.deepEqual(page.marks,line);
storage.arrange(true);
assert.equal(leaf.support,null);
assert(!leaf.under && !leaf.visibleMask && !leaf.state.bookmark);
assert.equal(a.x,160);
assert.equal(stamp.support,tray);
assert.equal(stamp.state.ink,.23);
assert.deepEqual(tray.marks,[ink]);
assert.deepEqual(read(preferred),layout);
storage.load();
assert.equal(leaf.support,null);
assert.deepEqual(page.marks,line);
storage.arrange();
assert.equal(leaf.support,b);
assert.equal(stamp.support,null);
// A layout referencing a page removed in a newer edition leaves the leaf loose.
const obsolete=read(preferred);
obsolete.items.find(i=>i.id===leaf.id).attachment.page=77;
disk.set(preferred,JSON.stringify(obsolete));
storage.arrange();
assert(!leaf.support && !leaf.state.bookmark);
disk.set(preferred,JSON.stringify(layout));
storage.arrange();
assert.equal(leaf.support,b);
H.entities.delete('B');
storage.arrange();
assert(!leaf.support && !leaf.state.bookmark);
assert.deepEqual(leaf.marks,[ink]);
// Preserve an unsaved wheel change on page hide, but never write a preset implicitly.
const previous=disk.get(preferred);
storage.coalesce(a,250,()=>{a.angle=.28;});
storage.flush();
assert.equal(read(current).items.find(i=>i.id==='A').turn,.28);
assert.equal(disk.get(preferred),previous);
disk.delete(preferred);
storage.arrange();
assert.equal(a.x,160);
assert.equal(stamp.state.ink,.23);
assert.deepEqual(read(current).items.find(i=>i.id==='dish').marks,[ink]);
// A visiting item remains in the live layout across resizes, including its stacking order.
const visitor=H.entity({id:'visitor',w:160,h:90,transient:true,state:{message:'private'}});
desk.items.push(Object.assign(visitor,{x:375,y:250,angle:0,size:1}));
const live=storage.arrangement.capture();
assert.equal(live.items.at(-1).id,'visitor');
storage.arrangement.apply(live);
assert.equal(desk.items.at(-1),visitor);
storage.save();
storage.saveLayout();
for(const key of [current,preferred])assert.doesNotMatch(disk.get(key),/visitor|private/);
localStorage.setItem=()=>{throw Error('quota');};
storage.saveLayout();
assert.match(messages.at(-1),/无法保存布局/);
storage.arrange(true);
assert.match(messages.at(-1),/无法保存到浏览器/);
console.log('Hall OK: independent layouts, two books, missing carrier, page ink, stamp seating and quota.');
