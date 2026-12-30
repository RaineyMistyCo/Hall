// Both the painting and the contact path use the same stem-relative coordinates.
(() => {
  'use strict';
  const H=window.Hall;
  // The book needs the real painted edge and the conjugate face. A preview
  // never swaps the live leaf or moves a stamp from one face to the other.
  function bookmark(leaf,file,placement,mirror,angle,front,back){
    const {w,h}=leaf,center={x:w/2,y:h/2};
    const free=leaf.shadow.rest;
    const onPaper={height:.16,blur:2.6,color:'#32160578'};
    leaf.shadow={...leaf.shadow,get rest(){return leaf.support?onPaper:free;}};
    const contour=Array.from(H.leafOutlines[file].matchAll(/(\d+),(\d+)/g),
      ([,x,y])=>placement.transformPoint({x:+x,y:+y}));
    const opposite=contour.map(p=>mirror.transformPoint(p));
    const probe=document.createElement('canvas').getContext('2d'),samples=[];
    for(let x=10;x<w;x+=20)for(let y=10;y<h;y+=20){
      if(probe.isPointInPath(front,x,y))samples.push({x,y});
    }
    leaf.insert={
      axis:angle,reflected:mirror.transformPoint(center),
      edge:reverse=>reverse?opposite:contour,
      paint(c,reverse){
        c.drawImage(reverse?leaf.backBitmap:leaf.bitmap,0,0,w,h);
        c.shadowColor='transparent';
        H.drawMarks(c,leaf,reverse?back:front,0,reverse);
      }
    };
    leaf.releaseSupport=()=>{
      leaf.support=null;leaf.under=false;leaf.visibleMask=null;
      delete leaf.state.bookmark;
    };
    // A bookmark identifies one specific volume and spread, even if another
    // volume has the same page number. Coordinates are relative to the spine.
    function bookmarkPose(mark){
      if(!mark?.host)return;
      const {host,page,x,y,angle}=mark;
      return {host,page,x,y,angle};
    }
    leaf.capturePlacement=()=>bookmarkPose(leaf.state.bookmark);
    leaf.applyPlacement=mark=>{
      leaf.releaseSupport();
      const pose=bookmarkPose(mark);
      if(pose)leaf.state.bookmark=pose;
    };
    leaf.restoreSupport=items=>{
      const host=items.find(i=>i.id===leaf.state.bookmark?.host);
      if(!host?.binding?.restore(leaf))leaf.releaseSupport();
    };
    leaf.onStored=members=>{
      if(!members.includes(leaf.support))leaf.releaseSupport();
    };
    leaf.onTurn=()=>{
      if(leaf.support)leaf.state.bookmark.angle=leaf.angle-leaf.support.angle;
    };
    leaf.onLand=below=>{
      const hits=new Map();
      for(const p of samples){
        const point=H.globalPoint(leaf,leaf.state.reverse?mirror.transformPoint(p):p);
        const base=below(point);
        const host=base?.insert?base.support:base;
        if(host?.binding && (base===host || H.covers(host,point)))hits.set(host,(hits.get(host)||0)+1);
      }
      for(const [host,n] of hits)if(n>=samples.length/3 && host.binding.rest(leaf))return;
    };
    leaf.addBehavior({
      refine(action,p,ctx){
        const host=leaf.support;
        if(!host)return action;
        if(!leaf.under)return {...action,grab:leaf.releaseSupport};
        return {
          hint:leaf.name+' · 点按翻到夹页，拖动抽出',grab:leaf.releaseSupport,
          tap:()=>ctx.requestHost('openAt',leaf.state.bookmark?.page)
        };
      }
    });
  }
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
    bookmark(leaf,file,placement,mirror,angle,front,back);
    return leaf;
  };
})();
