(() => {
  'use strict';
  const H=window.Hall,paper=H.passportPaper;
  const {w,h}=paper,tilt=12.65,r=tilt*Math.PI/180;
  const leather=new Image();
  leather.src=new URL('cover.webp',document.currentScript.src);
  const clamp=n=>H.clamp(n,0,1);
  const compact={w:376,h:450},spread={w:984,h:596};
  // The pose always belongs to the original cover centre. Give the canvas
  // enough room on the left without moving the pivot, even at a desk edge.
  const pageMatrix=({w:width,h:height})=>new DOMMatrix()
    .translate(width/2,height/2).rotate(-tilt).translate(-w/2,-h/2);
  const closed=pageMatrix(compact),opened=pageMatrix(spread);
  const toCover=closed.inverse(),toRecord=opened.inverse();
  const profile={to:'profile',label:H.passportContent.profile.label,rect:paper.go};
  const blank={bitmap:document.createElement('canvas')},binding={marks:[]};
  let art,turn,frame;
  const front=new Path2D(),cover=new Path2D();
  cover.roundRect(0,0,w,h,14);front.addPath(cover,closed);
  const item=H.shapes.piece('passport','护照 · Profile',compact.w,compact.h,front,
    (c,a)=>{
      // The painting is square-on. Its only rotation is the pose on the desk.
      c.transform(closed.a,closed.b,closed.c,closed.d,closed.e,closed.f);
      if(leather.naturalWidth)c.drawImage(leather,0,0,w,h);
      else{
        // A cached desk can reach the new script before the cover arrives.
        c.transform(toCover.a,toCover.b,toCover.c,toCover.d,toCover.e,toCover.f);
        c.drawImage(a.original,-33,-51);
      }
      art={left:paper.print(a,true),right:paper.print(a,false)};
    },
    {
      assets:{original:'art/original.webp',stationery:'art/stationery.webp'},
      ready:Promise.all([paper.ready,leather.decode().catch(()=>{})]),
      properties:{...H.portable,...H.paper},priority:3,detail:1.65,
      state:{open:false},straighten:tilt,crop:[w,h],
      controls:{
        links:[profile],
        get expanded(){return item.state.open;},
        get linksVisible(){return this.expanded;}
      },
      shadow:{
        rest:{height:.66,blur:6,color:'#2409009c'},raised:{height:2,blur:16,color:'#24090080'},
        draw(c){c.fill(item.path);}
      },
      page(){return item.composite?binding:item;},
      drawSide(c){
        const phase=turn?.phase || (item.state.open?'open':'closed');
        if(item.element.dataset.fold!==phase)item.element.dataset.fold=phase;
        if(!item.composite)return false;
        c.save();c.transform(opened.a,opened.b,opened.c,opened.d,opened.e,opened.f);
        if(turn)paper.draw(c,turn.faces,turn.fold);
        else{
          c.drawImage(art.right,0,0,w,h);H.drawMarks(c,identity,paper.right);
          c.translate(-w,0);c.drawImage(art.left,0,0,w,h);H.drawMarks(c,lining,paper.left);
        }
        c.restore();
        return true;
      },
      activationPoint(tool,shift){
        if(!item.state.open)return {x:item.w/2,y:item.h/2};
        return opened.transformPoint({x:tool && !shift?-w/2:w/2,y:h/2});
      },
      onStored(){finish();setOpen(false);},
      dismiss(ctx){
        if(!item.state.open)return false;
        toggle(ctx,false);
        return true;
      },
      interact
    });
  const lining=H.page(item,'lining',H.paper);
  const identity=H.page(item,'identity',H.paper);
  // Split a single gesture at the spine. Both halves keep page coordinates
  // and the same pressure samples, and the whole gesture undoes in one step.
  function acrossPages(width){
    const writers=[lining,identity].map(page=>page.write(width));
    let previous,side;
    return (point,sample)=>{
      if(!point){
        if(previous)writers[side](null);
        previous=null;
        return;
      }
      const p=toRecord.transformPoint(point),next=Number(p.x>=0);
      if(previous && next!==side){
        const y=previous.y+(p.y-previous.y)*(-previous.x/(p.x-previous.x));
        writers[side]({x:side?0:w,y},sample);
        writers[side](null);
        writers[next]({x:next?0:w,y},sample);
      }
      writers[next]({x:p.x+(next?0:w),y:p.y},sample);
      previous=p;side=next;
    };
  }
  function erase(point,previous=point){
    const a=toRecord.transformPoint(previous),b=toRecord.transformPoint(point);
    // Both pages share the contact patch when the rubber straddles the fold.
    lining.erase({x:b.x+w,y:b.y},{x:a.x+w,y:a.y});
    identity.erase(b,a);
  }
  // Desk tools report object coordinates. Convert them once at the paper
  // boundary, so old page-local marks and new desk marks stay interchangeable.
  function region(page,outline,matrix){
    const path=new Path2D();path.addPath(outline,matrix);
    const inverse=matrix.inverse();
    const surface={
      imprintKind:page.imprintKind,write:acrossPages,erase,
      stamp(p,mark){
        const {x,y}=inverse.transformPoint(p);
        page.stamp({x,y},{...mark,angle:mark.angle+r});
      }
    };
    return {path,surface};
  }
  const regions=[region(lining,paper.left,opened.translate(-w,0)),region(identity,paper.right,opened)];
  const outline=new Path2D();
  for(const region of regions)outline.addPath(region.path);
  const linkPath=new Path2D();linkPath.rect(...paper.go);
  profile.path=new Path2D();profile.path.addPath(linkPath,opened);

  function fold(t){
    turn.t=t;
    turn.fold=paper.fold(t);
    // Cast the desk shadow from this frame's silhouette. A folded-away page
    // never leaves a full-width mask behind the closing cover.
    item.path=regions[1].path;
    if(t>.5){
      item.path=new Path2D(item.path);
      item.path.addPath(paper.left,opened.multiply(turn.fold.matrix));
    }
    item.invalidate();
  }
  function shape(){
    const wide=item.state.open || !!turn;
    Object.assign(item,wide?spread:compact);
    item.composite=wide?blank:null;
    item.crop=wide?[3*w,h]:[w,h];
    item.path=wide?outline:front;
    item.regions=wide?regions:null;
    if(turn)fold(turn.t);
    else item.invalidate();
  }
  function setOpen(open){item.state.open=open;shape();}
  item.addBehavior({
    beforeReset(){cancelAnimationFrame(frame);turn=null;},
    afterReset(){setOpen(item.state.open===true);}
  });
  shape();
  function finish(){
    cancelAnimationFrame(frame);turn=null;shape();
  }
  function begin(ctx){
    cancelAnimationFrame(frame);
    turn??={t:Number(item.state.open),faces:paper.faces(art,item,front,toCover,lining,identity)};
    turn.phase='dragging';shape();ctx.raise();ctx.redraw();
  }
  function settle(ctx,open){
    if(open!==item.state.open)ctx.edit(()=>{ctx.raise();setOpen(open);});
    if(!turn || ctx.reduced || turn.t===Number(open)){finish();ctx.redraw();return;}
    const from=turn.t,start=performance.now();
    const duration=320*Math.sqrt(Math.abs(Number(open)-from));
    turn.phase=open?'opening':'closing';shape();
    function tick(now){
      const t=clamp((now-start)/duration);
      if(t===1)finish();
      else{
        fold(from+(Number(open)-from)*t*t*(3-2*t));
        frame=requestAnimationFrame(tick);
      }
      ctx.redraw();
    }
    frame=requestAnimationFrame(tick);
  }
  function toggle(ctx,open){
    if(!ctx.reduced)begin(ctx);
    settle(ctx,open);
  }
  function interact(point,ctx){
    const open=item.state.open;
    const local=(item.composite?toRecord:toCover).transformPoint(point);
    const [x,y,width,height]=paper.go;
    if(open && local.x>=x && local.x<=x+width && local.y>=y && local.y<=y+height)
      return {hint:profile.label,cursor:'pointer',tap:()=>profile.anchor.click()};
    const edge=open?local.x<-w*.78:local.x>w*.78;
    const direction=open?1:-1;
    const grip=Math.min(w,Math.abs(local.x));
    const distance=p=>direction*((item.composite?toRecord:toCover).transformPoint(p).x-local.x);
    return {
      tap:()=>toggle(ctx,!open),
      hint:open?'合上护照':edge?'向左翻开护照':'翻开护照 · Profile',
      cursor:edge?(open?'e-resize':'w-resize'):'grab',
      drag:edge && {
        start(p){
          const dy=(item.composite?toRecord:toCover).transformPoint(p).y-local.y;
          if(distance(p)<=Math.abs(dy))return false;
          begin(ctx);
        },
        move(p){
          const progress=clamp(distance(p)/(2*grip));
          fold(open?1-progress:progress);
          ctx.redraw();
        },
        end(p){settle(ctx,distance(p)>grip*.55?!open:open);},
        cancel(){settle(ctx,open);}
      }
    };
  }
})();
