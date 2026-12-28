// On brass, the film slips a little and pools into beads. Cache the pigment
// in stamp space, but light its raised edges in the desk's frame.
(() => {
  'use strict';
  const H=window.Hall,cache=new WeakMap();
  const side=120,px=side*2;
  function layer(){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=px;
    return canvas.getContext('2d');
  }
  function film(design,mark){
    const die=layer(),oil=layer();
    die.translate(side,side);die.scale(2,2);
    design.draw(die);
    // A short, heavier leading edge and a soft trail from the same press.
    oil.filter='blur(3.2px)';
    oil.globalAlpha=.55;oil.drawImage(die.canvas,6,3.5);
    oil.filter='blur(1.45px)';
    oil.globalAlpha=.76;oil.drawImage(die.canvas,2.1,1.2);
    oil.filter='none';
    oil.globalAlpha=.6;oil.drawImage(die.canvas,0,0);
    const pixels=oil.getImageData(0,0,px,px),data=pixels.data;
    let seed=1+Math.trunc(mark.x*971+mark.y*151);
    const next=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
    for(let i=0;i<data.length;i+=4){
      const a=data[i+3]/255;
      if(!a)continue;
      const x=i/4%px,y=Math.floor(i/4/px);
      const pool=Math.sin(.33*x+.21*y)*Math.sin(.18*y-.14*x)+.65*Math.sin(.54*y+.15*x);
      const depth=H.clamp(a*(1.23+.42*pool+.38*(next()-.5)),0,1);
      data[i]=218-57*depth+next()*16;
      data[i+1]=57-32*depth;data[i+2]=19-6*depth;
      data[i+3]=Math.round(247*depth);
    }
    oil.putImageData(pixels,0,0);
    // Only the very rim catches the light; the pigment stays saturated.
    die.resetTransform();die.clearRect(0,0,px,px);
    die.drawImage(oil.canvas,0,0);
    die.globalCompositeOperation='source-in';
    die.fillStyle='#ffd399';die.fillRect(0,0,px,px);
    return {body:oil.canvas,edge:die.canvas};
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
      c.globalAlpha=mark.ink*.74;
      c.drawImage(edge,-side/2-1.12*Math.cos(light),-side/2-1.12*Math.sin(light),side,side);
      c.globalAlpha=mark.ink;
      c.drawImage(body,-side/2,-side/2,side,side);
      c.restore();
    }
  };
})();
