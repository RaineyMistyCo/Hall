(() => {
  'use strict';
  const H=window.Hall,body=H.pencilBody;
  const item=H.shapes.piece('pencil','铅笔 · 自由涂写',body.w,body.h,body.path,body.paint,{
    ready:body.ready,properties:H.portable,drawRelief:body.light,detail:1.8,
    interact(p,ctx){
      return {tap:input=>ctx.activate(input==='touch' && p.y>=body.h-26?eraser:pencil,H.globalPoint(item,p))};
    }
  });

  // Keep the midpoint fixed relative to the mouse throughout the turn.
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
    wheel,advance,settle,release
  };
  // Track unwrapped travel in wheel pixels. Only a resting end has a parity.
  const halfTurnPixels=560;
  let motion;
  const swing=()=>Math.PI*(motion?.position ?? 0)/halfTurnPixels;
  // At an exact quarter turn keep the end we came from, in either direction.
  const nearest=p=>Math.sign(p)*Math.ceil(Math.abs(p)/halfTurnPixels-.5);
  function release(){motion=null;}
  function settle(tool,ctx){
    if(!motion)return;
    const turns=nearest(motion.target);
    release();
    if(turns%2)ctx.activate(tool===pencil?eraser:pencil);
    else ctx.redraw();
  }
  function flip(tool,ctx){
    if(ctx.reduced){ctx.activate(tool===pencil?eraser:pencil);return;}
    motion={tool,ctx,tap:true,time:performance.now(),position:0,
      target:tool===pencil?-halfTurnPixels:halfTurnPixels};
    ctx.redraw();
  }
  function wheel(pixels,tool,ctx){
    const now=performance.now();
    if(!motion || motion.tap){
      const position=motion?.position ?? 0;
      motion={tool,ctx,time:now,position,target:position,velocity:0,last:now};
    }
    // Resume a settling turn at its visible angle, without losing momentum.
    if(motion.snapping)motion.target=motion.position;
    motion.snapping=false;
    motion.target+=pixels;
    motion.stop=now+H.clamp((now-motion.last)*1.6,105,145);
    motion.last=now;
  }
  function advance(now){
    const m=motion;
    if(!m)return false;
    const dt=Math.max(0,now-m.time);
    if(m.tap){
      const t=Math.min(1,dt/220);
      m.position=m.target*t*t*(3-2*t);
      if(t<1)return true;
    }else{
      m.time+=dt;
      m.snapping=now>=m.stop;
      const goal=m.snapping?nearest(m.target)*halfTurnPixels:m.target;
      if(m.ctx.reduced)m.position=goal;
      else if(dt)follow(m,goal,dt);
      if(!m.snapping || Math.abs(m.position-goal)>.15 || Math.abs(m.velocity)>.01)return true;
    }
    settle(m.tool,m.ctx);
    return false;
  }
  // Exact critically damped response over the elapsed milliseconds. New
  // wheel samples move the goal without restarting the curve or its velocity.
  function follow(m,goal,dt){
    const rate=1/24,decay=Math.exp(-rate*dt);
    const gap=m.position-goal,v=m.velocity+gap*rate;
    const next=goal+(gap+v*dt)*decay;
    // A coalesced fling can span several turns. Keep each displayed step
    // readable and carry the remaining travel into subsequent frames.
    const limit=Math.min(dt*12,halfTurnPixels/2);
    if(Math.abs(next-m.position)>limit){
      const step=Math.sign(next-m.position)*limit;
      m.velocity=step/dt;
      m.position+=step;
    }else{
      m.velocity=(m.velocity-v*rate*dt)*decay;
      m.position=next;
    }
  }
  // A gesture holds one end and one receiver until release, even across gaps.
  function begin({point,hit,target,self,secondary,sample},ctx){
    if(self){ctx.putDown();return;}
    if(secondary || !this.accepts(hit)){
      ctx.edit(()=>{
        held.drop(point,this,ctx);
        ctx.activate(null);
      });
      return;
    }
    // Only this receiving entity can change during a captured stroke.
    const before=structuredClone(target.snapshot());
    const update=this.apply(hit,ctx,sample);
    return {
      update,
      end(){update(null);ctx.save();},
      cancel(){target.restore(before);}
    };
  }
  const pencil={
    owner:item,name:'铅笔',
    held,begin,pointerStyle:'default',angle:()=>slope-Math.PI/2+swing(),
    accepts:hit=>!!hit?.surface.write,
    apply({surface,point,scale},ctx,sample){
      const write=surface.write(scale*2.5);
      write(point,sample);
      return write;
    }
  };
  const eraser={
    owner:item,name:'橡皮',
    held,begin,pointerStyle:'default',angle:()=>slope+Math.PI/2+swing(),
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
})();
