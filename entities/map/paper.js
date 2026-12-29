(() => {
  'use strict';
  const H=Hall,F=H.mapFolds,{W,H:height,w,h}=F;
  // Unprinted stock, with a little of the actual chart showing through.
  function verso(c,chart){
    const paper=c.createLinearGradient(0,0,W,height);
    paper.addColorStop(0,'#f4d49c');paper.addColorStop(.52,'#fae9c8');paper.addColorStop(1,'#f0d29f');
    c.fillStyle=paper;c.fillRect(0,0,W,height);
    c.save();c.translate(W,0);c.scale(-1,1);c.globalAlpha=.115;
    c.drawImage(chart,5,5,1438,1076,0,0,W,height);c.restore();
    let seed=9184;
    for(let i=0;i<19000;i++){
      seed=16807*seed%2147483647;
      c.fillStyle=i%2?'#7c471819':'#fff6e333';
      c.fillRect(seed%W,(seed>>>10)%height,.45+seed%17/9,.5);
    }
    c.lineWidth=.9;c.strokeStyle='#916639';c.strokeRect(12,12,W-24,height-24);
    c.lineWidth=.55;c.strokeRect(16,16,W-32,height-32);
    for(const x of [16,W-16])for(const y of [16,height-16]){
      c.beginPath();c.arc(x,y,3,0,Math.PI*2);c.fillStyle='#885324';c.fill();
    }
    // Reuse the chart's own engraved compass as a small printer's mark.
    c.save();c.translate(w/2,h/2);c.globalCompositeOperation='multiply';
    c.beginPath();c.arc(0,0,48,0,2*Math.PI);c.clip();
    c.drawImage(chart,1244,451,163,163,-49,-49,98,98);c.restore();
    c.strokeStyle='#95642d';c.lineWidth=.75;
    for(const r of [48,51]){c.beginPath();c.arc(w/2,h/2,r,0,Math.PI*2);c.stroke();}
    c.textAlign='center';c.fillStyle='#66381e';
    c.font='italic 20px Georgia,serif';c.fillText('RaineyMisty & Co.',w/2,h/2+76);
    const rim=c.createLinearGradient(0,0,0,height);
    for(const [t,a] of [[0,.25],[.045,0],[.955,0],[1,.28]])rim.addColorStop(t,'rgba(123,66,23,'+a+')');
    c.fillStyle=rim;c.fillRect(0,0,W,height);
  }
  function bind(item){
    const imprint=item.stamp,eraseOld=item.erase,whole=item.path;
    const pages=new Map();
    function page(p){
      const key=(F.back(p)?'b':'f')+p.id;
      if(!pages.has(key))pages.set(key,H.page(item,key,H.paper));
      return pages.get(key);
    }
    // Existing marks and unbroken whole-sheet stamps retain their original
    // coordinates. On a folded sheet ink touches only the exposed faces.
    function stamp(point,mark){
      if(!item.state.folds.length)return imprint(point,mark);
      const underside=mark.back!==undefined && mark.back!==item.state.reverse;
      const grid=underside?F.flip(item.grid):item.grid;
      const r=H.printDiameter*mark.size/2;
      for(const cell of grid.cells){
        const local=F.material(cell,point),p=cell.stack.at(-1);
        if(local.x< -r || local.y< -r || local.x>w+r || local.y>h+r)continue;
        page(p).stamp(local,{...mark,angle:mark.angle+(p.y<0?Math.PI:0),back:false});
      }
    }
    // Divide a stroke at every crossed crease, even when one fast pointer
    // sample spans more than one panel.
    function segments(a,b,visit){
      const cuts=[0,1];
      for(const axis of ['x','y']){
        for(let i=1;i<item.grid[axis];i++){
          const t=(F.dimension(axis)*i-a[axis])/(b[axis]-a[axis]);
          if(t>0 && t<1)cuts.push(t);
        }
      }
      cuts.sort((u,v)=>u-v);
      const at=t=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
      for(let i=1;i<cuts.length;i++){
        const t=cuts[i-1],u=cuts[i];
        if(t===u)continue;
        const m=at((t+u)/2);
        const x=H.clamp(Math.floor(m.x/w),0,item.grid.x-1),y=H.clamp(Math.floor(m.y/h),0,item.grid.y-1);
        const cell=item.grid.cells.find(cell=>cell.x===x && cell.y===y);
        visit(cell,F.material(cell,at(t)),F.material(cell,at(u)));
      }
    }
    function write(width){
      let previous,current,stroke;
      return (point,sample)=>{
        if(!point){stroke?.(null);previous=current=null;stroke=null;return;}
        segments(previous||point,point,(cell,a,b)=>{
          if(current!==cell){
            stroke?.(null);current=cell;
            stroke=page(cell.stack.at(-1)).write(width);stroke(a,sample);
          }
          if(a.x!==b.x || a.y!==b.y)stroke(b,sample);
        });
        previous=point;
      };
    }
    function erase(point,previous=point){
      segments(previous,point,(cell,a,b)=>{
        const p=cell.stack.at(-1);
        page(p).erase(b,a);
        if(item.marks.some(m=>m.points) && F.back(p)===item.state.reverse){
          const origin=F.source(p);
          eraseOld({x:b.x+origin.x,y:b.y+origin.y},{x:a.x+origin.x,y:a.y+origin.y});
        }
      });
    }
    const panel=new Path2D();panel.rect(0,0,w,h);
    function paint(c,p){
      const {x,y}=F.source(p),back=F.back(p);
      c.save();
      c.clip(panel);
      c.drawImage(back?item.backBitmap:item.bitmap,x*2,y*2,w*2,h*2,0,0,w,h);
      if(item.marks.length){
        c.translate(-x,-y);
        H.drawMarks(c,{marks:item.marks,state:{reverse:back}},whole,item.angle);
        c.translate(x,y);
      }
      const key=(back?'b':'f')+p.id;
      if(item.state.pages?.[key]?.length)H.drawMarks(c,page(p),panel,item.angle);
      c.restore();
    }
    // Cache flat material only while reading. Dragging never redraws stamps.
    function sprites(decorate){
      const cache=new Map();
      return p=>{
        const key=2*p.id+Number(F.back(p));
        if(!cache.has(key)){
          const canvas=document.createElement('canvas');canvas.width=2*w;canvas.height=2*h;
          const c=canvas.getContext('2d');c.scale(2,2);paint(c,p);
          if(!F.back(p))decorate(c,p);
          cache.set(key,canvas);
        }
        return cache.get(key);
      };
    }
    const visible={marks:[],stamp,write,erase,imprintKind:item.imprintKind};
    item.stamp=stamp;
    item.page=()=>visible;
    item.needsRelight=()=>item.marks.some(m=>m.kind==='metal') ||
      Object.values(item.state.pages||{}).some(marks=>marks.some(m=>m.kind==='metal'));
    return {paint,sprites};
  }
  H.mapPaper={verso,bind};
})();
