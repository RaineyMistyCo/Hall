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
        if(desk.tool){
          const stroke=desk.applyTool(item,point);
          if(stroke)desk.save();
        }else desk.interact(item,point).tap?.();
      };
      button.onkeydown=e=>{
        if(busy() || e.ctrlKey || e.metaKey || e.altKey)return;
        const key=e.key;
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
          }
        });
      };
      container.append(button);
      buttons.set(item,button);
    }
    return ()=>{
      for(const [item,button] of buttons)button.hidden=!desk.items.includes(item);
    };
  };
})();
