(() => {
  'use strict';
  const H=window.Hall,body=H.pencilBody;
  const item=H.shapes.piece('pencil','铅笔 · 自由涂写',body.w,body.h,body.path,body.paint,{
    ready:body.ready,properties:H.portable,drawRelief:body.light,detail:1.8,
    interact(p,ctx){
      return {tap:input=>ctx.activate(input==='touch' && p.y>=body.h-26?eraser:pencil,H.globalPoint(item,p))};
    }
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
    touchTap(p,anchor,scale,tool){
      const local=H.localPoint({
        x:anchor.x+held.center.x*item.size,y:anchor.y+held.center.y*item.size,
        w:body.w,h:body.h,size:item.size,angle:tool.angle()
      },p);
      // Give the free end a fingertip-sized target, never the writing contact.
      const y=tool===pencil?H.clamp(local.y,body.h-22,body.h):H.clamp(local.y,0,42);
      const radius=Math.max(15/(scale*item.size),body.w/2);
      if(Math.hypot(local.x-body.w/2,local.y-y)<=radius)return ctx=>flip(tool,ctx);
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
  function flip(tool,ctx){
    release();
    if(ctx.reduced){ctx.activate(tool===pencil?eraser:pencil);return;}
    const start=performance.now();
    requested=tool===pencil?-Math.PI:Math.PI;
    function tick(now){
      const t=H.clamp((now-start)/220,0,1);
      if(t===1)return settle(tool,ctx);
      swing=requested*t*t*(3-2*t);
      ctx.redraw();
      frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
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
  const hint=(action,end)=>matchMedia('(any-hover: hover)').matches?
    action+' · 滚轮翻转 · 右键放下':'点'+end+'翻转 · 点桌面放下';
  const pencil={
    owner:item,name:'铅笔',usage:hint('在纸上写画','橡皮'),
    held,pointerStyle:'default',angle:()=>slope-Math.PI/2+swing,
    accepts:hit=>!!hit?.surface.write,
    apply({surface,point,scale},ctx,sample){
      const write=surface.write(scale*2.5);
      write(point,sample);
      return write;
    }
  };
  const eraser={
    owner:item,name:'橡皮',usage:hint('擦去局部笔迹','笔尖'),
    held,pointerStyle:'default',angle:()=>slope+Math.PI/2+swing,
    accepts:hit=>!!hit?.surface.erase,
    apply({surface,point}){
      surface.erase(point);
      let previous=point;
      return p=>{
        if(p)surface.erase(p,previous || p);
        previous=p;
      };
    }
  };
  item.tools=[pencil,eraser];
})();
