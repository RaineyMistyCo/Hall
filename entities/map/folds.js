// A cell is a stack of physical panels, bottom to top. A fold reverses
// the moving stack as well as its direction. The original six IDs never move
// between sheets, so marks, artwork and links always address the same paper.
(() => {
  'use strict';
  const w=266,h=299,W=w*3,H=h*2;
  const axes={left:'x',right:'x',top:'y',bottom:'y'};
  const opposite={left:'right',right:'left',top:'bottom',bottom:'top'};
  const low=edge=>edge==='left'||edge==='top';
  const dimension=axis=>axis==='x'?w:h;
  const mirror=(stack,axis)=>stack.slice().reverse().map(p=>({
    ...p,[axis]:-p[axis]
  }));
  const back=p=>p.x!==p.y;
  function grid(x,y,cells){
    return {x,y,cells,width:x*w,height:y*h};
  }
  function flip(g){
    return grid(g.x,g.y,g.cells.map(({x,y,stack})=>({x:g.x-1-x,y,stack:mirror(stack,'x')})));
  }
  function crease(g,edge){
    const axis=axes[edge],start=low(edge),outer=start?0:g[axis]-1;
    const inner=outer+(start?1:-1);
    const moving=g.cells.filter(cell=>cell[axis]===outer);
    const rest=g.cells.filter(cell=>cell[axis]!==outer);
    const next=rest.map(cell=>{
      let {stack}=cell;
      if(cell[axis]===inner){
        const flap=moving.find(p=>axis==='x'?p.y===cell.y:p.x===cell.x);
        stack=stack.concat(mirror(flap.stack,axis));
      }
      return {...cell,[axis]:cell[axis]-Number(start),stack};
    });
    const result=grid(g.x-Number(axis==='x'),g.y-Number(axis==='y'),next);
    return {axis,start,outer,rest,moving,result};
  }
  function layout(folds,reverse){
    let g=grid(3,2,Array.from({length:6},(_,id)=>({
      x:id%3,y:Math.floor(id/3),stack:[{id,x:1,y:1}]
    })));
    let face=false;
    for(const op of folds){
      if(face!==op.back)g=flip(g);
      g=crease(g,op.edge).result;
      face=op.back;
    }
    return face===reverse?g:flip(g);
  }
  function valid(folds){
    const remaining={x:2,y:1};
    return Array.isArray(folds) && folds.length<=3 && folds.every(op=>
      typeof op?.back==='boolean' && Object.hasOwn(axes,op.edge) && --remaining[axes[op.edge]]>=0);
  }
  // The back painting is read left to right after turning the entire sheet.
  function source(p){
    return {x:(back(p)?2-p.id%3:p.id%3)*w,y:Math.floor(p.id/3)*h};
  }
  function material(cell,point){
    const p=cell.stack.at(-1),sign=p.y;
    return {x:w/2+sign*(point.x-(cell.x+.5)*w),y:h/2+sign*(point.y-(cell.y+.5)*h)};
  }
  // The last flap reaches one panel in from its hinge. That edge can be
  // inside the sheet's outline, including after a perpendicular fold.
  function grips(g,folds,reverse,p,margin){
    const last=folds.at(-1);
    function hit(axis,first,end){
      const unit=dimension(axis),extent=unit*g[axis];
      const aligned=last && axes[last.edge]===axis;
      if(aligned && last.back===reverse){
        const free=low(last.edge)?unit:extent-unit;
        if(Math.abs(p[axis]-free)<=margin)return {edge:last.edge,free:true};
      }
      // A turned-over packet can still be spread from the outside. Do
      // not expose the buried flap as a handle through the top sheet.
      const under=aligned && last.back!==reverse;
      if(g[axis]===1 && !under)return null;
      const edge=p[axis]<margin?first:p[axis]>extent-margin?end:null;
      return edge && {edge,under};
    }
    return {x:hit('x','left','right'),y:hit('y','top','bottom')};
  }
  Hall.mapFolds={w,h,W,H,axes,opposite,low,dimension,mirror,back,flip,crease,layout,valid,source,material,grips};
})();
