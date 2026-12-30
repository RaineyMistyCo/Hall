(() => {
  'use strict';
  const H=window.Hall;
  const {deckle}=H.shapes;
  const assets={cards:new URL('cards.webp',document.currentScript.src)};
  function stamp(c,a,x,ink){
    // Each stamp carries the scene on the other side of this postcard.
    c.save();
    c.translate(210,58);c.rotate(.065);
    c.fillStyle=c.strokeStyle='#fff6db';c.lineWidth=4;c.setLineDash([3,2]);
    c.fillRect(-32,-39,64,78);c.strokeRect(-32,-39,64,78);
    c.drawImage(a.cards,x+27,157,469,595,-28,-35,56,70);
    c.strokeStyle=ink;c.lineWidth=1.4;c.setLineDash([]);c.strokeRect(-28,-35,56,70);
    c.strokeStyle='#402613a0';
    for(let v=12;v<=26;v+=7){
      c.beginPath();c.moveTo(-64,v);c.bezierCurveTo(-44,v-14,-31,v+14,-9,v);c.stroke();
    }
    c.restore();
  }
  // Crops belong to the illustrated subjects and stay fixed when the letter changes.
  H.postcardPapers=[['train',24],['lake',575],['mill',1126]].map(([id,x])=>{
    const letter='postcards.'+id+'.back';
    const back=H.Paper.define({
      width:266,height:343,stock:'card',assets,path:deckle(266,343),pages:[letter],
      draw(c,a,resolve){
        const {ink,anchor}=resolve(letter).data;
        stamp(c,a,x,ink);
        if(!anchor)return;
        const {left,top,width,height,lineHeight:step}=anchor;
        c.fillStyle='#92653b61';
        if(step>=1)for(let y=step-3;y<height;y+=step)c.fillRect(left,top+y,width,1);
      }
    });
    function front(c,a){
      H.stock.paint(c,back.stock,back.width,back.height);
      H.stock.ink(c,'brightness(113%)',a.cards,x,120,523,703,0,0,back.width,back.height);
    }
    return {id,letter,front,back};
  });
})();
