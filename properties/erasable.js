(() => {
  'use strict';
  Hall.properties.erasable=surface=>{
    Hall.markSurface(surface);
    surface.erase=(point,previous=point)=>{
      if(!point)return;
      const cut=[previous.x,previous.y,point.x,point.y];
      surface.editMarks((type,mark)=>type?.erase?.(mark,cut));
    };
  };
})();
