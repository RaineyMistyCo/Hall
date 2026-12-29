(() => {
  'use strict';
  const H=window.Hall;
  const defaultShadow={
    rest:{height:1.2,blur:9.6,color:'#240900aa'},
    raised:{height:2.7,blur:21.6,color:'#24090080'},
    draw:H.drawBitmap
  };
  H.createRenderer=(canvas,art)=>{
    const c=canvas.getContext('2d',{alpha:false});
    // Keep each face and its shadow in the same stacking context. Moving or
    // turning the pair needs only transforms, even for an annotated sheet.
    const stack=document.createElement('div');
    stack.className='desk-pieces';
    stack.setAttribute('aria-hidden','true');
    const layers=new Map();
    const preview=H.toolCursor(stack);
    canvas.after(stack);
    let frame,density;
    function resize(w,h){
      const ratio=Math.min(window.devicePixelRatio||1,2,Math.sqrt(5600000/(w*h)));
      density=ratio;
      canvas.width=Math.round(w*ratio); canvas.height=Math.round(h*ratio);
      c.imageSmoothingQuality='medium';
      c.drawImage(art.wood,0,0,canvas.width,canvas.height);
    }

    function createLayer(item){
      const node=document.createElement('div');
      const shadow=document.createElement('canvas');
      shadow.className='desk-shadow';
      node.append(shadow);
      const layer={node,face:item.face,shadow};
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
    function shade(layer,item,scale,held){
      const shadow=item.shadow || defaultShadow;
      const {height,blur,color}=item.composite?.shadow || (held?shadow.raised:shadow.rest);
      // A soft silhouette only needs half a pixel per desk unit. Draw the
      // source one canvas width offscreen so only its centred shadow remains.
      const pad=2*blur/item.size;
      const w=item.w+2*pad,h=item.h+2*pad;
      const ctx=layer.shadow.getContext('2d');
      raster(ctx,-pad,-pad,w,h,scale*item.size,item.size/2);
      ctx.save();
      if(item.visibleMask)ctx.clip(item.visibleMask,'evenodd');
      ctx.shadowColor=color;
      ctx.shadowBlur=blur/2;
      ctx.shadowOffsetX=ctx.canvas.width;
      ctx.translate(-w,0);
      shadow.draw(ctx,item);
      ctx.restore();
      layer.depth=height*scale;
      layer.support=item.support;
    }
    function projectShadow(layer,angle){
      // Only the silhouette turns. Express the desk's fixed (5,8) offset
      // in the rotating parent's coordinates with the inverse rotation.
      const cos=Math.cos(angle)*layer.depth,sin=Math.sin(angle)*layer.depth;
      layer.shadow.style.transform=`translate(${5*cos+8*sin}px,${8*cos-5*sin}px)`;
    }
    function face(layer,item,outline,factor,resolution){
      const pad=24/item.size;
      const top=pad+(item.bleedTop||0);
      const ctx=layer.face.getContext('2d');
      raster(ctx,-pad,-top,item.w+pad*2,item.h+top+pad,factor,resolution);
      if(item.visibleMask){ctx.save();ctx.clip(item.visibleMask,'evenodd');}
      H.drawBitmap(ctx,item);
      H.drawOverlay(ctx,item);
      if(outline){
        const path=item.composite?.outline || item.path;
        ctx.save();
        ctx.lineWidth=3/factor;ctx.strokeStyle='#42261d';ctx.stroke(path);
        ctx.lineWidth=1.65/factor;ctx.strokeStyle='#fff2a9';ctx.setLineDash([7,4]);ctx.stroke(path);
        if(item.focusRegion){
          ctx.setLineDash([]);ctx.strokeStyle='#9b3117';
          ctx.lineWidth=2/factor;
          if(item.focusRegion instanceof Path2D)ctx.stroke(item.focusRegion);
          else ctx.strokeRect(...item.focusRegion);
        }
        ctx.restore();
      }
      if(item.visibleMask)ctx.restore();
    }

    function cursor({tool,pointer,layout,grab}){
      const active=grab?grab.tool:tool,p=grab?grab.item:pointer;
      const size=active?.held?active.owner.size:(layout.portrait ? .8 : 1);
      const {scale}=layout;
      preview(active,p && {x:p.x*scale,y:p.y*scale,printed:p.printed},size*scale);
    }
    let order,full=false;
    const pending=new Set(),changed=new Set(),underlays=new Set();
    // Placement replaces the array on insert, removal or a change of stacking.
    // Moving an existing layer requires no membership or z-order scan.
    function syncOrder(items){
      const present=new Set(items);
      for(const [item,layer] of layers){
        if(!present.has(item))layer.node.hidden=true;
      }
      order=items;
      underlays.clear();
      items.forEach((item,z)=>{
        const layer=layers.get(item)||createLayer(item);
        layer.index=z;
        if(layer.glass)underlays.add(item);
      });
    }
    function updateUnderlay(item,desk,restacked){
      const layer=layers.get(item);
      if(item.lifted)return;
      const {x,y,r,covers,draw}=item.underlay;
      const held=!!layer.grip || desk.tool?.owner===item;
      // Picking up or setting down can change the view without moving its centre.
      if(layer.glassHeld!==held){
        layer.glassHeld=held;
        changed.add(item);
      }
      const visible=other=>!other.lifted && other!==desk.grab?.tool?.owner && (!covers || covers(item,other,held));
      // Both leaving and entering the sampled area invalidate the previous image.
      if(!restacked && !changed.has(item)){
        let affected=false;
        for(const other of changed){
          if(layers.get(other).index<layer.index && (layer.sources.includes(other) || visible(other))){
            affected=true;break;
          }
        }
        if(!affected)return;
      }
      const sources=order.slice(0,layer.index).filter(visible);
      if(!changed.has(item) && layer.sources?.length===sources.length &&
         sources.every((other,i)=>other===layer.sources[i] && !changed.has(other)))return;
      layer.sources=sources;
      const radius=r+2,ctx=layer.glass;
      if(layer.glassFactor!==layer.factor || layer.glassResolution!==layer.resolution){
        raster(ctx,x-radius,y-radius,2*radius,2*radius,layer.factor,layer.resolution);
        layer.glassFactor=layer.factor;layer.glassResolution=layer.resolution;
      }else ctx.clearRect(x-radius,y-radius,2*radius,2*radius);
      draw(ctx,item,sources,desk.layout,art,held);
    }
    function draw(desk) {
      const {scale}=desk.layout;
      const restacked=desk.items!==order;
      if(restacked)syncOrder(desk.items);
      const liftingGroup=desk.grab && desk.relations.bundle(desk.grab.item);
      changed.clear();
      for(const item of (restacked || full ? order : pending)){
        const layer=layers.get(item),z=layer.index;
        const {node}=layer;
        const held=desk.grab?.item===item || (item.support && desk.grab?.item===item.support) ||
          (liftingGroup && liftingGroup.includes(item));
        const grip=held?desk.grab:null;
        const outline=desk.focus===item || desk.target===item || desk.tool?.owner===item;
        const hidden=item.lifted || desk.grab?.tool?.owner===item;
        if(hidden){
          if(!layer.hidden)changed.add(item);
          layer.hidden=node.hidden=true;
          continue;
        }
        const factor=item.size*scale;
        const resolution=Math.min(2,factor*density*(item.detail||1.35));
        const resized=factor!==layer.factor || resolution!==layer.resolution ||
          layer.w!==item.w || layer.h!==item.h;
        // Members keep their relative pose through a rigid move or turn. Rebuild
        // their shared artwork only on joining, separation or layout restore.
        const bundle=item.compose && desk.relations.bundle(item);
        const regrouped=item.compose && (layer.bundle!==bundle || resized);
        if(regrouped){
          const peers=desk.group(item).filter(i=>i!==item);
          item.composite=peers.length?item.compose(peers):null;
          layer.bundle=bundle;
        }
        const maskChanged=layer.visibleMask!==item.visibleMask;
        const rebuild=layer.hidden || layer.outline!==outline || resized || regrouped || maskChanged;
        const repaint=rebuild || layer.revision!==item.revision ||
          (layer.angle!==item.angle && (item.drawRelief || item.needsRelight?.()));
        const poseChanged=layer.x!==item.x || layer.y!==item.y || layer.angle!==item.angle ||
          !!layer.hidden || node.hidden || resized;
        const moved=poseChanged || layer.z!==z || layer.grip!==grip;
        if(poseChanged || regrouped || maskChanged || layer.revision!==item.revision)changed.add(item);
        const reverse=!!item.state.reverse;
        // An explicit transition can land on the very same side.
        const flip=item.nextFlip || (reverse!==layer.reverse && item.flip);
        if(item.nextFlip)item.nextFlip=null;
        if(flip && !resized && !layer.hidden && !desk.reduced.matches)
          flip.call(item,layer.face,layer.shadow,reverse,factor,layer.reverse);
        if(repaint && !H.appendStroke(layer.face.getContext('2d'),item,!rebuild))
          face(layer,item,outline,factor,resolution);
        if(moved){
          node.hidden=false;
          node.style.zIndex=z;
          const w=factor*item.w, h=factor*item.h;
          const lift=grip && !desk.reduced.matches && !item.underlay ? 1.024 : 1;
          // Scale the entire group about the same grip, including a grip on its anchor.
          const offset=(1-lift)*scale;
          const x=item.x*scale-w/2+(grip?grip.item.x-item.x+(grip.dx??0):0)*offset;
          const y=item.y*scale-h/2+(grip?grip.item.y-item.y+(grip.dy??0):0)*offset;
          node.style.transform=`translate3d(${x}px,${y}px,0) rotate(${item.angle}rad) scale(${lift})`;
          if(resized){
            node.style.width=w+'px';
            node.style.height=h+'px';
          }
        }
        const shadeChanged=resized || regrouped || maskChanged || layer.path!==item.path ||
          layer.support!==item.support || !!layer.grip!==!!grip;
        if(shadeChanged)shade(layer,item,scale,!!grip);
        if(shadeChanged || layer.angle!==item.angle)projectShadow(layer,item.angle);
        if(moved || repaint){
          Object.assign(layer,{x:item.x,y:item.y,w:item.w,h:item.h,path:item.path,angle:item.angle,z,hidden,grip,factor,resolution,
            revision:item.revision,visibleMask:item.visibleMask,outline,reverse});
        }
      }
      for(const item of underlays)updateUnderlay(item,desk,restacked);
      cursor(desk);
      pending.clear();
      full=false;
    }
    function request(desk,items) {
      if(!items)full=true;
      else if(!full)for(const item of items)pending.add(item);
      if(!frame)frame=requestAnimationFrame(now=>{
        frame=0;
        // Sample held motion in the same frame that paints the cursor.
        if(desk.tool?.held?.advance?.(now))request(desk,[]);
        draw(desk);
      });
    }
    return {request,resize};
  };
})();
