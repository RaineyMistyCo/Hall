(() => {
  'use strict';
  // Remove a graphite stroke, including sparse segments. Ink stays on the paper.
  Hall.properties.erasable=surface=>{
    surface.erase=point=>{
      if(!point)return;
      const index=surface.marks.findLastIndex(({points,back,width})=>{
        if(!points || !!back!==!!surface.state?.reverse)return false;
        let x=points[0],y=points[1];
        for(let i=0;i<points.length;i+=2){
          const dx=points[i]-x,dy=points[i+1]-y;
          const t=Hall.clamp(((point.x-x)*dx+(point.y-y)*dy)/(dx*dx+dy*dy||1),0,1);
          if(Math.hypot(x+t*dx-point.x,y+t*dy-point.y)<width/2+9)return true;
          x+=dx;y+=dy;
        }
        return false;
      });
      if(index>=0){surface.marks.splice(index,1);surface.invalidate();}
    };
  };
})();
