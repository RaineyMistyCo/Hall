// A one-use claim, redeemed only from an explicit Museum link.
(() => {
  'use strict';
  const source='https://museum.raineymisty.com';
  Hall.arrival=()=>{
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
          create:()=>Hall.incomingPostcard(data.bitmap,data.text),
          confirm:()=>sender.postMessage({type:'mail-received',id},source)
        });
      }
      window.addEventListener('message',receive);
      document.body.append(frame);
    });
  };
})();
