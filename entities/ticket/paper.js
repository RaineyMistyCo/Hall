(() => {
  'use strict';
  const H=window.Hall;
  const path=H.shapes.deckle(206,108);
  const stock={
    width:206,height:108,
    assets:{original:'art/original.webp',stationery:'art/stationery.webp'},
    path
  };
  const front=H.Paper.define({...stock,pages:['ticket.front'],draw(c,a){
    c.fillStyle='#ffe9c9';c.fillRect(-3,-3,212,115);
    c.save();
    c.beginPath();c.rect(17,6,173,35);c.clip();
    c.rotate(.18);c.translate(-138,-36);
    c.drawImage(a.original,130,0,220,76,130,0,220,76);
    c.restore();
    c.drawImage(a.stationery,200,120,490,148,-1,41,210,67);
    c.strokeStyle='#a43f22';c.lineWidth=1.5;c.strokeRect(7,7,192,94);
  }});
  const back=H.Paper.define({...stock,pages:['ticket.back'],draw(c,a){
    c.drawImage(a.stationery,380,215,445,233,0,0,206,108);
    c.strokeStyle='#a43f22';c.lineWidth=1.5;c.strokeRect(6,6,194,96);
    c.setLineDash([4,3]);c.lineWidth=1;
    c.beginPath();c.moveTo(165,6);c.lineTo(165,102);c.stroke();
  }});
  H.ticketPaper={front,back};
})();
