// A pocket foldout. With no authored desk pose it starts in the drawer.
(() => {
  'use strict';
  const H=window.Hall,w=172,h=246;
  const inside=H.page('guide.inside');
  function cover(c){
    const green='#244a42',gold='#dcbb76',cream='#f9e9c4';
    H.stock.paint(c,'card',w,h);
    c.save();c.globalCompositeOperation='multiply';
    c.fillStyle=green;c.fillRect(5,3,w-7,h-6);
    c.restore();
    c.strokeStyle=gold;
    for(const m of [10,13])c.strokeRect(m,m,w-2*m,h-2*m);
    c.textAlign='center';c.fillStyle=gold;
    c.font='12px Georgia';c.fillText(H.publisher,w/2,37,144);
    c.save();c.translate(w/2,99);
    for(const r of [34,39]){
      c.beginPath();c.arc(0,0,r,0,2*Math.PI);c.stroke();
    }
    for(let i=0;i<8;i++){
      const r=i%2?24:44;
      c.beginPath();c.moveTo(-6,0);c.lineTo(0,-r);c.lineTo(6,0);
      c.fillStyle=i%2?gold:cream;c.fill();
      c.beginPath();c.moveTo(0,0);c.lineTo(0,-r);c.lineTo(6,0);
      c.fillStyle='#b68049';c.fill();
      c.rotate(Math.PI/4);
    }
    c.beginPath();c.arc(0,0,5,0,2*Math.PI);c.fillStyle='#922f21';c.fill();c.stroke();
    c.restore();
    c.fillStyle=cream;c.font='bold 27px "Songti SC",SimSun,serif';c.fillText(inside.data.title,w/2,180,146);
    c.fillStyle=gold;c.font='italic 16px Georgia';c.fillText('A Visitor’s Guide',w/2,207);
    const fold=c.createLinearGradient(4,0,20,0);
    fold.addColorStop(0,'#090d0a96');fold.addColorStop(.32,'#fff3c32b');fold.addColorStop(1,'transparent');
    c.fillStyle=fold;c.fillRect(4,0,16,h);
  }
  const pages='<div class="plate">'+inside.html+'</div>';
  H.shapes.piece('guide',inside.data.title+' · 展开折页',w,h,H.shapes.deckle(w,h),cover,{
    properties:{...H.portable,flat:true},
    interact(p,ctx){
      return {tap(){
        const {root}=ctx.show('foldout',pages);
        const plate=root.querySelector('.plate');
        plate.classList.add('fold-paper');
        plate.style.position='relative';
        plate.style.background=H.stock.background('plain');
        if(inside.css){
          const sheet=document.createElement('style');
          sheet.textContent=inside.css;
          root.prepend(sheet);
        }
        for(const a of root.querySelectorAll('[data-site]'))a.href=ctx.link(a.dataset.site);
      }};
    }
  });
})();
