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
    function activate(tool){
      desk.tool=tool;
      desk.pointer=desk.target=null;
      el('tools').hidden=!tool;
      el('usage').textContent=tool?.usage || '';
      const alternate=tool?.owner.tools?.find(t=>t!==tool);
      const change=el('switch-tool');
      change.hidden=!alternate;
      change.textContent=alternate?.name || '';
      change.onclick=()=>activate(alternate);
      if(tool?.follow){
        desk.remember();
        desk.raise(tool.owner);
      }
      canvas.style.cursor=tool?'crosshair':'';
      desk.hideTip?.();redraw();
    }
    function context(item){
      return {
        say,link,activate,edit:desk.edit,save:desk.save,remember:desk.remember,
        tools:()=>desk.items.flatMap(i=>i.tools || []),
        origin:()=>({
          x:item.x*desk.layout.scale,y:item.y*desk.layout.scale,
          scale:item.size*desk.layout.scale,angle:item.angle
        }),
        show(type,html,opts){
          activate(null);
          return view.show(item,type,html,{...opts,redraw});
        },
        raise:()=>desk.raise(item),
        moveBy:(dx,dy)=>desk.move(item,item.x+dx,item.y+dy),
        rotate:radians=>desk.edit(()=>{desk.raise(item);desk.turn(item,radians);}),
        joined:()=>desk.bundle.includes(item.id),
        detach:()=>{if(desk.bundle.includes(item.id))desk.bundle=[];},
        join:others=>{
          desk.bundle=[...others.map(i=>i.id),item.id];
          desk.raise(item);
        }
      };
    }
    const interact=(item,p)=>item.interact?.(H.localPoint(item,p),context(item)) || {};
    function applyTool(target,p){
      const tool=desk.tool;
      if(tool.follow){
        tool.follow(p,context(tool.owner));
        activate(null);desk.save();return;
      }
      if(target===tool.owner){activate(null);return;}
      const contact=desk.contact(target,p);
      if(!tool.accepts(contact)){say('请在可用的纸面上操作');return;}
      desk.remember();
      const move=tool.apply(contact,context(tool.owner));
      desk.pointer=null;
      if(!move)desk.save();
      redraw();
      return move;
    }
    return Object.assign(desk,{point,redraw,say,activate,context,interact,applyTool});
  };
})();
