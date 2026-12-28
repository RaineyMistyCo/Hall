// One fold, two printed faces. Both inner panels use their original 305×405
// coordinates so entries made in the former reading view remain in place.
(() => {
  'use strict';
  const H=window.Hall,w=305,h=405;
  const {ready,go,printPage}=H.passportPrint;
  const shape=left=>{
    const p=new Path2D();
    p.roundRect(0,0,w,h,left?[13,0,0,13]:[0,13,13,0]);
    return p;
  };
  const left=shape(true),right=shape(false);
  function sheet(){
    const canvas=document.createElement('canvas');
    canvas.width=w*2;canvas.height=h*2;
    const c=canvas.getContext('2d');c.scale(2,2);
    return c;
  }
  function print(a,lining){
    const c=sheet();
    c.clip(lining?left:right);
    printPage(c,a,lining,w,h);
    const g=c.createLinearGradient(lining?w:0,0,lining?0:w,0);
    g.addColorStop(0,'#31170888');g.addColorStop(.018,'#75391539');
    g.addColorStop(.12,'#75431500');
    c.fillStyle=g;c.fillRect(0,0,w,h);
    return c.canvas;
  }
  function inked(base,page,path){
    if(!page.marks.length)return base;
    const c=sheet();c.drawImage(base,0,0,w,h);H.drawMarks(c,page,path);
    return c.canvas;
  }
  function faces(art,cover,path,m,lining,identity){
    const front=sheet();
    front.transform(m.a,m.b,m.c,m.d,m.e,m.f);
    front.drawImage(cover.bitmap,0,0,cover.bitmap.width/2,cover.bitmap.height/2);
    H.drawMarks(front,cover,path);
    return {
      cover:front.canvas,
      left:inked(art.left,lining,left),
      right:inked(art.right,identity,right)
    };
  }
  // Project a single thin sheet. Its free edge lifts while the sewn edge
  // stays put. The face and its desk shadow use the very same transform.
  function fold(t){
    const span=1-2*t,rise=Math.sin(Math.PI*t),lift=rise*8;
    const matrix=span>=0?new DOMMatrix([span,-lift/w,0,1,0,0]):
      new DOMMatrix([-span,lift/w,0,1,span*w,-lift]);
    return {span,rise,matrix};
  }
  function draw(c,faces,{span,rise,matrix:m}){
    c.drawImage(faces.right,0,0,w,h);
    if(rise>.001){
      const shade=c.createLinearGradient(0,0,Math.max(2,span*w+48*rise),0);
      shade.addColorStop(0,'#30120277');shade.addColorStop(1,'#30120200');
      c.save();c.clip(right);
      c.globalAlpha=rise;c.fillStyle=shade;c.fillRect(0,0,w,h);c.restore();
    }
    if(Math.abs(span)*w<.4)return;
    c.save();
    c.transform(m.a,m.b,m.c,m.d,m.e,m.f);
    c.drawImage(span>0?faces.cover:faces.left,0,0,w,h);
    c.fillStyle='rgba(54,27,7,'+(.18*rise)+')';
    c.fill(span>0?right:left);
    c.restore();
  }
  H.passportPaper={w,h,left,right,go,ready,print,faces,fold,draw};
})();
