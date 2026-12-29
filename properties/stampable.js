(() => {
  'use strict';
  Hall.registerMark(m=>!m.points && [m.x,m.y,m.size,m.angle,m.ink].every(Number.isFinite) &&
      (!m.kind || ['paper','metal'].includes(m.kind)) &&
      (m.area===undefined || (Number.isFinite(m.area) && m.area>0 && m.area<=1)) &&
      (!m.drops || (Array.isArray(m.drops) && m.drops.every(d=>
        Array.isArray(d) && d.length===4 && d.every(Number.isFinite) && d[2]>0 && d[3]>=0 && d[3]<=1))) &&
      (!m.mask || (m.mask.n>0 && Array.isArray(m.mask.spans) && m.mask.spans.length%3===0 &&
        m.mask.spans.every(Number.isFinite))));
  Hall.properties.stampable=(surface,options)=>{
    surface.imprintKind=options.kind || 'paper';
    const deposit=(point,{size,angle,ink,design,mask,area,drops,
      kind=surface.imprintKind,back=!!surface.state?.reverse,mirrored=false})=>{
      if(!(ink>0))return;
      const mark={...point,back,size,angle,design,kind,mirrored,ink};
      if(!drops)mark.capacity=Hall.ink.transfer(1,kind,area);
      if(mask)mark.mask=mask;
      if(area!==undefined)mark.area=area;
      if(drops)mark.drops=drops;
      surface.marks.push(mark);
      surface.invalidate();
    };
    if(options.restOnly)surface.restStamp=deposit;
    else surface.stamp=deposit;
  };
})();
