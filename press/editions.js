// The published edition is the desk's own imprint. A correction instead
// points to the proof that was on the table when the reader marked it.
(() => {
  'use strict';
  const local=document.documentElement.hasAttribute('data-press-preview');
  const published=Object.entries(Hall.printPages||{}).map(([id,p])=>({...p,id,responsive:p.html!==undefined}));
  const short=id=>id.slice(0,7);
  function key(note){return note.revision+'/'+note.id;}
  // Static sites have no private server. Keep only inert ink, never restore HTML
  // or CSS from browser storage. Paper and ink are combined again on display.
  function snapshot(note,record){
    return new Promise((resolve,reject)=>{
      const request=indexedDB.open('hall.proof.inks',1);
      request.onupgradeneeded=()=>request.result.createObjectStore('inks');
      request.onerror=()=>reject(request.error);
      request.onsuccess=()=>{
        const db=request.result;
        const tx=db.transaction('inks',record?'readwrite':'readonly');
        const store=tx.objectStore('inks');
        const result=record?store.put(record,key(note)):store.get(key(note));
        tx.oncomplete=()=>resolve(result.result);
        tx.onabort=()=>reject(tx.error);
        db.close();
      };
    });
  }
  async function remember(note,proof){
    if(local||!proof)return;
    const canvas=await PressPrinter.raster(proof);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve));
    if(!blob)throw Error('无法生成校样');
    const {width,data,description,links}=proof.imprint;
    await snapshot(note,{width,height:proof.previewHeight,data,description,links,blob});
  }
  async function reference(book,id,note){
    let pages=published,file;
    const release=published.find(p=>p.id===id);
    let label='已印版 · '+(release?.file?.split('.').at(-2)?.slice(0,7)||'折页');
    if(note){
      label='批注时 · '+short(note.revision);
      if(note.revision===book.revision)pages=book.pages;
      else if(local){
        const response=await fetch('/__press/notes?baseline='+encodeURIComponent(note.revision),{cache:'no-store'});
        if(!response.ok)throw Error('无法读取批注时的旧样');
        pages=await response.json();
      }else{
        const stored=await snapshot(note);
        if(!stored)throw Error('未留存这条批注的旧样');
        const {width,height,data,description,links,blob}=stored;
        file=URL.createObjectURL(blob);
        pages=[{id,width,height,data,description,links,file}];
      }
    }
    try{
      if(!pages?.some(p=>p.id===id))throw Error(note?'未留存这条批注的旧样':'此版尚未付印');
      const sample=await PressSample(pages,id);
      return {sample,label};
    }finally{if(file)URL.revokeObjectURL(file);}
  }
  function artwork(id){
    if(id.startsWith('passport.')){
      const cover=new Image(305,405);
      cover.src='entities/passport/cover.webp';
      cover.alt='护照封面';
      return cover;
    }
    const card=Hall.postcardPapers.find(p=>p.letter===id);
    if(!card)return;
    const canvas=document.createElement('canvas');
    canvas.width=523;canvas.height=703;
    canvas.style.cssText='width:266px;height:343px';
    canvas.setAttribute('aria-label','明信片画面');
    Hall.loadArt(card.back.assets).then(art=>{
      canvas.getContext('2d').drawImage(art.cards,card.x,120,523,703,0,0,523,703);
    }).catch(()=>{canvas.replaceWith('画面未载入');});
    return canvas;
  }
  window.PressEditions={reference,remember,artwork,short};
})();
