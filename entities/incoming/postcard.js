// The two faces are made from the visitor's print. No static placeholder in the collection.
(() => {
  'use strict';
  const H=window.Hall;
  H.incomingPostcard=(print,text)=>{
    const w=574,h=300;
    const path=new Path2D();
    path.roundRect(0,0,w,h,4);
    function letter(c){
      c.drawImage(print,0,0,w,h);
    }
    function landscape(c){
      H.stock.paint(c,'card',w,h);
      c.drawImage(print,29,403,946,457,16,17,w-32,h-34);
    }
    return H.shapes.piece('museum-mail','来自 Museum 的明信片',w,h,path,letter,{
      transient:true,group:'postcards',artScale:3,detail:2,
      properties:{...H.sheet,reversible:{paint:landscape,description:'湖心岛',
        front:{description:'来自 Museum 的明信片 · '+text}}},
      state:{reverse:false}
    });
  };
})();
