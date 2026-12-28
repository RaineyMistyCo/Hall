(() => {
  'use strict';
  const H=window.Hall;
  H.createRenderer=(canvas,art)=>{
    const c=canvas.getContext('2d',{alpha:false});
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

    function createLayer(item){
      const node=document.createElement('div');
      const layer={node,bitmap:item.bitmap,face:item.face};
      if(item.underlay){
        const glass=document.createElement('canvas');
        layer.glass=glass.getContext('2d');
        node.append(glass);
      }
      node.append(item.element);
      stack.append(node);
      layers.set(item,layer);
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
      const depth=resolution/item.size*(item.properties.writable?1.05:1.2);
      ctx.save();
      ctx.shadowColor='#240900aa';
      ctx.shadowBlur=8*depth;ctx.shadowOffsetX=5*depth;ctx.shadowOffsetY=8*depth;
      ctx.drawImage(layer.bitmap,0,0,item.w,item.h);
      ctx.restore();
      H.drawOverlay(ctx,item);
      if(outline){
        ctx.save();
        ctx.lineWidth=3/factor;ctx.strokeStyle='#42261d';ctx.stroke(item.path);
        ctx.lineWidth=1.65/factor;ctx.strokeStyle='#fff2a9';ctx.setLineDash([7,4]);ctx.stroke(item.path);
        ctx.restore();
      }
    }

    function cursor({tool,pointer:p,layout,grab}){
      if(!tool?.cursor || !p || grab){pointer.hidden=true;return;}
      if(previewTool!==tool){
        const ctx=pointer.getContext('2d');
        ctx.setTransform(2,0,0,2,120,120);
        ctx.clearRect(-60,-60,120,120);
        ctx.save();tool.cursor(ctx);ctx.restore();
        previewTool=tool;
      }
      const size=120*layout.scale*(layout.portrait ? .8 : 1);
      const angle=tool.angle?.() || 0;
      pointer.hidden=false;
      pointer.style.width=pointer.style.height=size+'px';
      pointer.style.transform=`translate3d(${p.x*layout.scale-size/2}px,${p.y*layout.scale-size/2}px,0) rotate(${angle}rad)`;
    }
    function draw(desk) {
      const {scale}=desk.layout;
      let changedBelow=false;
      for(const [item,{node}] of layers){
        if(!desk.items.includes(item) && !node.hidden){node.hidden=true;changedBelow=true;}
      }
      for(let z=0;z<desk.items.length;z++){
        const item=desk.items[z];
        const layer=layers.get(item)||createLayer(item);
        const {node}=layer;
        const raised=desk.grab===item;
        const outline=desk.focus===item || desk.target===item || desk.tool?.owner===item;
        const hidden=item.lifted;
        if(hidden){layer.hidden=true;changedBelow=true;continue;}
        const factor=item.size*scale;
        const resolution=Math.min(2,factor*density*(item.detail||1.35));
        const resized=factor!==layer.factor || resolution!==layer.resolution;
        const rebuild=layer.hidden || layer.outline!==outline || resized;
        const repaint=rebuild || layer.revision!==item.revision;
        const moved=layer.x!==item.x || layer.y!==item.y || layer.angle!==item.angle ||
          layer.z!==z || layer.hidden!==hidden || node.hidden || layer.raised!==raised || resized;
        if(repaint && !H.appendStroke(layer.face.getContext('2d'),item,!rebuild))
          face(layer,item,outline,factor,resolution);
        if(moved){
          node.hidden=false;
          node.style.zIndex=z;
          const w=factor*item.w, h=factor*item.h;
          const lift=raised && !desk.reduced.matches && !item.underlay ? 1.024 : 1;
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
          const {x,y,r}=item.underlay;
          const radius=r+2;
          const ctx=layer.glass;
          if(resized)raster(ctx,x-radius,y-radius,2*radius,2*radius,factor,resolution);
          else ctx.clearRect(x-radius,y-radius,2*radius,2*radius);
          item.underlay.draw(ctx,item,desk.items.slice(0,z),desk.layout,art);
        }
        if(moved || repaint){
          changedBelow=true;
          Object.assign(layer,{x:item.x,y:item.y,angle:item.angle,z,hidden,raised,factor,resolution,
            revision:item.revision,outline});
        }
      }
      cursor(desk);
    }
    function request(desk) {
      if (!frame) frame=requestAnimationFrame(()=>{frame=0;draw(desk);});
    }

    return {request,resize};
  };
})();
