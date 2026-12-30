// Texture is fixed in paper coordinates. Generate it once, never per dab.
(() => {
  'use strict';
  const cache=new WeakMap();
  let grain;
  function tooth(c){
    if(grain)return grain;
    const tile=document.createElement('canvas');
    tile.width=tile.height=128;
    const brush=tile.getContext('2d'),pixels=brush.createImageData(128,128);
    let seed=913;
    for(let i=0;i<pixels.data.length;i+=4){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const n=seed/4294967296;
      pixels.data.set([44,41,38,n<.15?16:105+150*n],i);
    }
    brush.putImageData(pixels,0,0);
    grain=c.createPattern(tile,'repeat');
    grain.setTransform(new DOMMatrix().scale(.74));
    return grain;
  }
  // Rounded corners use at most two line widths on either side. Keep sharp
  // turns, dots and the exact endpoints supplied by the writing surface.
  function samples(mark,start){
    const {points:p,pressure:f,width:w}=mark,points=[];
    for(let i=start;i<p.length;i+=2){
      const x=p[i],y=p[i+1],force=f[i/2];
      if(mark.smooth && i>0 && i+2<p.length){
        const ax=x-p[i-2],ay=y-p[i-1],bx=p[i+2]-x,by=p[i+3]-y;
        if(ax*bx+ay*by>0){
          const a=Math.min(.5,w*2/Math.hypot(ax,ay)),b=Math.min(.5,w*2/Math.hypot(bx,by));
          for(const t of [0,.5,1]){
            const prev=a*(1-t)**2,next=b*t*t;
            points.push({x:x-ax*prev+bx*next,y:y-ay*prev+by*next,
              force:force+(f[i/2-1]-force)*prev+(f[i/2+1]-force)*next});
          }
          continue;
        }
      }
      points.push({x,y,force});
    }
    if(!mark.pen && mark.smooth && points.length>2){
      points[0].force*=.6;
      points.at(-1).force*=.32;
    }
    return points;
  }
  // Fill each band once. Overlapping dabs in a slow stroke must not turn
  // into a row of black beads just because the pen reports more samples.
  function band(points,width,base,gain){
    const path=new Path2D();
    let prev,r0;
    for(const p of points){
      const r=width*Math.max(0,base+gain*p.force);
      if(r){
        path.moveTo(p.x+r,p.y);path.arc(p.x,p.y,r,0,Math.PI*2);
      }
      if(prev && (r0 || r)){
        const dx=p.x-prev.x,dy=p.y-prev.y,length=Math.hypot(dx,dy);
        if(length){
          const nx=dy/length,ny=-dx/length;
          path.moveTo(prev.x+nx*r0,prev.y+ny*r0);
          path.lineTo(p.x+nx*r,p.y+ny*r);
          path.lineTo(p.x-nx*r,p.y-ny*r);
          path.lineTo(prev.x-nx*r0,prev.y-ny*r0);
          path.closePath();
        }
      }
      prev=p;r0=r;
    }
    return path;
  }
  const stroke=(c,mark,start=0)=>{
    let paths=cache.get(mark);
    if(!paths){
      const points=samples(mark,start);
      paths=[band(points,mark.width,.25,.94),band(points,mark.width,.04,.91),
        band(points,mark.width,-.19,.8)];
      if(mark.smooth)cache.set(mark,paths);
    }
    c.fillStyle=tooth(c);
    c.globalAlpha=.39;c.fill(paths[0]);
    c.globalAlpha=.78;c.fill(paths[1]);
    c.globalAlpha=.87;c.fill(paths[2]);
  };
  // Keep the original pressure curve and paper grain. Each cut belongs only
  // to the graphite already on this side when the rubber passed over it.
  const radius=9,bounds=new WeakMap(),clips=new WeakMap();
  function extent(mark){
    if(bounds.has(mark))return bounds.get(mark);
    const p=mark.points;
    let left=p[0],top=p[1],right=left,bottom=top;
    for(let i=2;i<p.length;i+=2){
      left=Math.min(left,p[i]);right=Math.max(right,p[i]);
      top=Math.min(top,p[i+1]);bottom=Math.max(bottom,p[i+1]);
    }
    const pad=mark.width*(mark.pressure?1.2:.5)+1;
    const box={left:left-pad,top:top-pad,right:right+pad,bottom:bottom+pad};
    bounds.set(mark,box);
    return box;
  }
  function distance(x,y,[ax,ay,bx,by]){
    const dx=bx-ax,dy=by-ay;
    const t=Hall.clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy || 1),0,1);
    return Math.hypot(x-ax-t*dx,y-ay-t*dy);
  }
  function subtract(mark,cut){
    let [ax,ay,bx,by]=cut;
    const {left,top,right,bottom}=extent(mark);
    if(Math.max(ax,bx)+radius<left || Math.min(ax,bx)-radius>right ||
       Math.max(ay,by)+radius<top || Math.min(ay,by)-radius>bottom)return;
    const last=mark.cuts?.at(-1);
    let merge=false;
    if(last){
      if(distance(ax,ay,last)<1e-6 && distance(bx,by,last)<1e-6)return;
      // Coalesce straight travel, keeping corners and direction changes.
      if(last[2]===ax && last[3]===ay){
        const merged=[last[0],last[1],bx,by];
        if(distance(ax,ay,merged)<.05){
          merge=true;cut=merged;
          [ax,ay]=merged;
        }
      }
    }
    // A swept disk is convex. If it covers the whole line, release its data.
    const p=mark.points,margin=mark.width*(mark.pressure?1.2:.5);
    let covered=true,hit=false;
    for(let i=0;i<p.length;i+=2){
      const d=distance(p[i],p[i+1],cut);
      if(d+margin>radius)covered=false;
      if(d<=radius+margin)hit=true;
      if(i && !hit){
        // The two segments can cross even if all four endpoints are far apart.
        const segment=[p[i-2],p[i-1],p[i],p[i+1]];
        const dx=segment[2]-segment[0],dy=segment[3]-segment[1];
        const det=dx*(by-ay)-dy*(bx-ax);
        if(det){
          const t=((ax-segment[0])*(by-ay)-(ay-segment[1])*(bx-ax))/det;
          const u=((ax-segment[0])*dy-(ay-segment[1])*dx)/det;
          hit=t>=0 && t<=1 && u>=0 && u<=1;
        }
        hit ||= distance(ax,ay,segment)<=radius+margin || distance(bx,by,segment)<=radius+margin;
      }
      if(hit && !covered)break;
    }
    if(covered)return 'remove';
    if(!hit)return;
    const cuts=mark.cuts??=[];
    if(merge)cuts[cuts.length-1]=cut;
    else cuts.push(cut);
    return 'cut';
  }
  const clipErasures=(c,mark)=>{
    const {left,top,right,bottom}=extent(mark);
    let paths=clips.get(mark);
    if(!paths)clips.set(mark,paths=new WeakMap());
    // Intersect complements separately so overlapping rubs never restore ink.
    for(const cut of mark.cuts){
      let path=paths.get(cut);
      if(!path){
        const [ax,ay,bx,by]=cut;
        const a=Math.atan2(by-ay,bx-ax)+Math.PI/2;
        path=new Path2D();
        path.arc(ax,ay,radius,a,a+Math.PI);
        path.arc(bx,by,radius,a-Math.PI,a);
        path.closePath();
        path.rect(left,top,right-left,bottom-top);
        paths.set(cut,path);
      }
      c.clip(path,'evenodd');
    }
  };
  function graphite(c,m,start=0) {
    if(m.cuts?.length)clipErasures(c,m);
    if(m.pressure)return stroke(c,m,start);
    // Preserve the constant-width strokes in older saves.
    c.lineCap=c.lineJoin='round';
    c.globalAlpha=.84; c.strokeStyle='#413329'; c.lineWidth=m.width;
    c.beginPath(); c.moveTo(m.points[start],m.points[start+1]);
    for(let i=start+2;i<m.points.length;i+=2)c.lineTo(m.points[i],m.points[i+1]);
    if(m.points.length===2)c.lineTo(m.points[0]+.1,m.points[1]);
    c.stroke();
  }
  Hall.defineMark('graphite',{
    legacy:m=>Array.isArray(m.points),
    validate:m=>Array.isArray(m.points) && m.points.length>0 && !(m.points.length%2) &&
      m.points.every(Number.isFinite) && Number.isFinite(m.width) &&
      (m.cuts===undefined || (Array.isArray(m.cuts) && m.cuts.every(cut=>
        Array.isArray(cut) && cut.length===4 && cut.every(Number.isFinite)))) &&
      (m.pressure===undefined || (Array.isArray(m.pressure) && m.pressure.length===m.points.length/2 &&
        m.pressure.every(p=>Number.isFinite(p) && p>=0 && p<=1))),
    draw:(c,m)=>graphite(c,m),
    erase(mark,cut){
      const result=subtract(mark,cut);
      if(result==='remove')return null;
      if(result==='cut')return mark;
    },
    tail:m=>m.smooth?undefined:m.points.length,
    append:(ctx,m,length)=>graphite(ctx,m,length-2)
  });
})();
