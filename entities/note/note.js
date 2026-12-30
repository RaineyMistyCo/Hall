(() => {
  'use strict';
  const H=window.Hall;
  const front=H.notePaper.front.print(),back=H.notePaper.back.print();
  H.shapes.piece('note','便笺 · 翻面',163,161,front.path,front.paint,{
    properties:{...H.sheet,twoSided:true},state:{reverse:false},
    assets:{...front.assets,...back.assets},paintBack:back.paint,artScale:3,
    interact(p,ctx){
      if(ctx.joined())return {hint:'已夹住 · 拖动整叠'};
      return {tap:()=>ctx.edit(()=>{
        this.state.reverse=!this.state.reverse;
        this.revision++;
        ctx.raise();
        ctx.say(this.state.reverse?'便笺背面 · 可以用铅笔写字':'便笺正面');
      })};
    }
  });
})();
