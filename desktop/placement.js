(() => {
  'use strict';
  const H=window.Hall;
  H.placement=desk=>{
    const group=item=>desk.bundle.includes(item.id)
      ?desk.items.filter(i=>desk.bundle.includes(i.id)):[item];
    function raise(item){
      const set=group(item);
      if(!set.every((i,n)=>i===desk.items[desk.items.length-set.length+n]))
        desk.items=[...desk.items.filter(i=>!set.includes(i)),...set];
      return set;
    }
    function move(item,x,y,members=group(item)){item.move?.(x,y,members,desk.layout);}
    function turn(item,radians,members=group(item)){item.turn?.(radians,members);}
    function take(item){
      if(desk.bundle.includes(item.id))desk.bundle=[];
      desk.items=desk.items.filter(other=>other!==item);
    }
    function place(item,point){
      desk.items=[...desk.items,item];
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
    return {group,raise,move,turn,take,place,top,contact};
  };
})();
