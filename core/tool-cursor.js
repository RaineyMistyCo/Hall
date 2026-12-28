(() => {
  'use strict';
  Hall.wheelPixels=e=>e.deltaY*(e.deltaMode===1?32:e.deltaMode===2?innerHeight:1);
  Hall.wheelAngle=e=>Hall.clamp(Hall.wheelPixels(e)*.0009,-.15,.15);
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
    let cached,heldAngle;
    function paint(node,w,h,draw){
      if(node.width!==w*2)node.width=w*2;
      if(node.height!==h*2)node.height=h*2;
      const c=node.getContext('2d');
      c.setTransform(2,0,0,2,0,0);
      c.clearRect(0,0,w,h);
      draw(c);
    }
    function show(node,x,y,scale,angle=0){
      node.hidden=false;
      node.style.width=node.width/2*scale+'px';
      node.style.height=node.height/2*scale+'px';
      node.style.transform=`translate3d(${x}px,${y}px,0) rotate(${angle}rad)`;
    }
    return (tool,p,scale)=>{
      if(!p || !(tool?.cursor || tool?.held)){guide.hidden=held.hidden=true;return;}
      const side=tool.held,angle=tool.angle?.() || 0;
      const span=Math.max(120,(tool.diameter || 0)+12);
      if(tool.cursor && cached!==tool){
        paint(guide,span,span,c=>{c.translate(span/2,span/2);tool.cursor(c);});
      }
      if(side && (cached!==tool || heldAngle!==angle)){
        paint(held,side.w,side.h,c=>side.draw(c,angle));
        // The CSS filter is applied before the sprite's rotation.
        const cos=Math.cos(angle),sin=Math.sin(angle);
        held.style.filter=side.center?
          `drop-shadow(${4*cos+7*sin}px ${7*cos-4*sin}px 5px #260c0070)`:'';
      }
      cached=tool;heldAngle=angle;
      const r=span*scale/2;
      guide.hidden=!tool.cursor;
      if(tool.cursor){
        show(guide,p.x-r,p.y-r,scale,angle);
        guide.style.opacity=p.printed?0:(tool.opacity??1);
      }
      held.hidden=!side;
      if(!side)return;
      if(side.center){
        const x=p.x+(side.center.x-side.w/2)*scale,y=p.y+(side.center.y-side.h/2)*scale;
        show(held,x,y,scale,angle);
        return;
      }
      // Keep this offset even when the sprite extends beyond the viewport.
      show(held,p.x+r*.43,p.y-side.h*scale-r*.9,scale);
    };
  };
})();
