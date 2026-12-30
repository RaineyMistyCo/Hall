// Run with Node. Use one illustration across two panels, a separate caption
// on the right and a loose proof that has not been assigned to any paper.
'use strict';
const assert=require('node:assert/strict');
global.window=global;
const H=global.Hall={Page:require('../core/page')};
require('../core/print');
require('../press/proof');

const outline={},stock={
  width:305,height:405,path:outline,assets:{paper:'stock.png'},
  draw:c=>c.events.push('stock'),finish:c=>c.events.push('seam')
};
const left=H.Paper.define({...stock,pages:[{page:'spread',source:[0,0,305,405]}]});
const right=H.Paper.define({...stock,pages:[
  {page:'spread',source:[305,0,305,405]},
  {page:'caption',target:[5,20,50,40]}
]});
const book={pages:[
  {id:'spread',width:610,height:405,description:'picture',links:[
    {rect:[285,24,40,10],label:'crossing',to:'world'},
    {rect:[410,55,25,10],label:'right only',to:'museum'}
  ]},
  {id:'caption',width:100,height:20,description:'line',links:[
    {rect:[0,2,30,6],label:'above',href:'file.vcf',download:true}
  ]},
  {id:'loose',width:50,height:50}
]};
const original=structuredClone(book);
const context=()=>({
  events:[],clips:[],save(){},restore(){},beginPath(){},clip(){},translate(){},scale(){},clearRect(){},
  fillRect(...args){this.events.push([this.fillStyle,...args]);},
  rect(...args){this.clips.push(args);},
  drawImage(image,...args){this.events.push([image.id,...args]);}
});
const bitmap=({id,width,height})=>({id,width:width*3,height:height*3});

async function proofs(){
  // No published registry exists in the proof tab.
  const layouts=[],rasters=[];
  global.PressPrinter={
    layout(page){layouts.push(page.id);return {imprint:page};},
    async raster({imprint}){rasters.push(imprint.id);return bitmap(imprint);}
  };
  H.loadArt=async()=>({});
  const run=new ProofRun(book);
  const c=context();
  const separate=await run.draw(c,'spread',run.fragments('spread'));
  assert.deepEqual(c.clips,[[0,0,305,405],[305,0,305,405]]);
  assert.deepEqual(c.events,[
    'stock',['spread',0,0,915,1215,0,0,305,405],'seam',
    'stock',['spread',915,0,915,1215,0,0,305,405],['caption',5,20,50,40],'seam'
  ]);
  const onlyInk=context(),onlyBackground=context();
  separate(onlyInk,'type');
  separate(onlyBackground,'base');
  assert.deepEqual(onlyInk.clips,c.clips);
  assert.deepEqual(onlyInk.events,[
    ['#fff',0,0,305,405],['spread',0,0,915,1215,0,0,305,405],
    ['#fff',0,0,305,405],['spread',915,0,915,1215,0,0,305,405],['caption',5,20,50,40]
  ]);
  assert.deepEqual(onlyBackground.events,['stock','stock']);
  await run.draw(context(),'caption',run.fragments('caption'));
  const unbound=context();
  await run.draw(unbound,'loose',run.fragments('loose'));
  assert.deepEqual(unbound.events,[['loose',0,0,50,50]]);
  assert.deepEqual(layouts,['spread','caption','loose']);
  assert.deepEqual(rasters,layouts);
  const ink=await run.ink('spread');
  await run.dispose();
  assert.equal(ink.width,0);
  const next=structuredClone(book);
  next.pages[1].description='revised';
  const revised=new ProofRun(next,book);
  assert(!revised.unchanged('spread'));
  assert(!revised.unchanged('caption'));
  assert(revised.unchanged('loose'));
}

