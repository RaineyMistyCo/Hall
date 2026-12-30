(() => {
  'use strict';
  const H=window.Hall,paper=H.bookPaper;
  const stock={width:916,height:610,path:paper.sheets,stock:'plain'};
  // Isolate the plates from the facsimile's marginal handwriting.
  function engraving(c,book,path,x,y,w,h,u,v,width){
    c.save();c.translate(u,v);c.scale(width/w,width/w);c.translate(-x,-y);
    c.clip(new Path2D(path));
    H.stock.ink(c,'grayscale(45%) contrast(142%) brightness(116%)',book,x,y,w,h,x,y,w,h);
    c.restore();
  }
  function drawings(c,a){
    engraving(c,a.book,'M146 102H343V150L360 161L460 211L583 271L745 402L620 451L555 434L627 452L542 490H163V416H285L337 376L276 318L239 280L188 185L146 171Z',
      125,100,620,390,72,127,344);
    engraving(c,a.book,'M110 483H531L625 452L630 538L570 608L417 684L285 769H110Z',
      110,450,520,320,75,370,204);
    engraving(c,a.book,'M543 89H674V215H543Z',543,89,131,126,312,380,95);
    engraving(c,a.book,'M969 850L1004 650L1091 575L1145 522L1210 436H1376L1446 669V792L1205 891L1078 877Z',
      958,436,490,455,686,373,157);
  }
  function stationery(c,grid){
    c.strokeStyle='#84563360';c.lineWidth=.85;
    for(const start of [76,491]){
      c.beginPath();
      for(let y=108;y<=486;y+=27){c.moveTo(start,y);c.lineTo(start+348,y);}
      if(grid)for(let x=0;x<=348;x+=29){c.moveTo(start+x,108);c.lineTo(start+x,486);}
      c.stroke();
    }
  }
  function binding(c){
    for(const side of [-1,1]){
      c.save();paper.binding(c,side);c.clip(paper.page);
      const g=c.createLinearGradient(0,0,paper.width,0);
      for(const [x,color] of [[0,'#502310aa'],[.014,'#92552052'],[.07,'#a6692f16'],
        [.24,'#fff8d630'],[.91,'#d6974f0d'],[1,'#8c4e222c']])g.addColorStop(x,color);
      c.fillStyle=g;c.fillRect(0,-paper.top,paper.width,2*paper.top);
      c.lineWidth=1.8;c.strokeStyle='#794526a0';c.stroke(paper.page);
      c.fillStyle='#5e331b';
      for(let y=-214;y<260;y+=82){c.beginPath();c.arc(0,y,1.8,0,2*Math.PI);c.fill();}
      c.restore();
    }
  }
  H.manuscript=['bird','lines','grid'].map((id,i)=>H.Paper.define({
    ...stock,pages:['book.'+id],finish:binding,
    assets:i?{}:{book:new URL('book.webp',document.currentScript.src)},
    draw:i?c=>stationery(c,i===2):drawings
  }));
})();
