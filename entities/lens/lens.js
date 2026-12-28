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
    c.restore();
  }
  const {x,y,r,path,paint,light,ready}=H.lensFrame;
  const lens={x,y,r};
  const item=piece('lens','放大镜 · 拖动观察',324,378,path,paint,{
    ready,drawRelief:light,
    underlay:{...lens,covers,draw:magnify},hit:circle(x,y,101),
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
