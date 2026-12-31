// A one-use claim, redeemed only from an explicit Museum link.
(() => {
  'use strict';
  const source='https://museum.raineymisty.com';
  function arrival(){
    const id=/^#museum-mail=([a-f0-9-]{36})$/.exec(location.hash)?.[1];
    if(!id || location.origin!=='https://www.raineymisty.com' || window!==top)return;
    history.replaceState(history.state,'',location.pathname+location.search);
    return new Promise(resolve=>{
      const frame=document.createElement('iframe');
      frame.hidden=true;
      frame.referrerPolicy='no-referrer';
      frame.src=source+'/mailroom.html#'+id;
      let delivered=false;
      const timer=setTimeout(finish,15000);
      function finish(){
        clearTimeout(timer);
        window.removeEventListener('message',receive);
        frame.remove();
        resolve();
      }
      function receive({origin,source:sender,data}){
        if(origin!==source || sender!==frame.contentWindow || data?.id!==id)return;
        if(['mail-empty','mail-complete','mail-error'].includes(data.type))return finish();
        if(delivered || data.type!=='mail-card' || !(data.bitmap instanceof ImageBitmap) ||
          data.bitmap.width!==1710 || data.bitmap.height!==895 ||
          typeof data.text!=='string' || data.text.length>220)return;
        delivered=true;
        resolve({
          id:'museum-mail-'+id,bitmap:data.bitmap,text:data.text,
          sentAt:Number.isSafeInteger(data.sentAt) && data.sentAt>0 && data.sentAt<=Date.now()+60000 ? data.sentAt : Date.now(),
          confirm:()=>sender.postMessage({type:'mail-received',id},source)
        });
      }
      window.addEventListener('message',receive);
      document.body.append(frame);
    });
  }

  // Artwork lives outside the small desk snapshot. Redelivery of a claim reuses its record.
  function openArchive(){
    return new Promise((resolve,reject)=>{
      const request=indexedDB.open('rm.hall.mail',1);
      request.onupgradeneeded=()=>request.result.createObjectStore('letters',{keyPath:'id'});
      request.onerror=()=>reject(request.error);
      request.onsuccess=()=>resolve(request.result);
    });
  }
  function records(db,letter){
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('letters',letter?'readwrite':'readonly');
      const store=tx.objectStore('letters');
      const request=letter?store.add(letter):store.getAll();
      tx.oncomplete=()=>resolve(request.result);
      tx.onabort=()=>reject(tx.error);
    });
  }
  function encode(bitmap){
    const canvas=document.createElement('canvas');
    canvas.width=bitmap.width;
    canvas.height=bitmap.height;
    canvas.getContext('2d').drawImage(bitmap,0,0);
    return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Empty print')),'image/webp',.96));
  }
  async function register(record,bitmap){
    try{
      const item=Hall.incomingPostcard(bitmap,record);
      await Hall.prepare([item]);
      return item;
    }catch(error){
      Hall.entities.delete(record.id);
      throw error;
    }finally{bitmap.close();}
  }
  Hall.openMail=async()=>{
    const incoming=arrival();
    let db,warning;
    try{
      db=await openArchive();
      const letters=await records(db);
      for(const record of letters.sort((a,b)=>a.sentAt-b.sentAt)){
        try{await register(record,await createImageBitmap(record.print));}
        catch{warning='有一张明信片暂时无法读取';}
      }
      const fresh=await incoming;
      if(!fresh)return {warning};
      const {id,bitmap,sentAt,text,confirm}=fresh;
      if(Hall.entities.has(id)){
        bitmap.close();
        return {confirm,warning};
      }
      const letter={id,sentAt,text,print:await encode(bitmap)};
      await records(db,letter);
      const item=await register(letter,bitmap);
      return {item,confirm,warning};
    }catch{
      // Leave the claim with Museum when persistence is unavailable.
      if(await incoming)return {warning:'无法保存来件，明信片仍在 Museum 邮筒里'};
      return {warning:'暂时无法读取收藏的明信片'};
    }finally{db?.close();}
  };
})();
