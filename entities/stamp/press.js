(() => {
  'use strict';
  const H=window.Hall;
  H.createStamp=({id,name,body,design,legacy,step=.085,cutoff=.12})=>{
    const d=body.diameter;
    const item=H.shapes.piece(id,name+' · 盖章',d,d,body.path,
      c=>body.paint(c,design),{
        properties:H.portable,state:{ink:1},legacy,ready:body.ready,
        drawRelief:body.top && ((c,angle)=>body.top(c,design,angle)),
        interact(p,ctx){
          return {
            tap:()=>ctx.activate(press,H.globalPoint(item,p)),
            carry:press,accepts:press.accepts,
            drop({hit}){
              if(!press.accepts(hit))return;
              if(hit.surface.inkwell){press.refill(ctx);return;}
              if(dry()){ctx.say(empty);return;}
              press.apply(hit,ctx);
              if(!dry())ctx.say('已盖章 · 移开印章查看');
            }
          };
        }
      });
    const empty='印泥用完了，点印泥盒重新蘸取';
    const dry=()=>item.state.ink<cutoff;
    const ratio=d/H.printDiameter;
    const press={
      owner:item,name,usage:'点纸面盖章 · 点印泥盒补色',
      angle:()=>item.angle,
      held:body.held(design),
      get opacity(){return dry()?0:Math.min(.65,item.state.ink);},
      cursor:c=>H.seal(c,{design:design.id,x:0,y:0,angle:0,size:ratio,ink:1}),
      accepts:hit=>!!(hit?.surface.stamp || hit?.surface.inkwell),
      blocked:hit=>!hit.surface.inkwell && dry()?empty:'',
      refill(ctx){
        item.state.ink=1;
        ctx.activate(press);
        ctx.say('已蘸上朱砂印泥');
      },
      apply({surface,point,angle,targetSize},ctx){
        if(surface.inkwell)return this.refill(ctx);
        if(dry())return;
        // Paper coordinates are local. An open page uses its own reading scale.
        const size=ratio*(targetSize?item.size/targetSize:1);
        surface.stamp(point,{design:design.id,size,angle:this.angle()-angle,ink:item.state.ink});
        const next=Math.round((item.state.ink-step)*1000)/1000;
        item.state.ink=next<cutoff?0:next;
        if(dry())ctx.say(empty);
      }
    };
    item.tools=[press];
    return item;
  };
})();
