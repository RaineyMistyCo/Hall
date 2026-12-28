(() => {
  'use strict';
  Hall.properties.stampable=(surface,options)=>{
    surface.stamp=(point,{size,angle,ink})=>{
      surface.marks.push({...point,back:!!surface.state?.reverse,size,angle,
        ink:ink*(options.opacity??1)});
      surface.invalidate();
    };
  };
})();
