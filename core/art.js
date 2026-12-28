// The illustration atlas and the same outlines serve all three views.
(() => {
  'use strict';
  const H=window.Hall;
  const circle = (x,y,r) => {
    const p = new Path2D();
    p.arc(x,y,r,0,2*Math.PI);
    return p;
  };
  function piece(id, name, w,h, path, paint, options={}) {
    return H.entity({id,name,w,h,path,paint, ...options});
  }
  function cut(id,name,x,y,w,h,d,options) {
    const outline = new Path2D();
    outline.addPath(new Path2D(d), new DOMMatrix().translate(-x,-y));
    return piece(id,name,w,h,outline,(c,a)=>c.drawImage(a.original,-x,-y),options);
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

  H.shapes={piece,cut,deckle,circle};
  H.loadArt = async () => {
    const art = {};
    await Promise.all(['original','wood','map','cards','book','stationery'].map(async id => {
      const image = new Image();
      image.src = 'art/'+id+'.webp';
      await image.decode();
      art[id]=image;
    }));
    return art;
  };
  function sprite(object,art,paint) {
    const bitmap=document.createElement('canvas');
    const scale=object.artScale??2;
    bitmap.width=object.w*scale; bitmap.height=object.h*scale;
    const c=bitmap.getContext('2d');
    c.scale(scale,scale);
    c.clip(object.path,'evenodd');
    c.imageSmoothingQuality='high';
    paint.call(object,c,art);
    return bitmap;
  }

  H.prepare=async(items=H.entities.values())=>{
    const list=[...items];
    const [art]=await Promise.all([H.loadArt(),...list.map(item=>item.ready)]);
    for(const item of list){
      item.bitmap=sprite(item,art,item.paint);
      if(item.paintBack)item.backBitmap=sprite(item,art,item.paintBack);
    }
    return art;
  };
  // The desk and the magnifier must see the same occlusion in a joined object.
  H.drawBitmap=(ctx,item)=>{
    const back=item.state.reverse && item.backBitmap;
    ctx.drawImage(item.composite?.bitmap || back || item.bitmap,0,0,item.w,item.h);
  };
  H.drawFace=(ctx,item,angle=item.angle)=>{
    if(!item.drawSide?.(ctx))H.drawBitmap(ctx,item);
    item.drawRelief?.(ctx,angle);
    H.drawMarks(ctx,item.surface,item.path,angle);
  };
  H.drawOverlay=(ctx,item)=>{
    if(item.surface.marks.length)H.drawFace(ctx,item);
    else{
      item.drawSide?.(ctx);
      item.drawRelief?.(ctx,item.angle);
    }
  };
  // Zoomed views reuse the real face canvas. Only thumbnails get a new bitmap.
  H.picture=(item,canvas=document.createElement('canvas'),limit=Infinity)=>{
    const [w,h]=item.crop || [item.w,item.h];
    const ratio=Math.min(item.artScale??2,limit/Math.max(w,h));
    canvas.width=Math.round(w*ratio);
    canvas.height=Math.round(h*ratio);
    canvas.removeAttribute('style');
    const ctx=canvas.getContext('2d');
    ctx.scale(canvas.width/w,canvas.height/h);
    ctx.translate(w/2,h/2);
    const angle=(item.straighten||0)*Math.PI/180;
    ctx.rotate(angle);
    ctx.translate(-item.w/2,-item.h/2);
    H.drawFace(ctx,item,angle);
    canvas.setAttribute('role','img');
    canvas.setAttribute('aria-label',item.name);
    return canvas;
  };
})();
