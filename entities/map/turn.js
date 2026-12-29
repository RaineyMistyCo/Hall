(() => {
  'use strict';
  const F=Hall.mapFolds,{w,h,W,H}=F;
  const smooth=t=>t*t*(3-2*t);
  function upright(c,p){
    if(p.y<0){c.translate(w,h);c.rotate(Math.PI);}
  }
  function texture(c,cell,paint){
    const p=cell.stack.at(-1);
    c.save();c.translate(cell.x*w,cell.y*h);
    upright(c,p);paint(c,p);c.restore();
  }
  function crease(c,x,y,length,horizontal,depth){
    c.save();c.translate(x,y);
    if(horizontal){c.rotate(Math.PI/2);c.translate(0,-length);}
    const g=c.createLinearGradient(-8,0,8,0);
    for(const [t,col] of [[0,'#6e3a0900'],[.42,'#70401724'],[.49,'#673c1d73'],[.54,'#ffecc79c'],[1,'#ffedcf00']])
      g.addColorStop(t,col);
    c.globalAlpha=depth;c.fillStyle=g;c.fillRect(-8,0,16,length);
    c.restore();
  }
  function lines(c,g,skip){
    for(let i=1;i<g.x;i++)if(skip!==(i===1?'left':'right'))crease(c,i*w,0,g.height,false,.8);
    if(g.y>1 && !skip?.match(/top|bottom/))crease(c,0,h,g.width,true,.88);
  }
  function flat(c,g,paint){
    for(const cell of g.cells)texture(c,cell,paint);
    lines(c,g);
    if(g.cells.length===6)return;
    const depth=Math.max(...g.cells.map(cell=>cell.stack.length));
    c.save();
    for(let i=0;i<depth-1;i++){
      c.fillStyle=i%2?'#ffe3ad':'#814516a6';
      c.fillRect(0,g.height-1-i,g.width,1);
      c.fillRect(g.width-1-i,0,1,g.height);
    }
    c.restore();
  }
  // Bake both faces of the entire flap in hinge coordinates. Horizontal
  // and vertical folds then share one curved-strip projection.
  function flap(cells,axis,edge,sprites,back){
    const vertical=axis==='x',unit=F.dimension(axis),side=F.low(edge)?-1:1;
    const length=cells.length*(vertical?h:w);
    const canvas=document.createElement('canvas');
    canvas.width=unit*2;canvas.height=length*2;
    const c=canvas.getContext('2d');c.scale(2,2);
    const sign=back?-side:side;
    if(sign<0){c.translate(unit,0);c.scale(-1,1);}
    if(!vertical)c.transform(0,1,1,0,0,0);
    const g={x:vertical?1:cells.length,y:vertical?cells.length:1,width:vertical?w:length,height:vertical?length:h};
    for(const cell of cells){
      const stack=back?F.mirror(cell.stack,axis):cell.stack;
      texture(c,{...cell,[axis]:0,stack},(ctx,p)=>ctx.drawImage(sprites(p),0,0,w,h));
    }
    lines(c,g);
    return canvas;
  }
  function motion(g,edge,under,sprites){
    const {axis,start,moving,rest}=F.crease(g,edge);
    const vertical=axis==='x',size=F.dimension(axis);
    const sign=start?-1:1,length=vertical?g.height:g.width;
    const pivot=start?size:(g[axis]-1)*size;
    const front=flap(moving,axis,edge,sprites,false),back=flap(moving,axis,edge,sprites,true);
    const depth=Math.max(...moving.map(m=>m.stack.length));
    const paint=(c,p)=>c.drawImage(sprites(p),0,0,w,h);
    function base(c){
      for(const cell of rest)texture(c,cell,paint);
      if(vertical && g.x===3)crease(c,start?2*w:w,0,g.height,false,.85);
      if(vertical && g.y===2)crease(c,start?w:0,h,g.width-w,true,.88);
      if(!vertical)for(let i=1;i<g.x;i++)crease(c,i*w,start?h:0,h,false,.85);
    }
    function sheet(c,t,grip){
      c.save();
      if(!vertical)c.transform(0,1,1,0,0,0);
      c.translate(pivot,0);c.scale(sign,1);
      const lift=Math.sin(Math.PI*t),span=Math.cos(Math.PI*t);
      const bend=.54*lift*lift/Math.sqrt(depth);
      if(!under){
        const cast=24+lift*size*.35+Math.max(0,-span)*size;
        const shade=c.createLinearGradient(-cast,0,0,0);
        shade.addColorStop(0,'#36180000');shade.addColorStop(1,'#32140785');
        c.globalAlpha=lift;c.fillStyle=shade;c.fillRect(-cast,0,cast,length);c.globalAlpha=1;
      }
      // The free edge rolls over before the part near the crease. Draw
      // material in order, switching faces at the local vertical tangent.
      const n=56,skew=(.5-grip)*lift*16;
      const project=u=>size*u*(span+bend*(1-u));
      for(let i=0;i<n;i++){
        const u=i/n,v=(i+1)/n,a=project(u),b=project(v);
        const dx=b-a;
        if(Math.abs(dx)<.002)continue;
        const dark=1-Math.min(1,Math.abs(dx)*n/size);
        const width=Math.abs(dx)+.48;
        c.save();c.translate(a,skew*u);c.scale(Math.sign(dx),1);
        c.transform(1,skew/(n*width),0,1,0,0);
        c.drawImage(dx<0?back:front,2*size*u,0,2*size/n,2*length,0,0,width,length);
        c.fillStyle='rgba(62,26,4,'+(dark*.41+lift*.05)+')';
        c.fillRect(0,0,width,length);
        c.restore();
      }
      c.restore();
    }
    return (c,t,grip,holdingFlap=false)=>{
      // When lifting a folded flap, centre in proportion to its projected
      // width so that the actual paper edge stays under the fingertip.
      const offset=holdingFlap?(1-Math.cos(Math.PI*t))/2:smooth(Math.max(0,2*t-1));
      const shift=sign*size/2*offset;
      c.save();
      c.translate((W-g.width)/2+(vertical?shift:0),(H-g.height)/2+(vertical?0:shift));
      if(under)sheet(c,t,grip);
      base(c);
      if(!under)sheet(c,t,grip);
      c.restore();
    };
  }
  Hall.mapTurn={flat,motion};
})();
