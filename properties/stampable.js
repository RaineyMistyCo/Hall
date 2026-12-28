(() => {
  'use strict';
  Hall.properties.stampable=(surface,options)=>{
    surface.stamp=(point,{size,angle,ink,design})=>{
      if(!(ink>0))return;
      surface.marks.push({...point,back:!!surface.state?.reverse,size,angle,design,
        ink:ink*(options.opacity??1)});
      surface.invalidate();
    };
  };
})();
