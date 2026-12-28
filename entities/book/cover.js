// The two boards share a binding, but have different tooling and their own marks.
(() => {
  'use strict';
  const H=window.Hall;
  const w=458,h=610,boardHeight=574;
  const shape=new Path2D();
  shape.roundRect(1,1,w-2,boardHeight-2,[12,36,36,12]);
  const ribbon=new Path2D('M8 574 L8 606 L19 600 L31 606 L31 574 Z');
  const paths={},cache={};
  for(const name of ['front','back']){
    const m=name==='front'?new DOMMatrix():new DOMMatrix([-1,0,0,1,w,0]);
    const path=paths[name]=new Path2D();
    path.addPath(shape,m);path.addPath(ribbon,m);
  }
  function canvas(width,height){
    const node=document.createElement('canvas');
    node.width=width*2;node.height=height*2;
    const c=node.getContext('2d');
    c.scale(2,2);
    return c;
  }
  function circle(c,r){
    c.beginPath();c.arc(0,0,r,0,2*Math.PI);c.stroke();
  }
  function gear(c){
    const cog=new Path2D();
    for(let i=0;i<24;i++){
      for(const [fraction,r] of [[0,48],[.23,48],[.29,54],[.71,54],[.77,48]]){
        const a=(i+fraction)*Math.PI/12;
        cog.lineTo(r*Math.cos(a),r*Math.sin(a));
      }
    }
    cog.closePath();c.stroke(cog);
    for(const r of [44,41,19,14,5])circle(c,r);
    c.save();
    for(let i=0;i<8;i++){
      c.rotate(Math.PI/4);
      c.stroke(new Path2D('M-3 19 L-3 41 M3 19 L3 41'));
    }
    c.restore();
  }
  function wings(c){
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      c.stroke(new Path2D('M50 -25 Q73 -58 112 -58 Q145 -59 169 -81 Q163 -43 79 -33 Q52 -29 55 4'));
      c.stroke(new Path2D('M62 -27 C71 -52 129 -40 158 -70 M70 -36 Q78 -50 111 -51'));
      for(let i=0;i<7;i++){
        const x=151-i*11,y=-48+13*i;
        const a=60-i*.55,b=-22+i*8,len=x-a;
        c.beginPath();c.moveTo(a,b);
        c.bezierCurveTo(a+len*.28,b-6,x-len*.2,y+14,x,y);
        c.bezierCurveTo(x-len*.1,y+18,a+len*.35,b+1,a,b+5);
        c.closePath();c.stroke();
      }
      c.restore();
    }
  }
  function tooling(c,front,color){
    c.strokeStyle=c.fillStyle=color;
    c.lineWidth=1.6;c.lineJoin='round';
    for(const inset of [0,5,16]){
      c.beginPath();c.roundRect(49+inset,26+inset,384-2*inset,516-2*inset,19-inset*.5);c.stroke();
    }
    for(const sx of [-1,1])for(const sy of [-1,1]){
      c.save();c.translate(241+sx*176,284+sy*242);c.scale(-sx,-sy);
      c.stroke(new Path2D('M0 65 Q3 4 65 0 M0 47 Q5 9 46 0 M-6 30 L-2 26 L2 30 L-2 34 Z'));
      c.fill(new Path2D('M8 8 Q23 9 22 22 Q9 23 8 8 M14 9 Q16 2 28 4 Q23 10 14 9 M9 14 Q2 16 4 28 Q10 23 9 14'));
      c.restore();
    }
    c.translate(241,front?251:284);
    if(!front){c.scale(.64,.64);gear(c);return;}
    wings(c);gear(c);
    for(const side of [-1,1]){
      c.save();c.scale(side,side);
      c.beginPath();c.moveTo(0,62);c.lineTo(0,100);c.stroke();
      c.fill(new Path2D('M0 109 L-4 96 L0 89 L4 96 Z'));
      c.restore();
    }
    c.textAlign='center';c.font='bold 16px Georgia, serif';c.letterSpacing='4px';
    c.fillText('SKETCHBOOK',2,-138);
    c.letterSpacing='0px';c.font='italic 34px Georgia, serif';
    c.fillText('The Mechanical Bird',0,155,314);
    c.fillRect(-89,186,178,1);
    c.font='18px Georgia, serif';c.fillText('RaineyMisty & Co.',0,223);
  }
  // A tile of shallow, irregular leather pores. Light the ridges once, before
  // adding the foil, so neither the grain nor its highlights crawl during a turn.
  let grain;
  function leatherGrain(){
    if(grain)return grain;
    const n=384,cols=39,rows=53;
    const tile=canvas(n/2,n/2),image=tile.createImageData(n,n);
    let seed=23;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
    const sites=Float32Array.from({length:2*cols*rows},random);
    const height=new Float32Array(n*n);
    const bend=Float32Array.from({length:n},(_,i)=>
      .19*Math.sin(i*14*Math.PI/n)+.06*Math.sin(i*38*Math.PI/n));
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const u=x*cols/n+bend[y]+random()*.08,v=y*rows/n+bend[x]+random()*.08;
      let near=Infinity,next=Infinity;
      const ix=Math.floor(u),iy=Math.floor(v);
      for(let j=iy-1;j<=iy+1;j++)for(let i=ix-1;i<=ix+1;i++){
        const k=2*((j+rows)%rows*cols+(i+cols)%cols);
        const d=(u-i-sites[k])**2+(v-j-sites[k+1])**2;
        if(d<near){next=near;near=d;}
        else if(d<next)next=d;
      }
      const edge=Math.min(1,3.2*(Math.sqrt(next)-Math.sqrt(near)));
      height[y*n+x]=edge*(2-edge)*.7-.28*near+random()*.28;
    }
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const k=y*n+x;
      const slope=height[y*n+(x+1)%n]-height[y*n+(x+n-1)%n]+
        height[((y+1)%n)*n+x]-height[((y+n-1)%n)*n+x];
      const light=slope>0;
      image.data[k*4]=light?222:3;
      image.data[k*4+1]=light?218:10;
      image.data[k*4+2]=light?178:12;
      image.data[k*4+3]=light?22*slope:-85*slope;
    }
    tile.putImageData(image,0,0);
    return grain=tile.canvas;
  }
  function bitmap(name,stock){
    if(cache[name])return cache[name];
    const c=canvas(w,h),front=name==='front';
    if(!front){c.translate(w,0);c.scale(-1,1);}
    c.fillStyle='#872b21';c.fill(ribbon);
    c.save();c.clip(ribbon);c.fillStyle='#d18b4f85';
    for(let i=10;i<31;i+=3)c.fillRect(i,574,1,34);
    c.restore();
    c.clip(shape);
    c.drawImage(stock,182,117,548,688,0,0,w,boardHeight);
    c.globalCompositeOperation='multiply';
    const leather=c.createLinearGradient(0,0,w,boardHeight);
    for(const [t,color] of [[0,'#426365'],[.36,'#25484d'],[1,'#102c34']])leather.addColorStop(t,color);
    c.fillStyle=leather;c.fillRect(0,0,w,boardHeight);
    c.globalCompositeOperation='source-over';
    const spine=c.createLinearGradient(0,0,46,0);
    for(const [t,col] of [[0,'#150e09'],[.12,'#082229'],[.29,'#d2d7be33'],[.56,'#06202988'],
      [.67,'#110e07cb'],[.74,'#d8bd7450'],[1,'#15252900']])spine.addColorStop(t,col);
    c.fillStyle=spine;c.fillRect(0,0,46,boardHeight);
    c.save();
    c.scale(.5,.5);
    c.fillStyle=c.createPattern(leatherGrain(),'repeat');
    c.fillRect(0,0,w*2,boardHeight*2);
    c.restore();
    const groove=new Path2D();
    groove.roundRect(42,19,398,530,24);
    c.save();
    c.lineWidth=2.5;c.strokeStyle='#07141599';c.stroke(groove);
    c.translate(0,1.6);c.lineWidth=1;c.strokeStyle='#ffe4a943';c.stroke(groove);
    c.restore();
    for(const y of [42,101,465,524]){
      c.fillStyle='#100c08aa';c.fillRect(0,y,29,8);
      c.fillStyle='#bb9459';c.fillRect(1,y,27,2);c.fillRect(2,y+5,26,1);
    }
    c.lineWidth=8;c.strokeStyle='#110b0899';c.stroke(shape);
    c.lineWidth=1.5;c.strokeStyle='#e3bc76a1';c.stroke(shape);
    const gold=c.createLinearGradient(72,44,408,540);
    for(const [p,col] of [[0,'#ffe5a4'],[.32,'#d4a05b'],[.49,'#ffe6a7'],[.82,'#c39151'],[1,'#efd092']])
      gold.addColorStop(p,col);
    c.save();c.translate(0,1.6);tooling(c,front,'#0c1416');c.restore();
    c.save();tooling(c,front,gold);c.restore();
    return cache[name]=c.canvas;
  }

  // One rigid board, two opaque faces and a narrow edge. The other half
  // stays fixed, with the ribbon anchored under the spine throughout.
  function hinge(figure,inside,outside,side){
    const rig=document.createElement('div'),board=document.createElement('div');
    rig.className='sketch-hard '+(side<0?'front':'back');
    board.className='sketch-board';
    rig.setAttribute('aria-hidden','true');
    const block=canvas(w*2,h),lining=canvas(w,boardHeight),cover=canvas(w,boardHeight);
    const fixed=side<0?w:0;
    block.drawImage(inside,fixed*2,0,w*2,boardHeight*2,fixed,0,w,boardHeight);
    block.drawImage(outside,0,boardHeight*2,w*2,(h-boardHeight)*2,fixed,boardHeight,w,h-boardHeight);
    lining.drawImage(inside,-(w-fixed),0,2*w,h);
    cover.drawImage(outside,0,0,w,h);
    board.append(lining.canvas,cover.canvas);
    const shadow=document.createElement('div');
    shadow.className='sketch-cast';
    rig.append(block.canvas,shadow,board);
    figure.append(rig);
    const depth=figure.clientWidth*3.5;
    rig.style.perspective=depth+'px';
    rig.style.transformOrigin=(side<0?'75%':'25%')+' 50%';
    function draw(t){
      const angle=Math.acos(H.clamp(1-2*t,-1,1)),lift=Math.sin(angle);
      // Bring the resting half to the centre as the boards meet.
      rig.style.translate=side*25*t+'% 0';
      board.style.transform='rotateY('+(-side*angle)+'rad)';
      board.style.setProperty('--dim',String(.42*lift));
      shadow.style.opacity=String(lift*.7);
      shadow.style.transform='scaleX('+(t*.88+.12)+')';
    }
    return {draw,rig,remove:()=>rig.remove()};
  }
  H.bookCover={w,h,paths,bitmap,hinge};
})();
