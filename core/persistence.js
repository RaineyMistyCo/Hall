(() => {
  'use strict';
  const H=window.Hall;
  function read(key){
    try{return JSON.parse(localStorage.getItem(key));}catch{return null;}
  }
  H.persistence=(desk,inventory,entities,changed,visit=false)=>{
    const current=visit?'rm.hall.visit.desk.1':'rm.hall.desk.1';
    const preferred=visit?'rm.hall.visit.layout.1':'rm.hall.layout.1';
    const arrangement=H.arrangement(desk,inventory,entities);
    let batch,timer;
    function load(){
      let data=read(current);
      if(visit&&!Array.isArray(data?.items))data=H.visitPreset(entities);
      mode(data?.visit);
      arrangement.apply(data,(item,record)=>item.restore(record,data));
      changed();
    }
    // Temporary visitors participate in live arrangement (including resize), never disk snapshots.
    function durable(data){
      if(!data.items.some(record=>entities.get(record.id)?.transient))return data;
      const keep=id=>!entities.get(id)?.transient;
      data.items=data.items.filter(record=>keep(record.id));
      if(data.faces)data.faces=data.faces.filter(record=>keep(record.id));
      const groups=(data.bundles || [data.bundle]).map(group=>group.filter(keep)).filter(group=>group.length>1);
      data.bundle=groups[0] || [];
      data.bundles=groups.length>1?groups:undefined;
      return data;
    }
    function persist(){
      clearTimeout(timer);
      batch=null;
      // Commit the whole visit atomically in the original envelope. The v1
      // entity records already include their attachments.
      const data=arrangement.capture(item=>item.snapshot());
      try{localStorage.setItem(current,JSON.stringify(durable(data)));return true;}
      catch{desk.say('无法保存到浏览器，本次仍可继续摆放');return false;}
    }
    function save(){
      changed();
      return persist();
    }
    function edit(fn){fn();save();}
    function saveLayout(){
      if(batch && !persist())return;
      const layout=arrangement.capture();
      if(H.visitFaces)layout.faces=H.visitFaces(entities);
      try{localStorage.setItem(preferred,JSON.stringify(durable(layout)));}
      catch{desk.say('无法保存布局，请检查浏览器存储空间');return;}
    }
    function mode(next){
      const {width,height,scale,visit}=desk.layout;
      if(!!visit!==(next===true))desk.layout=H.composition(width*scale,height*scale,next===true);
    }
    function tidy(){
      mode(true);
      const preset=H.visitPreset(entities);
      H.present(entities,preset.items);
      arrangement.apply(preset);
      save();
    }
    function arrange(useDefault=false){
      const layout=useDefault?null:read(preferred);
      const custom=Array.isArray(layout?.items) && layout.items.some(i=>entities.has(i?.id));
      const leaving=desk.layout.visit;
      mode(custom&&layout.visit);
      if(custom&&layout.faces)H.present(entities,layout.faces);
      else if(leaving)H.present(entities,H.visitPreset(entities,false).items);
      arrangement.apply(custom?layout:null);
      save();
    }
    function flush(){if(batch)persist();}
    // Many wheel samples can share a write. Finish it before a new gesture.
    function coalesce(item,delay,apply){
      const first=batch!==item;
      if(first){flush();batch=item;}
      apply(first);
      if(first)changed();
      clearTimeout(timer);
      timer=setTimeout(flush,delay);
    }
    window.addEventListener('pagehide',flush);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)flush();});
    return {arrangement,load,save,edit,saveLayout,arrange,tidy,flush,coalesce};
  };
})();
