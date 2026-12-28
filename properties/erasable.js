(() => {
  'use strict';
  // Keep the original pressure curve and paper grain. Each cut belongs only
  // to the graphite already on this side when the rubber passed over it.
  const radius=9,bounds=new WeakMap(),clips=new WeakMap();
  function extent(mark){
    if(bounds.has(mark))return bounds.get(mark);
    const p=mark.points;
    let left=p[0],top=p[1],right=left,bottom=top;
    for(let i=2;i<p.length;i+=2){
      left=Math.min(left,p[i]);right=Math.max(right,p[i]);
      top=Math.min(top,p[i+1]);bottom=Math.max(bottom,p[i+1]);
    }
    const pad=mark.width*(mark.pressure?1.2:.5)+1;
    const box={left:left-pad,top:top-pad,right:right+pad,bottom:bottom+pad};
    bounds.set(mark,box);
    return box;
  }
  function distance(x,y,[ax,ay,bx,by]){
    const dx=bx-ax,dy=by-ay;
    const t=Hall.clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy || 1),0,1);
    return Math.hypot(x-ax-t*dx,y-ay-t*dy);
  }
  function subtract(mark,cut){
    let [ax,ay,bx,by]=cut;
    const {left,top,right,bottom}=extent(mark);
    if(Math.max(ax,bx)+radius<left || Math.min(ax,bx)-radius>right ||
       Math.max(ay,by)+radius<top || Math.min(ay,by)-radius>bottom)return;
    const last=mark.cuts?.at(-1);
    let merge=false;
    if(last){
      if(distance(ax,ay,last)<1e-6 && distance(bx,by,last)<1e-6)return;
      // Coalesce straight travel, keeping corners and direction changes.
      if(last[2]===ax && last[3]===ay){
        const merged=[last[0],last[1],bx,by];
        if(distance(ax,ay,merged)<.05){
          merge=true;cut=merged;
          [ax,ay]=merged;
        }
      }
    }
    // A swept disk is convex. If it covers the whole line, release its data.
    const p=mark.points,margin=mark.width*(mark.pressure?1.2:.5);
    let covered=true,hit=false;
    for(let i=0;i<p.length;i+=2){
      const d=distance(p[i],p[i+1],cut);
      if(d+margin>radius)covered=false;
      if(d<=radius+margin)hit=true;
      if(i && !hit){
        // The two segments can cross even if all four endpoints are far apart.
        const segment=[p[i-2],p[i-1],p[i],p[i+1]];
        const dx=segment[2]-segment[0],dy=segment[3]-segment[1];
        const det=dx*(by-ay)-dy*(bx-ax);
        if(det){
          const t=((ax-segment[0])*(by-ay)-(ay-segment[1])*(bx-ax))/det;
          const u=((ax-segment[0])*dy-(ay-segment[1])*dx)/det;
          hit=t>=0 && t<=1 && u>=0 && u<=1;
        }
        hit ||= distance(ax,ay,segment)<=radius+margin || distance(bx,by,segment)<=radius+margin;
      }
      if(hit && !covered)break;
    }
    if(covered)return 'remove';
    if(!hit)return;
    const cuts=mark.cuts??=[];
    if(merge)cuts[cuts.length-1]=cut;
    else cuts.push(cut);
    return 'cut';
  }
  Hall.properties.erasable=surface=>{
    surface.erase=(point,previous=point)=>{
      if(!point)return;
      const cut=[previous.x,previous.y,point.x,point.y];
      const marks=surface.marks;
      let changed=false;
      for(let i=marks.length-1;i>=0;i--){
        const mark=marks[i];
        if(!mark.points || !!mark.back!==!!surface.state?.reverse)continue;
        const action=subtract(mark,cut);
        if(action==='remove')marks.splice(i,1);
        if(action)changed=true;
      }
      if(changed)surface.invalidate();
    };
  };
  Hall.clipErasures=(c,mark)=>{
    const {left,top,right,bottom}=extent(mark);
    let paths=clips.get(mark);
    if(!paths)clips.set(mark,paths=new WeakMap());
    // Intersect complements separately so overlapping rubs never restore ink.
    for(const cut of mark.cuts){
      let path=paths.get(cut);
      if(!path){
        const [ax,ay,bx,by]=cut;
        const a=Math.atan2(by-ay,bx-ax)+Math.PI/2;
        path=new Path2D();
        path.arc(ax,ay,radius,a,a+Math.PI);
        path.arc(bx,by,radius,a-Math.PI,a);
        path.closePath();
        path.rect(left,top,right-left,bottom-top);
        paths.set(cut,path);
      }
      c.clip(path,'evenodd');
    }
  };
})();
