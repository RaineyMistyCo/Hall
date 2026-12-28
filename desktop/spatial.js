(() => {
  'use strict';
  Hall.localPoint = (item,p) => {
    const dx=(p.x-item.x)/item.size, dy=(p.y-item.y)/item.size;
    const cos=Math.cos(item.angle),sin=Math.sin(item.angle);
    return {x:dx*cos+dy*sin+item.w/2,y:dy*cos-dx*sin+item.h/2};
  };
  Hall.globalPoint = (item,p) => {
    const dx=(p.x-item.w/2)*item.size,dy=(p.y-item.h/2)*item.size;
    return {x:item.x+dx*Math.cos(item.angle)-dy*Math.sin(item.angle),
            y:item.y+dy*Math.cos(item.angle)+dx*Math.sin(item.angle)};
  };
  // Authored pieces can overhang an edge, especially in portrait. Use the
  // same permitted centre range for dragging, undo and reloading.
  Hall.positionBounds=(item,{width,height,base})=>{
    const margin=Math.min(38,Math.min(item.w,item.h)*item.size*.28);
    const home=base[item.id];
    return {
      left:Math.min(margin,home?.x??margin),
      top:Math.min(margin,home?.y??margin),
      right:Math.max(width-margin,home?.x??0),
      bottom:Math.max(height-margin,home?.y??0)
    };
  };

  const ctx=document.createElement('canvas').getContext('2d');
  Hall.contains=(item,point,extra=0)=>{
    const {x,y}=Hall.localPoint(item,point);
    if(x < -extra || y < -extra || x > item.w+extra || y > item.h+extra)return false;
    const hit=item.hit || item.path;
    ctx.lineWidth=extra*2;
    return ctx.isPointInPath(hit,x,y) || (item.hit && ctx.isPointInPath(item.path,x,y)) ||
      (extra>0 && ctx.isPointInStroke(hit,x,y));
  };
})();
