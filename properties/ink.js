// One unit fills a clean die. Amounts travel between surfaces, whereas
// opacity depends on how much of the footprint actually touched.
(() => {
  'use strict';
  const H=window.Hall;
  const rates={paper:.30,metal:.22,blot:.55};
  const cutoff=.01;
  const capacity=(kind,area=1)=>rates[kind]*area;
  const transfer=(load,kind,area)=>load*capacity(kind,area);
  // Older impressions stored opacity directly.
  const density=mark=>H.clamp(mark.kind?
    mark.ink/capacity(mark.kind,mark.area):mark.ink,0,1);
  H.ink={cutoff,transfer,density};

  // A sheet turns over its local vertical axis. The back's origin, angle
  // and parity must all reflect together, including any clipped footprint.
  H.properties.absorbent=sheet=>{
    sheet.needsRelight=()=>sheet.marks.some(m=>m.kind==='metal' && !!m.back===!!sheet.state.reverse);
    sheet.absorb=(source,mark,drops,ink)=>{
      const center=H.localPoint(sheet,H.globalPoint(source,mark));
      sheet.stamp({x:sheet.w-center.x,y:center.y},{
        kind:'metal',design:mark.design,ink,drops,mask:mark.mask,
        back:!sheet.state.reverse,mirrored:!mark.mirrored,
        size:mark.size*source.size/sheet.size,
        angle:sheet.angle-source.angle-mark.angle
      });
    };
  };

  // A drop is indivisible in space. Only its ink is split. Preserve the
  // sampled pattern in die coordinates so neither side re-rolls on reload.
  const probe=document.createElement('canvas').getContext('2d');
  function blot(source,path,mark,above){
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
      const sheet=above(H.globalPoint(source,p));
      const moved=transfer(level,'blot');
      if(!sheet?.absorb || moved<cutoff){remaining.push(drop);continue;}
      if(!batches.has(sheet))batches.set(sheet,{drops:[],weight:0});
      const batch=batches.get(sheet);
      batch.drops.push([x,y,r,moved]);
      batch.weight+=r*r*moved;
      remaining.push([x,y,r,level-moved]);
    }
    if(!batches.size)return mark;
    const amount=mark.kind?mark.ink:transfer(mark.ink,'metal');
    let left=amount;
    for(const [sheet,batch] of batches){
      const ink=amount*batch.weight/total;
      sheet.absorb(source,mark,batch.drops,ink);
      left-=ink;
    }
    return {...mark,kind:'metal',mirrored:!!mark.mirrored,ink:left,drops:remaining};
  }
  H.properties.wetInk=surface=>{
    surface.transferTo=(source,path,above)=>{
      const marks=surface.marks;
      for(let i=0;i<marks.length;i++){
        const old=marks[i],next=blot(source,path,old,above);
        if(next!==old){marks[i]=next;surface.invalidate();}
      }
    };
  };
})();
