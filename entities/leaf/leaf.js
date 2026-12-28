// Both the painting and the contact path use the same stem-relative coordinates.
(() => {
  'use strict';
  const H=window.Hall;
  function edge(stem,angle,length,colors){
    return factor=>{
      const strip=document.createElement('canvas'),pivot=length+4;
      strip.width=24;strip.height=(pivot+5)*3;
      const c=strip.getContext('2d');
      c.scale(3,3);c.translate(4,pivot);
      const rib=c.createLinearGradient(-1.6,0,1.6,0);
      colors.forEach((color,i)=>rib.addColorStop(i/2,color));
      c.fillStyle=rib;
      c.beginPath();
      c.moveTo(-2,1);c.lineTo(-1.2,-Math.hypot(stem.dx,stem.dy));
      c.lineTo(0,-length);c.lineTo(1.2,-Math.hypot(stem.dx,stem.dy));
      c.lineTo(2,1);c.quadraticCurveTo(0,3,-2,1);c.fill();
      Object.assign(strip.style,{
        width:8*factor+'px',height:(pivot+5)*factor+'px',left:(stem.x-4)*factor+'px',
        top:(stem.y-pivot)*factor+'px',transformOrigin:'50% '+pivot*factor+'px',
        transform:'rotate('+angle+'rad)'
      });
      return strip;
    };
  }
  H.leaf=({id,name,w,h,art,stem,spine,colors,underside,legacy})=>{
    const {file,x,y,scale}=art;
    const image=new Image();
    image.src=new URL(file+'.webp',document.currentScript.src);
    const angle=Math.atan2(stem.dx,-stem.dy),deg=angle*180/Math.PI;
    const pivot=new DOMMatrix().translate(stem.x,stem.y).rotate(deg);
    const placement=pivot.scale(scale).translate(-x,-y);
    const mirror=pivot.scale(-1,1).multiply(pivot.inverse());
    const front=new Path2D(),back=new Path2D();
    front.addPath(new Path2D(H.leafOutlines[file]),placement);
    back.addPath(front,mirror);
    const leaf=H.shapes.piece(id,name,w,h,front,c=>{
      c.save();
      c.transform(placement.a,placement.b,placement.c,placement.d,placement.e,placement.f);
      c.drawImage(image,0,0);
      c.restore();
    },{
      ready:image.decode(),artScale:4,detail:2,group:'leaves',
      properties:{...H.portable,flat:true,stampable:true,
        reversible:{links:[],description:name+'背面',mirrorAxis:stem,edge:edge(stem,angle,spine,colors)}},
      state:{reverse:false,...(legacy && {stemAxis:true})},
      legacy:legacy && ((_,record)=>legacy(record,mirror,angle*2))
    });
    // Cache just the mirrored painting. Marks are applied independently after it.
    let reverse;
    Object.defineProperties(leaf,{
      path:{get:()=>leaf.state.reverse?back:front},
      backBitmap:{get(){
        if(!reverse){
          reverse=leaf.bitmap.cloneNode();
          const c=reverse.getContext('2d');
          c.scale(reverse.width/w,reverse.height/h);
          c.transform(mirror.a,mirror.b,mirror.c,mirror.d,mirror.e,mirror.f);
          c.drawImage(leaf.bitmap,0,0,w,h);
          underside?.(c,leaf.bitmap,w,h);
        }
        return reverse;
      }}
    });
    return leaf;
  };
})();
