(() => {
  'use strict';
  Hall.properties.stampable=(surface,options)=>{
    Hall.markSurface(surface);
    const {impression,rate}=surface.material;
    if(!impression || !(rate>0))throw Error('Material cannot receive a stamp: '+surface.material.id);
    surface.stampAmount=(load,area=1)=>load*(rate*area);
    const deposit=(point,{size,angle,ink,design,mask,area,back,mirrored=false})=>{
      if(!(ink>0))return;
      const mark={type:impression,...point,back,size,angle,design,mirrored,ink,
        capacity:surface.stampAmount(1,area)};
      if(mask)mark.mask=mask;
      if(area!==undefined)mark.area=area;
      Hall.ink.deposit(surface,mark);
    };
    if(options.restOnly)surface.restStamp=deposit;
    else surface.stamp=deposit;
  };
})();
