// One unit fills a clean die. Amounts travel between surfaces, whereas
// opacity depends on how much of the footprint actually touched.
(() => {
  'use strict';
  const H=window.Hall;
  const rates={paper:.15,metal:.11,blot:.55};
  const oldRates={paper:.30,metal:.22};
  const cutoff=.10,trace=.05;
  const capacity=(kind,area=1)=>rates[kind]*area;
  const transfer=(load,kind,area)=>load*capacity(kind,area);
  // Preserve the original strength of older impressions when tuning pickup.
  function density(mark){
    if(!mark.kind)return H.clamp(mark.ink,0,1);
    const full=mark.capacity ?? oldRates[mark.kind]*(mark.area??1);
    return H.clamp(mark.ink/full,0,1);
  }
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
      if(!sheet?.absorb){remaining.push(drop);continue;}
      // Pick up the final film instead of leaving a permanent faint dot.
      // Untouched neighbours keep their full load, even on a partial print.
      const share=transfer(level,'blot');
      const moved=level-share < trace ? level : share;
      if(!batches.has(sheet))batches.set(sheet,{drops:[],weight:0});
      const batch=batches.get(sheet);
      batch.drops.push([x,y,r,moved]);
      batch.weight+=r*r*moved;
      if(level>moved)remaining.push([x,y,r,level-moved]);
    }
    if(!batches.size)return mark;
    const amount=mark.kind?mark.ink:transfer(mark.ink,'metal');
    let left=amount;
    for(const [sheet,batch] of batches){
      const ink=amount*batch.weight/total;
      sheet.absorb(source,mark,batch.drops,ink);
      left-=ink;
    }
    if(!remaining.length || left<=0)return null;
    return {...mark,kind:'metal',mirrored:!!mark.mirrored,ink:left,drops:remaining};
  }
  H.properties.wetInk=(surface,{recessArea})=>{
    surface.transferTo=(source,path,above)=>{
      const marks=surface.marks;
      // A wide sheet bridges the rim. Compare whole footprints in desk units,
      // never just the overlapping patch or a rotated bounding rectangle.
      const maxArea=recessArea && recessArea*source.size**2*1.15;
      const contact=maxArea?point=>{
        const sheet=above(point);
        if(sheet && sheet.w*sheet.h*sheet.size**2<=maxArea)return sheet;
      }:above;
      for(let i=marks.length-1;i>=0;i--){
        const old=marks[i],next=blot(source,path,old,contact);
        if(next===old)continue;
        if(next)marks[i]=next;
        else marks.splice(i,1);
        surface.invalidate();
      }
    };
  };
})();
