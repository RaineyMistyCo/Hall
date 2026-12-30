(() => {
  'use strict';
  const H=window.Hall,{W,H:height,w,h}=H.mapFolds;
  const stock={width:W,height,path:H.shapes.deckle(W,height),stock:'plain',
    assets:{map:new URL('map.webp',document.currentScript.src)}};
  function cartouche(c,[x,y,width,height]){
    c.fillStyle='#fbefd2';c.strokeStyle='#664320';c.lineWidth=1;
    c.beginPath();c.roundRect(x-2,y-2,width+4,height+4,8);c.fill();c.stroke();
    c.lineWidth=.5;c.beginPath();c.roundRect(x+1,y+1,width-2,height-2,6);c.stroke();
  }
  const front=H.Paper.define({...stock,pages:['map.front'],draw(c,a,resolve){
    H.stock.ink(c,'brightness(109%)',a.map,5,5,1438,1076,0,0,W,height);
    for(const link of resolve('map.front').links)cartouche(c,link.rect);
    cartouche(c,[580,352,142,64]);
  }});
  const back=H.Paper.define({...stock,pages:['map.back'],draw(c,a){
    c.save();c.translate(W,0);c.scale(-1,1);c.globalAlpha=.062;
    c.drawImage(a.map,5,5,1438,1076,0,0,W,height);c.restore();
    c.strokeStyle='#916639';
    for(const m of [11,15]){c.lineWidth=m===11?1:.5;c.strokeRect(m,m,W-2*m,height-2*m);}
    c.save();c.translate(w/2,83);
    c.beginPath();c.arc(0,0,43,0,2*Math.PI);c.clip();
    H.stock.ink(c,'brightness(112%)',a.map,1244,451,163,163,-44,-44,88,88);c.restore();
    c.beginPath();c.arc(w/2,83,45,0,2*Math.PI);c.stroke();
    for(let i=1;i<6;i++)c.fillRect((i%3)*w+26,(i<3?0:h)+238,214,.6);
    c.setLineDash([3,4]);c.lineWidth=.8;c.strokeStyle='#9c713a92';
    c.beginPath();
    for(const x of [w,2*w]){c.moveTo(x,15);c.lineTo(x,height-15);}
    c.moveTo(15,h);c.lineTo(W-15,h);c.stroke();
  }});
  H.atlasPaper={front,back};
})();
