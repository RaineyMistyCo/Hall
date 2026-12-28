(() => {
  'use strict';
  const H=window.Hall,body=H.pencilBody;
  const item=H.shapes.piece('pencil','铅笔 · 自由涂写',body.w,body.h,body.path,body.paint,{
    ready:body.ready,properties:H.portable,drawRelief:body.light,detail:1.8,
    interact(p,ctx){return {tap:()=>ctx.activate(pencil,H.globalPoint(item,p))};}
  });

  // Keep the midpoint fixed relative to the mouse throughout a half-turn.
  // The two ends coincide with the pointer at opposite resting angles.
  const slope=35*Math.PI/180,r=body.h/2;
  const held={
    w:body.w,h:body.h,center:{x:r*Math.cos(slope),y:r*Math.sin(slope)},
    draw:(c,angle)=>H.drawFace(c,item,angle),
    drop(p,tool,ctx){
      item.angle=tool.angle();
      ctx.moveBy(p.x+held.center.x*item.size-item.x,p.y+held.center.y*item.size-item.y);
      ctx.raise();
    },
    wheel,settle,release
  };
  const halfTurnPixels=560;
  let swing=0,requested=0,frame=0;
  function release(){
    cancelAnimationFrame(frame);
    frame=swing=requested=0;
  }
  function settle(tool,ctx){
    if(!frame)return;
    const flip=Math.abs(requested)>Math.PI/2;
    release();
    if(flip)ctx.activate(tool===pencil?eraser:pencil);
    else ctx.redraw();
  }
  function wheel(pixels,tool,ctx){
    cancelAnimationFrame(frame);
    const start=performance.now(),from=swing;
    const target=H.clamp(requested+pixels*Math.PI/halfTurnPixels,-Math.PI,Math.PI);
    const rest=Math.abs(target)>Math.PI/2?Math.sign(target)*Math.PI:0;
    requested=target;
    function tick(now){
      const elapsed=Math.max(0,now-start);
      if(elapsed<105){
        // Ease discrete mouse notches without losing accumulated trackpad travel.
        swing=ctx.reduced?target:target+(from-target)*Math.max(0,1-elapsed/72)**3;
      }else{
        const t=(elapsed-105)/190;
        if(t>=1 || ctx.reduced || target===rest){settle(tool,ctx);return;}
        // A new wheel gesture can take over at any point in the rebound.
        requested=swing=rest+(target-rest)*(1-t)**3*(1-2*t);
      }
      ctx.redraw();
      frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
  }
  const hint=matchMedia('(any-hover: hover)').matches?' · 滚轮翻转 · 右键放下':' · 点桌面放下';
  const pencil={
    owner:item,name:'铅笔',usage:'在纸上写画'+hint,
    held,pointerStyle:'default',angle:()=>slope-Math.PI/2+swing,
    accepts:hit=>!!hit?.surface.write,
    apply({surface,point,scale},ctx,sample){
      const write=surface.write(scale*2.5);
      write(point,sample);
      return write;
    }
  };
  const eraser={
    owner:item,name:'橡皮',usage:'擦除铅笔线'+hint,
    held,pointerStyle:'default',angle:()=>slope+Math.PI/2+swing,
    accepts:hit=>!!hit?.surface.erase,
    apply({surface,point}){
      surface.erase(point);
      return surface.erase;
    }
  };
  item.tools=[pencil,eraser];
})();
