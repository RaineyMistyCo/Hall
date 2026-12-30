(() => {
  'use strict';
  const H=window.Hall;
  const path=H.shapes.deckle(206,108);
  const stock={width:206,height:108,stock:'plain',path};
  // The train is linework on the ticket's own paper, including the windows.
  function express(c){
    const line=d=>c.stroke(new Path2D(d));
    c.lineJoin=c.lineCap='round';
    c.strokeStyle=c.fillStyle='#512d1c';c.lineWidth=1.25;
    line('M50 36V23H93V36ZM47 23L51 20H92L96 23ZM50 33H93M47 37H97');
    for(let i=0;i<6;i++)c.strokeRect(53+6.6*i,25,4,5);
    line('M99 36V21H117V36M96 21L99 18H117L120 21ZM102 24H108V31H102ZM111 24H114V31H111Z');
    line('M117 26H146Q152 26 152 31V35H117M125 26V35M140 26V35M149 27V35');
    line('M128 26V23Q131 19 134 23V26M141 26L139 19H147L145 26M138 18H148');
    line('M95 37H154L159 42H150M151 37L154 42M96 34H117');
    c.lineWidth=1;
    for(const [x,r] of [[57,3],[86,3],[105,5],[118,5],[131,5],[146,3]]){
      const y=44-r;
      c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke();
      c.beginPath();c.arc(x,y,1.25,0,Math.PI*2);c.fill();
    }
    c.lineWidth=.8;
    line('M105 39H131L141 36M37 44H169M48 46H158M143 15C136 12 128 17 116 14M134 13H125');
    c.strokeStyle='#a43f22';
    line('M20 30H42M29 33H42M164 30H186M164 33H177');
  }
  const front=H.Paper.define({...stock,pages:['ticket.front'],draw(c){
    express(c);
    c.strokeStyle='#a43f22';c.lineWidth=1.5;c.strokeRect(7,7,192,94);
  }});
  const back=H.Paper.define({...stock,pages:['ticket.back'],draw(c,a){
    c.strokeStyle='#a43f22';c.lineWidth=1.5;c.strokeRect(6,6,194,96);
    c.setLineDash([4,3]);c.lineWidth=1;
    c.beginPath();c.moveTo(165,6);c.lineTo(165,102);c.stroke();
  }});
  H.ticketPaper={front,back};
})();
