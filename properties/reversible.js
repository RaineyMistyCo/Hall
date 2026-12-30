// Both sides share one pose and keep their marks separate.
(() => {
  'use strict';
  const H=window.Hall;
  const turning=new WeakMap();
  function flip(face,shadow,back,factor){
    turning.get(face)?.();
    // Keep the previous pixels only until the sheet turns edge-on.
    const old=face.cloneNode();
    old.getContext('2d').drawImage(face,0,0);
    face.after(old);
    const sign=back?1:-1,half=145;
    const {mirrorAxis:axis,edge}=this.properties.reversible;
    const rim=edge?.(factor);
    if(rim)face.before(rim);
    const x=axis?(axis.x-this.w/2)*factor:0,y=axis?(axis.y-this.h/2)*factor:0;
    const pose=a=>axis?
      `translate(${x}px,${y}px) perspective(1400px) rotate3d(${-axis.dx},${-axis.dy},0,${sign*a}deg) translate(${-x}px,${-y}px)`:
      'perspective(1400px) rotateY('+sign*a+'deg)';
    const out=old.animate({transform:[pose(0),pose(90)]},
      {duration:half,easing:'ease-in',fill:'forwards'});
    out.onfinish=out.oncancel=()=>old.remove();
    const enter=face.animate({transform:[pose(-90),pose(0)]},
      {duration:half,delay:half,easing:'ease-out',fill:'backwards'});
    // The shadow canvas already contains the destination silhouette. A half
    // turn recovers the previous outline, then follows the same arc as the face.
    // Append the turn after the light offset, so the offset stays in desk space.
    const shade=axis?shadow.animate([
      {transform:pose(-180),easing:'ease-in'},
      {transform:pose(-90),easing:'ease-out'},
      {transform:pose(0)}
    ],{duration:half*2,composite:'add'}):shadow.animate({scale:['1 1','0.02 1','1 1']},half*2);
    const fade=shadow.animate({opacity:[1,.36,1]},half*2);
    turning.set(face,()=>{
      rim?.remove();old.remove();out.cancel();enter.cancel();shade.cancel();fade.cancel();
    });
    enter.onfinish=()=>{rim?.remove();turning.delete(face);};
  }
  // Maps and notes have their own flipping gesture, but the same saved side.
  H.properties.twoSided=item=>item.addBehavior({
    serialize(state,record){
      if(typeof state.reverse==='boolean')record.reverse=state.reverse;
      delete state.reverse;
    },
    deserialize(state,record){
      const side=record.reverse ?? state.reverse;
      if(typeof side==='boolean')state.reverse=side;
      else delete state.reverse;
    }
  });
  H.properties.reversible=(item,{paint,links=[],description,front,flip:transition=flip})=>{
    H.properties.twoSided(item);
    item.paintBack=paint;
    item.faceLabel=()=>(item.state.reverse?description:front?.description) || item.name;
    item.controls={get pressed(){return !!item.state.reverse;}};
    item.flip=transition;
    item.setSide=back=>{
      item.state.reverse=back;
      item.invalidate();
    };
    item.addBehavior({
      interact(p,ctx,intent){
        const back=item.state.reverse;
        const sideLinks=back?links:front?.links;
        const link=intent==='pointer' && sideLinks?.find(({rect:[x,y,w,h]})=>
          p.x>=x && p.x<=x+w && p.y>=y && p.y<=y+h);
        if(link)return {cursor:'pointer',hint:link.label,tap:()=>H.followLink(link,ctx)};
        const joined=ctx.joined();
        const turn=side=>ctx.edit(()=>{ctx.raise();item.setSide(side);});
        if(joined)return {hint:'已夹住 · 拖动整叠'};
        return {
          hint:item.name.split(' · ')[0]+(back?' · 翻回正面':' · 翻面'),
          tap:()=>turn(!back)
        };
      }
    });
  };
})();
