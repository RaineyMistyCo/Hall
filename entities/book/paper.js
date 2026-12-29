// The spine and corners follow the inner rim of the painted book.
(() => {
  'use strict';
  const H=window.Hall;
  const x=458,y=280,width=420,top=282;
  const page=new Path2D('M0 -265 Q12 -273 57 -273 L394 -273 Q420 -273 420 -247 L420 247 Q420 274 394 274 L52 274 Q14 274 0 281 Z');
  // Only the two sheets hide a tucked insert. The boards and the lower
  // edges of the page block remain behind the visible tips.
  const sheets=new Path2D();
  for(const side of [-1,1])sheets.addPath(page,new DOMMatrix().translate(x,y).scale(side,1));
  function binding(c,side){
    c.translate(x,y);c.scale(side,1);
  }
  function spread(c,side){
    c.scale(side,1);c.translate(-x,-y);
  }
  function local(px,py){
    return {x:px-x,y:py-y};
  }
  function layer(w,h,scale){
    const node=document.createElement('canvas');
    node.width=Math.ceil(w*scale);node.height=Math.ceil(h*scale);
    const c=node.getContext('2d');
    c.scale(node.width/w,node.height/h);
    return c;
  }
  // A revealed insert passes from the curl canvas to the resting canvas.
  // Share both the backing pixels and the CSS bounds, including after resize.
  function overlay(figure,bleed){
    const w=2*H.bookCover.w,h=H.bookCover.h;
    const width=w+2*bleed,height=h+2*bleed;
    const scale=Math.min(2,devicePixelRatio*figure.clientWidth/w);
    function create(wrapper){
      const c=layer(width,height,scale);
      const node=wrapper || c.canvas;
      Object.assign(node.style,{
        left:-100*bleed/w+'%',top:-100*bleed/h+'%',
        width:100*width/w+'%',height:100*height/h+'%'
      });
      if(wrapper)wrapper.append(c.canvas);
      c.translate(bleed,bleed);
      return c;
    }
    return {create,width,height,scale};
  }
  // Keep the back in material coordinates. Its print comes from the opposite
  // half of the destination spread, including the ink belonging to that half.
  function reverse(target,side,w,h){
    const c=layer(width,top*2,2);
    c.translate(0,top);
    c.clip(page);
    spread(c,-side);
    c.drawImage(target,0,0,w,h);
    return c.canvas;
  }
  const pad=48;
  function shadow(){
    const c=layer(width+2*pad,2*(top+pad),1);
    c.translate(pad,top+pad);
    c.shadowBlur=27;c.shadowColor='#2d1005a6';
    c.shadowOffsetX=8;c.shadowOffsetY=10;
    c.fillStyle='#331706';c.fill(page);
    return c.canvas;
  }
  const shade=shadow();
  // Bisect the path of the gripped edge. Bound the slant so the crease
  // cannot pull the stitched edge of the sheet away from the binding.
  function fold(t,grip,dy){
    const lift=Math.sin(Math.PI*t);
    const pull=H.clamp(grip*.18*lift-dy,-92,92);
    const slope=pull/(2*width*t);
    const gap=top-Math.sign(slope)*grip;
    const max=2*width*(1-t)/(gap+Math.hypot(gap,2*width*Math.sqrt(t*(1-t))));
    const s=Math.sign(slope)*Math.min(Math.abs(slope),max*.88,2*width*t/gap,1.15);
    const angle=Math.atan(s);
    const distance=(width*(1-t)+s*grip-width*t*s*s)*Math.cos(angle);
    const room=distance-top*Math.abs(Math.sin(angle));
    const radius=Math.max(0,Math.min(62*lift,room*2/Math.PI));
    // In the rotated frame this is the visible seam between the curled
    // back and the newly exposed sheet. The same seam pushes loose inserts.
    const arc=radius*Math.PI/2,edge=radius-arc;
    return {angle,distance,radius,lift,arc,edge};
  }

  function turn(figure,book,target,side,grid=overlay(figure,100)){
    const {w,h}=book;
    const back=reverse(target,side,w,h);
    const {scale}=grid,span=1100;
    const c=grid.create();
    const node=c.canvas;
    node.className='sketch-leaf';
    node.setAttribute('aria-hidden','true');
    figure.append(node);
    binding(c,side);
    function band(left,right){
      c.beginPath();c.rect(left,-span,right-left,span*2);c.clip();
    }
    function draw(t,grip,dy,now,reveal){
      c.clearRect(-span,-span,span*2,span*2);
      if(t<=0)return;
      const {angle,distance,radius,lift,arc,edge}=fold(t,grip,dy);
      c.save();
      c.rotate(angle);c.translate(distance,0);
      // Along the crease normal, material at distance u wraps around a
      // cylinder. Its projected coordinate is R*cos(u/R) - pi*R/2.
      // The rest is flat, so all readable type there gets a single rigid draw.
      function strip(left,right,u,v){
        c.save();
        band(left-.65/scale,right);
        c.translate(left,0);c.scale((right-left)/(v-u),1);c.translate(-u-distance,0);
        c.rotate(-angle);
        c.drawImage(back,0,-top,width,top*2);
        c.restore();
      }
      strip(-span,-arc,span,arc);
      const n=Math.ceil(radius*scale/2.5);
      for(let i=0;i<n;i++){
        const a=i/n,b=(i+1)/n;
        strip(radius*a-arc,radius*b-arc,radius*Math.acos(a),radius*Math.acos(b));
      }
      // Light and shade follow the changing normal, independent of the art.
      c.save();
      c.globalCompositeOperation='source-atop';
      const sheen=c.createLinearGradient(edge-2*radius-1,0,edge,0);
      for(const [at,color] of [[0,'#ffedc600'],[.46,'#fff4cf38'],[.72,'#ffeac40a'],
        [.92,'#70300b35'],[1,'#3d170c86']])sheen.addColorStop(at,color);
      c.fillStyle=sheen;c.fillRect(-span,-span,span,span*2);
      c.restore();
      c.save();
      band(-span,edge);c.globalCompositeOperation='destination-over';
      c.globalAlpha=.75*lift;
      c.scale(-1,1);c.translate(-distance,0);c.rotate(-angle);
      c.drawImage(shade,-pad,-top-pad);
      c.restore();
      // Only uncover the destination beyond the roll. Keep the stationary
      // page, cover, fore-edge and ribbon exactly where they were.
      const cast=c.createLinearGradient(edge,0,edge+radius*1.8+1,0);
      cast.addColorStop(0,'#36130080');cast.addColorStop(.32,'#58270e44');cast.addColorStop(1,'#58270e00');
      c.save();
      band(edge-.4/scale,span);
      c.translate(-distance,0);c.rotate(-angle);
      c.save();c.clip(page);spread(c,side);c.drawImage(target,0,0,w,h);c.restore();
      // The protruding part is already visible beyond the paper rim.
      c.clip(page);
      if(reveal){
        c.save();spread(c,side);reveal(c);c.restore();
      }
      c.rotate(angle);c.translate(distance,0);
      c.fillStyle=cast;c.fillRect(edge,-span,span,span*2);
      c.restore();
      c.restore();
    }
    return {draw,remove:()=>node.remove()};
  }
  H.bookPaper={width,top,local,page,sheets,binding,fold,overlay,turn};
})();
