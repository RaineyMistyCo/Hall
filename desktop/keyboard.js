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
        const local=item.activationPoint?.(desk.tool,e.shiftKey);
        const point=local?Hall.globalPoint(item,local):item;
        if(item.under){
          if(!desk.tool)desk.interact(item,point).tap?.();
        }else if(desk.tool){
          const stroke=desk.applyTool(item,point);
          if(stroke)desk.save();
        }else if(e.shiftKey && item.secondary){
          item.secondary(desk.context(item));
        }else if(item.setSide){
          if(desk.bundle.includes(item.id))return;
          desk.edit(()=>{desk.raise(item);item.setSide(!item.state.reverse);});
        }else desk.interact(item,point).tap?.();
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
      for(const link of item.backLinks || item.pageLinks || []){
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
        if(item.pageLinks){
          button.setAttribute('aria-expanded',String(item.state.open));
          for(const link of item.pageLinks)link.anchor.hidden=button.hidden || !item.state.open;
        }
        if(!item.backLinks)continue;
        const back=!!item.state.reverse;
        const side=back?item.backDescription:item.name;
        button.setAttribute('aria-pressed',String(back));
        button.setAttribute('aria-label',side+' · '+(item.under?'打开夹放处':desk.bundle.includes(item.id)?'已夹住':back?'翻回正面':'翻面'));
        for(const link of item.backLinks)link.anchor.hidden=button.hidden || !back;
      }
    };
  };
})();
