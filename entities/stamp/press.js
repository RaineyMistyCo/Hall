(() => {
  'use strict';
  const H=window.Hall;
  H.createStamp=({id,name,body,design,tray,legacy,step=.085,cutoff=.12})=>{
    const d=body.diameter,ratio=d/H.printDiameter;
    const side=body.held(design);
    const item=H.shapes.piece(id,name+' · 盖章',d,d,body.path,
      c=>body.paint(c,design),{
        properties:H.portable,state:{ink:1,lying:false},legacy,ready:body.ready,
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
    const reset=item.reset.bind(item);
    item.reset=state=>{
      reset(state);
      pose(item.state.lying,item.state.heading??item.angle??0);
    };
    item.releaseSupport=()=>pose(true,angle());
    item.onPlaced=items=>{
      const seated=tray && items.includes(tray) && H.contains(tray,item);
      pose(!seated,angle());
      if(seated){item.x=tray.x;item.y=tray.y;}
    };

    const empty='印泥用完了，请蘸红色印泥。盒盖合着时，先放下印章再开盖';
    const dry=()=>item.state.ink<cutoff;
    function imprint(hits,ctx){
      if(dry()){ctx.say(empty);return;}
      for(const hit of hits){
        const size=ratio*(hit.targetSize?item.size/hit.targetSize:1);
        hit.surface.stamp(hit.point,{design:design.id,size,angle:angle()-hit.angle,
          ink:item.state.ink,mask:hit.mask});
      }
      // One physical press consumes ink once, even across several exposed sheets.
      const next=Math.round((item.state.ink-step)*1000)/1000;
      item.state.ink=next<cutoff?0:next;
      if(dry())ctx.say(empty);
    }
    function place(point,center,ctx,drag=false){
      const edit=drag?fn=>fn():ctx.edit;
      const seated=tray && center?.surface===tray;
      if(center?.surface.inkwell){
        edit(()=>{
          if(drag)pose(true,angle());
          press.refill(ctx);
        });
        return;
      }
      const hits=seated?[]:ctx.disk(point,d*item.size/2,angle()).filter(h=>h.surface.stamp);
      if(hits.length && dry() && !drag){ctx.say(empty);return;}
      edit(()=>{
        if(hits.length)imprint(hits,ctx);
        if(hits.length && !drag){
          ctx.preview(point);
          return;
        }
        const dest=seated?tray:point;
        pose(!seated,angle());
        ctx.activate(null);
        ctx.moveBy(dest.x-item.x,dest.y-item.y);
        ctx.raise();
        if(hits.length && !dry())ctx.say('已盖章 · 移开印章查看');
      });
    }
    const press={
      owner:item,name,usage:'滚轮转印纹 · 点空处放下 · 点托碗归位',
      angle,rotate,place,diameter:d,held:side,
      get opacity(){return dry()?0:Math.min(.65,item.state.ink);},
      cursor:c=>H.seal(c,{design:design.id,x:0,y:0,angle:0,size:ratio,ink:1}),
      accepts:hit=>!!(hit?.surface.stamp || hit?.surface.inkwell || (tray && hit?.surface===tray)),
      blocked:hit=>!hit.surface.inkwell && dry()?empty:'',
      refill(ctx){
        item.state.ink=1;
        ctx.activate(press);
        ctx.say('已蘸上朱砂印泥');
      },
      apply(hit,ctx){imprint([hit],ctx);}
    };
    item.tools=[press];
    pose(false,0);
    return item;
  };
})();
