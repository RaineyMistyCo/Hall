// Isolated drops on polished brass. All distances are in die texture pixels.
(() => {
  'use strict';
  const H=window.Hall,samples=new WeakMap(),dies=new WeakMap();
  const side=120,scale=3,px=side*scale;
  function layer(){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=px;
    return canvas.getContext('2d');
  }
  // Measure how large a round drop can fit at each point of the original
  // design. Reuse this map for every impression of the same die.
  function measure(design){
    const die=layer(),offsets=[],sites=[];
    die.translate(px/2,px/2);die.scale(scale,scale);
    design.draw(die);
    const alpha=die.getImageData(0,0,px,px).data;
    for(let y=-5;y<=5;y++)for(let x=-5;x<=5;x++){
      offsets.push({step:4*(y*px+x),distance:Math.hypot(x,y)});
    }
    offsets.sort((a,b)=>a.distance-b.distance);
    for(let j=3;j<alpha.length;j+=4){
      if(alpha[j]<128)continue;
      const edge=offsets.find(o=>alpha[j+o.step]<128);
      const room=(edge?.distance??5)-.5;
      if(room>=.9)sites.push({x:(j>>2)%px+.5,y:Math.floor(j/4/px)+.5,room});
    }
    return {mask:die.canvas,sites};
  }
  function dot(c,x,y,r,color){
    c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=color;c.fill();
  }
  function pattern(sites,seed){
    const drops=[];
    const next=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
    // Variable-radius Poisson disk sampling. Keep a gap of bare metal
    // between the edges, even at full ink. Sample the broad strokes first.
    const candidates=sites.slice();
    for(let i=candidates.length-1;i>0;i--){
      const j=Math.floor(next()*(i+1));
      [candidates[i],candidates[j]]=[candidates[j],candidates[i]];
    }
    for(const {x,y,room} of candidates){
      if(room<2.6)continue;
      place(x,y,Math.min(room,2.1+next()*2.2));
    }
    for(const {x,y,room} of candidates){
      place(x,y,Math.min(room,1.15+next()*1.1));
    }
    function place(x,y,r){
      for(const d of drops){
        const gap=r+d.r+d.clearance;
        if((x-d.x)**2+(y-d.y)**2<gap*gap)return;
      }
      drops.push({x,y,r,clearance:scale*(1.7+next()*1.2)});
    }
    // The same die returns to the same centre in its tray. The seed fixes
    // the layout AND each visibility threshold, independent of the ink load.
    return drops.map(({x,y,r})=>[(x-px/2)/scale,(y-px/2)/scale,r/scale,next()]);
  }
  function dieFor(mark){
    const design=H.imprints.get(mark.design);
    if(!design || !(mark.ink>0))return;
    if(!dies.has(design))dies.set(design,measure(design));
    return dies.get(design);
  }
  H.oilDrops=mark=>{
    if(mark.drops)return mark.drops;
    if(samples.has(mark))return samples.get(mark);
    const die=dieFor(mark);
    if(!die)return [];
    const seed=1+Math.trunc(mark.x*971+mark.y*151);
    if(die.seed!==seed){
      die.pattern=pattern(die.sites,seed);
      die.seed=seed;
    }
    const level=H.ink.density(mark),wetness=.32+.68*Math.sqrt(level);
    const drops=die.pattern.filter(d=>d[3]<=wetness).map(([x,y,r])=>[x,y,r,level]);
    samples.set(mark,drops);
    return drops;
  };

  // Bounds are in surface coordinates, including the reflected die, the
  // travelling glint and the filter footprint at the edge of each drop.
  function footprint(mark){
    const sign=mark.mirrored?-1:1,cos=Math.cos(mark.angle)*mark.size,sin=Math.sin(mark.angle)*mark.size;
    return ([u,v,r])=>{
      const x=mark.x+sign*u*cos-v*sin,y=mark.y+sign*u*sin+v*cos;
      const pad=(r+2)*Math.abs(mark.size)+1;
      return {left:x-pad,top:y-pad,right:x+pad,bottom:y+pad};
    };
  }
  H.dropBounds=(mark,kept)=>{
    const box=footprint(mark);
    let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity;
    for(const drop of H.oilDrops(mark)){
      if(kept?.has(drop))continue;
      const {left,top,right,bottom}=box(drop);
      l=Math.min(l,left);t=Math.min(t,top);r=Math.max(r,right);b=Math.max(b,bottom);
    }
    if(l===Infinity)return;
    const x=Math.floor(l),y=Math.floor(t);
    return {x,y,w:Math.ceil(r)-x,h:Math.ceil(b)-y};
  };
  const catchesLight=radius=>radius*scale>2.4;
  H.dropLights=(mark,cover)=>{
    const box=footprint(mark);
    for(const drop of H.oilDrops(mark))if(catchesLight(drop[2]))cover(box(drop));
  };
  // Two scratch buffers for a single synchronous deposit. Only the surface
  // owns persistent pixels, never the stamp or an individual impression.
  let body,shine;
  function reset(c){
    c.globalAlpha=1;
    c.globalCompositeOperation='source-over';
    c.clearRect(0,0,px,px);
  }
  function film(mark,mask,wet,region){
    const oil=body??=layer(),glints=wet && (shine??=layer());
    reset(oil);
    if(glints)reset(glints);
    const box=region && footprint(mark);
    for(const drop of H.oilDrops(mark)){
      if(region){
        const extent=box(drop);
        if(region.touches){
          if(!region.touches(extent))continue;
        }else if(extent.left>=region.x+region.w || extent.right<=region.x ||
                 extent.top>=region.y+region.h || extent.bottom<=region.y)continue;
      }
      const [u,v,radius,level]=drop;
      const x=u*scale+px/2,y=v*scale+px/2,r=radius*scale;
      const red=oil.createRadialGradient(x,y,0,x,y,r);
      red.addColorStop(0,'#dd2012');red.addColorStop(.72,'#dd2012');red.addColorStop(1,'#a50d08');
      oil.globalAlpha=level;
      dot(oil,x,y,r,red);
      if(glints && catchesLight(radius)){
        glints.globalAlpha=level;
        dot(glints,x,y,r*.34,'#ffb68a');
      }
    }
    oil.globalAlpha=1;
    oil.globalCompositeOperation='destination-in';
    oil.drawImage(mask,0,0);
    return {oil,glints};
  }
  H.drawDrops=(c,mark,angle,region)=>{
    const die=dieFor(mark);
    if(!die)return;
    const wet=angle!==undefined;
    const {oil,glints}=film(mark,die.mask,wet,region);
    const sign=mark.mirrored?-1:1;
    c.save();
    c.translate(mark.x,mark.y);c.rotate(mark.angle);c.scale(sign*mark.size,mark.size);
    if(mark.mask)c.clip(H.stampCoverage(mark.mask));
    c.drawImage(oil.canvas,-side/2,-side/2,side,side);
    if(wet){
      const light=Math.atan2(8,5)-angle-mark.angle;
      c.globalAlpha=.68;
      c.drawImage(glints.canvas,-side/2-sign*.28*Math.cos(light),-side/2-.28*Math.sin(light),side,side);
    }
    c.restore();
  };
})();
