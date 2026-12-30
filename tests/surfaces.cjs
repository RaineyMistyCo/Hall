// Real surface, die sampling, pressure and contact code with a fixed raster.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const near=(a,b)=>assert(Math.abs(a-b)<1e-9,a+' != '+b);
let layers=0,gradients=0;
const deposits=[],clears=[];
function context(canvas){
  return {canvas,save(){},restore(){},beginPath(){},rect(){},clip(){},translate(){},scale(){},rotate(){},
    arc(){},fill(){},fillRect(){},setTransform(){},isPointInPath:()=>true,
    clearRect(...rect){clears.push({canvas,rect});},
    drawImage(image,x,y,w,h){if(w===120 && h===120)deposits.push({canvas,image,x,y});},
    createRadialGradient(){gradients++;return {addColorStop(){}};},
    getImageData(x,y,w,h){
      const data=new Uint8ClampedArray(w*h*4);
      for(let i=0;i<w*h;i++)if(Math.hypot(i%w-w/2,Math.floor(i/w)-h/2)<24)data[i*4+3]=255;
      return {data};
    }
  };
}
global.window=global;
global.document={createElement:()=>({dataset:{},append(){},insertAdjacentHTML(){},getContext(){
  if(!this.ctx && this.width===360)layers++;
  return this.ctx??=context(this);
}})};
global.Path2D=class {arc(){} rect(){}};
const scripts=fs.readFileSync(require.resolve('../index.html'),'utf8');
for(const [,file] of scripts.matchAll(/src="((?:core\/(?:entity|properties|art|surface|material|mark|mark-cache)|(?:properties|materials|marks)\/[\w-]+|desktop\/spatial|entities\/stamp\/press)\.js)/g))
  require('../'+file);
const H=Hall,design=H.stampDesign('disk',()=>{});
const piece=(id,properties,material)=>Object.assign(
  H.entity({id,w:130,h:130,material,properties}),{x:0,y:0,size:1,angle:0});
const tray=piece('tray',{stampable:{restOnly:true},wetInk:true},'brass');
const note=piece('note',{...H.paper,absorbent:true});
const s=H.createStamp({id:'test',tray,design,body:{diameter:107,held:()=>({w:1,h:1,draw(){}})}});
Object.assign(s,{size:1,angle:.3});
const tool=s.interact({},{}).carry;
assert(!('tools' in s) && !('apply' in tool));
tool.putDown();
const original=tray.marks[0];
near(original.ink,.055);
near(s.state.ink,.945);
const dots=H.oilDrops(original);
assert.equal(dots.length,10);
assert.deepEqual(dots[0],[4.833333333333333,2.5,.8142089125079414,.5]);
assert.deepEqual(dots.at(-1),[-6.833333333333333,3.1666666666666665,.30473785412436505,.5]);
const snapshot=()=>JSON.parse(JSON.stringify(tray.snapshot()));
assert.equal(layers,1,'Sampling only needs the die, not a body or a highlight film');
assert(!tray.stamp && tray.restStamp && original.type==='wet-ink');
const saved=snapshot();
tray.restore(saved);
assert.deepEqual(H.oilDrops(tray.marks[0]),dots);
tray.transferTo(tray,{},p=>p.x>0?note:null);
const stain=note.marks[0],left=tray.marks[0];
assert(stain.back && stain.mirrored && stain.drops.length>0 && stain.drops.length<dots.length);
assert.equal(stain.type,'blot');
assert.equal(left.type,'wet-ink');
assert.equal(layers,1,'Physical transfer must not rasterize any mark');
near(stain.angle,-.3);
near(stain.ink+left.ink,.055);
assert(stain.drops.every(d=>d[3]===.275));
for(let i=0;i<10;i++)tray.transferTo(tray,{},()=>note);
assert.equal(tray.marks.length,0);
near(note.marks.reduce((sum,m)=>sum+m.ink,0),.055);
const write=note.write(2);
write({x:5,y:6},{pressure:.8});write(null);
note.erase({x:5,y:6});
assert(note.marks.every(m=>!m.points));
const page=H.surface(note,'inner',{properties:H.paper});
assert.equal(page.material.id,'paper');
assert.equal(H.surface(note,'inner'),page);
const hit={surface:page,point:{x:5,y:8},area:.5,angle:0};
tool.begin({point:hit.point,hit},{edit:fn=>fn(),disk:()=>[hit]});
near(page.marks[0].ink,.945*.15*.5);
near(s.state.ink+page.marks[0].ink,.945);
const state=JSON.parse(JSON.stringify(note.snapshot()));
note.reset();
assert.equal(page.marks.length,0);
note.restore(state);
assert.deepEqual(JSON.parse(JSON.stringify(note.snapshot())),state);

// Both legacy types were called "metal". The material, not the presence
// of beads or a mirror flag, distinguishes wet residue from absorbed ink.
const legacy=({type,...fields})=>({...fields,kind:'metal'});
const old=legacy(stain);
const box=piece('box',{});
const lid=H.surface(box,'inside',{material:'brass',properties:{stampable:true,wetInk:true}});
const label=H.surface(box,'label',{properties:H.paper});
box.restore({state:{pages:{inside:[legacy(left)],label:[old,{...old,drops:[[0,0,-1,.4]]}]}}});
assert.equal(lid.marks[0].type,'wet-ink');
assert.equal(label.marks.length,1);
assert.equal(label.marks[0].type,'blot');
assert.deepEqual(label.marks[0].drops,stain.drops);
assert(!H.markType(label.marks[0]).transfer);
near(H.ink.density({kind:'paper',ink:.15}),.5);
near(H.ink.density({kind:'metal',ink:.11}),.5);
tray.restore({marks:[{x:65,y:65,angle:.3,size:1,ink:.5,design:design.id}]});
near(tray.marks[0].ink,.055);
assert.deepEqual(H.oilDrops(tray.marks[0]),dots);
note.restore({marks:[old]});
assert(!note.needsRelight());
assert(tray.needsRelight());
const canvas=context({style:{}}),images=[];
canvas.drawImage=(image,x,y,w,h)=>images.push({image,x,y,w,h});
function paint(surface,angle){
  images.length=0;
  H.drawMarks(canvas,surface,null,angle);
  return images.slice();
}
assert.deepEqual(paint(note,0),[]);
note.state.reverse=true;
assert.equal(paint(note,0).length,1);
assert.deepEqual(paint(note,0),paint(note,1));
assert.equal(deposits.length,1,'No glints or relighting on the dry face');
const [first]=paint(tray,0);
assert.equal(first.image.width,first.w*6);
assert.equal(first.image.height,first.h*6);
const [oil,glint]=deposits.slice(-2);
assert.equal(glint.canvas,first.image);
assert.equal(paint(tray,1)[0].image,first.image);
const [turnedOil,turnedGlint]=deposits.slice(-2);
assert.deepEqual([oil.x,oil.y],[turnedOil.x,turnedOil.y]);
assert.notDeepEqual([glint.x,glint.y],[turnedGlint.x,turnedGlint.y]);
paint(tray,0);

// Extending a layer copies its old pixels and rasterizes only the new mark.
for(let i=0;i<100;i++){
  s.state.ink=1-i*.008;
  s.angle=i*.07;
  tool.putDown();
  const before=deposits.length;
  assert.equal(paint(tray,0).length,1);
  assert.equal(deposits.length-before,2);
}
assert.equal(tray.marks.length,101);
const many=snapshot();
assert(!many.marks.some(m=>m.drops),'Untouched deposits still use a seed');
// Exercise the real lens at rest and in motion, alternating with another
// wet surface. Translations and changes of zoom must never eject the tray.
H.lensFrame={x:35,y:40,r:80};
require('../entities/lens/lens');
const lens=H.entities.get('lens');
Object.assign(lens,{size:1,x:0,y:0,angle:0});
const [inkLayer]=paint(tray,0);
const [lidLayer]=paint(lid,0);
assert.notEqual(inkLayer.image,lidLayer.image);
const warm=gradients;
for(let i=0;i<100;i++){
  lens.x=i;
  tray.x=i*.3;
  images.length=0;
  lens.underlay.draw(canvas,lens,[tray],{width:500,height:500},{wood:{}},!!(i%2));
  assert.equal(images.filter(call=>call.image===inkLayer.image).length,1);
  assert.equal(paint(lid,0)[0].image,lidLayer.image);
}
assert.equal(gradients,warm,'A moving magnifier must not paint a single bead');
tray.angle+=.6;
assert.equal(paint(tray,tray.angle).length,1);
assert(gradients>warm);
assert.equal(layers,3,'One die and two scratch buffers, independent of mark count');
assert.deepEqual(snapshot(),many);
tray.restore(many);
const cold=gradients;
const [restored]=paint(tray,tray.angle);
assert.notEqual(restored.image,inkLayer.image);
assert(gradients>cold);
const total=tray.marks.reduce((sum,m)=>sum+m.ink,0);
note.reset();
for(let i=0;i<10;i++){
  tray.transferTo(tray,{},()=>note);
  paint(tray,tray.angle);
}
assert.equal(tray.marks.length,0);
assert.equal(images.length,0);
near(note.marks.reduce((sum,m)=>sum+m.ink,0),total);

// A partial contact only clears its own neighbourhood. A neighbouring
// impression with no glint must survive both contact and rotation untouched.
const strip=piece('strip',{stampable:true,wetInk:true},'brass');
strip.addMark({...original,drops:[[-5,0,1,.55],[4,0,1,.55]],x:30,angle:0});
strip.addMark({...original,drops:[[0,0,.55,.4]],x:96,angle:0});
const [stripLayer]=paint(strip,0);
let before=gradients;
strip.transferTo(strip,{},p=>p.x < -37?note:null);
assert.equal(paint(strip,0)[0].image,stripLayer.image);
assert.equal(gradients-before,1,'Only the first bead intersects the repair');
const repair=clears.findLast(entry=>entry.canvas===stripLayer.image).rect;
assert(repair[0]+repair[2]<34);
before=gradients;
paint(strip,.9);
assert.equal(gradients-before,2,'Rotation skips regions with no movable light');
assert.equal(paint(strip,.9)[0].image,stripLayer.image);
assert.equal(gradients-before,2);
// The two faces share their owner but never their pixels.
strip.addMark({...original,back:true});
strip.state.reverse=true;
const [reverse]=paint(strip,.9);
assert.notEqual(reverse.image,stripLayer.image);
strip.editMarks(()=>null);
assert.equal(paint(strip,.9).length,0);
strip.state.reverse=false;
assert.equal(paint(strip,.9)[0].image,stripLayer.image);

// A large panel falls back to the full-detail painter. It cannot force
// another surface to evict its layer or choose a lower resolution.
const large=H.surface(box,'large',{material:'brass',bounds:{x:0,y:0,w:320,h:320}});
large.addMark({...original});
for(const angle of [0,.3]){
  const direct=paint(large,angle);
  assert.deepEqual(direct.map(call=>call.image),[oil.image,glint.image]);
  assert.equal(paint(strip,.9)[0].image,stripLayer.image);
}

// A single press splits one initial load by material and exposed fraction.
// Exercise the actual press gesture without substituting a per-hit loop.
const panels=[page,label,lid];
const hits=panels.map((surface,i)=>({surface,point:{x:65,y:65},angle:.15*i,
  area:[.25,.5,.25][i],mask:{n:8,spans:[i,0,4]}}));
s.state.ink=1;
const press=contacts=>tool.begin({point:{x:0,y:0}},{disk:()=>contacts,edit:fn=>fn()});
const counts=panels.map(p=>p.marks.length);
press(hits);
assert.deepEqual(panels.map(p=>p.marks.length),counts.map(n=>n+1));
const prints=panels.map(p=>p.marks.at(-1));
assert.deepEqual(prints.map(m=>m.type),['stamp','stamp','wet-ink']);
for(const [i,m] of prints.entries()){
  assert.deepEqual(m.mask,hits[i].mask);
  near(m.angle,s.angle-hits[i].angle);
  near(m.ink,(i===2 ? .11 : .15)*hits[i].area);
  near(H.ink.density(m),1);
}
near(prints.reduce((sum,m)=>sum+m.ink,s.state.ink),1);

// The stamp owns the guide, even with no desktop or shared pointer.
assert.equal(tool.opacity,0);
const afterPress=s.snapshot();
tool.hover();
assert.equal(tool.opacity,.65);
assert.deepEqual(s.snapshot(),afterPress);
press([hits[0]]);
assert.equal(tool.opacity,0);
tool.rotate(.1);
assert.equal(tool.opacity,.65);
press([hits[0]]);
assert.equal(tool.opacity,0);
tool.held.release();
assert.equal(tool.opacity,Math.min(.65,s.state.ink));
press([hits[0]]);
s.restore(afterPress);
assert.equal(tool.opacity,.65);

// Recesses and occlusion still apply at the first physical contact.
require('../desktop/placement');
const recessed=piece('recessed',{stampable:true,wetInk:{recessArea:10000}},'brass');
const small=piece('small',{...H.paper,absorbent:true});
small.size=.5;
recessed.stamp({x:65,y:65},{angle:0,ink:.11,design:'disk',size:1});
const scene={items:[recessed,note,small],relations:{joined:()=>false}};
const space=H.placement(scene);
const untouched=note.marks.length;
space.land([note,small]);
assert.equal(note.marks.length,untouched);
assert.equal(small.marks.length,0);
scene.items=[recessed,small];
space.land([small]);
near(small.marks[0].ink,.11*.55);
assert.equal(small.marks[0].type,'blot');
assert.deepEqual(JSON.parse(JSON.stringify(small.marks)),small.marks);

// Folded sheets route direct and underside impressions to different panels.
require('../entities/map/folds');
require('../entities/map/paper');
const map=piece('folded',{...H.paper,absorbent:true,markPages:true});
map.state.folds=[{edge:'left',back:false}];
map.state.reverse=false;
map.grid=H.mapFolds.layout(map.state.folds,false);
map.w=map.grid.width;map.h=map.grid.height;
H.mapPaper.bind(map);
map.surface.stamp({x:80,y:80},{size:1,angle:0,ink:.15,design:'disk'});
map.absorb.receive({w:map.w,h:map.h,x:0,y:0,angle:0,size:1},
  {x:80,y:80,angle:0,size:1,design:'disk'},dots,.05);
assert.equal(map.marks.length,0);
assert.equal(Object.keys(map.state.pages).length,2);
assert.deepEqual(Object.values(map.state.pages).flat().map(m=>m.type),['stamp','blot']);
const panelsSaved=structuredClone(map.state.pages);
map.restore(JSON.parse(JSON.stringify(map.snapshot())));
assert.deepEqual({...map.state.pages},panelsSaved);

// An unrelated, independently registered mark can participate without
// the surface, eraser or save system knowing any of its fields.
const calls=[];
H.defineMark('test',{
  validate:m=>Number.isFinite(m.value),
  draw:(_,m)=>calls.push(m.value),
  erase:()=>null
});
label.addMark({type:'test',value:7});
box.restore(JSON.parse(JSON.stringify(box.snapshot())));
paint(label,0);
assert.deepEqual(calls,[7]);
label.erase({x:1,y:2});
assert.deepEqual(label.marks.map(m=>m.type),['blot','stamp']);
assert.throws(()=>H.defineMark('test',{}),/duplicate/);
// A direct mark between two deposits must still see the lower layer alone.
const mixed=H.surface(box,'mixed',{material:'paper'});
H.defineMark('observe',{validate:()=>true,draw:ctx=>{
  assert.equal(ctx,canvas);
  assert.equal(images.length,1);
}});
mixed.addMark({...stain,back:false});
mixed.addMark({type:'observe'});
mixed.addMark({...stain,back:false});
const runs=paint(mixed,0);
assert.equal(runs.length,2);
assert.notEqual(runs[0].image,runs[1].image);
before=gradients;
assert.deepEqual(paint(mixed,.8),runs);
assert.equal(gradients,before);
console.log('Hall OK: 101 deposits, 100 lens moves without resampling, local repair and relighting, independent faces, legacy ink and conserved transfer.');
