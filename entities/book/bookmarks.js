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
  const smooth=(t,a,b)=>{
    const p=H.clamp((t-a)/(b-a),0,1);
    return p*p*(3-2*p);
  };
  function pose(item,book){
    return {...item.state.bookmark,reverse:item.state.reverse,scale:item.size/book.size};
  }
  function matrix(item,p){
    return new DOMMatrix().translate(p.x,p.y).rotate(p.angle*180/Math.PI)
      .scale(p.scale).translate(-item.w/2,-item.h/2);
  }
  function contact(item,from,transform){
    let left=Infinity,right=-Infinity;
    for(const p of item.insert.edge(from.reverse)){
      const x=transform.a*p.x+transform.c*p.y+transform.e;
      left=Math.min(left,x);right=Math.max(right,x);
    }
    const side=Math.sign(left+right)||1;
    return {side,gap:side>0?left:-right};
  }
  function plan(book,items,target){
    return items.map(item=>{
      const from=pose(item,book);
      const loose=exposed(book.state,from.page);
      const dest=sideAt(target,from.page);
      const entry={item,from,to:from,loose};
      if(!dest)return entry;
      const transform=matrix(item,from);
      const {side,gap}=contact(item,from,transform);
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
      return {...entry,to,moving:true,dx:gap>0?dx:0};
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
    // A drag, even one past vertical, is a preview until the page settles.
    function prepare(members,target){
      const changes=plan(book,inserts(members),target);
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

  function paint(c,item,p,span=1){
    const m=matrix(item,p);
    c.save();
    c.scale(span,1);
    c.transform(m.a,m.b,m.c,m.d,m.e,m.f);
    c.shadowColor='#32160566';c.shadowOffsetY=2;c.shadowBlur=4;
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
      const dynamic=changes.some(({from,to})=>from!==to);
      let drawn=false;
      turn.draw=(t,grip,dy)=>{
        draw(t,grip,dy);
        if(!dynamic && drawn)return;
        drawn=true;
        clear();
        for(const {item,from,to,loose,moving,dx} of changes){
          if(!loose && !(opening && from.page===book.state.page)){
            if(rig)outside(item,from,H.bookCover.paths[name],-spine(name));
            else outside(item,from,openPath,-w);
          }else if(!moving || opening){
            const x=from.x+(to.x-from.x)*smooth(t,.12,.55);
            paint(c,item,{...from,x});
          }else{
            // First slide along the rising page, then tip over its inner
            // edge. The sheet, drawn above this layer, covers it naturally.
            const slip=smooth(t,.015,rig ? .36 : .27);
            const tilt=rig ? smooth(t,.23,.64) : smooth(t,.21,.63);
            const span=Math.cos(Math.PI*tilt);
            if(span>0)paint(c,item,{...from,x:from.x+dx*slip},span);
            else if(span<0)paint(c,item,to,-span);
          }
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