function desk(){
  H.printPages=Object.fromEntries(book.pages.map(page=>[page.id,{...page,file:page.id+'.png'}]));
  const a=left.print(),b=right.print();
  assert.equal(a.layers[0].page,b.layers[0].page);
  assert.equal(a.layers[0].page,H.page('spread'));
  assert.deepEqual(a.links.map(l=>l.rect),[[285,24,20,10]]);
  assert.deepEqual(b.links.map(l=>l.rect),[[5,24,15,12],[0,24,20,10],[105,55,25,10]]);
  assert.equal(b.description,'picture · line');
  assert.equal(a.linkAt({x:4,y:29}),undefined);
  assert.equal(b.linkAt({x:4,y:29}).to,'world');
  assert.equal(b.linkAt({x:6,y:29}).download,true);
  assert.equal(b.linkAt({x:21,y:29}),undefined);
  assert.equal(b.linkAt({x:108,y:56}).to,'museum');
  assert.deepEqual(b.assets,{paper:'stock.png','page:spread':'spread.png','page:caption':'caption.png'});
  const c=context();
  b.paint(c,{'page:spread':bitmap(book.pages[0]),'page:caption':bitmap(book.pages[1])});
  assert.deepEqual(c.events,['stock',['spread',915,0,915,1215,0,0,305,405],['caption',5,20,50,40],'seam']);

  const bleed=H.page('caption').place({target:[-10,-4,100,40]},stock);
  assert.deepEqual(bleed.source,[10,2,90,18]);
  assert.deepEqual(bleed.target,[0,0,90,36]);
  assert.deepEqual(bleed.links[0].rect,[0,0,20,12]);
  assert.equal(bleed.project([0,1,10,5]),null);
  const blank=new H.Paper(stock).print();
  assert.deepEqual(blank.layers,[]);
  assert.deepEqual(blank.assets,stock.assets);
  assert.throws(()=>new H.Paper({...stock,pages:['absent']}).print(),/Missing page/);
  assert.throws(()=>H.page('caption').place({source:[1,0,100,20]},stock),/outside page/);
  assert.throws(()=>H.page('caption').place({target:[306,0,100,20]},stock),/outside paper/);
  assert.throws(()=>H.page('caption').place({source:[0,0,NaN,1]},stock),/rectangle/);
  assert.throws(()=>new H.Page('flow',{width:30,height:40,html:'<i/>'}).place({},stock),/HTML/);
  assert.deepEqual(book,original);
}

// The real object declarations must register without the desk, imprints
// or manuscripts. Every present-day flat print still covers its whole face.
function realPaper(){
  delete H.printPages;
  global.Path2D=class {addPath(){} roundRect(){}};
  global.DOMMatrix=class {translate(){return this;} rotate(){return this;} scale(){return this;}};
  global.document={currentScript:{src:'file:///paper.js'},createElement:()=>({
    getContext:()=>({scale(){},translate(){},fill(){}})
  })};
  H.shapes={deckle:()=>({})};
  H.passportPrint={};
  for(const entity of ['card','ticket','postcards','passport'])require('../entities/'+entity+'/paper');
  for(const module of ['map/folds','map/print','book/paper','book/print','note/paper','ink/paper','guide/paper'])
    require('../entities/'+module);
  require('../publishing/imprints');
  for(const [id,imprint] of Object.entries(H.printPages)){
    const papers=H.Paper.forPage(id);
    if(imprint.html){assert.equal(papers.length,0);continue;}
    assert.equal(papers.length,1,id);
    const face=papers[0].print();
    assert.deepEqual(face.links,imprint.links,id);
    assert.equal(face.description,imprint.description);
    assert.deepEqual(face.layers[0].target,[0,0,imprint.width,imprint.height]);
    const calls=[];
    face.layers[0].draw({drawImage:(...args)=>calls.push(args)},id);
    assert.deepEqual(calls,[[id,0,0,imprint.width,imprint.height]]);
  }
}

proofs().then(()=>{
  desk();
  realPaper();
  console.log('Pages OK: independent proofs, layered paper, spreads, clipping, links and 3x sampling.');
});
