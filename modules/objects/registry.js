// The approved illustration is also a texture atlas. All outlines use its native 1672 × 941 coordinates.
(() => {
  'use strict';
  const Hall = window.Hall = {};
  const objects = Hall.objects = {};
  const circle = (x,y,r) => {
    const p = new Path2D();
    p.arc(x,y,r,0,2*Math.PI);
    return p;
  };
  function piece(id, name, w,h, path, paint, options={}) {
    objects[id] = {id,name,w,h,path,paint, ...options};
  }
  function cut(id,name,x,y,w,h,d,options) {
    const outline = new Path2D();
    outline.addPath(new Path2D(d), new DOMMatrix().translate(-x,-y));
    piece(id,name,w,h,outline,(c,a)=>c.drawImage(a.original,-x,-y),options);
  }
  function deckle(w,h) {
    const p = new Path2D();
    p.moveTo(0,3);
    for(let i=3;i<w-3;i+=3) p.lineTo(i,1.3*Math.sin(i*2.1));
    for(let i=2;i<h-3;i+=3) p.lineTo(w+Math.cos(i),i);
    for(let i=w-3;i>2;i-=3) p.lineTo(i,h+Math.sin(i*2));
    for(let i=h-3;i>2;i-=3) p.lineTo(Math.sin(i*.8),i);
    p.closePath();
    return p;
  }
  Hall.shapes={piece,cut,deckle,circle};
})();
