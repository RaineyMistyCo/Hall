(() => {
  'use strict';
  const H=window.Hall;
  const {piece}=H.shapes;
  const paper=H.bookPaper,cover=H.bookCover;
  const spreadWidth=cover.w*2;
  const book=piece('book','手稿 · 机械鸟',916,610,new Path2D(
    'M0 45 Q0 1 46 1 L420 1 Q447 1 458 7 Q472 1 497 1 L870 1 Q916 1 916 47 L916 527 Q916 574 871 574 L472 574 L472 606 L460 601 L449 606 L448 574 L43 574 Q1 574 0 529Z'),
    (c,a)=>{
      c.drawImage(a.book,30,31,1476,983,0,0,916,610);
      // Preserve the painted binding and ribbon around the two paper leaves.
      c.save();c.clip(paper.sheets);
      H.stock.paint(c,'plain',916,610);
      H.stock.ink(c,'contrast(120%) brightness(118%)',a.book,30,31,1476,983,0,0,916,610);
      c.restore();
    },{
      assets:{book:new URL('book.webp',document.currentScript.src)},
      ready:cover.ready,properties:{...H.portable,...H.paper},state:{page:0,cover:null},
      page(){return boards[this.state.cover] || pages[this.state.page] || this;},
      drawSide(c){
        if(this.state.cover || this.surface===this)return false;
        paint(c,this.state.page);
        return true;
      },
      setName:'手稿与叶片书签',
      collects:item=>!book.state.cover && !!item.insert,
      onStored(members){change(members,0,'front');},
      onPlaced(){setCover('front');},
      legacy:(_,record)=>record.stored?{cover:'front'}:{},
      interact(p,ctx){
        return {tap:()=>read(ctx),openAt(page){
          if(!Number.isInteger(page) || !pages[page])return;
          jump(ctx,page);
          read(ctx);
        }};
      }
    });
  const pages=[book,H.surface(book,'lines',{properties:H.paper}),H.surface(book,'grid',{properties:H.paper})];
  const boards={front:H.surface(book,'front',{properties:H.paper}),back:H.surface(book,'back',{properties:H.paper})};
  const openPath=book.path;
  book.binding=H.bookBinding(book,pages);
  function change(members,page,name=null,changes){
    const apply=book.binding.prepare(members,{page,cover:name},changes);
    book.state.page=page;
    setCover(name);
    apply();
  }
  function jump(ctx,page){
    ctx.edit(()=>{
      // A loose insert meets the old spread before the jump changes it.
      change(ctx.pickup(),page);
      ctx.raise();
    });
  }
  function setCover(name){
    book.state.cover=name;
    if(name)book.state.page=name==='front'?0:pages.length-1;
    book.w=name?cover.w:spreadWidth;
    book.path=name?cover.paths[name]:openPath;
    book.composite=name?{bitmap:cover.bitmap(name,book.bitmap)}:null;
    book.invalidate();
  }
  book.addBehavior({
    afterReset(){
      const {page,cover}=book.state;
      if(!Number.isInteger(page) || !pages[page])book.state.page=0;
      setCover(cover==='front' || cover==='back'?cover:null);
    }
  });

  // All spreads use the same binding and leave the painted page block exposed.
  function paint(c,index){
    c.drawImage(book.bitmap,0,0,spreadWidth,book.h);
    if(index===0)return;
    for(const side of [-1,1]){
      c.save();paper.binding(c,side);
      c.clip(paper.page);
      c.save();c.translate(0,-paper.top);
      H.stock.paint(c,'plain',paper.width,2*paper.top);
      c.restore();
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
      c.fillText(side<0?H.publisher:'No. 0'+(index+1),side*380,-230,348);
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
    const base=cover.bitmap(name,book.bitmap);
    if(!book.state.pages?.[name]?.length)return base;
    const copy=base.cloneNode();
    const c=copy.getContext('2d');
    c.drawImage(base,0,0);c.scale(2,2);
    H.drawMarks(c,boards[name],cover.paths[name]);
    return copy;
  }
  function read(ctx){
    const {root,signal,viewer,onClose}=ctx.show('sketch','<h2 id="title" class="sr">机械鸟手稿</h2>'+
      '<figure aria-label="点按或拖动书封打开，左右拖动翻页。点书外空白处放回桌面。"></figure>'+
      '<span class="sr" aria-live="polite"></span>');
    const figure=root.querySelector('figure');
    const inserts=H.bookInserts(book,figure,ctx.members());
    const status=root.querySelector('span');
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const options={signal};
    const outline=document.createElement('canvas').getContext('2d');
    const topEdge=paper.local(0,0).y;
    let drag,leaf,frame,flight;
    const openingSide=()=>book.state.cover==='front'?1:-1;
    function announce(){
      if(book.state.cover){
        const front=book.state.cover==='front';
        status.textContent=(front?'封面朝上，向左':'封底朝上，向右')+'翻开，点空白处放回桌面';
        figure.dataset.cover=book.state.cover;
        delete figure.dataset.page;
        return;
      }
      delete figure.dataset.cover;
      status.textContent='第 '+(book.state.page+1)+' 跨页，共 '+pages.length+' 跨页';
      figure.dataset.page=book.state.page;
    }
    function board(side,opening){
      const name=side<0?'front':'back';
      figure.dataset.hard=name;
      const index=opening?inserts.openingPage():book.state.page;
      const inner=opening?picture(index):book.face;
      const hinge=cover.hinge(figure,inner,jacket(name),side);
      leaf={...hinge,name,opening,index,side,t:0,dy:0,draw:t=>hinge.draw(opening?1-t:t)};
      inserts.animate(leaf);
      leaf.draw(0);
    }
    function start(side,grip){
      if(book.state.cover)return board(-side,true);
      const index=book.state.page+side;
      if(!pages[index])return board(side,false);
      const target=picture(index);
      leaf={...paper.turn(figure,book,target,side,inserts.active?inserts.grid:undefined),index,side,grip,t:0,dy:0};
      inserts.animate(leaf,target);
      figure.dataset.turn=side>0?'next':'previous';
    }
    // Move just the folded volume between the reader and its real desk pose.
    function travel(enter){
      if(reduced.matches || !ctx.origin){
        if(!enter)viewer.close();
        return;
      }
      if(flight){flight.playbackRate=-1;return;}
      const origin=ctx.origin(),b=figure.getBoundingClientRect();
      const dx=origin.x-b.left-b.width/2,dy=origin.y-b.top-b.height/2;
      const pose='translate('+dx+'px,'+dy+'px) rotate('+origin.angle+'rad) scale('+origin.scale*spreadWidth/b.width+')';
      flight=(inserts.active?figure:book.face).animate([{transform:pose},{transform:'none'}],{
        duration:225,easing:'ease-in-out',fill:'both'
      });
      if(!enter){flight.currentTime=225;flight.playbackRate=-1;}
      flight.onfinish=()=>{
        if(!viewer.open || signal.aborted)return;
        const returning=flight.playbackRate<0;
        flight.cancel();
        flight=null;
        if(returning)viewer.close();
      };
    }
    function putBack(){
      if(!book.state.cover || drag || leaf)return viewer.close();
      travel(false);
    }
    function finish(commit,cancelled=false){
      cancelAnimationFrame(frame);frame=0;
      flight?.cancel();flight=null;
      drag=null;
      const closing=commit && leaf.name && !leaf.opening;
      const motion=leaf?.motion;
      if(commit || (!cancelled && !signal.aborted && motion?.moved)){
        ctx.edit(()=>{
          // Returning the paper doesn't rewind a loose insert's journey.
          const page=commit?(leaf.index??book.state.page):book.state.page;
          change(ctx.members(),page,closing?leaf.name:null,motion?.changes);
          if(inserts.active)ctx.raise();
        });
        H.picture(book,book.face);announce();
      }
      leaf?.remove();leaf=null;
      if(!signal.aborted)inserts.still();
      delete figure.dataset.turn;delete figure.dataset.hard;
      figure.style.cursor='';
    }
    function settle(commit,cancelled=false){
      cancelAnimationFrame(frame);
      drag=null;
      if(!leaf)return finish(false);
      const {t,dy,grip,motion}=leaf,end=Number(commit);
      if(reduced.matches && commit)motion?.push(1,0,performance.now());
      if(reduced.matches)return finish(commit,cancelled);
      const duration=t===end?0:leaf.name?160+Math.abs(end-t)*400:110+Math.abs(end-t)*315;
      const begin=performance.now();
      const tick=now=>{
        if(!viewer.open)return finish(false,true);
        const p=duration?H.clamp((now-begin)/duration,0,1):1;
        const f=leaf.name?(1-Math.cos(Math.PI*p))/2:t===0?p*p*(3-2*p):1-(1-p)**3;
        const progress=t+(end-t)*f,offset=dy*(1-f);
        if(commit)motion?.push(progress,offset,now);
        if(p===1 && !motion?.flying(now))return finish(commit,cancelled);
        leaf.draw(progress,grip,offset,now);
        frame=requestAnimationFrame(tick);
      };
      frame=requestAnimationFrame(tick);
    }
    function position(e){
      const rect=figure.getBoundingClientRect();
      return paper.local((e.clientX-rect.left)*spreadWidth/rect.width,(e.clientY-rect.top)*book.h/rect.height);
    }
    // The figure always has room for a full spread. Only the visible binding,
    // pages and ribbon count as book, including when the cover is centred.
    function onBook(p){
      return outline.isPointInPath(book.path,p.x+book.w/2,p.y-topEdge);
    }
    const insertPoint=p=>({x:p.x,y:p.y-topEdge});
    function insertAt(e,p,inside){
      return inserts.hit(insertPoint(p),inside,e.pointerType==='touch') || (!inside && ctx.looseAt?.(e));
    }
    function direction(p){
      if(book.state.cover){
        return Math.abs(p.x)<cover.w/2 && Math.abs(p.y)<paper.top?openingSide():0;
      }
      const side=Math.sign(p.x);
      return Math.abs(p.x)>12 && Math.abs(p.x)<=paper.width+26 && Math.abs(p.y)<paper.top?side:0;
    }
    function drawDrag(now){
      frame=0;
      leaf.draw(leaf.t,leaf.grip,leaf.dy,now);
      if(leaf.motion?.flying(now))frame=requestAnimationFrame(drawDrag);
    }
    function move(e){
      const p=position(e);
      if(!drag){
        if(!leaf && e.pointerType!=='touch'){
          const inside=onBook(p);
          viewer.classList.toggle('can-grab',!!((direction(p) && inside) || insertAt(e,p,inside)));
        }
        return;
      }
      if(drag.id!==e.pointerId)return;
      if(drag.insert){
        if(!drag.moved && Math.hypot(e.clientX-drag.pressX,e.clientY-drag.pressY)<drag.threshold)return;
        drag.moved=true;
        drag.insert.move(insertPoint(p),onBook(p));
        return;
      }
      if(!drag.side)return;
      const {side,origin}=drag;
      const distance=side*(origin.x-p.x);
      if(!leaf){
        if(distance<4)return;
        start(side,origin.y);
      }
      // The free edge lands a half-board from centre when folded, a full
      // board away when reopened. Paper always lands on the opposite page.
      const reach=leaf.name?(leaf.opening?cover.w:cover.w/2):paper.width;
      leaf.t=H.clamp(distance/(reach+side*origin.x),0,1);
      leaf.dy=H.clamp(p.y-origin.y,-185,185);
      leaf.motion?.push(leaf.t,leaf.dy,e.timeStamp,drag.started);
      if(!frame)frame=requestAnimationFrame(drawDrag);
    }
    viewer.addEventListener('pointerdown',e=>{
      if(drag || leaf || flight || !e.isPrimary || e.button!==0)return;
      const p=position(e),inside=onBook(p);
      const item=insertAt(e,p,inside);
      if(!item)return;
      const insert=inserts.grab(item,insertPoint(p),ctx,e);
      if(!insert)return;
      e.preventDefault();e.stopPropagation();
      figure.setPointerCapture(e.pointerId);
      drag={id:e.pointerId,pressX:e.clientX,pressY:e.clientY,threshold:e.pointerType==='touch'?7:4,
        insert,bookmark:item.under?item.state.bookmark.page:null};
      figure.style.cursor='grabbing';
    },{...options,capture:true});
    viewer.addEventListener('pointerdown',e=>{
      // A touch just after dragging an insert may produce no synthetic click.
      // Use the same release and tap tolerance as the blank margins of the book.
      if(!figure.contains(e.target) && !(e.target===viewer && e.pointerType==='touch'))return;
      if(drag || leaf || !e.isPrimary || e.button!==0)return;
      const origin=position(e),inside=onBook(origin);
      const side=inside?direction(origin):0;
      if(inside && (!side || flight))return;
      e.preventDefault();
      figure.setPointerCapture(e.pointerId);
      drag={id:e.pointerId,origin,side,pressX:e.clientX,pressY:e.clientY,started:e.timeStamp};
      if(side)figure.style.cursor='grabbing';
    },options);
    viewer.addEventListener('pointermove',e=>{
      const samples=drag?.side && inserts.active && e.getCoalescedEvents?.();
      if(samples?.length)for(const sample of samples)move(sample);
      else move(e);
    },options);
    figure.addEventListener('pointerup',e=>{
      // Esc can close the dialog before its asynchronous close event releases
      // the capture. Never commit a drop against the now empty figure bounds.
      if(!viewer.open || drag?.id!==e.pointerId)return;
      move(e);
      const {origin,side,pressX,pressY}=drag;
      const p=position(e);
      if(drag.bookmark!==undefined){
        const {insert,bookmark,moved}=drag;
        drag=null;figure.style.cursor='';
        if(moved)insert.drop(insertPoint(p),onBook(p),e);
        else if(bookmark!==null){
          jump(ctx,bookmark);
          H.picture(book,book.face);announce();inserts.still();
        }
        return;
      }
      if(!side){
        drag=null;
        if(!onBook(p) && Math.hypot(e.clientX-pressX,e.clientY-pressY)<10)putBack();
        return;
      }
      const tap=!leaf && (book.state.cover || Math.abs(origin.x)>paper.width*.83) &&
        Math.hypot(p.x-origin.x,p.y-origin.y)<6;
      if(tap)start(side,origin.y);
      settle(tap || !!leaf && leaf.t>=.45);
    },options);
    for(const type of ['pointercancel','lostpointercapture']){
      figure.addEventListener(type,e=>{
        if(drag?.id!==e.pointerId)return;
        drag.insert?.cancel();
        settle(false,true);
      },options);
    }
    onClose(putBack);
    signal.addEventListener('abort',()=>{drag?.insert?.cancel();finish(false);inserts.release();});
    announce();
    if(book.state.cover){
      viewer.classList.add('case-entry');
      travel(true);
    }
  }
})();
