// A snapshot holds data, never DOM nodes or cloned entities. Old poses are still
// relative to the two reference compositions. Unknown IDs cannot erase other saves.
(() => {
  'use strict';
  const H=window.Hall;
  const key='rm.hall.desk.1';
  function validMarks(marks){
    return Array.isArray(marks) && marks.every(m=>m && (m.points ?
      Array.isArray(m.points) && m.points.length>0 && !(m.points.length%2) &&
      m.points.every(Number.isFinite) && Number.isFinite(m.width) :
      [m.x,m.y,m.size,m.angle,m.ink].every(Number.isFinite)));
  }
  H.history=(desk,inventory,entities,changed)=>{
    const history=[];
    const origin=i=>desk.layout.base[i.id] || {
      x:desk.layout.width/2,y:desk.layout.height/2,angle:0,size:1
    };
    function snapshot(){
      const {width,height}=desk.layout;
      const anchor=entities.get(desk.bundle.at(-1));
      const items=[...desk.items,...inventory.items].map((item,index)=>{
        const base=origin(item);
        const {marks,reverse,...state}=item.state;
        return {id:item.id,stored:index>=desk.items.length || (desk.layout.base[item.id]?undefined:false),
          dx:(item.x-base.x)/width,dy:(item.y-base.y)/height,turn:item.angle-base.angle,
          joint:anchor && item!==anchor && desk.bundle.includes(item.id)?H.localPoint(item,anchor):undefined,
          marks,reverse,state:Object.keys(state).length?state:undefined};
      });
      return JSON.stringify({bundle:desk.bundle,items});
    }
    function restore(data,posesOnly=false){
      const {base,width,height}=desk.layout;
      const all=new Set(entities.keys());
      const records=Array.isArray(data?.items)?[...data.items]:[];
      // New objects get a default placement, or start in storage without a layout.
      for(const id of [...Object.keys(base),...all])records.push({id});
      desk.items=[];
      inventory.items=[];
      for(const record of records){
        if(!all.delete(record?.id))continue;
        const item=entities.get(record.id);
        const pos=origin(item);
        const {dx=0,dy=0,turn=0,marks,reverse,state}=record;
        const valid=[dx,dy,turn].every(Number.isFinite);
        const m=Math.min(42,Math.min(item.w,item.h)*pos.size/3);
        item.size=pos.size;
        item.x=H.clamp(pos.x+(valid?dx*width:0),Math.min(m,pos.x),Math.max(width-m,pos.x));
        item.y=H.clamp(pos.y+(valid?dy*height:0),Math.min(m,pos.y),Math.max(height-m,pos.y));
        item.angle=pos.angle+(valid?turn:0);
        if(!posesOnly){
          const saved={...item.legacy?.(data),...state};
          if(saved.pages && !Object.values(saved.pages).every(validMarks))delete saved.pages;
          if(validMarks(marks))saved.marks=marks;
          if(typeof reverse==='boolean')saved.reverse=reverse;
          item.reset(saved);
        }
        if(item.thumbnail && (record.stored ?? !base[item.id]))inventory.items.push(item);
        else desk.items.push(item);
      }
      const bundle=data?.bundle;
      desk.bundle=Array.isArray(bundle) && bundle.every(id=>desk.items.includes(entities.get(id)))?bundle:[];
      const anchor=entities.get(desk.bundle.at(-1));
      // Restore contact points after changing aspect ratio.
      for(const record of records){
        const joint=record?.joint;
        if(!desk.bundle.includes(record?.id) || ![joint?.x,joint?.y].every(Number.isFinite))continue;
        const item=entities.get(record.id),p=H.globalPoint(item,joint);
        item.x+=anchor.x-p.x; item.y+=anchor.y-p.y;
      }
    }
    function load(){
      let data;
      try{data=JSON.parse(localStorage.getItem(key));}catch{}
      restore(data);
      changed(false);
    }
    function remember(){
      history.push(snapshot());
      while(history.length>24 || (history.length>1 && history.reduce((n,s)=>n+s.length,0)>4500000))history.shift();
    }
    function save(){
      changed(!!history.length);
      try{localStorage.setItem(key,snapshot());}
      catch{desk.say('无法保存到浏览器，本次仍可继续摆放');}
    }
    function edit(fn){remember();fn();save();}
    function rollback(){
      if(history.length)restore(JSON.parse(history.pop()));
      changed(!!history.length);
    }
    function undo(){
      if(!history.length)return;
      rollback();save();desk.say('已撤销');
    }
    return {snapshot,restore,load,remember,rollback,save,edit,undo};
  };
})();
