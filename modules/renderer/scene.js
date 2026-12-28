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
    // A stationary hit surface and one composited layer per object. A drag changes
    // transforms without re-rasterizing the desk, shadows or inscriptions.
    const stack=document.createElement('div');
    stack.className='desk-pieces';
    stack.setAttribute('aria-hidden','true');
    const layers=new Map();
    const pointer=document.createElement('canvas');
    pointer.width=pointer.height=240;
    stack.append(pointer);
    canvas.after(stack);
    let frame,previewTool,density;
    function resize(w,h){
      const ratio=Math.min(window.devicePixelRatio||1,2,Math.sqrt(5600000/(w*h)));
      density=ratio;
      canvas.width=Math.round(w*ratio); canvas.height=Math.round(h*ratio);
      c.imageSmoothingQuality='medium';
      c.drawImage(art.wood,0,0,canvas.width,canvas.height);
    }
    function magnify(c,item,desk) {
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
    function createLayer(item){
      const node=document.createElement('div');
      const bitmap=sprites[item.id];
      const layer={node,bitmap,face:document.createElement('canvas')};
      if(item.lens){
        const glass=document.createElement('canvas');
        layer.glass=glass.getContext('2d');
        node.append(glass);
      }
      node.append(layer.face);
      stack.append(node);
      layers.set(item.id,layer);
      return layer;
    }
    // Rasterize close to physical display size. Downsampling the large atlas in CSS
    // alone loses the fine linework of the map and the sketchbook on small screens.
    function raster(ctx,x,y,w,h,factor,resolution){
      const surface=ctx.canvas;
      const width=Math.ceil(w*resolution),height=Math.ceil(h*resolution);
      if(surface.width!==width)surface.width=width;
      if(surface.height!==height)surface.height=height;
      Object.assign(surface.style,{left:x*factor+'px',top:y*factor+'px',
        width:w*factor+'px',height:h*factor+'px'});
      ctx.setTransform(width/w,0,0,height/h,-x*width/w,-y*height/h);
      ctx.clearRect(x,y,w,h);
      ctx.imageSmoothingQuality='medium';
    }
    function face(layer,item,outline,factor,resolution){
      const pad=24/item.size;
      const ctx=layer.face.getContext('2d');
      raster(ctx,-pad,-pad,item.w+pad*2,item.h+pad*2,factor,resolution);
      const depth=resolution/item.size*(item.paper?1.05:1.2);
      ctx.save();
      ctx.shadowColor='#240900aa';
      ctx.shadowBlur=8*depth;ctx.shadowOffsetX=5*depth;ctx.shadowOffsetY=8*depth;
      ctx.drawImage(layer.bitmap,0,0,item.w,item.h);
      ctx.restore();
      if(item.reverse || item.marks.length)drawFace(ctx,item,layer.bitmap);
      if(outline){
        ctx.save();
        ctx.lineWidth=3/factor;ctx.strokeStyle='#42261d';ctx.stroke(item.path);
        ctx.lineWidth=1.65/factor;ctx.strokeStyle='#fff2a9';ctx.setLineDash([7,4]);ctx.stroke(item.path);
        ctx.restore();
      }
    }
    function cursor(desk){
      const {tool,pointer:p,layout}=desk;
      if(!tool || !p || tool==='lens' || desk.grab){
        pointer.hidden=true;return;
      }
      if(previewTool!==tool){
        const ctx=pointer.getContext('2d');
        ctx.setTransform(2,0,0,2,120,120);
        ctx.clearRect(-60,-60,120,120);
        if(tool==='stamp')seal(ctx,{x:0,y:0,angle:0,size:1,ink:.6});
        else{
          ctx.fillStyle='#422613';ctx.strokeStyle='white';ctx.lineWidth=1;
          ctx.beginPath();ctx.arc(0,0,3,0,Math.PI*2);ctx.fill();ctx.stroke();
        }
        previewTool=tool;
      }
      const size=120*layout.scale*(tool==='stamp' && layout.portrait ? .8 : 1);
      const angle=tool==='stamp'?desk.find('stamp').angle-.22:0;
      pointer.hidden=false;
      pointer.style.width=pointer.style.height=size+'px';
      pointer.style.transform=`translate3d(${p.x*layout.scale-size/2}px,${p.y*layout.scale-size/2}px,0) rotate(${angle}rad)`;
    }
    function draw(desk) {
      const {scale}=desk.layout;
      let changedBelow=false;
      for(let z=0;z<desk.items.length;z++){
        const item=desk.items[z];
        const layer=layers.get(item.id)||createLayer(item);
        const {node}=layer;
        const raised=desk.grab===item;
        const outline=desk.focus===item || desk.target===item || desk.tool===item.id;
        const hidden=item.id===desk.lifted;
        const factor=item.size*scale;
        const resolution=Math.min(2,factor*density*(item.id==='card' || item.lens ? 1.65 : 1.35));
        const resized=factor!==layer.factor || resolution!==layer.resolution;
        const points=item.marks.at(-1)?.points?.length;
        const repaint=layer.marks!==item.marks || layer.count!==item.marks.length ||
          layer.points!==points || layer.reverse!==item.reverse || layer.outline!==outline ||
          resized;
        const moved=layer.x!==item.x || layer.y!==item.y || layer.angle!==item.angle ||
          layer.z!==z || layer.hidden!==hidden || layer.raised!==raised || resized;
        if(repaint){
          const tail=item.marks.at(-1);
          if(layer.marks===item.marks && layer.count===item.marks.length && !resized &&
             layer.points && points>layer.points && outline===layer.outline && layer.reverse===item.reverse){
            // Append the new segment without replaying all earlier strokes and seals.
            const ctx=layer.face.getContext('2d');
            ctx.save();ctx.clip(item.path);
            graphite(ctx,{width:tail.width,points:tail.points.slice(layer.points-2)});
            ctx.restore();
          }else face(layer,item,outline,factor,resolution);
        }
        if(moved){
          node.hidden=hidden;
          node.style.zIndex=z;
          const w=factor*item.w, h=factor*item.h;
          const lift=raised && !desk.reduced.matches && !item.lens ? 1.024 : 1;
          const x=item.x*scale-w/2,y=item.y*scale-h/2;
          node.style.transform=`translate3d(${x}px,${y}px,0) rotate(${item.angle}rad) scale(${lift})`;
          if(layer.factor!==factor){
            node.style.width=w+'px';
            node.style.height=h+'px';
          }
        }
        if(layer.raised!==raised){
          layer.face.style.filter=raised?`drop-shadow(${9*scale}px ${14*scale}px ${10*scale}px #27120066)`:'';
        }
        if(layer.glass && (changedBelow || moved)){
          const {x,y,r}=item.lens;
          const radius=r+2;
          const ctx=layer.glass;
          if(resized)raster(ctx,x-radius,y-radius,2*radius,2*radius,factor,resolution);
          else ctx.clearRect(x-radius,y-radius,2*radius,2*radius);
          magnify(ctx,item,desk);
        }
        if(moved || repaint){
          changedBelow=true;
          Object.assign(layer,{x:item.x,y:item.y,angle:item.angle,z,hidden,raised,factor,resolution,
            marks:item.marks,count:item.marks.length,points,reverse:item.reverse,outline});
        }
      }
      cursor(desk);
    }
    function request(desk) {
      if (!frame) frame=requestAnimationFrame(()=>{frame=0;draw(desk);});
    }
    function contains(item,p,extra=0) {
      const {x,y}=H.localPoint(item,p);
      if(x < -extra || y < -extra || x > item.w+extra || y > item.h+extra)return false;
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
