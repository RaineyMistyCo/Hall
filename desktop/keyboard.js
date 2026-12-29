(() => {
  'use strict';
  Hall.keyboard=(container,desk,entities,store,busy)=>{
    const buttons=new Map();
    const order=[...entities.values()].sort((a,b)=>(a.priority??99)-(b.priority??99));
    for(const item of order){
      const button=document.createElement('button');
      button.dataset.id=item.id;
      button.textContent=item.name;
      button.onfocus=()=>{desk.focus=item;desk.redraw();};
      button.onblur=()=>{desk.focus=null;desk.redraw();};
      button.onclick=e=>{
        if(busy())return;
        if(desk.tool){
          if(item.under)return;
          const local=item.activationPoint?.(desk.tool,e.shiftKey);
          const point=local?Hall.globalPoint(item,local):item;
          const stroke=desk.applyTool(item,point);
          stroke?.end();
        }else item.perform(e.shiftKey?'secondary':'primary',desk.context(item));
      };
      button.onkeydown=e=>{
        if(busy() || e.ctrlKey || e.metaKey || e.altKey)return;
        const key=e.key;
        if(item.under)return;
        if(key.toLowerCase()==='s' && item.thumbnail){
          e.preventDefault();
          store(item);
          return;
        }
        const rotation=key==='['||key===']';
        if(rotation?!item.turn:!item.move || !['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(key))return;
        e.preventDefault();
        const d=e.shiftKey?60:15;
        desk.edit(()=>{
          desk.raise(item);
          if(rotation)desk.turn(item,key==='['?-.1:.1);
          else{
            if(item.support)item.releaseSupport();
            desk.move(item,item.x+d*((key==='ArrowRight')-(key==='ArrowLeft')),item.y+d*((key==='ArrowDown')-(key==='ArrowUp')));
            if(item.onLand)desk.land([item]);
          }
        });
      };
      container.append(button);
      for(const link of item.controls?.links || []){
        const a=document.createElement('a');
        a.href=link.to?desk.context(item).link(link.to):link.href;
        if(link.download)a.download='';
        a.textContent=link.label;
        a.onfocus=()=>{
          item.focusRegion=link.path || link.rect;
          item.invalidate();button.onfocus();
        };
        a.onblur=()=>{
          item.focusRegion=null;
          item.invalidate();button.onblur();
        };
        container.append(a);
        link.anchor=a;
      }
      buttons.set(item,button);
    }
    return ()=>{
      for(const [item,button] of buttons){
        button.hidden=!desk.items.includes(item);
        const controls=item.controls;
        if(!controls)continue;
        if(controls.expanded!==undefined)button.setAttribute('aria-expanded',String(controls.expanded));
        if(controls.pressed!==undefined)button.setAttribute('aria-pressed',String(controls.pressed));
        if(controls.label)button.setAttribute('aria-label',controls.label(desk.context(item)));
        for(const link of controls.links || [])link.anchor.hidden=button.hidden || !controls.linksVisible;
      }
    };
  };
})();
