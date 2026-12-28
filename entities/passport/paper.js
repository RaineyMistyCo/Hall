// One fold, two printed faces. Both inner panels use their original 305×405
// coordinates so entries made in the former reading view remain in place.
(() => {
  'use strict';
  const H=window.Hall,w=305,h=405;
  const seal=new Image();
  seal.src=new URL('../../art/mark.svg',document.currentScript.src);
  const go=[26,278,253,84];
  const serif='Georgia,"Songti SC",SimSun,serif';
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
    const c=sheet(),path=lining?left:right;
    c.clip(path);
    c.drawImage(a.stationery,176,112,558,703,0,0,w,h);
    c.lineWidth=5;c.strokeStyle='#15332f';
    c.beginPath();c.roundRect(lining?0:-18,0,w+18,h,13);c.stroke();
    c.strokeStyle='#a27b45';c.lineWidth=1;
    c.beginPath();c.roundRect(13,13,w-26,h-26,9);c.stroke();
    function type(text,x,y,font,color='#183831'){
      c.fillStyle=color;c.font=font+'px '+serif;c.fillText(text,x,y);
    }
    c.textAlign='center';
    if(lining){
      type('RaineyMisty & Co.',w/2,79,'italic 26');
      const vignette=sheet();
      vignette.translate(w/2,167);vignette.scale(1,.48);
      vignette.drawImage(a.original,612,307,360,152,-139,-122,278,244);
      const fade=vignette.createRadialGradient(0,0,79,0,0,126);
      fade.addColorStop(0,'#000');fade.addColorStop(1,'transparent');
      vignette.globalCompositeOperation='destination-in';
      vignette.fillStyle=fade;vignette.fillRect(-150,-130,300,260);
      c.save();c.globalCompositeOperation='multiply';
      c.drawImage(vignette.canvas,0,0,w,h);c.restore();
      c.save();c.translate(w/2,275);c.rotate(-.14);
      const ink='#9a3622';
      c.globalCompositeOperation='multiply';c.globalAlpha=.87;
      c.strokeStyle=ink;c.lineWidth=2;
      c.beginPath();c.roundRect(-101,-33,202,66,7);c.stroke();
      c.lineWidth=.9;c.strokeRect(-96,-28,192,56);
      c.drawImage(seal,-93,-24,48,48);
      type('HALL · ENTRY',22,-4,'bold 14',ink);
      const date=new Intl.DateTimeFormat('en-GB',{day:'2-digit',month:'short',year:'numeric'}).format(new Date());
      type(date.toUpperCase(),22,17,'bold 15',ink);c.restore();
      type('合上护照  →',w/2,356,'17','#735031');
    }else{
      c.textAlign='left';
      type('护照',37,58,'17','#795032');
      type('P A S S P O R T',154,58,'bold 14','#795032');
      c.fillStyle='#8b673c';c.fillRect(37,69,231,1.3);
      type('Profile',35,125,'italic 50');
      type('姓名 · Name',38,163,'16','#80512b');
      type('Tingxu Chen',37,195,'29');
      type('创作名 · Alias',38,231,'16','#80512b');
      type('Rainey Misty',37,263,'29');
      type('翻阅个人档案  ↗',37,321,'bold 23','#902f19');
      c.fillStyle='#902f19';c.fillRect(37,330,177,1.4);
      c.textAlign='center';type('—   01   —',w/2,369,'15','#785637');
    }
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
  // The free edge has no thickness. A little bow travels through the sheet
  // and the shaded area retreats with it, without projecting a page block.
  function draw(c,faces,t){
    c.drawImage(faces.right,0,0,w,h);
    if(t===1){c.drawImage(faces.left,-w,0,w,h);return;}
    const span=(1-2*t)*w,extent=Math.abs(span),rise=Math.sin(Math.PI*t);
    const shade=c.createLinearGradient(0,0,Math.max(2,span+48*rise),0);
    shade.addColorStop(0,'#30120277');shade.addColorStop(1,'#30120200');
    c.save();c.clip(right);
    c.globalAlpha=rise;c.fillStyle=shade;c.fillRect(0,0,w,h);c.restore();
    if(extent<.4)return;
    const face=span>0?faces.cover:faces.left;
    const n=Math.ceil(extent/7);
    c.save();
    for(let i=0;i<n;i++){
      const u=i/n,depth=span>0?u:1-u;
      const bow=rise*9*Math.sin(Math.PI*depth);
      c.drawImage(face,u*w*2,0,w*2/n,h*2,Math.min(0,span)+u*extent,-bow,extent/n+.5,h+bow*.65);
    }
    c.fillStyle='rgba(54,27,7,'+(.18*rise)+')';
    c.fillRect(Math.min(0,span),0,extent,h-4);
    c.restore();
  }
  H.passportPaper={w,h,left,right,go,ready:seal.decode(),print,faces,draw};
})();
