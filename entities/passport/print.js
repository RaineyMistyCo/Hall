// This stock retains the security printing, portrait and arrival stamp.
// Typeset material is supplied separately in the original page coordinates.
(() => {
  'use strict';
  const portrait=new Image();
  portrait.src=new URL('traveler.webp',document.currentScript.src);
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
  function paper(c,lining,w,h){
    // Blue security paper, before borders, personal details, stamps or type.
    const wash=c.createLinearGradient(0,0,w,h);
    wash.addColorStop(0,'#a0d6ffd6');wash.addColorStop(.48,'#d1efffc7');
    wash.addColorStop(1,'#acd8ffd1');
    c.fillStyle=wash;c.fillRect(0,0,w,h);
    c.save();c.beginPath();c.roundRect(9,9,w-18,h-18,7);c.clip();
    c.strokeStyle='#2876a343';c.lineWidth=.48;
    c.beginPath();
    for(let i=-4;i<126;i++){
      for(let x=0;x<=w+2;x+=3){
        const y=i*3.5+Math.sin(x*.038+i*.27)*6+Math.cos(x*.09-i*.17)*2;
        if(!x)c.moveTo(x,y);else c.lineTo(x,y);
      }
    }
    c.stroke();
    rosette(c,lining?153:201,lining?212:180,109,'#245e932e');
    c.restore();
  }
  function border(c,lining,w,h){
    c.strokeStyle=ink;c.lineWidth=6;
    c.beginPath();c.roundRect(lining?0:-20,0,w+20,h,13);c.stroke();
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
    rule(c,25,55,255);
    c.save();c.globalAlpha=.48;
    Hall.stock.ink(c,'contrast(140%) brightness(118%)',a.original,626,404,340,67,22,321,261,54);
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
  }
  function record(c,a){
    rule(c,21,55,263);rule(c,21,58,263,umber,.6);
    rule(c,22,314,112,'#765738');
    const x=23,y=92;
    c.fillStyle='#fff5dd';c.fillRect(x-2,y-2,121,160);
    c.strokeStyle='#776043';c.lineWidth=.8;c.strokeRect(x-2,y-2,121,160);
    if(portrait.naturalWidth)c.drawImage(portrait,x,y,117,156);
    else c.drawImage(a.original,698,310,196,160,x,y+30,117,96);
    c.save();c.translate(123,240);c.rotate(.23);
    c.globalAlpha=.85;c.strokeStyle='#ad402b';c.scale(.44,.44);Hall.rainCloud.draw(c);c.restore();
    rule(c,15,330,275,green,1);
    rule(c,15,332,275,'#e9f8ffad',58);
  }
  Hall.passportPrint={ready:Hall.decodeArt(portrait).catch(()=>{}),paper,border,visas,record};
})();
