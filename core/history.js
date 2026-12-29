// A snapshot holds data, never DOM nodes or cloned entities. Old poses are still
// relative to the two reference compositions. Unknown IDs cannot erase other saves.
(() => {
  'use strict';
  const H=window.Hall;
  const key='rm.hall.desk.1';
  function validMarks(marks){
    return Array.isArray(marks) && marks.every(m=>m && (m.points ?
      Array.isArray(m.points) && m.points.length>0 && !(m.points.length%2) &&
      m.points.every(Number.isFinite) && Number.isFinite(m.width) &&
      (m.cuts===undefined || (Array.isArray(m.cuts) && m.cuts.every(cut=>
        Array.isArray(cut) && cut.length===4 && cut.every(Number.isFinite)))) &&
      (m.pressure===undefined || (Array.isArray(m.pressure) && m.pressure.length===m.points.length/2 &&
        m.pressure.every(p=>Number.isFinite(p) && p>=0 && p<=1))) :
      [m.x,m.y,m.size,m.angle,m.ink].every(Number.isFinite) &&
      (!m.kind || ['paper','metal'].includes(m.kind)) &&
      (m.area===undefined || (Number.isFinite(m.area) && m.area>0 && m.area<=1)) &&
      (!m.drops || (Array.isArray(m.drops) && m.drops.every(d=>
        Array.isArray(d) && d.length===4 && d.every(Number.isFinite) && d[2]>0 && d[3]>=0 && d[3]<=1))) &&
      (!m.mask || (m.mask.n>0 && Array.isArray(m.mask.spans) && m.mask.spans.length%3===0 &&
        m.mask.spans.every(Number.isFinite)))));
  }
  H.history=(desk,inventory,entities,changed)=>{
    const history=[];
    let batch,timer;
    const origin=i=>desk.layout.base[i.id] || {
      x:desk.layout.width/2,y:desk.layout.height/2,angle:0,size:1
    };
    function snapshot(){
      const {width,height}=desk.layout;
      const anchor=entities.get(desk.bundle.at(-1));
      const items=[...desk.items,...inventory.items].map((item,index)=>{
        const base=origin(item);
        const {marks,reverse,...state}=item.state;
        const startsOnDesk=desk.layout.base[item.id] && !base.initial?.stored;
        return {id:item.id,stored:index>=desk.items.length || (startsOnDesk?undefined:false),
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
        // Older saves omit "stored" for desk items. Only adopt a new
        // starting pose for an untouched item, never one a visitor placed.
        const initial=pos.initial && record.stored===undefined && !record.dx && !record.dy && !record.turn;
        const {dx=0,dy=0,turn=0,stored}=initial?pos.initial:record;
        const {marks,reverse,state}=record;
        const valid=[dx,dy,turn].every(Number.isFinite);
        item.size=pos.size;
        const bounds=H.positionBounds(item,desk.layout);
        item.x=H.clamp(pos.x+(valid?dx*width:0),bounds.left,bounds.right);
        item.y=H.clamp(pos.y+(valid?dy*height:0),bounds.top,bounds.bottom);
        item.angle=pos.angle+(valid?turn:0);
        if(!posesOnly){
          const saved={...item.legacy?.(data,record),...state};
          if(saved.pages && !Object.values(saved.pages).every(validMarks))delete saved.pages;
          if(validMarks(marks))saved.marks=marks;
          if(typeof reverse==='boolean')saved.reverse=reverse;
          item.reset(saved);
        }
        if(item.thumbnail && (stored ?? !base[item.id]))inventory.items.push(item);
        else desk.items.push(item);
      }
      for(const items of [desk.items,inventory.items]){
        for(const item of items)item.restoreSupport?.(items);
      }
      inventory.repack();
      // An older save may predate a support, placing it after its occupant.
      for(const item of [...desk.items]){
        const support=item.support;
        // Earlier saves put the entire insert behind its carrier. Its mask
        // now exposes the part that lies over the lower layers of the carrier.
        if(item.visibleMask && support && desk.items.indexOf(item)<desk.items.indexOf(support)){
          desk.items.splice(desk.items.indexOf(item),1);
          desk.items.splice(desk.items.indexOf(support)+1,0,item);
        }
        if(!support || item.restoreSupport)continue;
        if(!desk.items.includes(support)){item.releaseSupport();continue;}
        item.x=support.x;item.y=support.y;
        if(desk.items.indexOf(support)>desk.items.indexOf(item)){
          desk.items.splice(desk.items.indexOf(support),1);
          desk.items.splice(desk.items.indexOf(item),0,support);
        }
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
