(() => {
  'use strict';
  const H=window.Hall;
  const brass=new Image();
  brass.src=new URL('brass.webp',document.currentScript.src);
  const center=59,tau=Math.PI*2,pitch=tau/16;
  // Wind every aperture against the outer rim. Both canvas fill rules now
  // give the same openings for light, pointers and the tools above the desk.
  const body=new Path2D();
  const point=(r,a)=>[center+r*Math.cos(a),center+r*Math.sin(a)];
  for(let i=0;i<16;i++){
    const a=i*pitch;
    body.arc(center,center,48,a-pitch/2,a-.107);
    body.quadraticCurveTo(...point(48,a-.083),...point(49.6,a-.081));
    body.lineTo(...point(55.9,a-.057));
    body.quadraticCurveTo(...point(57,a-.05),...point(57,a-.033));
    body.arc(center,center,57,a-.033,a+.033);
    body.quadraticCurveTo(...point(57,a+.05),...point(55.9,a+.057));
    body.lineTo(...point(49.6,a+.081));
    body.quadraticCurveTo(...point(48,a+.083),...point(48,a+.107));
    body.arc(center,center,48,a+.107,a+pitch/2);
  }
  body.closePath();
  for(let i=0;i<8;i++){
    const a=2*i*pitch,b=a+2*pitch;
    body.moveTo(...point(17,a+.245));
    body.arc(center,center,17,a+.245,b-.245);
    body.quadraticCurveTo(...point(17,b-.16),...point(20,b-.13));
    body.lineTo(...point(34,b-.076));
    body.quadraticCurveTo(...point(37.5,b-.067),...point(37.5,b-.138));
    body.arc(center,center,37.5,b-.138,a+.138,true);
    body.quadraticCurveTo(...point(37.5,a+.067),...point(34,a+.076));
    body.lineTo(...point(20,a+.13));
    body.quadraticCurveTo(...point(17,a+.16),...point(17,a+.245));
    body.closePath();
  }
  body.moveTo(center+7,center);body.arc(center,center,7,0,-tau,true);body.closePath();
  const outside=new Path2D(body);
  outside.rect(-5,-5,128,128);
  function ring(c,r,width,color){
    c.beginPath();c.arc(center,center,r,0,tau);
    c.lineWidth=width;c.strokeStyle=color;c.stroke();
  }
  function paint(c){
    c.drawImage(brass,0,0,118,118);
    c.lineJoin='round';c.lineWidth=1.65;c.strokeStyle='#4e2509';c.stroke(body);
    ring(c,27.5,21,'#68310861');
    for(const r of [10,15,39.8,45.5]){
      ring(c,r,.85,'#6e350ec7');
      ring(c,r+.65,.52,'#ffe3a5c7');
    }
    // Fine indexing marks and circular tool scratches turn with the metal.
    for(let i=0;i<64;i++){
      const a=i*tau/64;
      c.beginPath();c.moveTo(...point(45,a));c.lineTo(...point(i%4?44:42.2,a));
      c.lineWidth=i%4?.36:.62;c.strokeStyle='#6a300bb5';c.stroke();
    }
    for(let i=0;i<96;i++){
      const a=i*2.4,r=40.5+3.65*Math.sin(11*i)**2;
      c.beginPath();c.arc(center,center,r,a,a+.09+(i%8)*.06);
      c.strokeStyle=i%3?'#54220a52':'#fff4cb90';c.lineWidth=.32;c.stroke();
    }
  }
  function drawRelief(c,angle){
    // Express the stationary light and the visible lower edge in local space.
    const a=Math.atan2(8,5)-angle,x=Math.cos(a),y=Math.sin(a);
    c.save();c.clip(outside,'evenodd');
    for(const [depth,tone] of [[2.1,'#401b07'],[1.35,'#895021']]){
      c.save();c.translate(depth*x,depth*y);
      c.fillStyle=tone;c.fill(body);c.restore();
    }
    c.restore();
    c.save();c.clip(body,'evenodd');
    const light=c.createLinearGradient(...point(-57,a),...point(57,a));
    for(const [t,color] of [[0,'#ffebb7a6'],[.25,'#fff2b742'],[.43,'#75320649'],
      [.66,'#59250369'],[.83,'#ffcd6e20'],[1,'#541d0580']])light.addColorStop(t,color);
    c.fillStyle=light;c.fillRect(0,0,118,118);
    for(const [d,color] of [[1.28,'#fff0b1e3'],[-1.28,'#562003c9']]){
      c.save();c.translate(d*x,d*y);
      c.strokeStyle=color;c.lineWidth=1.2;c.stroke(body);c.restore();
    }
    const bevel=c.createLinearGradient(...point(-17,a),...point(17,a));
    bevel.addColorStop(0,'#fff9cf');bevel.addColorStop(.58,'#bd792d');bevel.addColorStop(1,'#612706');
    ring(c,15.7,1.6,bevel);
    ring(c,9,1.25,bevel);
    c.restore();
  }
  H.shapes.piece('gear','铜齿轮 · 转动',118,118,body,paint,{
    ready:brass.decode(),artScale:5,detail:2,drawRelief,properties:H.portable,
    interact(p,ctx){
      return {tap:()=>ctx.edit(()=>{ctx.raise();ctx.rotate(Math.PI*.54);})};
    }
  });
})();
