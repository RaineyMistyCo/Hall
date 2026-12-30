(() => {
  'use strict';
  const H=window.Hall;
  const {piece,deckle}=H.shapes;
  piece('note','便笺 · 翻面',163,161,deckle(163,161),(c,a)=>{
    c.drawImage(a.stationery,500,220,380,370,-3,-3,180,180);
    window.Hall.seal(c,{x:76,y:83,angle:.19,size:1.08,ink:.84});
  },{
    assets:{stationery:'art/stationery.webp'},
    properties:{...H.sheet,twoSided:true},state:{reverse:false},
    drawSide(c){
      if(!this.state.reverse)return false;
      c.save(); c.clip(this.path);
      c.fillStyle='#f6dfb7';c.fillRect(0,0,this.w,this.h);
      c.strokeStyle='#bca58188';c.lineWidth=1;
      for(let y=26;y<this.h;y+=21){c.beginPath();c.moveTo(12,y);c.lineTo(this.w-12,y);c.stroke();}
      c.restore();
      return true;
    },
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
