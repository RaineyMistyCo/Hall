(() => {
  'use strict';
  function seal(c,mark) {
    c.save();
    c.translate(mark.x,mark.y); c.rotate(mark.angle);
    c.scale(mark.size,mark.size);
    c.globalCompositeOperation='multiply';
    c.globalAlpha=mark.ink;
    c.strokeStyle=c.fillStyle='#be351e';
    c.lineWidth=3;
    c.beginPath(); c.arc(0,0,52,0,Math.PI*2); c.stroke();
    c.lineWidth=1.1;
    c.beginPath(); c.arc(0,0,48.5,0,Math.PI*2); c.stroke();
    c.lineWidth=3.4;
    c.stroke(new Path2D('M-32 1 Q-47-11 -28-14 Q-26-26 -15-23 C-7-37 13-33 17-19 Q31-19 32-9 C45-7 40 2 31 2 Q23 1 19 3 Q9 1 1 3 Q-6 1-14 3 Q-23 2-32 1Z'));
    for (const [x,y] of [[-17,13],[0,20],[17,13]]) {
      c.save(); c.translate(x,y); c.lineWidth=2.8;
      c.stroke(new Path2D('M2 -4 C2 2 7 10 0 10 C-7 10 -2 2 2 -4Z')); c.restore();
    }
    // Tiny dry-ink gaps repeat deterministically after a reload.
    c.globalCompositeOperation='source-over';
    c.globalAlpha=.47;c.fillStyle='#f8e8cc';
    for(let i=0;i<155;i++) {
      const a=i*13.6,r= i%2===0?51:Math.sqrt(i/155)*37;
      c.fillRect(Math.cos(a)*r,Math.sin(a)*r,1+i%3,.9);
    }
    c.restore();
  }
  function graphite(c,m) {
    c.lineCap=c.lineJoin='round';
    c.globalAlpha=.84; c.strokeStyle='#413329'; c.lineWidth=m.width;
    c.beginPath(); c.moveTo(m.points[0],m.points[1]);
    for(let i=2;i<m.points.length;i+=2)c.lineTo(m.points[i],m.points[i+1]);
    if(m.points.length===2)c.lineTo(m.points[0]+.1,m.points[1]);
    c.stroke();
  }
  function drawMarks(ctx,surface,path) {
    if(!surface.marks.length)return;
    ctx.save();
    if(path)ctx.clip(path);
    for(const mark of surface.marks){
      if(!!mark.back!==!!surface.state?.reverse)continue;
      ctx.save();
      if(mark.points)graphite(ctx,mark);else seal(ctx,mark);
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
    if(!line?.points){tails.delete(ctx);return false;}
    tails.set(ctx,{line,length:line.points.length});
    if(!incremental || previous?.line!==line || line.points.length<=previous.length)return false;
    ctx.save();ctx.clip(item.path);
    graphite(ctx,{width:line.width,points:line.points.slice(previous.length-2)});
    ctx.restore();
    return true;
  }
  Object.assign(window.Hall,{seal,drawMarks,appendStroke});
})();
