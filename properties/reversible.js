// Both sides share one pose and keep their marks separate.
(() => {
  'use strict';
  const H=window.Hall;
  const turning=new WeakMap();
  function flip(face,shadow,back){
    turning.get(face)?.();
    // Keep the previous pixels only until the sheet turns edge-on.
    const old=face.cloneNode();
    old.getContext('2d').drawImage(face,0,0);
    face.after(old);
    const sign=back?1:-1,half=145;
    const pose=a=>'perspective(1400px) rotateY('+sign*a+'deg)';
    const out=old.animate({transform:[pose(0),pose(90)]},
      {duration:half,easing:'ease-in',fill:'forwards'});
    out.onfinish=out.oncancel=()=>old.remove();
    const enter=face.animate({transform:[pose(-90),pose(0)]},
      {duration:half,delay:half,easing:'ease-out',fill:'backwards'});
    const shade=shadow.animate({scale:['1 1','0.02 1','1 1'],opacity:[1,.36,1]},
      {duration:half*2});
    turning.set(face,()=>{old.remove();out.cancel();enter.cancel();shade.cancel();});
    enter.onfinish=()=>turning.delete(face);
  }
  H.properties.reversible=(item,{paint,links,description})=>{
    item.paintBack=paint;
    item.backLinks=links;
    item.backDescription=description;
    item.flip=flip;
    item.setSide=back=>{
      item.state.reverse=back;
      item.invalidate();
    };
    item.interact=(p,ctx)=>{
      const back=item.state.reverse;
      const link=back && links.find(({rect:[x,y,w,h]})=>
        p.x>=x && p.x<=x+w && p.y>=y && p.y<=y+h);
      if(link)return {cursor:'pointer',hint:link.label,tap:()=>link.anchor.click()};
      if(ctx.joined())return {hint:'已夹住 · 拖动整叠'};
      return {
        hint:item.name.split(' · ')[0]+(back?' · 翻回正面':' · 翻面'),
        tap:()=>ctx.edit(()=>{ctx.raise();item.setSide(!back);})
      };
    };
  };
})();
