// Inserts occupy the gap at a spread, in binding coordinates. The same leaf
// stays on the table, above or below its carrier, until the reader borrows it.
(() => {
  'use strict';
  const H=window.Hall,{w,h}=H.bookCover;
  const spine=cover=>cover==='front'?0:w;
  const exposed=(state,page)=>!state.cover && state.page===page;
  const sideAt=(state,page)=>state.cover?(state.cover==='front'?1:-1):Math.sign(page-state.page);
  const offset=cover=>cover==='front'?-w/2:cover==='back'?w/2:0;
  // The cut-out follows the two sheet outlines, not the rectangular boards.
  // Keep it in spread coordinates for reading and in leaf coordinates on the desk.
  const rim=new Path2D();
  rim.rect(-w,-h,4*w,3*h);
  rim.addPath(H.bookPaper.sheets);
  const inserts=(book,members)=>members.filter(i=>i.insert && i.state.bookmark?.host===book.id);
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
      item.visibleMask=null;
      if(item.under && !book.state.cover){
        const toLocal=matrix(item,pose(item,book)).inverse().translate(-w,0);
        item.visibleMask=new Path2D();
        item.visibleMask.addPath(rim,toLocal);
      }
      Object.assign(item,H.globalPoint(book,{x:spine(book.state.cover)+x,y}),{angle:book.angle+angle});
    }
    function place(item,x,y,angle){
      item.state.bookmark={host:book.id,page:book.state.page,x,y,angle};
      align(item);
    }
    function rest(item){
      if(book.state.cover || book.lifted)return false;
      const p=H.localPoint(book,item);
      place(item,p.x-w,p.y,item.angle-book.angle);
      return true;
    }
    function restore(item){
      const {host,page,x,y,angle}=item.state.bookmark;
      if(host!==book.id || !Number.isInteger(page) || !pages[page] || ![x,y,angle].every(Number.isFinite) ||
         Math.abs(x)>2*w || y< -h || y>2*h)return false;
      align(item);
      return true;
    }
    // A physical turn has its own contact history. Jumps and storage have no gesture.
    function prepare(members,target,changes=plan(book,inserts(book,members),target)){
      return ()=>{
        for(const {item,to} of changes){
          const {x,y,angle,reverse}=to;
          Object.assign(item.state.bookmark,{x,y,angle});
          if(item.state.reverse!==reverse)item.setSide(reverse);
          align(item);
        }
      };
    }
    return {rest,place,restore,prepare};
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
  H.bookInserts=(book,figure,members)=>{
    const items=inserts(book,members);
    for(const item of items)item.lifted=true;
    const pad=220,layer=document.createElement('div');
    const grid=H.bookPaper.overlay(figure,pad);
    const {width,height}=grid;
    layer.className='sketch-inserts';
    layer.setAttribute('aria-hidden','true');
    let c;
    function openingPage(){
      if(!items.length)return book.state.page;
      const nearest=book.state.cover==='front'?Math.min:Math.max;
      return nearest(...items.map(item=>item.state.bookmark.page));
    }
    function clear(){
      c.clearRect(-w-pad,-pad,width,height);
    }
    function outside(item,p,cover){
      c.save();
      const x=spine(cover);
      c.translate(-x,0);
      if(cover){
        const mask=new Path2D();
        mask.rect(-width,-height,2*width,2*height);
        mask.addPath(H.bookCover.paths[cover]);
        c.clip(mask,'evenodd');
      }else c.clip(rim,'evenodd');
      c.translate(x,0);
      paint(c,item,p);c.restore();
    }
    function still(held){
      if(!items.length){layer.remove();return;}
      if(!c){
        c=grid.create(layer);
        c.translate(w,0);
      }
      figure.append(layer);
      clear();c.save();c.translate(offset(book.state.cover),0);
      for(const item of items){
        if(item===held)continue;
        const p=pose(item,book);
        if(item.under)outside(item,p,book.state.cover);
        else paint(c,item,p);
      }
      c.restore();
    }
    function animate(turn,target){
      if(!items.length)return;
      const {name,opening,rig,index}=turn;
      const changes=plan(book,items,{cover:name && !opening?name:null,page:index??book.state.page});
      if(rig)rig.querySelector('.sketch-cast').before(layer);
      // Keep the incoming leaves on the stationary spread, separate from
      // the turning back. The paper renderer supplies the live reveal clip.
      const incoming=target && changes.filter(({from})=>from.page===index);
      const reveal=incoming?.length?ctx=>{
        ctx.translate(w,0);
        for(const {item,from} of incoming)paint(ctx,item,from);
      }:null;
      const draw=turn.draw;
      const motion=turn.motion=H.bookLeafMotion?.(turn,changes);
      let drawn=false,lastT,lastDy;
      turn.draw=(t,grip,dy,now)=>{
        // Once the hand stops, only the tumbling leaf needs another frame.
        if(t!==lastT || dy!==lastDy)draw(t,grip,dy,now,reveal);
        lastT=t;lastDy=dy;
        if(drawn && !motion?.moved)return;
        drawn=true;
        clear();
        for(const change of changes){
          const {item,from,loose}=change;
          if(!loose && !(opening && from.page===index)){
            outside(item,from);
          }else if(change.flight)motion.paintFlight(c,change,now,paint);
          else paint(c,item,change.to);
        }
      };
    }
    const test=document.createElement('canvas').getContext('2d');
    function hit(p,inside,touch=false){
      const point={x:p.x-offset(book.state.cover),y:p.y};
      const margin=touch?5*(2*w)/figure.getBoundingClientRect().width:0;
      let nearby;
      for(let i=items.length-1;i>=0;i--){
        const item=items[i];
        if(item.under && inside && (book.state.cover || test.isPointInPath(H.bookPaper.sheets,p.x+w,p.y)))continue;
        const current=pose(item,book);
        const local=matrix(item,current).inverse().transformPoint(point);
        if(test.isPointInPath(item.path,local.x,local.y))return item;
        // A direct hit on another blade wins over the finger allowance.
        if(margin && !nearby && !item.under){
          test.lineWidth=2*margin/current.scale;
          test.lineJoin='round';
          if(test.isPointInStroke(item.path,local.x,local.y))nearby=item;
        }
      }
      return nearby;
    }
    function grab(item,p,ctx,e){
      const placement=ctx.placementOf(item);
      if(!placement)return;
      const from=pose(item,book);
      const grip={x:p.x-offset(book.state.cover),y:p.y};
      const incoming=!items.includes(item);
      if(incoming){
        // Express the desk grip in page units before scaling the preview.
        const {x,y,angle,scale}=placement.origin();
        from.angle=angle;
        from.x=grip.x-(e.clientX-x)*from.scale/scale;
        from.y=grip.y-(e.clientY-y)*from.scale/scale;
      }
      const local=matrix(item,from).inverse().transformPoint(grip);
      const dx=grip.x-from.x,dy=grip.y-from.y;
      let carried;
      function move(p,inside){
        const origin=placement.origin();
        if(!origin)return;
        if(!carried){
          if(incoming){item.lifted=true;placement.redraw();}
          else still(item);
          // Keep the movable painting outside the clipped spread. Its origin
          // stays on the exact point of the stem or blade that was picked up.
          carried=document.createElement('div');
          carried.className='sketch-carried';
          // Pull a tucked tip from beneath the paper until it reaches the open spread.
          if(item.under)carried.style.zIndex='-1';
          carried.append(H.picture(item));
          carried.style.transform='rotate('+from.angle+'rad) translate('+
            (-100*local.x/item.w)+'%,'+(-100*local.y/item.h)+'%)';
          figure.append(carried);
        }
        if(inside && !book.state.cover)carried.style.zIndex='';
        carried.style.left=(50+50*p.x/w)+'%';
        carried.style.top=100*p.y/h+'%';
        carried.style.width=inside?50*from.scale*item.w/w+'%':origin.scale*item.w+'px';
      }
      function drop(p,inside,e){
        const origin=placement.origin();
        if(!origin || !carried)return cancel();
        carried.remove();
        if(!inside || !book.state.cover)ctx.edit(()=>{
          if(!incoming)items.splice(items.indexOf(item),1);
          if(inside){
            book.binding.place(item,p.x-dx,p.y-dy,from.angle);
            items.push(item);
          }else{
            item.releaseSupport();
            item.lifted=false;
            item.angle=from.angle;
            // Convert both the pointer and the original grip to desktop units.
            const {x,y,scale}=origin;
            placement.moveBy(item.size*((e.clientX-x)/scale-dx/from.scale),
              item.size*((e.clientY-y)/scale-dy/from.scale));
          }
          placement.raise();
          // The book is still in hand. Its whole stack lands over this leaf,
          // even if the reader closes without turning another page.
          if(!inside)ctx.raise();
        });
        still();
      }
      function cancel(){
        carried?.remove();
        if(incoming && carried){item.lifted=false;placement.redraw();}
      }
      return {move,drop,cancel};
    }
    function release(){
      layer.remove();
      for(const item of items)item.lifted=false;
    }
    still();
    return {get active(){return !!items.length;},grid,openingPage,still,animate,hit,grab,release};
  };
})();
