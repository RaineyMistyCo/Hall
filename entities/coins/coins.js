(() => {
  'use strict';
  const H=window.Hall;
  const {piece,circle}=H.shapes,{diameter,metal}=H.coin;
  const center=diameter/2;
  const portraits=new Image(),emblems=new Image();
  portraits.src=new URL('portraits.webp',document.currentScript.src);
  emblems.src=new URL('emblems.webp',document.currentScript.src);
  const ready=Promise.all([portraits.decode(),emblems.decode()]);

  // Match the outer diameters on the two sheets. The bevel covers their
  // slightly uneven margins without cutting into the lettering.
  function engraving(sheet,x,rx,ry){
    const rim=circle(center,center,center-2);
    return c=>{
      c.save();c.clip(rim);
      c.drawImage(sheet,x-rx,433-ry,2*rx,2*ry,2,2,diameter-4,diameter-4);
      c.restore();
    };
  }
  // Keep the original desk IDs so stored coins, poses and undo still work.
  for(const spec of [
    {id:'copper',name:'日神金币',title:'Dea Solis',motto:'Tibi ardeo',x:434,
      tones:['#391804','#9d5115','#e9a748','#fff0b4']},
    {id:'penny',name:'月神银币',title:'Dea Lunae',motto:'Tibi luceo',x:1322,
      tones:['#241d23','#766860','#c7bdb3','#fffdf5']}
  ]){
    const {id,name,title,motto,x,tones}=spec;
    const front=engraving(portraits,x,409,424);
    const back=engraving(emblems,x,411,417);
    const {drawRelief,flip}=metal(tones);
    const coin=piece(id,name+' · '+title,diameter,diameter,circle(center,center,center-1),front,{
      ready,group:'coins',artScale:5,detail:2,state:{reverse:false},drawRelief,
      properties:{...H.portable,reversible:{paint:back,links:[],description:name+' · '+motto}}
    });
    coin.flip=flip;
  }
})();
