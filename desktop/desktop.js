(() => {
  'use strict';
  const H=window.Hall;
  const el=id=>document.getElementById(id);
  H.createDesktop=(canvas,renderer,view,link)=>{
    const desk={items:[],bundle:[],reduced:matchMedia('(prefers-reduced-motion: reduce)'),tool:null};
    const redraw=items=>renderer.request(desk,items);
    Object.assign(desk,H.placement(desk));
    const point=e=>({x:e.clientX/desk.layout.scale,y:e.clientY/desk.layout.scale});
    let timer;
    function say(message){
      clearTimeout(timer);
      el('notice').textContent=message;
      timer=setTimeout(()=>{el('notice').textContent='';},2450);
    }
    function activate(tool,point){
      const switching=tool?.held && tool.held===desk.tool?.held;
      if(desk.tool?.held){
        desk.tool.held.release?.();
        desk.tool.owner.lifted=false;
      }
      if(tool?.held)tool.owner.lifted=true;
      desk.tool=tool;
      desk.pointer=tool?.held?(point || desk.pointer || (switching?null:tool.owner)):null;
      desk.target=null;
      el('tools').hidden=!tool;
      el('usage').textContent=tool?.usage || '';
      el('put-down').textContent=tool?.held?.drop?'放回原位':'放下';
      const alternate=tool?.owner.tools?.find(t=>t!==tool);
      const change=el('switch-tool');
      change.hidden=!alternate;
      change.textContent=alternate?.name || '';
      change.onclick=()=>activate(alternate);
      if(tool?.follow){
        desk.remember();
        desk.raise(tool.owner);
      }
      canvas.style.cursor=tool?(tool.pointerStyle || 'crosshair'):'';
      desk.hideTip?.();redraw();
    }
    function context(item){
      return {
        say,link,activate,edit:desk.edit,save:desk.save,remember:desk.remember,coalesce:desk.coalesce,
        tools:()=>desk.items.flatMap(i=>i.tools || []),
        redraw:()=>redraw([item]),reduced:desk.reduced.matches,
        origin:()=>({
          x:item.x*desk.layout.scale,y:item.y*desk.layout.scale,
          scale:item.size*desk.layout.scale,angle:item.angle
        }),
        show(type,html,opts){
          activate(null);
          if(desk.collect(item))desk.save();
          return view.show(item,type,html,{...opts,redraw});
        },
        raise:()=>desk.raise(item),
        members:()=>desk.pickup(item),
        // A lifted carrier can borrow a loose object from the visible desk.
        // Resolve the top surface before checking eligibility, never through it.
        looseAt(e){
          const p=point(e);
          let hit=desk.top(p);
          // A fingertip can miss a serrated edge by a few pixels. Check the
          // whole stack again so only a nearer loose object wins the margin.
          if(e.pointerType==='touch' && !(hit && item.collects?.(hit)))
            hit=desk.top(p,null,5/desk.layout.scale);
          if(hit && !hit.support && !hit.under && !desk.bundle.includes(hit.id) && item.collects?.(hit))
            return hit;
        },
        forItem:context,
        moveBy:(dx,dy)=>desk.move(item,item.x+dx,item.y+dy),
        rotate:radians=>desk.edit(()=>{desk.raise(item);desk.turn(item,radians);}),
        probe:shape=>desk.probe(item,shape),
        preview:p=>{desk.pointer={x:p.x,y:p.y,printed:true};},
        disk:(point,radius,angle)=>desk.disk(item,point,radius,angle),
        joined:()=>desk.bundle.includes(item.id),
        detach:()=>{if(desk.bundle.includes(item.id))desk.bundle=[];},
        join:others=>desk.join(item,others)
      };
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
      if(tool.follow){
        tool.follow(p,context(tool.owner));
        activate(null);desk.save();return;
      }
      if(target===tool.owner){putDown();return;}
      const contact=desk.contact(target,p);
      if(tool.place){
        tool.place(p,contact,context(tool.owner));
        return;
      }
      const accepted=tool.accepts(contact);
      if(tool.held?.drop && (secondary || !accepted)){
        desk.edit(()=>{
          tool.held.drop(p,tool,context(tool.owner));
          activate(null);
        });
        return;
      }
      if(!accepted){say('请在可用的纸面上操作');return;}
      const blocked=tool.blocked?.(contact);
      if(blocked){say(blocked);return;}
      desk.remember();
      desk.pointer=tool.held?p:null;
      const move=tool.apply(contact,context(tool.owner),sample);
      if(!move)desk.save();
      redraw();
      return move;
    }
    return Object.assign(desk,{point,redraw,say,activate,putDown,context,interact,applyTool});
  };
})();
