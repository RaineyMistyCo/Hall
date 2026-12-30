(() => {
  'use strict';
  const H=window.Hall;
  const body=H.padCase,{w,h,gap}=body;
  const ink={supply:'stamp-ink',name:'朱砂印泥'},base=body.panel(h+gap),compact=body.panel(gap);
  let fold=1,frame;
  const box=H.shapes.piece('pad','朱砂印泥 · 开合盒盖',w,2*h+gap,body.outline(true),()=>{},{
    ready:body.ready,properties:H.portable,state:{open:true},
    legacy:(_,record)=>({open:!record.stored}),
    shadow:{
      rest:{height:1.12,blur:9,color:'#240900b0'},
      raised:{height:2.5,blur:20,color:'#24090085'},
      draw(c){c.fill(box.state.open?base:compact);}
    },
    drawRelief(c,angle){body.paint(c,box,angle,fold,inside,outside);},
    onStored(){setOpen(false);},
    interact(p,ctx){
      const section=H.surfaceAt(box,p);
      if(section===ink)return {hint:'朱砂印泥 · 用印章蘸取'};
      if(section===inside || section===outside)return {
        hint:box.state.open?'合上印泥盒':'打开印泥盒',
        tap:()=>ctx.edit(()=>{ctx.raise();setOpen(!box.state.open,ctx);})
      };
    }
  });
  const inside=H.surface(box,'inside',{material:'brass',bounds:{x:0,y:0,w,h},
    properties:{stampable:true,wetInk:{recessArea:w*h}}});
  const outside=H.surface(box,'outside',{material:'brass',bounds:{x:0,y:gap,w,h},
    properties:{stampable:true,wetInk:true}});
  function shape(open){
    box.h=(open?2:1)*h+gap;
    box.path=body.outline(open);
    box.regions=open?[
      {path:body.panel(),surface:inside},
      {path:body.panel(h+gap,9),surface:ink}
    ]:[{path:compact,surface:outside}];
  }
  function settle(open){
    cancelAnimationFrame(frame);
    fold=Number(open);
    box.bleedTop=0;
    box.invalidate();
  }
  function setOpen(open,ctx){
    const previous=box.h;
    box.state.open=open;
    shape(open);
    // Keep the well fixed on the desk as the bounding box changes size.
    const shift=(previous-box.h)*box.size/2;
    box.x-=Math.sin(box.angle)*shift;
    box.y+=Math.cos(box.angle)*shift;
    if(!ctx || ctx.reduced)return settle(open);
    cancelAnimationFrame(frame);
    box.bleedTop=open?0:h;
    const from=fold,start=performance.now();
    function tick(now){
      const t=H.clamp((now-start)/340,0,1);
      if(t===1)settle(open);
      else{
        fold=from+(Number(open)-from)*t*t*(3-2*t);
        box.invalidate();
        frame=requestAnimationFrame(tick);
      }
      ctx.redraw();
    }
    tick(start);
  }
  box.addBehavior({
    afterReset(){
      shape(box.state.open);
      settle(box.state.open);
    }
  });
  shape(true);
})();
