// Inserts occupy the gap at a spread, in binding coordinates. The same leaf
// stays on the table, above or below its carrier, until the reader borrows it.
(() => {
  'use strict';
  const H=window.Hall,{w,h}=H.bookCover;
  const spine=cover=>cover==='front'?0:w;
  const exposed=(state,page)=>!state.cover && state.page===page;
  const sideAt=(state,page)=>state.cover?(state.cover==='front'?1:-1):Math.sign(page-state.page);
  const offset=cover=>cover==='front'?-w/2:cover==='back'?w/2:0;
  const inserts=members=>members.filter(i=>i.insert && i.state.bookmark);
  function pose(item,book){
    return {...item.state.bookmark,reverse:item.state.reverse,scale:item.size/book.size};
  }
  function matrix(item,p){
    return new DOMMatrix().translate(p.x,p.y).rotate(p.angle*180/Math.PI)
      .scale(p.scale).translate(-item.w/2,-item.h/2);
  }
  function contact(item,from,transform){
    let left=Infinity,right=-Infinity;
    const edge=item.insert.edge(from.reverse).map(point=>{
      const {x,y}=transform.transformPoint(point);
      left=Math.min(left,x);right=Math.max(right,x);
      return {x,y:H.bookPaper.local(0,y).y};
    });
    const side=Math.sign(left+right)||1;
    return {side,gap:side>0?left:-right,left,right,edge};
  }
  function plan(book,items,target){
    return items.map(item=>{
      const from=pose(item,book);
      const loose=exposed(book.state,from.page);
      const dest=sideAt(target,from.page);
      const entry={item,from,to:from,loose};
      if(!dest)return entry;
      const transform=matrix(item,from);
      const shape=contact(item,from,transform);
      const {side,gap}=shape;
      entry.shape=shape;
      // A leaf spanning the fold must clear the binding even if the page
      // underneath stays flat. Leave all other stationary leaves alone.
      if(side===dest){
        if(gap<0)entry.to={...from,x:from.x+side*(3-gap)};
        return entry;
      }
      // The other painting is already reflected about its own stem. Compose
      // that reflection with the gutter reflection, preserving both stem ends.
      const center=transform.transformPoint(item.insert.reflected);
      const dx=loose || gap<0 ? side*(3-gap) : 0;
      const to={...from,x:-center.x-dx,y:center.y,
        angle:-from.angle-2*item.insert.axis,reverse:!from.reverse};
      return {...entry,to,moving:true};
    });
  }
  H.bookBinding=(book,pages)=>{
    function align(item){
      const {x,y,angle,page}=item.state.bookmark;
      item.support=book;
      item.under=!exposed(book.state,page);
      Object.assign(item,H.globalPoint(book,{x:spine(book.state.cover)+x,y}),{angle:book.angle+angle});
    }
    function rest(item){
      if(book.state.cover || book.lifted)return false;
      const p=H.localPoint(book,item);
      item.state.bookmark={host:book.id,page:book.state.page,x:p.x-w,y:p.y,angle:item.angle-book.angle};
      align(item);
      return true;
    }
    function restore(item){
      const {page,x,y,angle}=item.state.bookmark;
      if(!Number.isInteger(page) || !pages[page] || ![x,y,angle].every(Number.isFinite) ||
         Math.abs(x)>2*w || y< -h || y>2*h)return false;
      align(item);
      return true;
    }
    // A physical turn has its own contact history. Jumps and storage have no gesture.
    function prepare(members,target,changes=plan(book,inserts(members),target)){
      return ()=>{
        for(const {item,to} of changes){
          const {x,y,angle,reverse}=to;
          Object.assign(item.state.bookmark,{x,y,angle});
          if(item.state.reverse!==reverse)item.setSide(reverse);
          align(item);
        }
      };
    }
    return {rest,restore,prepare};
  };

  function paint(c,item,p,span=1,lift=0){
    const m=matrix(item,p);
    c.save();
    c.scale(span,1);
    c.transform(m.a,m.b,m.c,m.d,m.e,m.f);
    c.shadowColor='rgba(50,22,5,'+(.39-.18*lift)+')';
    c.shadowOffsetX=.4+4*lift;c.shadowOffsetY=.8+9*lift;c.shadowBlur=1.6+12*lift;
    item.insert.paint(c,p.reverse);
    c.restore();
  }
  // Render the incoming leaf on the page exposed behind the curl. The
  // overhanging part is already visible outside the book's silhouette.
  function reveal(canvas,changes,index){
    const c=canvas.getContext('2d');
    c.save();c.scale(2,2);c.translate(w,0);
    for(const {item,from} of changes)if(from.page===index)paint(c,item,from);
    c.restore();
  }
  H.bookInserts=(book,figure,members,openPath)=>{
    const items=inserts(members);
    if(!items.length)return;
    for(const item of items)item.lifted=true;
    const pad=220,layer=document.createElement('div'),canvas=document.createElement('canvas');
    const width=2*(w+pad),height=h+2*pad;
    const scale=Math.min(2,devicePixelRatio*figure.clientWidth/(w*2));
    canvas.width=Math.ceil(width*scale);canvas.height=Math.ceil(height*scale);
    layer.className='sketch-inserts';
    layer.style.inset=(-100*pad/h)+'% '+(-50*pad/w)+'%';
    layer.setAttribute('aria-hidden','true');
    layer.append(canvas);
    const c=canvas.getContext('2d');
    c.scale(canvas.width/width,canvas.height/height);c.translate(w+pad,pad);
    function clear(){
      c.clearRect(-w-pad,-pad,width,height);
    }
    function outside(item,p,path,x){
      const mask=new Path2D();
      mask.rect(-width,-height,2*width,2*height);
      mask.addPath(path,new DOMMatrix().translate(x,0));
      c.save();c.clip(mask,'evenodd');paint(c,item,p);c.restore();
    }
    function still(){
      figure.append(layer);
      clear();c.save();c.translate(offset(book.state.cover),0);
      for(const item of items){
        const p=pose(item,book);
        if(item.under)outside(item,p,book.path,-spine(book.state.cover));
        else paint(c,item,p);
      }
      c.restore();
    }
    function animate(turn,target){
      const {name,opening,rig,index}=turn;
      const changes=plan(book,items,{cover:name && !opening?name:null,page:index??book.state.page});
      if(rig)rig.querySelector('.sketch-cast').before(layer);
      else reveal(target,changes,index);
      const draw=turn.draw;
      const motion=turn.motion=H.bookLeafMotion?.(turn,changes);
      let drawn=false,lastT,lastDy;
      turn.draw=(t,grip,dy,now)=>{
        // Once the hand stops, only the tumbling leaf needs another frame.
        if(t!==lastT || dy!==lastDy)draw(t,grip,dy);
        lastT=t;lastDy=dy;
        if(drawn && !motion?.moved)return;
        drawn=true;
        clear();
        for(const change of changes){
          const {item,from,loose}=change;
          if(!loose && !(opening && from.page===book.state.page)){
            if(rig)outside(item,from,H.bookCover.paths[name],-spine(name));
            else outside(item,from,openPath,-w);
          }else if(change.flight)motion.paintFlight(c,change,now,paint);
          else paint(c,item,change.to);
        }
      };
    }
    const test=document.createElement('canvas').getContext('2d');
    function hit(p){
      const point={x:p.x-offset(book.state.cover),y:p.y};
      return items.findLast(item=>{
        if(!item.under)return false;
        const local=matrix(item,pose(item,book)).inverse().transformPoint(point);
        return test.isPointInPath(item.path,local.x,local.y);
      });
    }
    function release(){
      layer.remove();
      for(const item of items)item.lifted=false;
    }
    still();
    return {still,animate,hit,release};
  };
})();
