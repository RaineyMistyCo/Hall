(() => {
  'use strict';
  const H=window.Hall;
  // A drop is indivisible in space. Only its ink is split. Preserve the
  // sampled pattern in die coordinates so neither side re-rolls on reload.
  const probe=document.createElement('canvas').getContext('2d');
  function transfer(mark,source,path,above){
    const drops=H.oilDrops(mark),batches=new Map(),remaining=[];
    const cos=Math.cos(mark.angle)*mark.size,sin=Math.sin(mark.angle)*mark.size;
    const clip=mark.mask && H.stampCoverage(mark.mask);
    let total=0;
    for(const drop of drops){
      const [x,y,r,level]=drop;
      if(clip && !probe.isPointInPath(clip,x,y))continue;
      const dx=mark.mirrored?-x:x;
      const p={x:mark.x+dx*cos-y*sin,y:mark.y+dx*sin+y*cos};
      if(!probe.isPointInPath(path,p.x,p.y))continue;
      // Ink mass is proportional to the footprint area times the local load.
      total+=r*r*level;
      const receiver=above(H.globalPoint(source,p))?.absorb;
      const moved=receiver?.pickup(level);
      if(!moved){remaining.push(drop);continue;}
      if(!batches.has(receiver))batches.set(receiver,{drops:[],weight:0});
      const batch=batches.get(receiver);
      batch.drops.push([x,y,r,moved]);
      batch.weight+=r*r*moved;
      if(level>moved)remaining.push([x,y,r,level-moved]);
    }
    if(!batches.size)return;
    const amount=mark.ink;
    let left=amount;
    for(const [receiver,batch] of batches){
      const ink=amount*batch.weight/total;
      receiver.receive(source,mark,batch.drops,ink);
      left-=ink;
    }
    if(!remaining.length || left<=0)return null;
    return {...mark,mirrored:!!mark.mirrored,ink:left,drops:remaining};
  }
  H.defineMark('wet-ink',{
    legacy:(m,material)=>!m.points && material.impression==='wet-ink' && (!m.kind || m.kind==='metal'),
    validate:m=>H.ink.validPrint(m) && (!m.drops || H.ink.validDrops(m.drops)),
    draw:H.drawDrops,
    rasterBounds:H.dropBounds,
    lightBounds:H.dropLights,
    // Transfer keeps untouched bead records by identity. The old footprint
    // includes the final bead even when the entire mark has been picked up.
    damage:(mark,next)=>H.dropBounds(mark,next && new Set(next.drops)),
    // The oldest brass saves stored relative density instead of ink mass.
    migrate:(m,material)=>!m.kind && !m.capacity?{ink:m.ink*material.rate,capacity:material.rate}:null,
    relight:true,
    transfer
  });
})();
