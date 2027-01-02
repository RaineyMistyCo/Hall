(async () => {
  'use strict';
  const H=window.Hall;
  const el=id=>document.getElementById(id);
  try{
    const visit=/\/visit(?:\/index\.html|\/)?$/.test(location.pathname);
    // Paint each piece while unrelated textures are still in flight.
    const pieces=Array.from(H.entities.values(),item=>H.prepare([item]));
    const [art,mail]=await Promise.all([
      H.loadArt({wood:'art/wood.webp'}),visit?{}:H.openMail(),...pieces
    ]);
    const canvas=el('desk');
    const renderer=H.createRenderer(canvas,art);
    const view=H.createView(el('viewer'));
    const link=id=>el('sites').querySelector('[data-id="'+id+'"]').href;
    const desk=H.createDesktop(canvas,renderer,view,link);
    const inventory=H.createInventory({
      available:()=>desk.items,
      store,
      place(item,event){
        if(!inventory.items.includes(item) || input.busy())return;
        desk.edit(()=>{
          const members=inventory.remove(item);
          desk.place(members,event?desk.point(event):undefined);
          desk.say('已取出 · '+inventory.describe(members));
        });
      }
    });
    const input=H.input(canvas,desk,{
      busy:inventory.busy,dropZone:inventory.dropZone,highlight:inventory.highlight,close:inventory.close,
      store:item=>store(item,true)
    });
    const storage=H.persistence(desk,inventory,H.entities,()=>{
      inventory.render();
      desk.redraw();
    },visit);
    const {arrangement,save,edit,flush,coalesce}=storage;
    Object.assign(desk,{arrangement,save,edit,flush,coalesce});
    function store(item,duringDrag=false){
      if(!desk.items.includes(item) || input.busy() || inventory.busy())return;
      const members=desk.pickup(item);
      if(!members.every(i=>i.thumbnail))return;
      desk.activate(null);
      desk.take(members);
      inventory.add(members);
      if(!duringDrag)desk.save();
      desk.say('已收入抽屉 · '+inventory.describe(members));
    }
    function resize(){
      if(input.deferResize(resize))return;
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(w<1||h<1)return;
      if(input.busy())input.cancel();
      const poses=desk.layout && desk.arrangement.capture();
      desk.layout=H.composition(w,h,poses?.visit);
      renderer.resize(w,h);
      if(poses){desk.arrangement.apply(poses);desk.redraw();}
      else storage.load();
    }
    window.addEventListener('resize',resize);
    resize();
    if(mail.item){
      const item=mail.item;
      inventory.remove(item);
      // Leave a visible edge when a previous card is still where it landed.
      const x=desk.layout.width/2,y=desk.layout.height/2;
      const steps=[0,1,-1,2,-2,3,-3];
      const offset=steps.find(n=>!desk.items.some(other=>other.group===item.group &&
        Math.abs(other.x-x-24*n)<16 && Math.abs(other.y-y+18*n)<12)) ?? 0;
      Object.assign(item,{x:x+24*offset,y:y-18*offset,angle:0,size:1});
      desk.items=[...desk.items,item];
      save();
    }
    inventory.bindLayouts({
      'save-layout':storage.saveLayout,
      reset:()=>storage.arrange(),
      'default-layout':()=>storage.arrange(true),
      tidy:()=>H.tidy(desk,storage)
    },()=>input.busy() || !!desk.tool);
    await new Promise(requestAnimationFrame);
    el('sites').hidden=true;
    el('dock').hidden=false;
    document.body.classList.add('ready');
    mail.confirm?.();
    if(mail.warning)desk.say(mail.warning);
  }catch(err){
    console.error('Hall',err);
    el('sites').hidden=false;
  }finally{document.documentElement.classList.remove('loading');}
})();
