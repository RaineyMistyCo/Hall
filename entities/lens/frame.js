// The artwork contains only wood grain, brass patina and engraved lines.
// Coordinates along the handle run from the centre of the glass to the butt.
(() => {
  'use strict';
  const material=new Image();
  material.src=new URL('materials.webp',document.currentScript.src);
  const x=222,y=102,r=87,degrees=38,axis=degrees*Math.PI/180;
  const outline=new Path2D();
  const seam=Math.atan2(99,20);
  outline.arc(0,0,101,Math.PI-seam,2*Math.PI+seam);
  const collars=[
    [99,109,20],[109,127,16],[127,142,24],[142,147,21],[147,154,23]
  ];
  const grip=new Path2D('M-20 153 Q-18 189 -21 261 L-22 319 Q-22 342 0 342 Q22 342 22 319 L21 261 Q18 189 20 153 Z');
  for(const [a,b,half] of collars){
    outline.lineTo(half-2,a);
    outline.bezierCurveTo(half+1,a,half+1,b,half-2,b);
  }
  outline.lineTo(20,154);outline.quadraticCurveTo(18,189,21,261);
  outline.lineTo(22,319);outline.bezierCurveTo(22,350,-22,350,-22,319);
  outline.lineTo(-21,261);outline.quadraticCurveTo(-18,189,-20,154);
  for(const [a,b,half] of [...collars].reverse()){
    outline.lineTo(2-half,b);
    outline.bezierCurveTo(-half-1,b,-half-1,a,2-half,a);
  }
  outline.closePath();
  const path=new Path2D();
  path.addPath(outline,new DOMMatrix().translate(x,y).rotate(degrees));
  path.addPath(Hall.shapes.circle(x,y,r));
  function ring(c,radius,width,color){
    c.strokeStyle=color;c.lineWidth=width;
    c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.stroke();
  }
  function groove(c,d,half,bow,weight,color){
    c.beginPath();c.moveTo(-half,d);
    c.quadraticCurveTo(0,d-bow,half,d);
    c.strokeStyle=color;c.lineWidth=weight;c.stroke();
  }
  // Two small, permanent washes. The grain turns with the handle, while
  // the broken glints slide across that grain with the incident light.
  function brushwork(){
    let seed=1703;
    const rand=()=>{
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      return seed/4294967296;
    };
    function strip(){
      const c=document.createElement('canvas').getContext('2d');
      c.canvas.width=104;c.canvas.height=492;
      c.setTransform(2,0,0,2,52,-194);
      c.lineCap='round';
      return c;
    }
    const grain=strip(),shine=strip();
    // Neighbouring fibres flow around the same two small whorls.
    function fibre(u,v){
      const wave=.54*Math.sin(v*.072+u*.18)+.36*Math.sin(v*.146-u*.12);
      const knot=(x,y)=>(u-x)*.93*Math.exp(-((u-x)**2/35+(v-y)**2/198));
      return u+wave+knot(6,189)+knot(-3,270);
    }
    function stroke(c,u,start,len,width,color){
      c.beginPath();
      for(let i=0;i<=len;i+=1.5){
        const v=start+i;
        const a=fibre(u,v)+.57*(rand()-.5);
        if(!i)c.moveTo(a,v);else c.lineTo(a,v);
      }
      c.lineWidth=width;c.strokeStyle=color;c.stroke();
    }
    grain.save();grain.clip(grip);
    for(let i=0;i<90;i++){
      const u=rand()*46-23;
      const tone=i%3?'#160a0798':'#e7a27157';
      for(let v=131+40*rand();v<344;){
        const len=6+rand()*47;
        stroke(grain,u,v,len,.35+1.35*rand(),tone);
        if(i%4===0)stroke(grain,u+1,v+2,len*.72,.72,'#efb28285');
        v+=len+rand()*19;
      }
    }
    grain.restore();
    for(let i=0;i<63;i++){
      const u=(rand()+rand()-1)*7;
      stroke(shine,u,155+rand()*147,3+rand()*31,.45+rand()*1.42,
        Math.abs(u)<2?'#fff5e1d8':'#ffdfc28b');
    }
    for(const [a,b,half] of collars){
      for(let i=0;i<20;i++){
        const u=(rand()-.5)*half*2,v=a+rand()*(b-a);
        stroke(grain,u,v,2+rand()*5,.4+rand(),i%3?'#421d0877':'#ffe09980');
        stroke(shine,(rand()-.5)*9,v-2,2+rand()*4,1.35,'#fff5c068');
      }
    }
    // Speckles of pigment break up the long ink strokes at display size.
    for(let i=0;i<2150;i++){
      const v=98+244*rand();
      grain.fillStyle=i%3?'#260e0c58':'#ffe0b35c';
      grain.fillRect(46*rand()-23,v,.45+rand(),.6+rand()*(v<154?1.4:2.6));
    }
    const scuffs=new Path2D();
    for(let i=0;i<460;i++){
      const d=88+rand()*12,a=rand()*Math.PI*2;
      scuffs.moveTo(d*Math.cos(a),d*Math.sin(a));
      scuffs.arc(0,0,d,a,a+.01+rand()**3*.16);
    }
    return {grain:grain.canvas,shine:shine.canvas,scuffs};
  }
  const washes=brushwork();
  function paint(c){
    c.save();c.translate(x,y);
    c.fillStyle='#cc903a';c.fillRect(-102,-102,204,204);
    if(material.naturalWidth)c.drawImage(material,454,4,436,436,-102,-102,204,204);
    c.rotate(axis);
    c.fillRect(-26,101,52,62);
    if(material.naturalWidth)c.drawImage(material,502,302,164,229,-26,101,52,62);
    c.save();c.clip(grip);
    c.fillStyle='#814022';c.fillRect(-23,153,46,191);
    if(material.naturalWidth)c.drawImage(material,106,190,82,416,-23,153,46,191);
    c.fillStyle='#75514576';c.fillRect(-23,153,46,191);
    c.restore();
    c.save();
    c.globalAlpha=.53;c.drawImage(washes.grain,-26,97,52,246);
    c.restore();
    c.strokeStyle='#351703';c.lineWidth=2.7;c.stroke(outline);
    for(const [top,,half] of collars)groove(c,top,half,3,1.6,'#482107');
    groove(c,154,21,3,2,'#391b0b');
    for(const d of [309,313,321])groove(c,d,23,4,1.5,'#371208d4');
    ring(c,100,1.4,'#462405');ring(c,96.5,.75,'#774214');
    ring(c,90.5,1,'#603111');ring(c,87.5,2,'#391f09');
    c.strokeStyle='#3a130460';c.lineWidth=.83;c.stroke(washes.scuffs);
    c.rotate(.067);c.strokeStyle='#ffe9a966';c.lineWidth=.56;c.stroke(washes.scuffs);
    c.restore();
  }
  function gradient(g,stops){
    for(const [t,color] of stops)g.addColorStop(t,color);
    return g;
  }
  function glass(c){
    c.save();c.beginPath();c.arc(0,0,r,0,2*Math.PI);c.clip();
    // Leave the reading area clear. Only the thick edge tints the paper.
    c.fillStyle=gradient(c.createRadialGradient(6,9,20,0,0,r),[
      [0,'#87c4c400'],[.61,'#87c4c400'],[.83,'#4881850d'],[.96,'#26485047'],[1,'#10262794']
    ]);
    c.fillRect(-r,-r,2*r,2*r);
    c.fillStyle=gradient(c.createLinearGradient(-42,-69,-15,-28),[
      [0,'#fffdf596'],[1,'#fffdf50a']
    ]);
    c.fill(new Path2D('M-45 -61 Q-30 -72 -11 -74 L-8 -63 Q-24 -60 -38 -50 Z M-58 -49 Q-55 -54 -50 -57 L-44 -46 L-52 -40 Z'));
    c.lineWidth=1.1;c.strokeStyle='#fff4dc89';
    c.beginPath();c.arc(0,0,84,.56,1.48);c.stroke();
    c.restore();
  }
  function rim(c){
    const brass=gradient(c.createLinearGradient(-53,-85,53,85),[
      [0,'#fff9dbe8'],[.105,'#ffe7a56b'],[.34,'#5d280b36'],[.62,'#431d0e80'],
      [.83,'#b4722244'],[1,'#491f0bb0']
    ]);
    const bevel=gradient(c.createLinearGradient(-48,-78,48,78),[
      [0,'#2b1203de'],[.52,'#71340785'],[.81,'#ffcf737a'],[1,'#fff8daef']
    ]);
    ring(c,95.8,7.8,brass);ring(c,89.3,3.2,bevel);
    ring(c,97.5,2.3,brass);ring(c,92,2.2,'#461a06a6');
    c.strokeStyle='#fff9d9f5';c.lineWidth=1.5;
    c.beginPath();c.arc(0,0,98.2,3.78,4.41);c.stroke();
    c.beginPath();c.arc(0,0,89.5,.84,1.42);c.stroke();
  }
  function handle(c,angle){
    const along=(5*Math.sin(angle)-8*Math.cos(angle))/Math.hypot(5,8);
    const across=-(5*Math.cos(angle)+8*Math.sin(angle))/Math.hypot(5,8);
    const peak=.5+.18*across;
    c.save();c.clip(outline);
    // Fade between the two shaded flanks as the light passes the axis.
    const shade=(side,metal)=>{
      const opacity=.09+(metal ? .6 : .31)*Math.max(0,side*across);
      return 'rgba(41,13,5,'+opacity+')';
    };
    const cylinder=(width,metal)=>gradient(c.createLinearGradient(-width,0,width,0),[
      [0,'#220b03e6'],[.07,'#58290893'],[(peak-.09)/2,shade(-1,metal)],
      [peak-.16,metal?'#e68b1e64':'#fff1b800'],
      [peak-.08,metal?'#ffdb7294':'#ffd9aa41'],[peak,metal?'#fffbe6cd':'#ffdfbf65'],
      [peak+.08,metal?'#ffcd5591':'#ffe1ba49'],[peak+.17,metal?'#89360055':'#3b140e16'],
      [(peak+1.1)/2,shade(1,metal)],
      [.93,'#280901bb'],[1,'#190901ed']
    ]);
    c.fillStyle=cylinder(22,false);c.fillRect(-23,154,46,190);
    c.save();c.clip(grip);c.globalAlpha*=.82;
    c.drawImage(washes.shine,44*(peak-.5)-26,97,52,246);
    c.restore();
    c.fillStyle=gradient(c.createLinearGradient(0,154,0,343),[
      [0,'#240b06d4'],[.06,'#481d1100'],[.82,'#30110800'],[.94,'#32180850'],[1,'#1b0804b9']
    ]);
    c.fillRect(-23,154,46,190);
    for(const [a,b,half] of collars){
      c.fillStyle=cylinder(half,true);c.fillRect(-half-1,a,2*half+2,b-a);
      c.drawImage(washes.shine,0,(a-97)*2,104,2*(b-a),2*half*(peak-.5)-26,a,52,b-a);
      const cross=gradient(c.createLinearGradient(0,a,0,b),[
        [0,'#250c02be'],[.45+along*.29,'#ffe9ac28'],[1,'#2e1004d9']
      ]);
      c.fillStyle=cross;c.fillRect(-half-1,a,2*half+2,b-a);
      groove(c,a+2,half-1,4,1.25,'rgba(255,220,133,'+(.45-.44*along)+')');
      groove(c,b-1,half-1,4,1.25,'rgba(255,220,133,'+(.45+.44*along)+')');
      groove(c,b,half,4,1.95,'#311103ea');
    }
    for(const d of [309,313,321])groove(c,d+along*1.6,21,4,.9,'#ffc497a0');
    c.globalAlpha*=.32;
    c.drawImage(washes.grain,-26,97,52,246);
    c.restore();
  }
  function light(c,angle){
    c.save();c.translate(x,y);
    // Undo the desk pose for the window reflection and concentric bevels.
    c.rotate(-angle);glass(c);rim(c);
    c.rotate(angle+axis);handle(c,angle+axis);
    c.restore();
  }
  Hall.lensFrame={x,y,r,path,paint,light,ready:Hall.decodeArt(material).catch(()=>{})};
})();
