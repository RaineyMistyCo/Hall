(() => {
  'use strict';
  const H=window.Hall;
  const current='rm.hall.desk.1',preferred='rm.hall.layout.1';
  function read(key){
    try{return JSON.parse(localStorage.getItem(key));}catch{return null;}
  }
  H.persistence=(desk,inventory,entities,changed)=>{
    const arrangement=H.arrangement(desk,inventory,entities);
    let batch,timer;
    function load(){
      const data=read(current);
      arrangement.apply(data,(item,record)=>item.restore(record,data));
      changed();
    }
    function persist(){
      clearTimeout(timer);
      batch=null;
      // Commit the whole visit atomically in the original envelope. The v1
      // entity records already include their attachments.
      const data=arrangement.capture(item=>item.snapshot());
      try{localStorage.setItem(current,JSON.stringify(data));return true;}
      catch{desk.say('无法保存到浏览器，本次仍可继续摆放');return false;}
    }
    function save(){
      changed();
      return persist();
    }
    function edit(fn){fn();save();}
    function saveLayout(){
      if(batch && !persist())return;
      try{localStorage.setItem(preferred,JSON.stringify(arrangement.capture()));}
      catch{desk.say('无法保存布局，请检查浏览器存储空间');return;}
      desk.say('已保存布局 · 整理时会回到这里');
    }
    function arrange(useDefault=false){
      const layout=useDefault?null:read(preferred);
      const custom=Array.isArray(layout?.items) && layout.items.some(i=>entities.has(i?.id));
      arrangement.apply(custom?layout:null);
      if(save())desk.say(custom?'已按你的布局整理':'已恢复默认布局');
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
    return {arrangement,load,save,edit,saveLayout,arrange,flush,coalesce};
  };
})();
