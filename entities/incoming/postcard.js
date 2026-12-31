// The two faces are made from the visitor's print. No static placeholder in the collection.
(() => {
  'use strict';
  const H=window.Hall;
  H.incomingPostcard=(print,{id,text,sentAt})=>{
    const date=new Date(sentAt);
    const day=[date.getFullYear(),date.getMonth()+1,date.getDate()].map(n=>String(n).padStart(2,'0')).join('.');
    const time=date.toTimeString().slice(0,8);
    const w=574,h=300;
    const path=new Path2D();
    path.roundRect(0,0,w,h,4);
    function letter(c){
      c.drawImage(print,0,0,w,h);
    }
    function landscape(c){
      H.stock.paint(c,'card',w,h);
      c.drawImage(print,29,550,946,310,16,52,w-32,184);
      c.textAlign='center';
      c.fillStyle='#65442e';
      c.font='italic 22px Georgia,serif';
      c.fillText('From Museum',w/2,36);
      c.font='16px Georgia,serif';
      c.fillText(day+'   ·   '+time,w/2,272);
    }
    return H.shapes.piece(id,day+' '+time+' · Museum',w,h,path,letter,{
      sentAt,group:'postcards',artScale:2,detail:2,
      properties:{...H.sheet,reversible:{paint:landscape,description:'湖心岛 · Museum · '+day+' '+time,
        front:{description:'来自 Museum 的明信片 · '+text}}},
      state:{reverse:false}
    });
  };
})();
