(() => {
  'use strict';
  const H=window.Hall;
  const path=new Path2D();
  path.addPath(new Path2D('M484 282 Q484 275 491 275 L1104 295 Q1113 295 1112 303 L1103 649 Q1103 657 1095 656 L470 637 Q462 637 463 629 Z'),new DOMMatrix().translate(-462,-274));
  const stock={
    width:652,height:384,
    path,straighten:-1.8,crop:[644,370],
    assets:{original:'art/original.webp',stationery:'art/stationery.webp'}
  };
  function align(c){
    c.translate(326,192);c.rotate(Math.PI/100);c.translate(-326,-192);
  }
  const front=H.Paper.define({...stock,pages:['card.front'],draw(c,a){
    // Keep the engraved frame, mountain and cloud. Replace the old lettering
    // below the ridge with plain stock warmed to match the original paper.
    c.drawImage(a.original,-462,-274);
    align(c);
    c.drawImage(a.stationery,240,256,565,140,46,195,565,140);
    c.fillStyle='rgba(199,87,8,.076)';c.fillRect(46,195,565,140);
  }});
  const back=H.Paper.define({...stock,pages:['card.back'],draw(c,a){
    c.drawImage(a.stationery,200,120,980,550,0,0,652,384);
    align(c);
    c.drawImage(a.stationery,4,9,644,366);
  }});
  H.cardPaper={front,back};
})();
