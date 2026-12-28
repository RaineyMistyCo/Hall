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
  function paint(c){
    c.save();c.translate(x,y);
    c.fillStyle='#cc903a';c.fillRect(-102,-102,204,204);
    if(material.naturalWidth)c.drawImage(material,454,4,436,436,-102,-102,204,204);
    c.rotate(axis);
    c.fillRect(-26,101,52,62);
    if(material.naturalWidth)c.drawImage(material,502,302,164,229,-26,101,52,62);
    c.save();c.clip(grip);
    c.fillStyle='#814022';c.fillRect(-23,153,46,191);
    if(material.naturalWidth)c.drawImage(material,94,4,144,888,-23,153,46,191);
    // Broken strands of heartwood continue through the rounded end grain.
    for(let i=0;i<86;i++){
      const u=i*13.51%46-23,v=150+i*74.73%164;
      const end=Math.min(344,v+18+(i*31.37)%78);
      c.strokeStyle=i%3?'#250e095e':'#fbc08485';c.lineWidth=.33+i%4*.12;
      c.beginPath();c.moveTo(u,v);
      c.bezierCurveTo(u+Math.sin(i)*2,v+16,u-1,end-14,u+.5,end);c.stroke();
    }
    c.restore();
    c.strokeStyle='#351703';c.lineWidth=2.7;c.stroke(outline);
    for(const [top,,half] of collars)groove(c,top,half,3,1.6,'#482107');
    groove(c,154,21,3,2,'#391b0b');
    for(const d of [309,313,321])groove(c,d,23,4,1,'#461904c4');
    ring(c,100,1.4,'#462405');ring(c,96.5,.75,'#774214');
    ring(c,90.5,1,'#603111');ring(c,87.5,2,'#391f09');
    c.restore();
  }
  function gradient(g,stops){
    for(const [t,color] of stops)g.addColorStop(t,color);
    return g;
  }
  function glass(c){
    c.save();c.beginPath();c.arc(0,0,r,0,2*Math.PI);c.clip();
    c.fillStyle=gradient(c.createRadialGradient(6,9,20,0,0,r),[
      [0,'#ffe9a502'],[.73,'#87c4c410'],[.95,'#26485058'],[1,'#102627a1']
    ]);
    c.fillRect(-r,-r,2*r,2*r);
    c.fillStyle=gradient(c.createLinearGradient(-42,-69,-15,-28),[
      [0,'#fffdf5dd'],[1,'#fffdf51c']
    ]);
    c.fill(new Path2D('M-43 -58 Q-29 -69 -10 -71 L-6 -57 Q-23 -54 -35 -45 Z M-56 -46 Q-53 -51 -48 -54 L-41 -41 L-49 -35 Z'));
    c.lineWidth=1.2;c.strokeStyle='#fff4dcb0';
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
    ring(c,94,12,brass);ring(c,89.3,3.2,bevel);
    ring(c,97.5,2.3,brass);ring(c,93,1.2,'#5a2b0b9c');
    c.strokeStyle='#fff9d9f5';c.lineWidth=1.5;
    c.beginPath();c.arc(0,0,98.2,3.78,4.41);c.stroke();
    c.beginPath();c.arc(0,0,89.5,.84,1.42);c.stroke();
  }
  function handle(c,angle){
    const along=(5*Math.sin(angle)-8*Math.cos(angle))/Math.hypot(5,8);
    const across=-(5*Math.cos(angle)+8*Math.sin(angle))/Math.hypot(5,8);
    const peak=.5+.245*across;
    c.save();c.clip(outline);
    const cylinder=(width,metal)=>gradient(c.createLinearGradient(-width,0,width,0),[
      [0,'#220b03e6'],[.07,'#58290893'],[peak-.12,'#fff1b800'],
      [peak-.04,metal?'#ffecaca1':'#ffd9aa40'],[peak,metal?'#fffbe6ef':'#ffe9d6ae'],
      [peak+.05,metal?'#fff1bb94':'#ffe1ba48'],[peak+.16,'#3b140e26'],
      [.93,'#280901bb'],[1,'#190901ed']
    ]);
    c.fillStyle='#31171737';c.fillRect(-23,154,46,190);
    c.fillStyle=cylinder(22,false);c.fillRect(-23,154,46,190);
    c.fillStyle=gradient(c.createLinearGradient(0,154,0,343),[
      [0,'#240b06ac'],[.11,'#481d1100'],[.88,'#30110800'],[1,along>0?'#ffe5b69e':'#1b0804d5']
    ]);
    c.fillRect(-23,154,46,190);
    for(const [a,b,half] of collars){
      c.fillStyle=cylinder(half,true);c.fillRect(-half-1,a,2*half+2,b-a);
      const cross=gradient(c.createLinearGradient(0,a,0,b),[
        [0,'#250c02bb'],[.48+along*.27,'#ffe9ac47'],[1,'#2e1004b0']
      ]);
      c.fillStyle=cross;c.fillRect(-half-1,a,2*half+2,b-a);
      groove(c,along<0?a+2:b-1,half-1,3,1.15,'#fff2bece');
      groove(c,b,half,3,1.4,'#331300da');
    }
    for(const d of [309,313,321])groove(c,d+Math.sign(along),21,4,.9,'#ffc49780');
    c.restore();
  }
  function light(c,angle){
    c.save();c.translate(x,y);
    // Undo the desk pose for the window reflection and concentric bevels.
    c.rotate(-angle);glass(c);rim(c);
    c.rotate(angle+axis);handle(c,angle+axis);
    c.restore();
  }
  Hall.lensFrame={x,y,r,path,paint,light,ready:material.decode().catch(()=>{})};
})();
