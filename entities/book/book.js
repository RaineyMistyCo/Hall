(() => {
  'use strict';
  const H=window.Hall;
  const {piece}=H.shapes;
  const book=piece('book','手稿 · 机械鸟',916,610,new Path2D(
    'M0 45 Q0 1 46 1 L420 1 Q447 1 458 7 Q472 1 497 1 L870 1 Q916 1 916 47 L916 527 Q916 574 871 574 L472 574 L472 606 L460 601 L449 606 L448 574 L43 574 Q1 574 0 529Z'),
    (c,a)=>c.drawImage(a.book,30,31,1476,983,0,0,916,610),{
      properties:{...H.portable,...H.paper},state:{page:0},
      page(){return pages[this.state.page] || this;},
      drawSide(c){
        if(this.surface===this)return false;
        c.drawImage(this.bitmap,0,0,this.w,this.h);
        c.save();
        const g=c.createLinearGradient(0,0,this.w,0);
        for(const [x,color] of [[0,'#e4bd86'],[.08,'#fae3b9'],[.43,'#f5dcb3'],[.5,'#aa7747'],
          [.54,'#e9ca9b'],[.65,'#fae4be'],[1,'#eed1a4']])g.addColorStop(x,color);
        c.fillStyle=g;
        c.beginPath();c.roundRect(17,14,882,536,28);c.fill();
        c.strokeStyle='#8e5f3445';c.lineWidth=1;
        for(const x of [51,491]){
          for(let y=82;y<505;y+=26)c.strokeRect(x,y,372,.2);
          if(this.state.page===2)for(let j=x;j<x+374;j+=26)c.strokeRect(j,82,.2,416);
        }
        c.fillStyle='#80552d';c.font='italic 18px Georgia';
        c.fillText('RaineyMisty & Co.',52,56);
        c.fillText('No. 0'+(this.state.page+1),810,56);
        c.restore();
        return true;
      },
      interact(p,ctx){return {tap:()=>read(ctx)};}
    });
  const pages=[book,H.page(book,'lines',H.paper),H.page(book,'grid',H.paper)];

  function read(ctx){
    const view=ctx.show('sketch','<h2 id="title" class="sr">机械鸟手稿</h2><figure></figure>');
    const {root,signal}=view;
    const figure=root.querySelector('figure');
    function refresh(incremental=false){
      const ctx=book.face.getContext('2d');
      if(!H.appendStroke(ctx,book,incremental))H.picture(book,book.face);
    }
    const bar=H.pageTools(view,ctx,[{node:book.face,w:book.w,h:book.h,surface:()=>book.surface,refresh}]);
    const prev=document.createElement('button'),next=document.createElement('button');
    prev.textContent='‹ 上一页';next.textContent='下一页 ›';
    bar.prepend(prev);bar.append(next);
    function update(){
      prev.disabled=!book.state.page;
      next.disabled=book.state.page===pages.length-1;
    }
    let leaf;
    function turn(step){
      const target=book.state.page+step;
      if(!pages[target] || leaf)return;
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
        leaf=document.createElement('canvas');
        leaf.width=book.w;leaf.height=2*book.h;leaf.className='sketch-leaf';
        const side=step>0?'right':'left';
        leaf.style[side]='0';
        leaf.style.transformOrigin=step>0?'left':'right';
        leaf.getContext('2d').drawImage(book.face,step>0?-book.w:0,0);
        figure.append(leaf);
        const animation=leaf.animate([
          {transform:'rotateY(0deg)'},
          {transform:`rotateY(${-step*86}deg)`,filter:'brightness(.75)',opacity:1},
          {transform:`rotateY(${-step*176}deg)`,opacity:0}
        ],{duration:410,easing:'ease-in-out'});
        animation.onfinish=()=>{leaf?.remove();leaf=null;};
      }
      ctx.edit(()=>{book.state.page=target;book.revision++;});
      refresh();update();
    }
    update();
    prev.onclick=()=>turn(-1);next.onclick=()=>turn(1);
    view.viewer.addEventListener('keydown',e=>{
      if(['ArrowLeft','ArrowRight'].includes(e.key)){
        e.preventDefault();turn(e.key==='ArrowRight'?1:-1);
      }
    },{signal});
    signal.addEventListener('abort',()=>leaf?.remove());
  }
})();
