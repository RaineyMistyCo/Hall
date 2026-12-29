// Static letterpress, drawn once. Marks, contact coordinates and the fold are
// independent of this layout. The only link is the printed Profile line.
(() => {
  'use strict';
  const identity=Hall.passportContent;
  const portrait=new Image();
  portrait.src=new URL('traveler.webp',document.currentScript.src);
  const go=[139,270,155,55];
  const ink='#173937',green='#375e58',umber='#80542f',red='#963b2a';
  const serif='Georgia,"Songti SC",SimSun,serif';
  const mono='"Courier New",monospace';
  function type(c,text,x,y,font,color=ink,tracking=0,max=280){
    c.font=font;
    c.letterSpacing=tracking+'px';
    c.fillStyle=color;
    c.fillText(text,x,y,max);
  }
  function rule(c,x,y,w,color=green,thickness=.8){
    c.fillStyle=color;c.fillRect(x,y,w,thickness);
  }
  function rosette(c,x,y,r,color){
    c.save();c.translate(x,y);
    c.strokeStyle=color;c.lineWidth=.53;
    c.beginPath();
    for(let i=0;i<32;i++){
      c.moveTo(r,0);c.ellipse(0,0,r,r*.38,0,0,Math.PI*2);
      c.rotate(Math.PI/32);
    }
    c.stroke();c.restore();
  }
  function paper(c,a,lining,w,h){
    c.drawImage(a.stationery,176,112,558,703,0,0,w,h);
    const wash=c.createLinearGradient(0,0,w,h);
    wash.addColorStop(0,'#7bafa645');wash.addColorStop(.48,'#fffde91a');
    wash.addColorStop(1,'#b1784838');
    c.fillStyle=wash;c.fillRect(0,0,w,h);
    c.strokeStyle=ink;c.lineWidth=6;
    c.beginPath();c.roundRect(lining?0:-20,0,w+20,h,13);c.stroke();
    c.save();c.beginPath();c.roundRect(9,9,w-18,h-18,7);c.clip();
    c.strokeStyle='#217b792e';c.lineWidth=.48;
    c.beginPath();
    for(let i=-4;i<126;i++){
      for(let x=0;x<=w+2;x+=3){
        const y=i*3.5+Math.sin(x*.038+i*.27)*6+Math.cos(x*.09-i*.17)*2;
        if(!x)c.moveTo(x,y);else c.lineTo(x,y);
      }
    }
    c.stroke();
    rosette(c,lining?153:201,lining?212:180,109,'#446d691f');
    c.restore();
    for(const [inset,color,weight] of [[9,green,1.15],[12,'#ab7549',.65]]){
      c.strokeStyle=color;c.lineWidth=weight;
      c.beginPath();c.roundRect(inset,inset,w-2*inset,h-2*inset,7);c.stroke();
    }
    c.save();c.setLineDash([3,6]);c.strokeStyle='#69391399';c.lineWidth=1.4;
    const spine=lining?w-3:3;
    c.beginPath();c.moveTo(spine,3);c.lineTo(spine,h-3);c.stroke();c.restore();
  }
  function visas(c,a){
    c.textAlign='center';
    type(c,'签 注    VISAS',152,44,'bold 17px '+serif,green,2);
    type(c,'01',269,43,'italic 16px '+serif,umber);
    rule(c,25,55,255);
    c.save();c.globalCompositeOperation='multiply';c.globalAlpha=.48;
    c.drawImage(a.original,626,404,340,67,22,321,261,54);
    c.restore();
    c.save();c.translate(107,118);c.rotate(-.17);
    c.globalCompositeOperation='multiply';c.globalAlpha=.88;
    c.strokeStyle=red;
    for(const [x,y,weight] of [[76,44,2],[72,40,.85]]){
      c.lineWidth=weight;c.beginPath();c.ellipse(0,0,x,y,0,0,Math.PI*2);c.stroke();
    }
    type(c,'H A L L',0,-17,'bold 13px '+serif,red,1);
    const date=new Intl.DateTimeFormat('en-GB',{day:'2-digit',month:'short',year:'numeric'}).format(new Date());
    rule(c,-64,-12,128,red,1.1);rule(c,-64,13,128,red,1.1);
    type(c,date.toUpperCase(),0,7,'bold 17px '+mono,red,.4);
    type(c,'✦  ARRIVAL  ✦',0,28,'bold 10px '+serif,red,1);
    c.restore();
    type(c,'RAINEYMISTY  &  CO.',152,386,'bold 9px '+serif,green,2);
  }
  function record(c,a){
    type(c,'护 照',22,43,'bold 17px '+serif,green);
    type(c,'PASSPORT',73,43,'bold 19px '+serif,ink,1.8,126);
    type(c,identity.number,213,43,'bold 13px '+mono,red,.4,69);
    rule(c,21,55,263);rule(c,21,58,263,umber,.6);
    type(c,'P',23,78,'bold 14px '+mono);
    type(c,'·   RAINEYMISTY & CO.',40,78,'bold 12px '+serif,green,1.8);
    const x=23,y=92;
    c.fillStyle='#fff5dd';c.fillRect(x-2,y-2,121,160);
    c.strokeStyle='#776043';c.lineWidth=.8;c.strokeRect(x-2,y-2,121,160);
    if(portrait.naturalWidth)c.drawImage(portrait,x,y,117,156);
    else c.drawImage(a.original,698,310,196,160,x,y+30,117,96);
    const field=(label,value,top)=>{
      type(c,label,152,top,'11px '+serif,green,.15,132);
      type(c,value,151,top+24,'bold 20px '+serif,ink,.7,132);
    };
    field('姓 / Surname',identity.surname,103);
    field('名 / Given names',identity.given,157);
    field('创作名 / Alias',identity.alias,211);
    c.save();c.translate(123,240);c.rotate(.23);
    c.globalAlpha=.85;c.strokeStyle='#ad402b';c.scale(.44,.44);Hall.rainCloud.draw(c);c.restore();
    type(c,'持照人签名 / Signature',22,277,'10px '+serif,green,0,113);
    c.save();c.translate(22,309);c.rotate(-.08);
    type(c,identity.alias,0,0,'italic 19px "Segoe Script","Snell Roundhand",Georgia,serif','#203859',0,106);
    c.restore();
    rule(c,21,314,112,'#765738',.7);
    type(c,identity.profile.title,153,279,'12px '+serif,red,1.2);
    type(c,identity.profile.text,151,305,'bold italic 23px '+serif,red,.4);
    rule(c,151,313,112,red,1);
    rule(c,15,330,275,green,1);
    rule(c,15,332,275,'#fff1cfad',58);
    type(c,identity.lines[0],21,354,'bold 16px '+mono,ink,1.35,263);
    type(c,identity.lines[1],21,378,'bold 16px '+mono,ink,1.35,263);
  }
  function printPage(c,a,lining,w,h){
    paper(c,a,lining,w,h);
    if(lining)visas(c,a);else record(c,a);
  }
  Hall.passportPrint={ready:portrait.decode().catch(()=>{}),go,printPage};
})();
