// Isolated drops on polished brass. All distances are in die texture pixels.
(() => {
  'use strict';
  const H=window.Hall,cache=new WeakMap(),dies=new WeakMap();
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
  function film(design,mark){
    if(!dies.has(design))dies.set(design,measure(design));
    const {mask,sites}=dies.get(design);
    const oil=layer(),glints=layer(),drops=[];
    let seed=1+Math.trunc(mark.x*971+mark.y*151);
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
    const wetness=.32+.68*Math.sqrt(mark.ink);
    for(const {x,y,r} of drops){
      if(next()>wetness)continue;
      dot(oil,x,y,r,'#a50d08');
      dot(oil,x,y,.78*r,'#dd2012');
      if(r>2.4)dot(glints,x,y,r*.34,'#ffb68a');
    }
    oil.globalCompositeOperation='destination-in';
    oil.drawImage(mask,0,0);
    return {body:oil.canvas,edge:glints.canvas};
  }
  H.drawOil=(c,surface,angle)=>{
    for(const mark of surface.marks){
      const design=H.imprints.get(mark.design);
      if(!design || !(mark.ink>0))continue;
      if(!cache.has(mark))cache.set(mark,film(design,mark));
      const {body,edge}=cache.get(mark);
      c.save();
      c.translate(mark.x,mark.y);c.rotate(mark.angle);c.scale(mark.size,mark.size);
      if(mark.mask)c.clip(H.stampCoverage(mark.mask));
      const light=Math.atan2(8,5)-angle-mark.angle;
      c.globalAlpha=mark.ink;
      c.drawImage(body,-side/2,-side/2,side,side);
      c.globalAlpha=mark.ink*.68;
      c.drawImage(edge,-side/2-.28*Math.cos(light),-side/2-.28*Math.sin(light),side,side);
      c.restore();
    }
  };
})();
