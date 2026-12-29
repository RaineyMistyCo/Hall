// A leaf is loose in a gap. A curl can push it, but cannot pull it back.
(() => {
  'use strict';
  const H=window.Hall,paper=H.bookPaper;
  const turnoverSpeed=1.2; // full page widths of the gesture per second

  // The flat sheet first leaves the tabletop a quarter circumference before
  // the crest. Test the painted contour against that line, including its slant.
  function sweep(t,grip,dy){
    const {angle,distance,radius}=paper.fold(t,grip,dy);
    const start=(distance-radius*Math.PI/2)/Math.cos(angle);
    const slope=Math.tan(angle);
    return points=>{
      let pushed=0;
      for(const {x,y} of points)
        pushed=Math.max(pushed,x-Math.max(0,start-slope*y));
      return pushed;
    };
  }

  H.bookLeafMotion=(turn,changes)=>{
    const active=changes.filter(e=>e.loose && e.to!==e.from);
    if(!active.length || !turn.side || !paper.fold)return;
    const {side,rig,grip}=turn;
    for(const entry of active){
      const {edge,left,right}=entry.shape;
      const points=edge.filter(p=>Math.abs(p.y)<paper.top && side*p.x>0)
        .map(p=>({x:Math.min(paper.width,side*p.x),y:p.y}));
      const reach=Math.max(0,...points.map(p=>p.x));
      const outer=side>0?right:-left;
      // For a leaf straddling the binding, only the part on the rising
      // sheet gets pushed. A leaf mostly on the fixed page never tumbles.
      entry.contact={points,reach,outer,shift:0,landing:entry.to};
      entry.to=entry.from;
    }
    let lastTime,lastT=0,speed;
    function push(t,dy,now,started){
      // Sample input even between display frames. A quick out-and-back can
      // deliver both legs before the first animation frame.
      if(started!==undefined){
        const dt=Math.max(1,now-(lastTime??started));
        const v=1000*(t-lastT)/dt;
        if(t!==lastT){
          const weight=speed===undefined || v*speed<=0?1:Math.min(1,dt/72);
          speed=(speed||0)*(1-weight)+v*weight;
        }
        lastTime=now;lastT=t;
      }
      if(t<=0)return;
      const pressure=rig?null:sweep(t,grip,dy);
      for(const entry of active){
        if(entry.flight)continue;
        const {from,contact,shape}=entry;
        const {points,reach,outer,shift,landing}=contact;
        // A rigid board rises everywhere at once. A flexible sheet reaches
        // the outside tips first and exposes the next spread progressively.
        const fraction=rig?Math.min(1,2*t):t===1?1:reach?pressure(points)/reach:0;
        const travel=(outer+3)*fraction;
        if(travel<=shift)continue;
        const kick=Math.max(outer*.15,shape.gap-10);
        const rate=speed??2.4; // tapped and keyboard turns
        if(entry.moving && rate>=turnoverSpeed && travel>=kick && shift<outer*.72){
          const pivot=side*(shape.gap-Math.max(shift,kick));
          const duration=H.clamp(248-27*rate,142,216);
          entry.flight={start:now,duration,pivot};
          entry.to=landing;
        }else{
          contact.shift=travel;
          entry.to={...from,x:from.x-side*travel};
        }
      }
    }
    function flying(now){
      return active.some(({flight:f})=>f && now<f.start+f.duration);
    }
    function paintFlight(c,entry,now,paint){
      const {item,from,to,flight,shape}=entry;
      const u=H.clamp((now-flight.start)/flight.duration,0,1);
      if(u>=1)return paint(c,item,to);
      // Pivot on the inside edge. The reverse artwork is already mirrored
      // about the stem, so the stem and its marks meet at the edge-on pose.
      const angle=Math.PI*u*(.72+.28*u);
      const span=Math.cos(angle),lift=Math.sin(angle);
      const pivot=flight.pivot*(1-u)-side*3*u;
      const front=span>0,p=front?from:to;
      const x=p.x+side*(front?-shape.gap:3);
      c.save();
      c.translate(pivot,0);
      paint(c,item,{...p,x},Math.max(.006,Math.abs(span)),lift);
      c.restore();
    }
    return {push,flying,paintFlight,changes,get moved(){return active.some(e=>e.from!==e.to);}};
  };
})();
