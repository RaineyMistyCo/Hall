(() => {
  'use strict';
  const H=window.Hall;
  const el=id=>document.getElementById(id);
  H.createDesktop=(canvas,renderer,view,link)=>{
    const desk={items:[],reduced:matchMedia('(prefers-reduced-motion: reduce)'),tool:null};
    const redraw=items=>renderer.request(desk,items);
    const relations=desk.relations=H.relations(desk);
    Object.assign(desk,H.placement(desk));
    const point=e=>({x:e.clientX/desk.layout.scale,y:e.clientY/desk.layout.scale});
    const present=item=>desk.items.includes(item);
    const origin=item=>({
      x:item.x*desk.layout.scale,y:item.y*desk.layout.scale,
      scale:item.size*desk.layout.scale,angle:item.angle
    });
    let timer;
    function say(message){
      clearTimeout(timer);
      el('notice').textContent=message;
      timer=setTimeout(()=>{el('notice').textContent='';},2450);
    }
    function activate(tool,point){
      if(tool && !present(tool.owner))return;
      const switching=tool?.held && tool.held===desk.tool?.held;
      if(desk.tool?.held){
        desk.tool.held.release?.();
        desk.tool.owner.lifted=false;
      }
      if(tool?.held)tool.owner.lifted=true;
      desk.tool=tool;
      desk.pointer=tool?.held?(point || desk.pointer || (switching?null:tool.owner)):null;
      desk.target=null;
      canvas.classList.toggle('using-tool',!!tool);
      canvas.style.cursor=tool?(tool.pointerStyle || 'crosshair'):'';
      desk.hideTip?.();redraw();
    }
    // A carrier may reposition its contents or an eligible loose object.
    // Keep the grip valid across attachment and release, but not storage.
    function placementOf(host,item){
      const available=()=>present(host) && present(item) &&
        (item.support===host || relations.loose(item));
      if(host===item || !available())return;
      if(item.support!==host && (item.lifted || !host.collects?.(item)))return;
      return {
        origin:()=>available()?origin(item):null,
        moveBy(dx,dy){if(available())desk.move(item,item.x+dx,item.y+dy);},
        raise(){if(available())desk.raise(item);},
        redraw(){if(available())redraw([item]);}
      };
    }
    function looseAt(host,e){
      if(!present(host))return;
      const p=point(e);
      let hit=desk.top(p);
      // Repeat the whole hit test with a finger margin. Never reach through
      // an obstruction to select an eligible item underneath it.
      if(e.pointerType==='touch' && !(hit && host.collects(hit)))
        hit=desk.top(p,null,5/desk.layout.scale);
      if(hit && relations.loose(hit) && host.collects(hit))return hit;
    }
    function context(item){
      const ctx={
        say,link,activate,putDown,edit:desk.edit,save:desk.save,
        redraw:()=>redraw([item]),reduced:desk.reduced.matches,
        origin:()=>origin(item),
        show(type,html,opts){
          if(!present(item))return;
          activate(null);
          if(desk.collect(item))desk.save();
          return view.show(item,type,html,{...opts,redraw});
        },
        raise:()=>desk.raise(item),
        members:()=>present(item)?desk.group(item).slice():[],
        moveBy:(dx,dy)=>desk.move(item,item.x+dx,item.y+dy),
        rotate:radians=>desk.turn(item,radians),
        probe:shape=>desk.probe(item,shape),
        disk:(point,radius,angle)=>desk.disk(item,point,radius,angle),
        joined:()=>relations.joined(item),
        canJoin:other=>present(item) && present(other) && relations.canJoin(item,other),
        detach:()=>relations.detach(item),
        join:others=>desk.join(item,others)
      };
      if(item.collects){
        ctx.pickup=()=>desk.pickup(item).slice();
        ctx.looseAt=e=>looseAt(item,e);
        ctx.placementOf=other=>placementOf(item,other);
      }
      // Follow the original attachment only. A delayed tap cannot jump to
      // a different host or borrow the host's context.
      const host=item.support;
      if(host)ctx.requestHost=(intent,...args)=>{
        if(item.support===host && present(item) && present(host))
          host.perform(intent,context(host),...args);
      };
      return ctx;
    }
    const interact=(item,p)=>item.interact?.(H.localPoint(item,p),context(item)) || {};
    function putDown(){
      desk.tool?.putDown?.(context(desk.tool.owner));
      activate(null);
      desk.save();
    }
    function applyTool(target,p,secondary=false,sample){
      // A stroke starts with the end that has just settled under the pointer.
      desk.tool.held?.settle?.(desk.tool,context(desk.tool.owner));
      const tool=desk.tool;
      if(tool.held){desk.pointer={x:p.x,y:p.y};redraw([]);}
      const hit=desk.contact(target,p);
      const stroke=tool.begin({point:p,hit,target,secondary,sample,self:target===tool.owner},context(tool.owner));
      if(stroke)redraw(target?[target]:[]);
      return stroke;
    }
    return Object.assign(desk,{point,redraw,say,activate,putDown,context,interact,applyTool});
  };
})();
