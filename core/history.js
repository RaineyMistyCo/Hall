// A snapshot holds data, never DOM nodes or cloned entities. Old poses are still
// relative to the two reference compositions. Unknown IDs cannot erase other saves.
(() => {
  'use strict';
  const H=window.Hall;
  const key='rm.hall.desk.1';
  H.history=(desk,inventory,entities,changed)=>{
    const history=[];
    let batch,timer;
    const origin=i=>desk.layout.base[i.id] || {
      x:desk.layout.width/2,y:desk.layout.height/2,angle:0,size:1
    };
    function snapshot(){
      const {width,height}=desk.layout;
      const items=[...desk.items,...inventory.items].map((item,index)=>{
        const base=origin(item);
        const startsOnDesk=desk.layout.base[item.id] && !base.initial?.stored;
        return {id:item.id,stored:index>=desk.items.length || (startsOnDesk?undefined:false),
          dx:(item.x-base.x)/width,dy:(item.y-base.y)/height,turn:item.angle-base.angle,
          joint:desk.relations.joint(item),
          ...item.snapshot()};
      });
      return JSON.stringify({...desk.relations.snapshot(),items});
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
        // Older saves omit "stored" for desk items. Only adopt a new
        // starting pose for an untouched item, never one a visitor placed.
        const initial=pos.initial && record.stored===undefined && !record.dx && !record.dy && !record.turn;
        const {dx=0,dy=0,turn=0,stored}=initial?pos.initial:record;
        const valid=[dx,dy,turn].every(Number.isFinite);
        item.size=pos.size;
        const bounds=H.positionBounds(item,desk.layout);
        item.x=H.clamp(pos.x+(valid?dx*width:0),bounds.left,bounds.right);
        item.y=H.clamp(pos.y+(valid?dy*height:0),bounds.top,bounds.bottom);
        item.angle=pos.angle+(valid?turn:0);
        if(!posesOnly)item.restore(record,data);
        if(item.thumbnail && (stored ?? !base[item.id]))inventory.items.push(item);
        else desk.items.push(item);
      }
      desk.relations.restore(data,inventory);
    }
    function load(){
      let data;
      try{data=JSON.parse(localStorage.getItem(key));}catch{}
      restore(data);
      changed(false);
    }
    function remember(){
      const before=snapshot();
      if(batch)persist(before);
      history.push(before);
      while(history.length>24 || (history.length>1 && history.reduce((n,s)=>n+s.length,0)>4500000))history.shift();
    }
    function persist(data){
      clearTimeout(timer);
      batch=null;
      try{localStorage.setItem(key,data);}
      catch{desk.say('无法保存到浏览器，本次仍可继续摆放');}
    }
    function save(){
      changed(!!history.length);
      persist(snapshot());
    }
    function flush(){if(batch)persist(snapshot());}
    // A burst has one undo point. Only the final pose needs a storage write.
    function coalesce(item,delay,apply){
      const first=batch!==item;
      if(first){remember();batch=item;}
      apply(first);
      if(first)changed(true);
      clearTimeout(timer);
      timer=setTimeout(flush,delay);
    }
    window.addEventListener('pagehide',flush);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)flush();});
    function edit(fn){remember();fn();save();}
    function rollback(){
      if(history.length)restore(JSON.parse(history.pop()));
      changed(!!history.length);
    }
    function undo(){
      if(!history.length)return;
      rollback();persist(snapshot());desk.say('已撤销');
    }
    return {snapshot,restore,load,remember,rollback,save,edit,coalesce,undo};
  };
})();
