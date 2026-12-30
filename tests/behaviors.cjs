// Run with Node alone. Exercise the actual property, entity and link code.
const assert=require('node:assert/strict');
global.window=global;
global.document={
  currentScript:{src:'file:///coins.js'},
  createElement:()=>({dataset:{},append(){},setAttribute(k,v){this[k]=String(v);}})
};
global.Image=class {decode(){return Promise.resolve();}};
require('../core/entity');
require('../properties/reversible');
require('../core/view');
const H=Hall;
let flying=false,stops=0;
H.shapes={
  circle(){},
  piece:(id,name,w,h,path,paint,spec)=>H.entity({id,name,w,h,...spec}),
  cut:(id,name,x,y,w,h,path,spec)=>H.entity({id,name,w,h,...spec})
};
H.coin={diameter:96,metal:()=>({flying:()=>flying,stop(){stops++;flying=false;},toss(){}})};
require('../entities/coins/coins');
require('../publishing/imprints');
H.Page=require('../core/page');
require('../core/print');
global.Path2D=class {addPath(){} roundRect(){}};
global.DOMMatrix=class {translate(){return this;} rotate(){return this;}};
require('../entities/card/paper');
require('../entities/card/card');
const coin=H.entities.get('copper'),card=H.entities.get('card');
const edits=[],raised=[];
let joined=false;
const desk={
  items:[coin,card],bundle:[],
  edit(fn){edits.push(true);fn();},
  raise(i){raised.push(i);},
  context(i){return {joined:()=>joined,raise:()=>this.raise(i),edit:this.edit,save(){}};}
};
const tap=(i,p)=>i.interact(p,desk.context(i)).tap?.();
flying=true;
tap(coin,{x:48,y:48});
coin.perform('primary',desk.context(coin));
assert.equal(coin.state.reverse,false);
assert.equal(edits.length,0);
coin.reset({reverse:true});
assert.equal(stops,1);
tap(coin,{x:48,y:48});
assert.equal(coin.state.reverse,false);
coin.interact({},desk.context(coin)).doubleTap();
assert(coin.nextFlip);
coin.reset();
assert.equal(coin.nextFlip,null);

joined=true;
tap(card,{x:40,y:40});
assert.equal(card.state.reverse,false);
assert.equal(edits.length,1,'A clipped card cannot flip');
joined=false;
tap(card,{x:40,y:40});
assert.equal(raised.at(-1),card);
assert.equal(card.state.reverse,true);
const visits=[];
document.createElement=()=>({dataset:{},append(){},click(){visits.push(this.href);}});
joined=true;
const [x,y,w,h]=H.printPages['card.back'].links[0].rect;
tap(card,{x:x+w/2,y:y+h/2});
assert.deepEqual(visits,[H.printPages['card.back'].links[0].href],'A visible link still works on a clipped sheet');
assert.equal(card.state.reverse,true);
joined=false;
tap(card,{x:40,y:40});
assert.equal(card.state.reverse,false);

// A third-party property must not replace unrelated actions or wrap reset.
const calls=[];
H.properties.extra=item=>item.addBehavior({
  interact(){return {secondary:()=>calls.push('extra')};},
  beforeReset(){calls.push(this.state.reverse);},
  afterReset(){calls.push(this.state.reverse);}
});
for(const properties of [
  {extra:true,reversible:{links:[]}},
  {reversible:{links:[]},extra:true}
]){
  const i=H.entity({id:'fixture-'+Object.keys(properties)[0],name:'Fixture',w:10,h:10,
    state:{reverse:false},properties,
    interact(){return {inspect:()=>calls.push('inspected')};}
  });
  const ctx=desk.context(i);
  i.perform('primary',ctx);
  i.perform('secondary',ctx);
  i.interact({x:5,y:5},ctx).inspect();
  i.reset();
  assert.deepEqual(calls.splice(0),['extra','inspected',true,false]);
}
const conflict=H.entity({id:'conflict',properties:{extra:true},interact:()=>({secondary(){}})});
assert.throws(()=>conflict.interact({},{}),/duplicate action secondary/);
const custom=H.entity({id:'reader',state:{pages:['index'],reverse:{gear:2},marks:12}});
const customState=structuredClone(custom.state);
custom.restore(custom.snapshot());
assert.deepEqual(custom.state,customState);
const independent=H.entity({id:'clock',state:{hour:12}});
independent.addBehavior({
  serialize(state){state.hour%=12;},
  deserialize(state){if(!Number.isFinite(state.hour))delete state.hour;}
});
const record=independent.snapshot();
assert.equal(record.state.hour,0);
assert.equal(independent.state.hour,12);
independent.restore(record);
assert.equal(independent.state.hour,0);
independent.restore({state:{hour:'invalid'}});
assert.equal(independent.state.hour,12);
console.log('Hall OK: composed actions, reset hooks, coin guard, clipping and printed links.');
