(() => {
  'use strict';
  const H=window.Hall;
  // Cut a centred rectangle in card coordinates. The desk pose and the
  // engraving use the same 1.8° rotation, including on the reverse.
  const path=new Path2D(),cut=new Path2D();
  cut.roundRect(-319,-181,638,362,6);
  path.addPath(cut,new DOMMatrix().translate(326,192).rotate(1.8));
  const stock={
    width:652,height:384,stock:'card',
    path,straighten:-1.8,crop:[638,362],
    assets:{original:'art/original.webp',stationery:'art/stationery.webp'}
  };
  function align(c){
    c.translate(326,192);c.rotate(Math.PI/100);c.translate(-326,-192);
  }
  function rules(c,page,color){
    if(!page.data.anchor)return;
    const {left,top,width,height,textWidth,rule}=page.data.anchor;
    const gap=textWidth/2+20,span=Math.min(rule,width/2-gap);
    if(span<=0)return;
    c.fillStyle=color;
    for(const side of [-1,1])c.fillRect(left+width/2+side*gap,top+height/2-.5,side*span,1);
  }
  const front=H.Paper.define({...stock,pages:['card.front'],draw(c,a,resolve){
    // Only the engraving survives the crop. Lettering comes from the plate.
    align(c);
    rules(c,resolve('card.front'),'#3c261b');
    c.strokeStyle='#52341f';
    for(const inset of [0,6]){
      c.lineWidth=inset ? .85 : 1.5;
      c.strokeRect(28+inset,26+inset,596-2*inset,332-2*inset);
    }
    c.beginPath();c.rect(145,32,360,161);c.clip();
    c.translate(326,192);c.rotate(-Math.PI/100);c.translate(-326,-192);
    H.stock.ink(c,'saturate(45%) contrast(130%) brightness(114%)',a.original,-462,-274);
  }});
  const back=H.Paper.define({...stock,pages:['card.back'],draw(c,a,resolve){
    align(c);
    rules(c,resolve('card.back'),'#84321e');
    // Keep the marginal engraving and the landscape clear of the writing field.
    c.beginPath();c.rect(4,9,644,366);c.rect(22,50,608,258);c.clip('evenodd');
    H.stock.ink(c,'grayscale(100%) sepia(20%) contrast(151%) brightness(104%)',a.stationery,4,9,644,366);
  }});
  H.cardPaper={front,back};
})();
