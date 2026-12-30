// Local, transparent layers. Only marks that opt into source-over composition
// may share one. Destination-dependent paint must see the actual artwork.
(() => {
  'use strict';
  const H=window.Hall;
  // The optical canvas reaches 2 px/unit at 2.2x magnification. Keep headroom
  // for rotation and resampling, independent of the first view (e.g. a thumbnail).
  const scale=6,limit=2*1024*1024;
  function union(a,b){
    if(!a)return b;
    if(!b)return a;
    const x=Math.min(a.x,b.x),y=Math.min(a.y,b.y);
    return {x,y,w:Math.max(a.x+a.w,b.x+b.w)-x,h:Math.max(a.y+a.h,b.y+b.h)-y};
  }
  function overlaps(a,b){
    return a.x<b.x+b.w && b.x<a.x+a.w && a.y<b.y+b.h && b.y<a.y+a.h;
  }
  function buffer(rect){
    const canvas=document.createElement('canvas');
    canvas.width=rect.w*scale;
    canvas.height=rect.h*scale;
    const c=canvas.getContext('2d');
    c.setTransform(scale,0,0,scale,-rect.x*scale,-rect.y*scale);
    c.imageSmoothingQuality='high';
    return c;
  }
  // Build the light-sensitive region only if the surface actually turns.
  // Snap outwards to small cells and merge each row so repeated impressions
  // cannot make the clip path grow without bound.
  function lightRegion(part){
    const {x,y,w,h}=part.rect,unit=4,cols=Math.ceil(w/unit),rows=Math.ceil(h/unit);
    const cells=new Uint8Array(cols*rows);
    function visit({left,top,right,bottom},fill){
      const start=Math.max(0,Math.floor((left-x)/unit)),end=Math.min(cols,Math.ceil((right-x)/unit));
      if(start>=end)return false;
      for(let j=Math.max(0,Math.floor((top-y)/unit));j<rows && y+j*unit<bottom;j++){
        if(fill)cells.fill(1,j*cols+start,j*cols+end);
        else for(let i=start;i<end;i++)if(cells[j*cols+i])return true;
      }
      return false;
    }
    const cover=box=>visit(box,true);
    for(const {mark} of part.items){
      const type=H.markType(mark);
      if(!type.lightBounds)return part.rect;
      type.lightBounds(mark,cover);
    }
    const path=new Path2D();
    for(let j=0;j<rows;j++){
      let i=0;
      while(i<cols){
        if(!cells[j*cols+i]){i++;continue;}
        const start=i++;
        while(i<cols && cells[j*cols+i])i++;
        path.rect(x+start*unit,y+j*unit,(i-start)*unit,unit);
      }
    }
    return {...part.rect,path,touches:box=>visit(box,false)};
  }
  function layer(ctx,part,angle){
    const {items,rect}=part;
    let c=part.ctx;
    if(!c || rect!==part.previous){
      const old=part.previous,oldCanvas=c?.canvas;
      part.ctx=c=buffer(rect);
      // Growing a layer copies its existing pixels one-to-one. No old mark
      // is sampled again merely because a new impression extended the edge.
      if(old)c.drawImage(oldCanvas,old.x,old.y,old.w,old.h);
      part.previous=rect;
    }
    if(part.lit && part.painted && part.angle!==angle){
      part.dirty=part.dirty ? rect : (part.lights??=lightRegion(part));
    }
    part.angle=angle;
    if(part.dirty){
      const {x,y,w,h}=part.dirty;
      c.save();
      if(part.dirty.path)c.clip(part.dirty.path);
      else{c.beginPath();c.rect(x,y,w,h);c.clip();}
      c.clearRect(x,y,w,h);
      // Restore overlaps in deposit order, including glints *under* later ink.
      for(let i=0;i<part.painted;i++){
        const entry=items[i];
        if(overlaps(entry.rect,part.dirty))H.drawMark(c,entry.mark,angle,part.dirty);
      }
      c.restore();
      part.dirty=null;
    }
    while(part.painted<items.length)H.drawMark(c,items[part.painted++].mark,angle);
    ctx.drawImage(c.canvas,rect.x,rect.y,rect.w,rect.h);
  }
  function include(plan,mark,bounds){
    const type=H.markType(mark),rect=type?.rasterBounds?.(mark);
    if(!rect){plan.parts.push({mark});return;}
    let part=plan.parts.at(-1);
    const lit=!!type.relight;
    if(!part?.items || part.lit!==lit){
      part={items:[],painted:0,lit,rect:bounds};
      plan.parts.push(part);
    }
    if(!bounds && (!part.rect || !contains(part.rect,rect)))part.rect=union(part.rect,rect);
    part.items.push({mark,rect});
    part.lights=null;
  }
  function contains(a,b){
    return b.x>=a.x && b.y>=a.y && b.x+b.w<=a.x+a.w && b.y+b.h<=a.y+a.h;
  }
  H.createMarkCache=bounds=>{
    const faces=[];
    function scan(marks,back){
      let plan=faces[+back];
      if(!plan || plan.marks!==marks || plan.seen>marks.length)
        plan=faces[+back]={marks,seen:0,parts:[]};
      while(plan.seen<marks.length){
        const mark=marks[plan.seen++];
        if(!!mark.back===back)include(plan,mark,bounds);
      }
      return plan;
    }
    return {
      edit(marks,back,oldCount,changes){
        const plan=faces[+back];
        // Both sides advance through one list. Removals are reported in
        // descending index order and don't change the other side's image.
        const other=faces[Number(!back)];
        if(other){
          for(const {index,next} of changes){
            if(next===null && index<other.seen)other.seen--;
            if(next && !!next.back!==back)faces[Number(!back)]=null;
          }
        }
        faces[+back]=null;
        if(!marks.length || plan?.marks!==marks || plan.seen!==oldCount)return;
        const [part]=plan.parts;
        // Changing the order of mixed media may join or split layers.
        if(plan.parts.length!==1 || !part.ctx)return;
        let dirty=part.dirty;
        for(const {mark,next} of changes){
          const type=H.markType(mark);
          if(next && H.markType(next)!==type)return;
          const damage=type.damage?.(mark,next) || union(type.rasterBounds(mark),next && type.rasterBounds(next));
          dirty=union(dirty,damage);
        }
        const [updated]=scan(marks,back).parts;
        if(!updated?.items)return;
        updated.ctx=part.ctx;
        updated.previous=part.previous;
        updated.rect=contains(part.previous,updated.rect)?part.previous:union(part.previous,updated.rect);
        updated.painted=updated.items.length;
        updated.angle=part.angle;
        updated.dirty=dirty;
      },
      draw(ctx,marks,angle,back){
        const plan=scan(marks,back);
        let remaining=limit;
        for(const part of plan.parts){
          if(!part.items){H.drawMark(ctx,part.mark,angle);continue;}
          const {w,h}=part.rect,cost=w*h*scale*scale;
          if(!(cost>0 && cost<=remaining && w*scale<=4096 && h*scale<=4096)){
            // Unusually large or fragmented surfaces keep their original detail.
            part.ctx=part.previous=null;
            part.painted=0;
            for(const entry of part.items)H.drawMark(ctx,entry.mark,angle);
            continue;
          }
          remaining-=cost;
          layer(ctx,part,angle);
        }
      }
    };
  };
})();
