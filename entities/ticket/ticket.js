(() => {
  'use strict';
  const H=window.Hall;
  const {piece,deckle}=H.shapes;
  const reversible={
    description:'RaineyMisty & Co. Railway · Hall → Play · 单程 · No. 001',
    links:[{label:'前往游戏室',to:'play',rect:[5,59,160,45]}],
    paint(c,a){
      c.drawImage(a.stationery,380,215,445,233,0,0,206,108);
      c.strokeStyle='#a43f22';c.lineWidth=1.5;c.strokeRect(6,6,194,96);
      c.fillStyle='#77341d';c.textAlign='center';c.font='bold 12px Georgia, serif';
      c.fillText('RaineyMisty & Co. Railway',85,24,146);
      c.font='bold 25px Georgia, serif';c.fillStyle='#432417';
      c.fillText('Hall → Play',85,54);
      c.setLineDash([4,3]);c.lineWidth=1;
      c.beginPath();c.moveTo(165,6);c.lineTo(165,102);c.stroke();
      c.fillStyle='#912e16';c.font='bold 21px "Songti SC", SimSun, serif';
      c.fillText('前往游戏室 ↗',85,85);c.fillRect(19,91,132,1.5);
      c.translate(182,54);c.rotate(Math.PI/2);
      c.font='13px Georgia, "Songti SC", SimSun, serif';c.fillText('单程 · No. 001',0,5,84);
    }
  };
  piece('ticket','车票 · Play',206,108,deckle(206,108),(c,a)=>{
    c.fillStyle='#ffe9c9';c.fillRect(-3,-3,212,115);
    c.save();
    c.beginPath(); c.rect(17,6,173,35); c.clip();
    c.rotate(.18);c.translate(-138,-36);
    c.drawImage(a.original,130,0,220,76,130,0,220,76);
    c.restore();
    c.drawImage(a.stationery,200,120,490,148,-1,41,210,67);
    c.strokeStyle='#a43f22';c.lineWidth=1.5;c.strokeRect(7,7,192,94);
    c.fillStyle='#4a2a1a';c.font='bold 20px Georgia';c.textAlign='center';
    c.fillText('PLAY EXPRESS',103,68);
    c.fillStyle='#993114';c.font='12px monospace';c.fillText('ONE WAY   ·   001',103,88);
  },{
    assets:{original:'art/original.webp',stationery:'art/stationery.webp'},
    properties:{...H.sheet,reversible},state:{reverse:false}
  });
})();
