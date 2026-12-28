(() => {
  'use strict';
  Hall.properties.movable=item=>{
    item.move=(x,y,group,layout)=>{
      let dx=x-item.x,dy=y-item.y;
      for(const i of group){
        const bounds=Hall.positionBounds(i,layout);
        dx=Hall.clamp(dx,Math.min(bounds.left-i.x,0),Math.max(bounds.right-i.x,0));
        dy=Hall.clamp(dy,Math.min(bounds.top-i.y,0),Math.max(bounds.bottom-i.y,0));
      }
      for(const i of group){i.x+=dx;i.y+=dy;}
    };
  };
})();
