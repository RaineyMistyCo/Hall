// Artwork coordinates run from the graphite point (top) to the rubber (bottom).
(() => {
  'use strict';
  const texture=new Image();
  texture.src=new URL('pencil.webp',document.currentScript.src);
  const w=28,h=382;
  const path=new Path2D('M14 0 L27 56 V328 Q28 329 28 331 V357 Q28 360 27 360 '+
    'V374 Q27 382 19 382 H9 Q1 382 1 374 V360 Q0 360 0 357 V331 Q0 329 1 328 V56Z');
  const rings=new Path2D();
  for(const y of [328,332.5,335,352,355,360]){
    rings.moveTo(.5,y-.7);rings.quadraticCurveTo(14,y+1.1,27.5,y-.7);
  }
  function paint(c){
    c.save();
    c.translate(w,0);c.rotate(Math.PI/2);
    // The sharpened end and scallops keep their original pen lines. Use the
    // same unlit paint sample on all three facets, including the narrow sides.
    c.drawImage(texture,78,311,271,101,0,1,62,26);
    c.drawImage(texture,350,345,1570,35,61,1,268,26);
    c.drawImage(texture,2033,311,72,101,359,1,23,26);
    c.strokeStyle='#662e06bc';c.lineWidth=.8;
    c.stroke(new Path2D('M60 8.4 Q215 8 330 8.5 M60 20.3 Q160 20.8 330 20.2'));
    // Sample the grain beside the reflection, then draw the brass rings.
    c.drawImage(texture,1959,362,42,35,328,0,32,28);
    c.restore();
    c.strokeStyle='#502604';c.lineWidth=1.2;c.stroke(rings);
    c.lineWidth=1.8;c.strokeStyle='#4b260d';c.stroke(path);
  }
  function light(c,angle){
    // Project the desk's (5,8) shadow direction onto the two local axes.
    const cos=Math.cos(angle),sin=Math.sin(angle),length=Math.hypot(5,8);
    const across=(5*cos+8*sin)/length,along=(8*cos-5*sin)/length;
    c.save();
    c.clip(path);
    const wash=c.createLinearGradient(1,0,w-1,0);
    wash.addColorStop(0,'#42190764');
    wash.addColorStop(.2,'#42190700');
    wash.addColorStop(.8,'#42190700');
    wash.addColorStop(1,'#42190764');
    c.fillStyle=wash;c.fillRect(0,0,w,h);
    c.fillStyle=across>0?'#fff2ba':'#461501';
    c.globalAlpha=Math.abs(across)*(across>0 ? .32 : .46);
    c.fill(new Path2D('M14 0 L7.6 56 V328 H1 V56Z'));
    c.fillStyle=across>0?'#461501':'#fff2ba';
    c.globalAlpha=Math.abs(across)*(across>0 ? .46 : .32);
    c.fill(new Path2D('M14 0 L19.6 56 V328 H27 V56Z'));
    c.globalAlpha=1;
    const round=c.createLinearGradient(0,0,w,0);
    round.addColorStop(0,across>0?'#fff5d958':'#360e00b0');
    round.addColorStop(.5,'#44170200');
    round.addColorStop(1,across>0?'#360e00b0':'#fff5d958');
    c.fillStyle=round;c.globalAlpha=Math.abs(across);c.fillRect(0,328,w,54);
    const x=w/2-across*7;
    const shine=c.createLinearGradient(x-5,0,x+5,0);
    for(const [t,a] of [[0,'00'],[.39,'73'],[.5,'ef'],[.61,'87'],[1,'00']])
      shine.addColorStop(t,'#fff4c9'+a);
    c.globalAlpha=.93;c.fillStyle=shine;c.fillRect(0,328,w,32);
    c.globalAlpha=.75;c.lineWidth=.8;
    c.translate(0,-along);c.strokeStyle='#fff1ab';c.stroke(rings);
    c.translate(0,2*along);c.strokeStyle='#4b2109';c.stroke(rings);
    c.translate(0,-along);
    // Broken varnish glints follow the light across the rotating barrel.
    c.fillStyle=shine;c.globalAlpha=.19;c.fillRect(0,64,w,263);
    c.fillStyle='#fff2b0';c.globalAlpha=.81;
    for(const [y,len] of [[63,25],[90,81],[173,18],[192,53],[248,44],[296,27]])
      c.fillRect(x,y,.95,len);
    c.restore();
  }
  Hall.pencilBody={w,h,path,ready:texture.decode(),paint,light};
})();
