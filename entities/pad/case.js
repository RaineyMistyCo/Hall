// Only material colour lives in the atlas. The case, hinge, bevels and
// highlights are drawn in the object's current orientation.
(() => {
  'use strict';
  const H=window.Hall,atlas=new Image();
  atlas.src=new URL('materials.webp',document.currentScript.src);
  const w=234,h=148,gap=8,r=20;
  const hinges=[30,w-78];
  function panel(y=0,inset=0){
    const p=new Path2D();
    p.roundRect(inset,y+inset,w-2*inset,h-2*inset,Math.max(3,r-inset*.72));
    return p;
  }
  function outline(open){
    const p=panel(open?h+gap:gap);
    if(open)p.addPath(panel());
    for(const x of hinges)p.roundRect(x,open?h:0,48,gap,2);
    return p;
  }
  function light(angle){
    const a=Math.atan2(8,5)-angle;
    return {x:Math.cos(a),y:Math.sin(a)};
  }
  function stroke(c,path,width,color){
    c.strokeStyle=color;c.lineWidth=width;c.stroke(path);
  }
  function ramp(c,l,length,stops){
    const x=l.x*length,y=l.y*length;
    const g=c.createLinearGradient(w/2-x,h/2-y,w/2+x,h/2+y);
    stops.forEach((v,i)=>g.addColorStop(i/(stops.length-1),v));
    return g;
  }
  function glaze(c,l,colors){
    c.fillStyle=ramp(c,l,119,colors);c.fillRect(0,0,w,h);
  }
  function bevel(c,l,inset,width,depth){
    const p=panel(0,inset);
    const metal=ramp(c,l,105,['#ffefbd','#b87b3a','#e4ac59','#855020','#48220d']);
    stroke(c,p,width+1.3,'#3f1b09');
    stroke(c,p,width,metal);
    c.save();
    c.translate(l.x*depth,l.y*depth);
    stroke(c,p,Math.max(.6,width*.29),'#ffefb9de');
    c.translate(-2*l.x*depth,-2*l.y*depth);
    stroke(c,p,Math.max(.55,width*.25),'#4b2105bb');
    c.restore();
  }
  function brass(c,l){
    c.clip(panel());
    c.drawImage(atlas,0,2,704,521,0,0,w,h);
    glaze(c,l,['#fff6cd7a','#b7783240','#431d0888']);
    bevel(c,l,2.9,4.8,-1.2);
    bevel(c,l,7.2,2.6,.72);
    c.save();
    const rim=panel();rim.addPath(panel(0,9));
    c.clip(rim,'evenodd');c.globalCompositeOperation='soft-light';
    c.globalAlpha=.8;c.drawImage(atlas,0,2,704,521,0,0,w,h);
    c.restore();
  }
  function recess(c,l,depth,tint){
    const scale=Math.hypot(c.getTransform().a,c.getTransform().b);
    const wall=panel(0,9);
    wall.rect(-40,-40,w+80,h+80);
    c.save();c.fillStyle=tint;c.shadowColor=tint;
    c.shadowBlur=depth*2.7*scale;
    c.shadowOffsetX=l.x*depth*scale;c.shadowOffsetY=l.y*depth*scale;
    c.fill(wall,'evenodd');
    c.shadowBlur=depth*.92*scale;
    c.shadowOffsetX*=.42;c.shadowOffsetY*=.42;
    c.fill(wall,'evenodd');c.restore();
  }
  function well(c,l){
    c.save();
    brass(c,l);
    c.clip(panel(0,9));
    c.drawImage(atlas,0,534,704,521,8,8,w-16,h-16);
    glaze(c,l,['#ff935338','#ff54202c','#5b06024d']);
    recess(c,l,4,'#3a0501ce');
    c.restore();
  }
  function engraving(c,l){
    c.save();
    c.textAlign='center';c.font='italic 11px Georgia, serif';
    const border=new Path2D();
    border.roundRect(15,15,w-30,h-30,10);
    border.moveTo(44,h-25);border.lineTo(65,h-25);
    border.moveTo(w-44,h-25);border.lineTo(w-65,h-25);
    for(const x of [39,w-39]){
      border.moveTo(x,h-27);border.lineTo(x+2,h-25);border.lineTo(x,h-23);
      border.lineTo(x-2,h-25);border.closePath();
    }
    for(const [shift,color] of [[.95,'#ffe29bb8'],[0,'#421f0dc9']]){
      c.save();c.translate(shift*l.x,shift*l.y);
      stroke(c,border,.85,color);
      c.fillStyle=color;c.fillText('RaineyMisty & Co.',w/2,h-21);
      c.restore();
    }
    c.restore();
  }
  function lid(c,l,inside,surface,angle){
    c.save();
    brass(c,l);
    if(inside){
      c.save();
      c.clip(panel(0,9));
      glaze(c,l,['#28110693','#74401832','#bd843a3b']);
      recess(c,l,7,'#2a1105d5');
      c.restore();
    }else engraving(c,l);
    // A satin reflection moves across the grain, independently of the rim.
    const x=w/2-l.x*47,y=h/2-l.y*47;
    const g=c.createRadialGradient(x,y,0,x,y,72);
    g.addColorStop(0,inside?'#fff0bb69':'#fff4cf8a');
    g.addColorStop(.45,'#ffeaaa24');g.addColorStop(1,'#ffefb800');
    c.fillStyle=g;c.fillRect(0,0,w,h);
    if(!inside)c.translate(0,-gap);
    H.drawMarks(c,surface,null,angle);
    c.restore();
  }
  function barrels(c,y,l){
    c.save();c.translate(0,y);
    const g=c.createLinearGradient(0,-5,0,5);
    const gleam=.5-.31*l.y;
    g.addColorStop(0,'#59300d');g.addColorStop(gleam,'#ffecae');
    g.addColorStop((gleam+1)/2,'#ad732f');g.addColorStop(1,'#462006');
    for(const x of hinges){
      for(let i=0;i<3;i++){
        const p=new Path2D();
        p.roundRect(x+i*16,-5,16,10,1.3);
        c.fillStyle=g;c.fill(p);stroke(c,p,.85,'#452406');
      }
    }
    c.restore();
  }
  function paint(c,box,angle,fold,inside,outside){
    const y=box.h-h,pivot=y-gap/2,l=light(angle);
    // Orthographic rotation about the hinge. Only the exposed side is drawn.
    const k=Math.cos(Math.PI*fold),rise=Math.sin(Math.PI*fold);
    const top=pivot+k*(gap/2+(k<0?h:0));
    c.save();c.translate(0,y);
    if(fold>0)well(c,l);
    c.restore();
    if(fold>0){
      const shadow=new Path2D();
      shadow.addPath(panel(),new DOMMatrix().translate(0,top).scale(1,Math.abs(k)));
      c.save();
      const scale=Math.hypot(c.getTransform().a,c.getTransform().b);
      const shift=4+rise*14;
      c.shadowColor='#260b00b3';c.shadowBlur=(6+rise*15)*scale;
      c.shadowOffsetX=l.x*shift*scale;c.shadowOffsetY=l.y*shift*scale;
      c.fillStyle='#462309';c.fill(shadow);c.restore();
    }
    // The rising lid passes in front of the fixed hinge pins.
    barrels(c,pivot,l);
    c.save();
    c.translate(0,top);
    if(Math.abs(k)>.003){
      c.save();c.scale(1,Math.abs(k));
      lid(c,l,k<0,k<0?inside:outside,angle);
      c.restore();
    }
    if(rise>.01){
      c.fillStyle=ramp(c,l,112,['#73441e','#ffdf90','#98632b','#5d3315']);
      const edge=Math.max(0,h*k),thickness=5*rise;
      c.fillRect(6,edge-thickness/2,w-12,thickness);
    }
    c.restore();
  }
  H.padCase={w,h,gap,panel,outline,paint,ready:atlas.decode()};
})();
