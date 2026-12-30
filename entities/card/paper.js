(() => {
  'use strict';
  const H=window.Hall;
  const path=new Path2D();
  path.addPath(new Path2D('M484 282 Q484 275 491 275 L1104 295 Q1113 295 1112 303 L1103 649 Q1103 657 1095 656 L470 637 Q462 637 463 629 Z'),new DOMMatrix().translate(-462,-274));
  const stock={
    width:652,height:384,stock:'card',
    path,straighten:-1.8,crop:[644,370],
    assets:{original:'art/original.webp',stationery:'art/stationery.webp'}
  };
  function align(c){
    c.translate(326,192);c.rotate(Math.PI/100);c.translate(-326,-192);
  }
  const front=H.Paper.define({...stock,pages:['card.front'],draw(c,a){
    // Only the engraving survives the crop. Lettering comes from the plate.
    align(c);
    c.strokeStyle='#52341f';
    for(const inset of [0,6]){
      c.lineWidth=inset ? .85 : 1.5;
      c.strokeRect(28+inset,26+inset,596-2*inset,332-2*inset);
    }
    c.beginPath();c.rect(145,32,360,161);c.clip();
    c.translate(326,192);c.rotate(-Math.PI/100);c.translate(-326,-192);
    H.stock.ink(c,'saturate(45%) contrast(130%) brightness(114%)',a.original,-462,-274);
  }});
  const back=H.Paper.define({...stock,pages:['card.back'],draw(c,a){
    align(c);
    H.stock.ink(c,'saturate(50%) contrast(116%) brightness(108%)',a.stationery,4,9,644,366);
  }});
  H.cardPaper={front,back};
})();
