(() => {
  'use strict';
  Hall.properties.movable=item=>{
    item.move=(x,y,group,bounds)=>{
      let dx=x-item.x,dy=y-item.y;
      for(const i of group){
        const m=Math.min(38,Math.min(i.w,i.h)*i.size*.28);
        dx=Hall.clamp(dx,Math.min(m-i.x,0),Math.max(bounds.width-m-i.x,0));
        dy=Hall.clamp(dy,Math.min(m-i.y,0),Math.max(bounds.height-m-i.y,0));
      }
      for(const i of group){i.x+=dx;i.y+=dy;}
    };
  };
})();
