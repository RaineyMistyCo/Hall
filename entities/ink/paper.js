(() => {
  'use strict';
  const H=window.Hall,path=new Path2D();
  path.roundRect(0,0,336,254,12);
  H.inkPaper=H.Paper.define({
    width:336,height:254,stock:'plain',path,pages:['ink.label'],
    assets:{signed:new URL('label.webp?v=c026885ed01e',document.currentScript.src)},
    draw(c,a){
      // Reuse just the cloud engraving. The dedication belongs to the type.
      H.stock.ink(c,'grayscale(80%) contrast(150%) brightness(112%)',a.signed,447,164,509,290,112,25,112,64);
      c.strokeStyle='#334b66';
      for(const inset of [9,15]){
        c.lineWidth=inset===9?2.4:1;
        c.beginPath();c.roundRect(inset,inset,336-2*inset,254-2*inset,5);c.stroke();
      }
      c.fillStyle='#334b66';
      c.fillRect(34,216,156,1);
    }
  });
})();
