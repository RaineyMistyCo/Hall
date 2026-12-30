(() => {
  'use strict';
  const H=window.Hall;
  H.createStamp=({id,name,body,design,tray,legacy,pickup=1})=>{
    const d=body.diameter,ratio=d/H.printDiameter;
    // Leave the fresh impression uncovered until the next aiming gesture.
    // This belongs to one held stamp, never to the pointer or the save.
    let justPressed=false;
    function aim(){justPressed=false;}
    const side={...body.held(design),release:aim};
    const item=H.shapes.piece(id,name+' · 盖章',d,d,body.path,
      c=>body.paint(c,design),{
        properties:H.portable,state:{ink:pickup,lying:false},legacy,ready:body.ready,
        interact(p,ctx){
          return {
            tap:()=>ctx.activate(press,H.globalPoint(item,p)),
            carry:press,accepts:press.accepts,
            drop:({point,hit})=>place(point,hit,ctx,true)
          };
        }
      });

    // A single die orientation feeds the engraved cap, rubber, guide and marks.
    // When lying down, the handle must stay still, so park the angle in state.
    const angle=()=>item.state.lying?item.state.heading:item.angle;
    function rotate(delta){
      aim();
      if(item.state.lying)pose(true,angle()+delta);
      else item.angle+=delta;
    }
    const cap=body.top && ((c,rotation)=>body.top(c,design,rotation));
    const resting=document.createElement('canvas');
    resting.width=side.w*2;resting.height=side.h*2;
    function pose(lying,heading){
      item.state.lying=lying;
      item.support=lying?null:tray;
      item.turn=lying?undefined:rotate;
      item.drawRelief=lying?undefined:cap;
      item.w=lying?side.w:d;item.h=lying?side.h:d;
      item.path=lying?side.path:body.path;
      item.angle=lying?0:heading;
      if(lying){
        item.state.heading=heading;
        const c=resting.getContext('2d');
        c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,side.w,side.h);
        side.draw(c,heading);
        item.composite={bitmap:resting};
      }else{
        delete item.state.heading;
        item.composite=null;
      }
      item.invalidate();
    }
    item.addBehavior({
      afterReset(){
        aim();
        if(!Number.isFinite(item.state.ink))item.state.ink=pickup;
        item.state.ink=H.clamp(item.state.ink,0,1);
        pose(item.state.lying,item.state.heading??item.angle??0);
      }
    });
    // Seating is a spatial relationship. Restoring it never spends ink.
    item.capturePlacement=()=>({lying:item.state.lying,heading:item.state.heading});
    item.applyPlacement=placement=>pose(placement?.lying===true,
      Number.isFinite(placement?.heading)?placement.heading:item.angle);
    item.releaseSupport=()=>pose(true,angle());
    // Pair by presence, even if the two pieces were put away separately.
    // There is no pressure on the die when packing or unpacking a set.
    item.onPacked=items=>{
      const lying=!items.includes(tray);
      if(lying!==item.state.lying)pose(lying,angle());
      if(!lying){item.x=tray.x;item.y=tray.y;}
    };
    item.onPlaced=items=>{
      const seated=tray && items.findLast(i=>i!==item && !i.lifted && H.contains(i,item))===tray;
      pose(!seated,angle());
      if(seated){item.x=tray.x;item.y=tray.y;rest();}
    };

    const empty='印泥用完了，请蘸红色印泥。盒盖合着时，先放下印章再开盖';
    const dry=()=>item.state.ink<H.ink.cutoff;
    // The seated die rests on its centre under its own weight. A return is
    // one physical contact, never repeated by pose changes, restore or redraw.
    function rest(){
      if(!tray?.restStamp || dry())return;
      const ink=tray.stampAmount(item.state.ink)*.5;
      tray.restStamp({x:tray.w/2,y:tray.h/2},{
        design:design.id,size:ratio*item.size/tray.size,angle:angle()-tray.angle,ink
      });
      item.state.ink-=ink;
    }
    function imprint(hits,ctx){
      if(dry()){ctx.say(empty);return;}
      const load=item.state.ink;
      let spent=0;
      for(const hit of hits){
        const size=ratio*(hit.targetSize?item.size/hit.targetSize:1);
        const ink=hit.surface.stampAmount(load,hit.area);
        hit.surface.stamp(hit.point,{design:design.id,size,angle:angle()-hit.angle,
          ink,area:hit.area,mask:hit.mask});
        spent+=ink;
      }
      // All exposed fragments share the same initial load.
      item.state.ink=Math.max(0,load-spent);
      if(dry())ctx.say(empty);
    }
    const canDip=surface=>surface?.supply==='stamp-ink';
    function place(point,center,ctx,drag=false){
      const edit=drag?fn=>fn():ctx.edit;
      const seated=tray && center?.surface===tray;
      if(canDip(center?.surface)){
        edit(()=>{
          if(drag)pose(true,angle());
          item.state.ink=Math.min(1,item.state.ink+pickup);
          ctx.activate(press);
          ctx.say('已蘸上'+center.surface.name);
        });
        return;
      }
      const hits=seated?[]:ctx.disk(point,d*item.size/2,angle()).filter(h=>h.surface.stamp);
      if(hits.length && dry() && !drag){ctx.say(empty);return;}
      edit(()=>{
        if(hits.length){
          imprint(hits,ctx);
          if(!drag){justPressed=true;return;}
        }
        const dest=seated?tray:point;
        pose(!seated,angle());
        ctx.activate(null);
        ctx.moveBy(dest.x-item.x,dest.y-item.y);
        ctx.raise();
        if(seated)rest();
        if(hits.length && !dry())ctx.say('已盖章 · 移开印章查看');
      });
    }
    const press={
      owner:item,name,
      angle,rotate,diameter:d,held:side,
      // Only the first motion after a press needs a callback.
      get hover(){return justPressed?aim:undefined;},
      begin({point,hit,self},ctx){
        if(self)ctx.putDown();
        else place(point,hit,ctx);
      },
      get opacity(){return justPressed || dry()?0:Math.min(.65,item.state.ink);},
      cursor:c=>H.seal(c,{design:design.id,x:0,y:0,angle:0,size:ratio,ink:1}),
      accepts:hit=>!!(hit?.surface.stamp || canDip(hit?.surface) || (tray && hit?.surface===tray)),
      putDown(){
        if(!item.support?.restStamp || dry())return;
        rest();
      }
    };
    pose(false,0);
    return item;
  };
})();
