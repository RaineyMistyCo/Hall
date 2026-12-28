(() => {
  'use strict';
  const H=window.Hall;
  const {piece,circle}=H.shapes;
  for(const [id,label] of [['copper','铜币 Ⅰ'],['penny','铜币 Ⅱ']]){
    piece(id,label+' · 轻弹',84,84,circle(42,42,41.5),(c,a)=>c.drawImage(a.original,-745,-733),{
      properties:H.portable,group:'coins',
      interact(p,ctx){return {tap:()=>ctx.rotate(Math.PI)};}
    });
  }
})();
