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
  function artwork(id,layer){
    const cover=id.startsWith('passport.');
    const card=Hall.postcardPapers.find(p=>p.letter===id);
    if(!card&&!cover)return;
    const {width,height}=cover?{width:305,height:405}:card.back;
    const canvas=document.createElement('canvas');
    canvas.width=width*3;canvas.height=height*3;
    canvas.style.cssText='width:'+width+'px;height:'+height+'px';
    canvas.setAttribute('aria-label',cover?'护照封面':'明信片画面');
    const c=canvas.getContext('2d');c.scale(3,3);
    if(cover){c.roundRect(0,0,width,height,14);c.clip();}
    else c.clip(card.back.path);
    if(layer==='type'){c.fillStyle='white';c.fillRect(0,0,width,height);}
    else if(layer==='blank')Hall.stock.paint(c,cover?'card':card.back.stock,width,height);
    else Hall.loadArt(cover?{cover:'entities/passport/cover.webp'}:card.back.assets).then(art=>{
      if(cover)Hall.passportCover(c,art.cover);
      else card.front(c,art);
    }).catch(()=>{canvas.replaceWith('画面未载入');});
    return canvas;
  }
  window.PressEditions={reference,remember,artwork,short};
})();
