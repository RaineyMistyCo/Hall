(() => {
  'use strict';
  const H=window.Hall;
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
  function sprite(object,art) {
    const bitmap=document.createElement('canvas');
    bitmap.width=object.w*2; bitmap.height=object.h*2;
    const c=bitmap.getContext('2d');
    c.scale(2,2);
    c.clip(object.path,'evenodd');
    c.imageSmoothingQuality='high';
    object.paint(c,art);
    return bitmap;
  }
  const {seal,graphite}=H;
  function drawFace(c,item,bitmap) {
    c.drawImage(bitmap,0,0,item.w,item.h);
    if(item.reverse) {
      c.save(); c.clip(item.path);
      c.fillStyle='#f6dfb7';c.fillRect(0,0,item.w,item.h);
      c.strokeStyle='#bca58188';c.lineWidth=1;
      for(let y=26;y<item.h;y+=21){c.beginPath();c.moveTo(12,y);c.lineTo(item.w-12,y);c.stroke();}
      c.restore();
    }
    if(item.marks.length) {
      c.save(); c.clip(item.path);
      for(const mark of item.marks) {
        if(!!mark.back!==!!item.reverse)continue;
        c.save();
        if(mark.points) graphite(c,mark); else seal(c,mark);
        c.restore();
      }
      c.restore();
    }
  }
  H.createRenderer = (canvas,art) => {
    const c=canvas.getContext('2d',{alpha:false});
    const sprites={};
    for (const item of Object.values(H.objects)) sprites[item.id]=sprite(item,art);
    let ratio,frame;
    function resize(w,h){
      ratio=Math.min(window.devicePixelRatio||1,2.5,Math.sqrt(9200000/(w*h)));
      canvas.width=Math.round(w*ratio); canvas.height=Math.round(h*ratio);
    }
    function magnify(item,desk) {
      const {x,y,r}=item.lens;
      const center=H.globalPoint(item,item.lens);
      const zoom=1.81/item.size;
      c.save();
      c.beginPath(); c.arc(x,y,r+1,0,Math.PI*2); c.clip();
      // Re-render the artwork under the lens in its own coordinate system.
      // This keeps the lens sharp on small screens and works for local file URLs.
      c.save();
      c.translate(x,y);
      c.rotate(-item.angle);
      c.scale(zoom,zoom);
      c.translate(-center.x,-center.y);
      c.drawImage(art.wood,0,0,desk.layout.width,desk.layout.height);
      for (const below of desk.items) {
        if(below===item)break;
        if(below.id===desk.lifted)continue;
        const local=H.localPoint(below,center);
        const margin=r/(zoom*below.size);
        if(local.x < -margin || local.x > below.w+margin || local.y < -margin || local.y > below.h+margin) continue;
        c.save();
        c.translate(below.x,below.y);
        c.rotate(below.angle); c.scale(below.size,below.size);
        c.translate(-below.w/2,-below.h/2);
        drawFace(c,below,sprites[below.id]);
        c.restore();
      }
      c.restore();
      const glass=c.createRadialGradient(x,y,12,x,y,r);
      glass.addColorStop(0,'#ffe9a502'); glass.addColorStop(.8,'#87c4c418'); glass.addColorStop(1,'#2d464885');
      c.fillStyle=glass;c.fillRect(x-r,y-r,r*2,r*2);
      c.translate(x,y);c.rotate(-.5); c.fillStyle='#ffffff86';
      c.fillRect(0,-73,33,16);c.fillRect(-10,-73,6,16);
      c.restore();
    }
    function draw(desk) {
      const {width,height}=canvas;
      const scale=desk.layout.scale*ratio;
      c.resetTransform();
      c.imageSmoothingQuality='medium';
      c.drawImage(art.wood,0,0,width,height);
      c.scale(scale,scale);
      for(const item of desk.items) {
        if(item.id===desk.lifted)continue;
        const raised=desk.grab===item, focused=desk.focus===item;
        c.save();c.translate(item.x,item.y);c.rotate(item.angle);
        const lift=raised && !desk.reduced.matches && !item.lens ? 1.024 : 1;
        c.scale(item.size*lift,item.size*lift);c.translate(-item.w/2,-item.h/2);
        if(item.lens) magnify(item,desk);
        const depth=raised?2.8:(item.paper ? 1.05 : 1.2);
        c.save();
        c.shadowColor='#240900aa';
        c.shadowBlur=8*scale*depth;c.shadowOffsetX=5*scale*depth;c.shadowOffsetY=8*scale*depth;
        c.drawImage(sprites[item.id],0,0,item.w,item.h);
        c.restore();
        if(item.reverse || item.marks.length)drawFace(c,item,sprites[item.id]);
        if(focused || desk.target===item || desk.tool===item.id) {
          c.lineWidth=3/(scale/ratio); c.strokeStyle='#42261d';c.stroke(item.path);
          c.lineWidth=1.65/(scale/ratio); c.strokeStyle='#fff2a9';c.setLineDash([7,4]);c.stroke(item.path);
        }
        c.restore();
      }
      if(desk.tool && desk.pointer && desk.tool!=='lens' && !desk.grab) {
        const {x,y}=desk.pointer;
        if(desk.tool==='stamp')seal(c,{x,y,angle:-.21,size:desk.layout.portrait ? .79 : 1,ink:.6});
        else {
          c.fillStyle='#422613'; c.strokeStyle='white'; c.lineWidth=1;
          c.beginPath(); c.arc(x,y,3,0,Math.PI*2);c.fill(); c.stroke();
        }
      }
    }
    function request(desk) {
      if (!frame) frame=requestAnimationFrame(()=>{frame=0;draw(desk);});
    }
    function contains(item,p,extra=0) {
      const {x,y}=H.localPoint(item,p);
      c.save(); c.resetTransform();
      const hit=item.hit || item.path;
      c.lineWidth=extra*2;
      const ok=c.isPointInPath(hit,x,y) || (item.lens && c.isPointInPath(item.path,x,y)) ||
        (extra>0 && c.isPointInStroke(hit,x,y));
      c.restore();
      return ok;
    }
    function preview(item) {
      const el=document.createElement('canvas');
      const tilt=(item.straighten||0)*Math.PI/180;
      const [w,h]=item.id==='passport'?[305,405]:item.id==='card'?[644,370]:[item.w,item.h];
      el.width=w*2; el.height=h*2;
      const ctx=el.getContext('2d');
      ctx.scale(2,2);ctx.translate(w/2,h/2);ctx.rotate(tilt);ctx.translate(-item.w/2,-item.h/2);
      drawFace(ctx,item,sprites[item.id]);
      el.setAttribute('role','img');el.setAttribute('aria-label',item.name);
      return el;
    }
    return {request,contains,preview,resize};
  };
})();
