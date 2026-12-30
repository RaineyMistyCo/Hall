// A pocket foldout. With no authored desk pose it starts in the drawer.
(() => {
  'use strict';
  const H=window.Hall,w=172,h=246;
  const inside=H.page('guide.inside');
  const cover=H.guideCover.print();
  const pages='<div class="plate">'+inside.html+'</div>';
  H.shapes.piece('guide',inside.data.title+' · 展开折页',w,h,cover.path,cover.paint,{
    assets:cover.assets,artScale:3,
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
