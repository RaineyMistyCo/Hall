(() => {
  'use strict';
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
