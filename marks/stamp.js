(() => {
  'use strict';
  const imprints=new Map();
  const masks=new WeakMap();
  function coverage(mask){
    if(!masks.has(mask)){
      const path=new Path2D(),{n,spans}=mask,unit=Hall.printDiameter/n;
      for(let i=0;i<spans.length;i+=3)
        path.rect((spans[i+1]-n/2)*unit,(spans[i]-n/2)*unit,spans[i+2]*unit,unit);
      masks.set(mask,path);
    }
    return masks.get(mask);
  }
  function stampDesign(id,draw){
    if(!id || imprints.has(id))throw Error('Missing or duplicate stamp design: '+id);
    const design={id,draw};
    imprints.set(id,design);
    return design;
  }
  function seal(c,mark) {
    const design=imprints.get(mark.design);
    if(!design || !(mark.ink>0))return;
    c.save();
    c.translate(mark.x,mark.y); c.rotate(mark.angle);
    c.scale(mark.mirrored?-mark.size:mark.size,mark.size);
    if(mark.mask) c.clip(coverage(mark.mask));
    c.globalCompositeOperation='multiply';
    const strength=Hall.ink.density(mark);
    c.globalAlpha=strength;
    c.strokeStyle=c.fillStyle='#be351e';
    design.draw(c);
    // Tiny dry-ink gaps repeat deterministically after a reload.
    c.globalCompositeOperation='source-over';
    c.globalAlpha=.47*strength;c.fillStyle='#f8e8cc';
    for(let i=0;i<155;i++) {
      const a=i*13.6,r= i%2===0?51:Math.sqrt(i/155)*37;
      c.fillRect(Math.cos(a)*r,Math.sin(a)*r,1+i%3,.9);
    }
    c.restore();
  }
  Object.assign(window.Hall,{seal,stampDesign,imprints,stampCoverage:coverage,printDiameter:107});
  Hall.defineMark('stamp',{
    legacy:(m,material)=>!m.points && (m.kind==='paper' || (!m.kind && material.impression==='stamp')),
    validate:m=>Hall.ink.validPrint(m) && !m.drops,
    draw:seal
  });
})();
