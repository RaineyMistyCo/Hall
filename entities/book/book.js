(() => {
  'use strict';
  const H=window.Hall;
  const {piece}=H.shapes;
  const paper=H.bookPaper,cover=H.bookCover;
  const spreadWidth=cover.w*2;
  let stock;
  const book=piece('book','手稿 · 机械鸟',916,610,new Path2D(
    'M0 45 Q0 1 46 1 L420 1 Q447 1 458 7 Q472 1 497 1 L870 1 Q916 1 916 47 L916 527 Q916 574 871 574 L472 574 L472 606 L460 601 L449 606 L448 574 L43 574 Q1 574 0 529Z'),
    (c,a)=>{
      stock=a.stationery;
      c.drawImage(a.book,30,31,1476,983,0,0,916,610);
    },{
      properties:{...H.portable,...H.paper},state:{page:0,cover:null},
      page(){return boards[this.state.cover] || pages[this.state.page] || this;},
      drawSide(c){
        if(this.state.cover || this.surface===this)return false;
        paint(c,this.state.page);
        return true;
      },
      onStored(){setCover('front');},
      onPlaced(){setCover('front');},
      legacy:(_,record)=>record.stored?{cover:'front'}:{},
      interact(p,ctx){return {tap:()=>read(ctx)};}
    });
  const pages=[book,H.page(book,'lines',H.paper),H.page(book,'grid',H.paper)];
  const boards={front:H.page(book,'front',H.paper),back:H.page(book,'back',H.paper)};
  const openPath=book.path;
  function setCover(name){
    book.state.cover=name;
    if(name)book.state.page=name==='front'?0:pages.length-1;
    book.w=name?cover.w:spreadWidth;
    book.path=name?cover.paths[name]:openPath;
    book.composite=name?{bitmap:cover.bitmap(name,stock)}:null;
    book.invalidate();
  }
  const reset=book.reset.bind(book);
  book.reset=state=>{
    reset(state);
    const {page,cover}=book.state;
    if(!Number.isInteger(page) || !pages[page])book.state.page=0;
    setCover(cover==='front' || cover==='back'?cover:null);
  };

  // All spreads use the same binding and leave the painted page block exposed.
  function paint(c,index){
    c.drawImage(book.bitmap,0,0,spreadWidth,book.h);
    if(index===0)return;
    for(const side of [-1,1]){
      c.save();paper.binding(c,side);
      c.clip(paper.page);
      c.drawImage(stock,side<0?125:776,110,620,710,0,-paper.top,paper.width,2*paper.top);
      const g=c.createLinearGradient(0,0,paper.width,0);
      for(const [x,color] of [[0,'#502310aa'],[.014,'#92552052'],[.07,'#a6692f16'],
        [.24,'#fff8d630'],[.91,'#d6974f0d'],[1,'#8c4e222c']])g.addColorStop(x,color);
      c.fillStyle=g;c.fillRect(0,-paper.top,paper.width,2*paper.top);
      c.lineWidth=1.8;c.strokeStyle='#794526a0';c.stroke(paper.page);
      c.fillStyle='#5e331b';
      for(let y=-214;y<260;y+=82){
        c.beginPath();c.arc(0,y,1.8,0,2*Math.PI);c.fill();
      }
      c.beginPath();
      for(let y=-211;y<=205;y+=26){c.moveTo(32,y);c.lineTo(382,y);}
      if(index===2)for(let j=33;j<=382;j+=26){c.moveTo(j,-211);c.lineTo(j,205);}
      c.strokeStyle='#8e5f345e';c.lineWidth=.85;c.stroke();
      c.scale(side,1);c.fillStyle='#80552d';c.font='italic 18px Georgia, serif';
      c.textAlign=side<0?'left':'right';
      c.fillText(side<0?'RaineyMisty & Co.':'No. 0'+(index+1),side*380,-230);
      c.restore();
    }
  }
  // Compose the next spread without touching the current page or its saved ink.
  function picture(index){
    const canvas=document.createElement('canvas');
    canvas.width=spreadWidth*2;canvas.height=book.h*2;
    const c=canvas.getContext('2d');
    c.scale(2,2);paint(c,index);
    if(index===0 || book.state.pages?.[index===1?'lines':'grid'])
      H.drawMarks(c,pages[index],openPath);
    return canvas;
  }
  function jacket(name){
    const base=cover.bitmap(name,stock);
    if(!book.state.pages?.[name]?.length)return base;
    const copy=base.cloneNode();
    const c=copy.getContext('2d');
    c.drawImage(base,0,0);c.scale(2,2);
    H.drawMarks(c,boards[name],cover.paths[name]);
    return copy;
  }
  function read(ctx){
    const {root,signal,viewer}=ctx.show('sketch','<h2 id="title" class="sr">机械鸟手稿</h2>'+
      '<figure aria-label="左右拖动或按方向键翻页。从第一页向前翻、末页向后翻可合上书。"></figure>'+
      '<span class="sr" aria-live="polite"></span>');
    const figure=root.querySelector('figure');
    const status=root.querySelector('span');
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const options={signal};
    let drag,leaf,frame,flight;
    function announce(){
      status.textContent='第 '+(book.state.page+1)+' 跨页，共 '+pages.length+' 跨页';
      figure.dataset.page=book.state.page;
    }
    function board(side,opening){
      const name=side<0?'front':'back';
      figure.dataset.hard=name;
      const inner=opening?picture(book.state.page):book.face;
      const hinge=cover.hinge(figure,inner,jacket(name),side);
      leaf={...hinge,name,opening,side,t:0,dy:0,draw:t=>hinge.draw(opening?1-t:t)};
      leaf.draw(0);
    }
    function start(side,grip){
      const index=book.state.page+side;
      if(!pages[index])return board(side,false);
      const target=picture(index);
      leaf={...paper.turn(figure,book,target,side),index,grip,t:0,dy:0};
      figure.dataset.turn=side>0?'next':'previous';
    }
    // Move just the folded volume between the reader and its real desk pose.
    function travel(enter,done){
      if(reduced.matches || !ctx.origin)return done();
      const origin=ctx.origin(),b=figure.getBoundingClientRect();
      const u=leaf.side<0 ? .75 : .25;
      const dx=origin.x-b.left-b.width*u,dy=origin.y-b.top-b.height/2;
      const pose='translate('+dx+'px,'+dy+'px) rotate('+origin.angle+'rad) scale('+origin.scale*spreadWidth/b.width+')';
      leaf.rig.style.transformOrigin=u*100+'% 50%';
      flight=leaf.rig.animate([{transform:pose},{transform:'none'}],{
        duration:225,easing:'ease-in-out',direction:enter?'normal':'reverse',fill:'both'
      });
      flight.onfinish=()=>{
        if(!viewer.open || signal.aborted)return;
        if(enter)flight.cancel();
        flight=null;done();
      };
    }
    function finish(commit){
      cancelAnimationFrame(frame);frame=0;
      flight?.cancel();flight=null;
      drag=null;
      const closing=commit && leaf.name && !leaf.opening;
      if(commit){
        ctx.edit(()=>{
          if(leaf.name)setCover(closing?leaf.name:null);
          else{book.state.page=leaf.index;book.invalidate();}
        });
        if(closing)viewer.close();
        else{H.picture(book,book.face);announce();}
      }
      leaf?.remove();leaf=null;
      delete figure.dataset.turn;delete figure.dataset.hard;
      figure.style.cursor='';
    }
    function landed(commit){
      if(commit && leaf.name && !leaf.opening){
        leaf.draw(1);
        travel(false,()=>finish(true));
      }else finish(commit);
    }
    function settle(commit){
      cancelAnimationFrame(frame);
      drag=null;
      if(!leaf || leaf.t===Number(commit) || reduced.matches)return landed(commit);
      const {t,dy,grip}=leaf,end=Number(commit);
      const duration=leaf.name?160+Math.abs(end-t)*400:110+Math.abs(end-t)*315;
      const begin=performance.now();
      const tick=now=>{
        if(!viewer.open)return finish(false);
        const p=H.clamp((now-begin)/duration,0,1);
        if(p===1)return landed(commit);
        const f=leaf.name?(1-Math.cos(Math.PI*p))/2:t===0?p*p*(3-2*p):1-(1-p)**3;
        leaf.draw(t+(end-t)*f,grip,dy*(1-f));
        frame=requestAnimationFrame(tick);
      };
      frame=requestAnimationFrame(tick);
    }
    function position(e){
      const rect=figure.getBoundingClientRect();
      return paper.local((e.clientX-rect.left)*book.w/rect.width,(e.clientY-rect.top)*book.h/rect.height);
    }
    function direction(p){
      const side=Math.sign(p.x);
      return Math.abs(p.x)>12 && Math.abs(p.x)<=paper.width+26 && Math.abs(p.y)<paper.top?side:0;
    }
    function move(e){
      const p=position(e);
      if(!drag){
        if(!leaf && e.pointerType!=='touch')figure.style.cursor=direction(p)?'grab':'';
        return;
      }
      if(drag.id!==e.pointerId)return;
      const {side,origin}=drag;
      const distance=side*(origin.x-p.x);
      if(!leaf){
        if(distance<4)return;
        start(side,origin.y);
      }
      leaf.t=H.clamp(distance/(paper.width+Math.abs(origin.x)),0,1);
      leaf.dy=H.clamp(p.y-origin.y,-185,185);
      if(!frame)frame=requestAnimationFrame(()=>{
        frame=0;leaf.draw(leaf.t,leaf.grip,leaf.dy);
      });
    }
    figure.addEventListener('pointerdown',e=>{
      if(drag || leaf || !e.isPrimary || e.button!==0)return;
      const origin=position(e),side=direction(origin);
      if(!side)return;
      e.preventDefault();
      figure.setPointerCapture(e.pointerId);
      drag={id:e.pointerId,origin,side};
      figure.style.cursor='grabbing';
    },options);
    figure.addEventListener('pointermove',move,options);
    figure.addEventListener('pointerup',e=>{
      if(drag?.id!==e.pointerId)return;
      move(e);
      const {origin,side}=drag;
      const p=position(e);
      const tap=!leaf && Math.abs(origin.x)>paper.width*.83 && Math.hypot(p.x-origin.x,p.y-origin.y)<6;
      if(tap)start(side,origin.y);
      settle(tap || !!leaf && leaf.t>=.45);
    },options);
    for(const type of ['pointercancel','lostpointercapture']){
      figure.addEventListener(type,e=>{if(drag?.id===e.pointerId)settle(false);},options);
    }
    viewer.addEventListener('keydown',e=>{
      const side=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
      if(!side || drag || leaf)return;
      e.preventDefault();
      start(side,205);settle(true);
    },options);
    signal.addEventListener('abort',()=>finish(false));
    if(book.state.cover){
      viewer.classList.add('case-entry');
      board(book.state.cover==='front'?-1:1,true);
      travel(true,()=>settle(true));
    }else announce();
  }
})();
