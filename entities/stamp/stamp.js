(() => {
  'use strict';
  const H=window.Hall;
  const brass=new Image();
  brass.src=new URL('brass-tray.webp',document.currentScript.src);
  const tray=H.shapes.piece('tray','黄铜印章托碗',130,130,H.shapes.circle(65,65,65),
    c=>c.drawImage(brass,113,105,1003,1033,0,0,130,130),{
      material:'brass',ready:brass.decode(),setName:'印章套装',properties:{
        movable:true,storable:true,stampable:{restOnly:true},
        wetInk:{recessArea:Math.PI*65**2}
      }
    });
  H.createStamp({
    id:'stamp',name:'雨云印章',body:H.roundWood,design:H.rainCloud,tray,
    legacy:(data,record)=>({
      ...(Number.isFinite(data?.ink)?{ink:data.ink}:{}),
      lying:!!(record.dx || record.dy)
    })
  });
})();
