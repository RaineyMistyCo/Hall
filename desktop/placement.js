(() => {
  'use strict';
  const H=window.Hall;
  H.placement=desk=>{
    const group=item=>desk.bundle.includes(item.id)
      ?desk.items.filter(i=>desk.bundle.includes(i.id)):[item];
    function raise(item){
      const set=group(item);
      desk.items=[...desk.items.filter(i=>!set.includes(i)),...set];
    }
    function move(item,x,y){item.move?.(x,y,group(item),desk.layout);}
    function turn(item,radians){item.turn?.(radians,group(item));}
    function take(item){
      if(desk.bundle.includes(item.id))desk.bundle=[];
      desk.items=desk.items.filter(other=>other!==item);
    }
    function place(item,point){
      desk.items.push(item);
      if(point)move(item,point.x,point.y);
    }
    function top(point,except,extra=0){
      return desk.items.findLast(i=>i!==except && !i.lifted && H.contains(i,point,extra));
    }
    function contact(item,point){
      if(!item)return null;
      return {surface:item.surface,point:H.localPoint(item,point),angle:item.angle,
        scale:(desk.layout.portrait ? .8 : 1)/item.size};
    }
    return {raise,move,turn,take,place,top,contact};
  };
})();
