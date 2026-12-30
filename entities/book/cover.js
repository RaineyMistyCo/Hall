// The flat binding is a single painting, back on the left, front on the right.
(() => {
  'use strict';
  const H=window.Hall;
  const cloth=new Image();
  cloth.src=new URL('binding.webp',document.currentScript.src);
  const w=458,h=610,boardHeight=574;
  const ribbon={x:448,y:565,width:24};
  const tabX={front:8,back:w-8-ribbon.width};
  const boards={},paths={},cache={};
  for(const name of ['front','back']){
    const shape=boards[name]=new Path2D();
    shape.roundRect(1,1,w-2,boardHeight-2,name==='front'?[8,36,36,8]:[36,8,8,36]);
    const path=paths[name]=new Path2D(shape);
    const x=tabX[name];
    path.addPath(new Path2D('M0 573 L1 606 L12 601 L24 606 L24 573 Z'),new DOMMatrix().translate(x,0));
  }
  function canvas(width,height){
    const node=document.createElement('canvas');
    node.width=width*2;node.height=height*2;
    const c=node.getContext('2d');
    c.scale(2,2);
    return c;
  }
  // Sample the original silk, including the short section under the binding.
  // Both the folded sprite and the moving tab use these same source pixels.
  function silk(c,spread,x,y){
    const height=h-ribbon.y;
    c.drawImage(spread,2*ribbon.x,2*ribbon.y,2*ribbon.width,2*height,x,y,ribbon.width,height);
  }
  function bitmap(name,spread){
    if(cache[name])return cache[name];
    const c=canvas(w,h),shape=boards[name];
    silk(c,spread,tabX[name],ribbon.y);
    c.clip(shape);
    const half=cloth.naturalWidth/2;
    c.imageSmoothingQuality='high';
    H.stock.paint(c,'card',w,boardHeight);
    H.stock.ink(c,'brightness(111%)',cloth,name==='front'?half:0,0,half,cloth.naturalHeight,0,0,w,boardHeight);
    // A rubbed cloth rim, just inside the rounded corners of the cut.
    c.lineWidth=3;c.strokeStyle='#071513bb';c.stroke(shape);
    c.lineWidth=1;c.strokeStyle='#b9995e99';c.stroke(shape);
    return cache[name]=c.canvas;
  }

  function hinge(figure,inside,outside,side){
    const rig=document.createElement('div');
    const name=side<0?'front':'back',fixed=side<0?w:0;
    rig.className='sketch-hard '+name;
    rig.setAttribute('aria-hidden','true');
    rig.style.transformOrigin=(side<0?'75%':'25%')+' 50%';
    function panel(source,offset,cls){
      const c=canvas(w,boardHeight);
      if(source===outside)c.clip(boards[name]);
      c.drawImage(source,-offset,0,source.width/2,h);
      if(source===inside){
        // The painting includes the top of the ribbon on BOTH pages. Continue
        // the adjacent binding underneath the single moving ribbon instead.
        const {x,y,width}=ribbon,depth=boardHeight-y;
        const sample=x+(offset?2:-2)*width;
        c.drawImage(inside,2*sample,2*y,2*width,2*depth,x-offset,y,width,depth);
      }
      c.canvas.className=cls;
      return c.canvas;
    }
    const block=panel(inside,fixed,'sketch-block');
    const lining=panel(inside,w-fixed,'sketch-lining');
    const board=panel(outside,0,'sketch-board');
    const tab=canvas(ribbon.width,h-ribbon.y);
    silk(tab,inside,0,0);
    tab.canvas.className='sketch-ribbon';
    tab.canvas.style.top=100*ribbon.y/h+'%';
    tab.canvas.style.left=100*ribbon.x/(w*2)+'%';
    tab.canvas.style.width=100*ribbon.width/(w*2)+'%';
    const shadow=document.createElement('div');
    shadow.className='sketch-cast';
    rig.append(block,lining,tab.canvas,shadow,board);
    figure.append(rig);
    const end=fixed+tabX[name];
    function draw(t){
      // Orthographic projection. The two painted faces meet at zero width.
      const span=1-2*t,lift=Math.sqrt(Math.max(0,1-span*span));
      rig.style.translate=side*25*t+'% 0';
      lining.style.transform='scaleX('+Math.max(0,span)+')';
      board.style.transform='scaleX('+Math.max(0,-span)+')';
      // Hide the square ends of the binding under the rounded cloth corners.
      block.style.opacity=String(Math.min(1,(1-t)*50));
      rig.style.setProperty('--light',String(1-.29*lift));
      shadow.style.opacity=String(lift*.7);
      shadow.style.transform='scaleX('+(t*.88+.12)+')';
      // Tuck the entire tab onto the resting half before the board is edge-on.
      const shift=(end-ribbon.x)*t*(2-t);
      tab.canvas.style.transform='translateX('+100*shift/ribbon.width+'%)';
    }
    return {draw,rig,remove:()=>rig.remove()};
  }
  H.bookCover={w,h,paths,bitmap,hinge,ready:cloth.decode()};
})();
