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
  Hall.graphite=(c,mark,start=0)=>{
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
})();
