(() => {
  'use strict';
  const H=window.Hall,stock={width:163,height:161,stock:'plain',path:H.shapes.deckle(163,161)};
  const front=H.Paper.define({...stock,pages:['note.front'],draw(c){
    c.translate(125,34);c.rotate(.19);c.scale(.4,.4);
    c.strokeStyle='#a03d28';H.rainCloud.draw(c);
  }});
  const back=H.Paper.define({...stock,pages:['note.back'],draw(c){
    c.strokeStyle='#92734e8c';c.lineWidth=.7;
    for(let y=48;y<156;y+=21){c.beginPath();c.moveTo(12,y);c.lineTo(151,y);c.stroke();}
  }});
  H.notePaper={front,back};
})();
