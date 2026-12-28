(() => {
  'use strict';
  const H=window.Hall;
  const {piece,circle}=H.shapes;
  const magnification=held=>held?2.2:1.81;
  function covers(item,below,held){
    const center=H.globalPoint(item,item.underlay);
    const {x,y}=H.localPoint(below,center);
    const margin=(item.underlay.r+1)*item.size/(magnification(held)*below.size);
    return x>=-margin && x<=below.w+margin && y>=-margin && y<=below.h+margin;
  }
  function magnify(c,item,items,layout,art,held) {
    const {x,y,r}=item.underlay;
    const center=H.globalPoint(item,item.underlay);
    const zoom=magnification(held)/item.size;
    c.save();
    c.beginPath(); c.arc(x,y,r+1,0,Math.PI*2); c.clip();
    // Re-render the artwork under the lens in its own coordinate system.
    // This keeps the lens sharp on small screens and works for local file URLs.
    c.save();
    c.translate(x,y);
    c.rotate(-item.angle);
    c.scale(zoom,zoom);
    c.translate(-center.x,-center.y);
    c.drawImage(art.wood,0,0,layout.width,layout.height);
    for (const below of items) {
      c.save();
      c.translate(below.x,below.y);
      c.rotate(below.angle); c.scale(below.size,below.size);
      c.translate(-below.w/2,-below.h/2);
      H.drawFace(c,below);
      c.restore();
    }
    c.restore();
    const glass=c.createRadialGradient(x,y,12,x,y,r);
    glass.addColorStop(0,'#ffe9a502'); glass.addColorStop(.8,'#87c4c418'); glass.addColorStop(1,'#2d464885');
    c.fillStyle=glass;c.fillRect(x-r,y-r,r*2,r*2);
    c.translate(x,y);c.rotate(-.5); c.fillStyle='#ffffff86';
    c.fillRect(0,-73,33,16);c.fillRect(-10,-73,6,16);
    c.restore();
  }
  const lens = { x:222, y:102, r:87 };
  const ring = circle(lens.x,lens.y,101);
  ring.addPath(circle(lens.x,lens.y,lens.r));
  const handle = new Path2D('M0 345L104 207 Q105 196 120 192 Q118 180 135 182 L146 169 L171 189 L160 199 Q164 210 150 212 Q153 229 136 234 L35 373Q-2 378 0 345Z');
  const brass = new Path2D();
  brass.addPath(handle); brass.addPath(ring);
  const item=piece('lens','放大镜 · 拖动观察',324,378,brass,(c,a)=>{
    c.save();
    c.translate(120,217); c.rotate(.66);
    const g=c.createLinearGradient(-24,0,24,0);
    ['#200f06','#7c3019','#af6640','#622617','#351607','#200e05'].forEach((s,i)=>g.addColorStop(i/5,s));
    c.fillStyle=g; c.fillRect(-36,-10,72,235);
    c.restore();
    c.drawImage(a.original,-146,-651);
  },{
    underlay:{...lens,covers,draw:magnify},hit:circle(lens.x,lens.y,101),
    detail:1.65,properties:H.portable,
    interact(p,ctx){return {tap:()=>ctx.activate(observe)};}
  });
  const observe={
    owner:item,usage:'移动观察 · 点按放下',
    follow(point,ctx){
      const center=H.globalPoint(item,lens);
      ctx.moveBy(point.x-center.x,point.y-center.y);
    }
  };
})();
