(() => {
  'use strict';
  const H=Hall,F=H.mapFolds,{W,H:height,w,h}=F;
  const ports=[
    ['profile','Profile',.27,.315],['museum','Museum',.595,.681],
    ['guest','Guest',.878,.253],['play','Play',.162,.708],['world','World',.14,.121]
  ];
  const whole=H.shapes.deckle(W,height);
  const transparent=document.createElement('canvas');
  transparent.width=transparent.height=1;
  let chart,back;
  const item=H.shapes.piece('map','群岛地图',W,height,whole,
    (c,a)=>{chart=a.map;c.drawImage(chart,5,5,1438,1076,0,0,W,height);},{
      assets:{map:new URL('map.webp',document.currentScript.src)},
      properties:H.sheet,priority:2,state:{folds:[],reverse:false},
      composite:{bitmap:transparent},
      drawSide(c){
        c.save();c.clip(item.path);H.mapTurn.flat(c,item.grid,paper.paint);c.restore();
        return true;
      },
      interact(p,ctx){return {hint:'',tap:()=>read(ctx)};}
    });
  Object.defineProperty(item,'backBitmap',{get(){
    if(!back){
      back=item.bitmap.cloneNode();
      const c=back.getContext('2d');c.scale(2,2);c.clip(whole);
      H.mapPaper.verso(c,chart);
    }
    return back;
  }});
  const paper=H.mapPaper.bind(item);
  function configure(folds,reverse){
    item.state.folds=folds;item.state.reverse=reverse;
    const g=item.grid=F.layout(folds,reverse);
    item.w=g.width;item.h=g.height;
    item.path=folds.length?H.shapes.deckle(g.width,g.height):whole;
    item.invalidate();
  }
  item.addBehavior({
    afterReset(){configure(F.valid(item.state.folds)?item.state.folds:[],item.state.reverse===true);}
  });
  configure([],false);

  function read(ctx){
    const locked=ctx.joined();
    const links=ports.map(([id,label])=>'<a href="'+ctx.link(id)+'">'+label+'</a>').join('');
    const {root,signal,viewer}=ctx.show('atlas','<h2 class="sr" id="title">群岛地图</h2>'+
      '<figure>'+links+'</figure>');
    const figure=root.querySelector('figure'),anchors=figure.querySelectorAll('a');
    const face=item.face;
    const sprites=paper.sprites((ctx,p)=>{
      ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.lineJoin='round';ctx.lineWidth=4;ctx.fillStyle='#3b2516';ctx.strokeStyle='#fff0c9';
      const size=H.clamp(13*W/figure.clientWidth,18,29);
      for(const [,label,rx,ry] of ports){
        if(Math.floor(rx*3)+3*Math.floor(ry*2)!==p.id)continue;
        const x=rx*W%w,y=ry*height%h;
        ctx.font='italic '+size+'px Georgia,serif';
        const max=Math.min(w-x,x)*2-10;
        ctx.strokeText(label,x,y,max);ctx.fillText(label,x,y,max);
      }
    });
    face.width=2*W;face.height=2*height;
    const c=face.getContext('2d');c.scale(2,2);
    const {state}=item,opts={signal};
    const paint=(c,p)=>c.drawImage(sprites(p),0,0,w,h);
    let drag,frame,settling=false;
    function clear(){c.clearRect(0,0,W,height);}
    function display(grid=item.grid,span=1){
      clear();c.save();c.translate(W/2,height/2);c.scale(span,1);
      c.translate(-grid.width/2,-grid.height/2);H.mapTurn.flat(c,grid,paint);c.restore();
    }
    function still(){
      const grid=item.grid;
      display();
      figure.removeAttribute('data-turn');
      figure.style.cursor='';
      anchors.forEach((a,i)=>{
        const [,,rx,ry]=ports[i],id=Math.floor(rx*3)+3*Math.floor(ry*2);
        const cell=grid.cells.find(cell=>cell.stack.at(-1).id===id);
        const p=cell?.stack.at(-1);
        a.hidden=!p || F.back(p);
        if(a.hidden)return;
        const x=(W-grid.width)/2+(cell.x+.5)*w+p.x*((rx*W)%w-w/2);
        const y=(height-grid.height)/2+(cell.y+.5)*h+p.y*((ry*height)%h-h/2);
        a.style.left=100*x/W+'%';a.style.top=100*y/height+'%';
        a.style.rotate=p.y<0?'180deg':'0deg';
      });
    }
    function settle(start,end,paintFrame,commit){
      cancelAnimationFrame(frame);drag=null;settling=true;
      figure.dataset.turn='';
      const begin=performance.now(),duration=ctx.reduced?0:125+275*Math.abs(end-start);
      function tick(now){
        if(signal.aborted || !viewer.open)return;
        const t=duration?H.clamp((now-begin)/duration,0,1):1;
        if(t>=1){
          if(commit)ctx.edit(commit);
          frame=0;settling=false;still();return;
        }
        paintFrame(start+(end-start)*(.5-.5*Math.cos(t*Math.PI)));
        frame=requestAnimationFrame(tick);
      }
      tick(begin);
    }
    function flip(){
      const before=item.grid,after=F.flip(before);
      settle(0,1,t=>{
        const cos=Math.cos(Math.PI*t);
        display(cos>=0?before:after,Math.max(.001,Math.abs(cos)));
      },()=>configure(state.folds,!state.reverse));
    }
    // Reopen the outermost fold from the actual face currently facing up.
    function action(edge,opening,grip=.5){
      const folds=state.folds,back=state.reverse,axis=F.axes[edge];
      if(opening){
        const last=folds.at(-1);
        if(!last || F.axes[last.edge]!==axis)return;
        const next=folds.slice(0,-1),under=last.back!==back;
        const hinge=under && axis==='x'?F.opposite[last.edge]:last.edge;
        const draw=H.mapTurn.motion(F.layout(next,back),hinge,under,sprites);
        return {limit:1,draw:t=>draw(c,1-t,grip,!under),apply:()=>configure(next,back)};
      }
      if(item.grid[axis]<2)return;
      const first=H.mapTurn.motion(item.grid,edge,false,sprites);
      const next=folds.concat({edge,back}),other=F.opposite[edge];
      const twice=item.grid[axis]===3;
      let second;
      return {
        limit:twice?2:1,
        draw(t){
          if(t<=1)return first(c,t,grip);
          second??=H.mapTurn.motion(F.layout(next,back),other,false,sprites);
          second(c,t-1,grip);
        },
        apply:n=>configure(n===2?next.concat({edge:other,back}):next,back)
      };
    }
    function finish(task,t,target){
      settle(t,target,v=>{clear();task.draw(v);},target?()=>task.apply(target):null);
    }
    function point(e){
      const r=figure.getBoundingClientRect();
      return {x:(e.clientX-r.left)*W/r.width-(W-item.w)/2,
        y:(e.clientY-r.top)*height/r.height-(height-item.h)/2,scale:r.width/W};
    }
    function edges(p,touch){
      if(p.x<0||p.x>item.w||p.y<0||p.y>item.h)return null;
      const margin=H.clamp((touch?24:18)/p.scale,32,66);
      return F.grips(item.grid,state.folds,state.reverse,p,margin);
    }
    figure.addEventListener('pointerdown',e=>{
      if(settling||drag||!e.isPrimary||e.button!==0||e.target.closest('a'))return;
      e.preventDefault();
      const p=point(e);
      drag={id:e.pointerId,p,edges:edges(p,e.pointerType==='touch'),t:0};
      figure.setPointerCapture(e.pointerId);
    },opts);
    function move(e){
      const p=point(e);
      if(!drag){
        if(!settling && !locked && e.pointerType!=='touch'){
          const edge=edges(p,false);
          figure.style.cursor=edge?.x || edge?.y?'grab':'';
        }
        return;
      }
      const d=drag;
      if(d.id!==e.pointerId)return;
      const dx=p.x-d.p.x,dy=p.y-d.p.y;
      if(!d.moved && Math.hypot(dx,dy)*p.scale<(e.pointerType==='touch'?8:4))return;
      d.moved=true;
      if(locked || !d.edges || !(d.edges.x || d.edges.y))return;
      // The first deliberate pull chooses a corner's axis. Motion never
      // changes that choice halfway through the turn.
      const axis=d.axis || (d.edges.x && (!d.edges.y || Math.abs(dx)>=Math.abs(dy))?'x':'y');
      const {edge,free,under}=d.edges[axis],unit=F.dimension(axis);
      const distance=(axis==='x'?dx:dy)*(F.low(edge)?1:-1);
      if(!d.task){
        if(Math.abs(distance)*p.scale<3)return;
        if(free?distance>0:distance<0 && !under)return;
        d.direction=Math.sign(distance);
        d.opening=distance<0 || item.grid[axis]===1;d.axis=axis;
        d.task=action(edge,d.opening,axis==='x'?d.p.y/item.h:d.p.x/item.w);
        if(!d.task)return;
        figure.style.cursor='grabbing';figure.dataset.turn='';
      }
      const u=d.direction*distance/unit;
      // The free edge travels two panels minus the half-panel recentering.
      const opening=free?Math.acos(1-2*H.clamp(u/1.5,0,1))/Math.PI:u/.8;
      d.t=H.clamp(d.opening?opening:u<=1.68?u/1.68:1+(u-1.68)/1.05,0,d.task.limit);
      if(!frame)frame=requestAnimationFrame(()=>{
        frame=0;clear();d.task.draw(d.t);
      });
    }
    figure.addEventListener('pointermove',move,opts);
    figure.addEventListener('pointerup',e=>{
      if(drag?.id!==e.pointerId)return;
      move(e);
      const d=drag;drag=null;
      if(d.task)return finish(d.task,d.t,Math.min(d.task.limit,Math.floor(d.t+.6)));
      if(d.moved)return;
      if(!d.edges)return viewer.close();
      if(!locked && !d.edges.x && !d.edges.y)flip();
    },opts);
    function cancel(e){
      if(drag?.id!==e.pointerId)return;
      if(drag.task)finish(drag.task,drag.t,0);
      else drag=null;
    }
    for(const type of ['pointercancel','lostpointercapture'])figure.addEventListener(type,cancel,opts);
    viewer.addEventListener('keydown',e=>{
      if(locked || settling || drag || e.repeat || e.ctrlKey || e.metaKey || e.altKey)return;
      if(e.key===' ' || e.key.toLowerCase()==='f'){e.preventDefault();flip();return;}
      const undo=e.key==='Backspace';
      const edge=undo?state.folds.at(-1)?.edge:
        {ArrowRight:'left',ArrowLeft:'right',ArrowUp:'bottom',ArrowDown:'top'}[e.key];
      if(!edge)return;
      e.preventDefault();
      const task=action(edge,undo||e.shiftKey);
      if(task)finish(task,0,1);
    },opts);
    signal.addEventListener('abort',()=>cancelAnimationFrame(frame));
    still();
    viewer.focus({preventScroll:true});
  }
})();
