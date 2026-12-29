(() => {
  'use strict';
  Hall.registerMark(m=>Array.isArray(m.points) && m.points.length>0 && !(m.points.length%2) &&
      m.points.every(Number.isFinite) && Number.isFinite(m.width) &&
      (m.cuts===undefined || (Array.isArray(m.cuts) && m.cuts.every(cut=>
        Array.isArray(cut) && cut.length===4 && cut.every(Number.isFinite)))) &&
      (m.pressure===undefined || (Array.isArray(m.pressure) && m.pressure.length===m.points.length/2 &&
        m.pressure.every(p=>Number.isFinite(p) && p>=0 && p<=1))));
  Hall.properties.writable=(surface,options)=>{
    // A stroke can leave the surface and re-enter without joining across a gap.
    surface.write=(width)=>{
      let line,last,x,y,time,pressure;
      const size=options.width??width;
      function append(px,py){
        const a=line.points;
        px=Math.round(px*10)/10;py=Math.round(py*10)/10;
        const force=Math.round(pressure*1000)/1000;
        if(px===a.at(-2) && py===a.at(-1)){
          // Pressing harder on a stationary tip can darken a dot.
          if(force<=line.pressure.at(-1))return;
          line.pressure[line.pressure.length-1]=force;
        }else{
          a.push(px,py);line.pressure.push(force);
        }
        surface.invalidate();
      }
      return (point,sample)=>{
        if(!point){
          if(!line)return;
          append(last.x,last.y);
          line.smooth=true;
          surface.invalidate();
          line=null;
          return;
        }
        const now=sample?.time??performance.now();
        if(!line){
          line={points:[],pressure:[],width:size,back:!!surface.state?.reverse,pen:sample?.pressure!==undefined};
          surface.marks.push(line);
          pressure=sample?.pressure??.5;
          last=point;time=now;x=point.x;y=point.y;
          append(x,y);
          return;
        }
        if(line.pen){
          pressure=sample?.pressure??pressure;
        }else{
          const dt=Math.max(1,now-time);
          const speed=Math.hypot(point.x-last.x,point.y-last.y)/size/dt;
          const target=.31+.41/(1+speed*5);
          pressure+=(target-pressure)*(1-Math.exp(-dt/32));
        }
        last=point;time=now;
        // Damp small hand tremors. Fast sweeps catch up immediately and the
        // lag is bounded to less than one line width, independent of zoom.
        const dx=point.x-x,dy=point.y-y;
        const gain=Math.min(1,.25+.15*Math.hypot(dx,dy)/size);
        x+=gain*dx;y+=gain*dy;
        const a=line.points;
        if(Math.hypot(x-a.at(-2),y-a.at(-1))>size*.4 ||
          (line.pen && Math.abs(pressure-line.pressure.at(-1))>.035))append(x,y);
      };
    };
  };
})();
