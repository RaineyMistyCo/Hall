// On brass each stroke breaks into beads within the original contact area.
(() => {
  'use strict';
  const H=window.Hall,cache=new WeakMap();
  const side=120,scale=3,px=side*scale;
  function layer(){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=px;
    return canvas.getContext('2d');
  }
  function film(design,mark){
    const die=layer(),oil=layer();
    die.translate(px/2,px/2);die.scale(scale,scale);
    design.draw(die);
    const contact=die.getImageData(0,0,px,px).data;
    const pixels=oil.createImageData(px,px),data=pixels.data;
    const glints=die.createImageData(px,px),edge=glints.data;
    const wetness=.32+.68*Math.sqrt(mark.ink);
    let seed=1+Math.trunc(mark.x*971+mark.y*151);
    const next=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
    // Round caps coalesce where their wet edges touch. Wide parts of the
    // die carry larger beads, while narrow strokes only pick up small ones.
    const field=new Float32Array(px*px);
    const interior=(j,r)=>contact[j-r] && contact[j+r] && contact[j-r*px] && contact[j+r*px];
    for(let p=0;p<field.length;p++){
      const j=p*4+3;
      if(contact[j]<160)continue;
      const central=interior(j,4*scale);
      const transfer=next(),radius=central ? 1.55+1.55*next() : .93+.64*next();
      if(transfer>wetness*(central ? .08 : .057) || field[p]>.2)continue;
      const limit=2*radius*radius,n=Math.ceil(Math.sqrt(limit));
      for(let y=-n;y<=n;y++)for(let x=-n;x<=n;x++){
        const cap=1-(x*x+y*y)/limit;
        if(cap>0)field[p+y*px+x]+=cap*cap;
      }
    }
    for(let p=0;p<field.length;p++){
      const i=p*4,j=i+3,v=field[p];
      // Keep the original die as a hard boundary, even for merged drops.
      if(!contact[j] || v<=.14)continue;
      const depth=Math.min(1,v);
      data[i]=225-48*depth;
      data[i+1]=38-25*depth;data[i+2]=17;
      data[j]=contact[j]*Math.min(1,(v-.14)*5);
      if(v>.6 && interior(j,8) && contact[j-4*px-4] && contact[j-4*px+4] &&
         contact[j+4*px-4] && contact[j+4*px+4]){
        edge[i]=255;edge[i+1]=191;edge[i+2]=144;
        edge[j]=(depth-.6)*410;
      }
    }
    oil.putImageData(pixels,0,0);
    die.putImageData(glints,0,0);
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
      c.globalAlpha=mark.ink;
      c.drawImage(body,-side/2,-side/2,side,side);
      c.globalAlpha=mark.ink*.68;
      c.drawImage(edge,-side/2-.28*Math.cos(light),-side/2-.28*Math.sin(light),side,side);
      c.restore();
    }
  };
})();
