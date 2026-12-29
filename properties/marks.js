(() => {
  'use strict';
  // A mark keeps its original wire format, including pre-material saves.
  const validators=[];
  Hall.registerMark=validate=>validators.push(validate);
  Hall.validMarks=marks=>Array.isArray(marks) && marks.every(m=>m && validators.some(test=>test(m)));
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
  function graphite(c,m,start=0) {
    if(m.cuts?.length)Hall.clipErasures(c,m);
    if(m.pressure)return Hall.graphite(c,m,start);
    // Preserve the constant-width strokes in older saves.
    c.lineCap=c.lineJoin='round';
    c.globalAlpha=.84; c.strokeStyle='#413329'; c.lineWidth=m.width;
    c.beginPath(); c.moveTo(m.points[start],m.points[start+1]);
    for(let i=start+2;i<m.points.length;i+=2)c.lineTo(m.points[i],m.points[i+1]);
    if(m.points.length===2)c.lineTo(m.points[0]+.1,m.points[1]);
    c.stroke();
  }
  function drawMarks(ctx,surface,path,angle=0) {
    if(!surface.marks.length)return;
    ctx.save();
    if(path)ctx.clip(path);
    for(const mark of surface.marks){
      if(!!mark.back!==!!surface.state?.reverse)continue;
      ctx.save();
      if(mark.points)graphite(ctx,mark);
      else if(mark.kind==='metal')Hall.drawOilMark(ctx,mark,angle);
      else seal(ctx,mark);
      ctx.restore();
    }
    ctx.restore();
  }
  // The append optimization is local to the paper surface and the canvas that
  // received the previous segment. A new page, undo or resize forces a full pass.
  const tails=new WeakMap();
  function appendStroke(ctx,item,incremental){
    const line=item.surface.marks.at(-1);
    const previous=tails.get(ctx);
    if(!line?.points || line.smooth){tails.delete(ctx);return false;}
    tails.set(ctx,{line,length:line.points.length});
    if(!incremental || previous?.line!==line || line.points.length<=previous.length)return false;
    ctx.save();ctx.clip(item.path);
    graphite(ctx,line,previous.length-2);
    ctx.restore();
    return true;
  }
  Object.assign(window.Hall,{seal,stampDesign,imprints,stampCoverage:coverage,printDiameter:107,drawMarks,appendStroke});
})();
