(() => {
  'use strict';
  const H=window.Hall;
  const {piece,deckle}=H.shapes;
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
    properties:H.sheet,
    interact(p,ctx){
      return {tap:()=>ctx.show('rail',`<div class="ticket-face">
            <div class="kicker">RaineyMisty &amp; Co. Railway</div>
            <h2 id="title">Hall <span>→</span> Play</h2>
            <div class="rail-foot"><span>单程 · No. 001</span>
            <a class="go" href="${ctx.link('play')}">前往游戏室</a></div>
          </div>`)};
    }
  });
})();
