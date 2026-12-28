(() => {
  'use strict';
  Hall.properties.stampable=(surface,options)=>{
    surface.imprintKind=options.kind || 'paper';
    surface.stamp=(point,{size,angle,ink,design,mask,area,drops,
      kind=surface.imprintKind,back=!!surface.state?.reverse,mirrored=false})=>{
      if(!(ink>0))return;
      const mark={...point,back,size,angle,design,kind,mirrored,ink};
      if(mask)mark.mask=mask;
      if(area!==undefined)mark.area=area;
      if(drops)mark.drops=drops;
      surface.marks.push(mark);
      surface.invalidate();
    };
  };
})();
