(() => {
  'use strict';
  Hall.properties.rotatable=item=>{
    item.turn=(radians,group)=>{
      const cos=Math.cos(radians),sin=Math.sin(radians);
      for(const i of group){
        const dx=i.x-item.x,dy=i.y-item.y;
        i.x=item.x+dx*cos-dy*sin;
        i.y=item.y+dx*sin+dy*cos;
        i.angle+=radians;
      }
    };
  };
})();
