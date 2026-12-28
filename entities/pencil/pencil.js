(() => {
  'use strict';
  const H=window.Hall;
  const {cut}=H.shapes;
  const item=cut('pencil','铅笔 · 自由涂写',1135,171,120,375,
    'M1254 172 L1248 234 L1162 538 Q1152 551 1136 534 L1222 230Z',{
      properties:H.portable,
      interact(p,ctx){return {tap:()=>ctx.activate(pencil)};}
    });
  const pencil={
    owner:item,name:'铅笔',usage:'在纸上写画',
    cursor(c){
      c.fillStyle='#422613';c.strokeStyle='white';c.lineWidth=1;
      c.beginPath();c.arc(0,0,3,0,Math.PI*2);c.fill();c.stroke();
    },
    accepts:hit=>!!hit?.surface.write,
    apply({surface,point,scale}){
      const write=surface.write(scale*2.5);
      write(point);
      return write;
    }
  };
  const eraser={
    owner:item,name:'橡皮',usage:'擦除整条铅笔线',
    cursor(c){
      c.fillStyle='#fff4de';c.strokeStyle='#594030';c.lineWidth=1.8;
      c.beginPath();c.arc(0,0,10,0,Math.PI*2);c.fill();c.stroke();
    },
    accepts:hit=>!!hit?.surface.erase,
    apply({surface,point}){
      surface.erase(point);
      return surface.erase;
    }
  };
  item.tools=[pencil,eraser];
})();
