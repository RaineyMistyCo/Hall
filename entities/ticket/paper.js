(() => {
  'use strict';
  const H=window.Hall;
  const path=H.shapes.deckle(206,108);
  const stock={
    width:206,height:108,stock:'plain',
    assets:{original:'art/original.webp'},
    path
  };
  const front=H.Paper.define({...stock,pages:['ticket.front'],draw(c,a){
    c.save();
    c.beginPath();c.rect(17,6,173,35);c.clip();
    c.rotate(.18);c.translate(-138,-36);
    H.stock.ink(c,'contrast(140%) brightness(120%)',a.original,130,0,220,76,130,0,220,76);
    c.restore();
    c.strokeStyle='#a43f22';c.lineWidth=1.5;c.strokeRect(7,7,192,94);
  }});
  const back=H.Paper.define({...stock,pages:['ticket.back'],draw(c,a){
    c.strokeStyle='#a43f22';c.lineWidth=1.5;c.strokeRect(6,6,194,96);
    c.setLineDash([4,3]);c.lineWidth=1;
    c.beginPath();c.moveTo(165,6);c.lineTo(165,102);c.stroke();
  }});
  H.ticketPaper={front,back};
})();
