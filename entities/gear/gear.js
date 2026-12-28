(() => {
  'use strict';
  const H=window.Hall;
  const {piece,circle}=H.shapes;
  const gearPath = new Path2D();
  for(let i=0;i<16;i++) {
    for(const [offset,r] of [[-.5,48],[-.23,48],[-.18,57],[.19,57],[.23,48]]) {
      const angle = (i+offset)*Math.PI/8;
      gearPath.lineTo(59+r*Math.cos(angle),59+r*Math.sin(angle));
    }
  }
  gearPath.closePath();
  for(let i=0;i<8;i++) {
    const a=i*Math.PI/4;
    gearPath.moveTo(59+17*Math.cos(a+.22),59+17*Math.sin(a+.22));
    gearPath.arc(59,59,37,a+.09,a+.69);
    gearPath.arc(59,59,17,a+.58,a+.22,true);
    gearPath.closePath();
  }
  gearPath.addPath(circle(59,59,7));
  piece('gear','铜齿轮 · 转动',118,118,gearPath,(c,a)=>c.drawImage(a.original,-978,-799),{
    hit:circle(59,59,57),properties:H.portable,
    interact(p,ctx){return {tap:()=>ctx.rotate(Math.PI*.54)};}
  });
})();
