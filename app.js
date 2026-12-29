(async () => {
  'use strict';
  const H=window.Hall;
  const el=id=>document.getElementById(id);
  try{
    const art=await H.prepare(H.entities.values(),{wood:'art/wood.webp'});
    const canvas=el('desk');
    const renderer=H.createRenderer(canvas,art);
    const view=H.createView(el('viewer'));
    const link=id=>el('links').querySelector('[data-id="'+id+'"]').href;
    const desk=H.createDesktop(canvas,renderer,view,link);
    const inventory=H.createInventory({
      available:()=>desk.items,
      store:item=>store(item),
      place(item,event){
        if(!inventory.items.includes(item) || input.busy())return;
        desk.edit(()=>{
          const members=inventory.remove(item);
          desk.place(members,event?desk.point(event):undefined);
          desk.say('已取出 · '+inventory.describe(members));
        });
      },
      undo
    });
    const input=H.input(canvas,desk,{
      busy:inventory.busy,dropZone:inventory.dropZone,highlight:inventory.highlight,close:inventory.close,
      store:item=>store(item,true)
    });
    const busy=()=>input.busy() || inventory.busy();
    const updateKeys=H.keyboard(el('objects'),desk,H.entities,store,busy);
    const history=H.history(desk,inventory,H.entities,canUndo=>{
      el('undo').disabled=el('shelf-undo').disabled=!canUndo;
      updateKeys();
      inventory.render();
      desk.redraw();
    });
    Object.assign(desk,history);
    function store(item,duringDrag=false){
      if(!desk.items.includes(item) || busy())return;
      const members=desk.pickup(item);
      if(!members.every(i=>i.thumbnail))return;
      if(!duringDrag)desk.remember();
      desk.activate(null);
      desk.take(members);
      inventory.add(members);
      if(members.includes(desk.focus)){
        desk.focus=null;
        el('inventory-toggle').focus({preventScroll:true});
      }
      if(!duringDrag)desk.save();
      desk.say('已收入抽屉 · '+inventory.describe(members));
    }
    function undo(){
      if(busy())return;
      desk.tool?.beforeUndo?.(desk.context(desk.tool.owner));
      desk.undo();
      if(desk.tool && !desk.items.includes(desk.tool.owner))desk.activate(null);
    }
    function resize(){
      if(input.deferResize(resize))return;
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(w<1||h<1)return;
      if(input.busy())input.cancel();
      const poses=desk.layout && JSON.parse(desk.snapshot());
      desk.layout=H.composition(w,h);
      renderer.resize(w,h);
      if(poses){desk.restore(poses,true);desk.redraw();}
      else desk.load();
    }
    window.addEventListener('resize',resize);
    resize();
    const directory=el('directory');
    directory.hidden=true;
    el('help').hidden=el('dock').hidden=el('drawer').hidden=false;
    el('drawer').onclick=()=>{
      if(busy())return;
      inventory.close();
      view.directory(directory);
    };
    for(const item of H.entities.values()){
      if(item.shortcut)el(item.shortcut).onclick=e=>{
        e.preventDefault();
        el('viewer').close();inventory.close();desk.activate(null);
        const ctx=desk.context(item);
        // A refused action stays in storage. An accepted one can retrieve
        // and raise the item inside its own undo step.
        item.perform('reveal',{...ctx,raise(){
          if(inventory.items.includes(item))desk.place(inventory.remove(item));
          ctx.raise();
        }});
      };
    }
    el('reset').onclick=()=>{
      el('viewer').close();desk.activate(null);
      desk.edit(()=>desk.restore());desk.say('桌面已整理 · 可撤销');
    };
    el('undo').onclick=()=>{el('viewer').close();undo();};
    document.addEventListener('keydown',e=>{
      if(view.open)return;
      if(e.key==='Escape'){
        if(input.busy())input.cancel();
        else if(inventory.opened())inventory.escape();
        else if(desk.tool)desk.putDown();
        else{
          for(let n=desk.items.length-1;n>=0;n--){
            const item=desk.items[n];
            if(item.dismiss?.(desk.context(item)))break;
          }
        }
        return;
      }
      if(busy())return;
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();undo();}
      if(!e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase()==='i'){
        desk.activate(null);
        el('inventory-toggle').click();
        if(inventory.opened())el('shelf-tab').focus();
      }
    });
    await new Promise(requestAnimationFrame);
    document.body.classList.add('ready');
  }catch(err){
    console.error('Hall',err);
    el('directory').hidden=false;
  }finally{document.documentElement.classList.remove('loading');}
})();
