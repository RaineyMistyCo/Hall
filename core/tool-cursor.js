(() => {
  'use strict';
  // The guide rotates over the contact point. The held illustration has its
  // own screen-space offset and never participates in picking or placement.
  Hall.toolCursor=(parent,signal)=>{
    function layer(name){
      const node=document.createElement('canvas');
      node.className=name;
      node.hidden=true;
      node.setAttribute('aria-hidden','true');
      parent.append(node);
      signal?.addEventListener('abort',()=>node.remove());
      return node;
    }
    const guide=layer('tool-guide'),held=layer('tool-held');
    let cached;
    function paint(node,w,h,draw){
      node.width=w*2;node.height=h*2;
      const c=node.getContext('2d');
      c.scale(2,2);
      draw(c);
    }
    function show(node,x,y,scale,angle=0){
      node.hidden=false;
      node.style.width=node.width/2*scale+'px';
      node.style.height=node.height/2*scale+'px';
      node.style.transform=`translate3d(${x}px,${y}px,0) rotate(${angle}rad)`;
    }
    return (tool,p,scale,width=innerWidth,height=innerHeight)=>{
      if(!tool?.cursor || !p){guide.hidden=held.hidden=true;return;}
      const side=tool.held;
      const span=Math.max(120,(side?tool.owner.w:0)+12);
      if(cached!==tool){
        paint(guide,span,span,c=>{c.translate(span/2,span/2);tool.cursor(c);});
        if(side)paint(held,side.w,side.h,side.draw);
        cached=tool;
      }
      const r=span*scale/2;
      show(guide,p.x-r,p.y-r,scale,tool.angle?.());
      guide.style.opacity=p.printed?0:(tool.opacity??1);
      held.hidden=!side;
      if(!side)return;
      const gap=r*.72,w=side.w*scale,h=side.h*scale;
      const right=p.x+gap+w<=width || p.x<width/2;
      const above=p.y-gap-h>=0 || p.y>height/2;
      show(held,right?p.x+gap:p.x-gap-w,above?p.y-gap-h:p.y+gap,scale);
    };
  };
})();
