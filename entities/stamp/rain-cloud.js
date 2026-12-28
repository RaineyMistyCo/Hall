(() => {
  'use strict';
  const H=window.Hall;
  // Geometry only. The same paths can be engraved, embossed or printed.
  H.rainCloud=H.stampDesign('rain-cloud-v1',c=>{
    c.lineWidth=3;
    c.beginPath(); c.arc(0,0,52,0,Math.PI*2); c.stroke();
    c.lineWidth=1.1;
    c.beginPath(); c.arc(0,0,48.5,0,Math.PI*2); c.stroke();
    c.lineWidth=3.4;
    c.stroke(new Path2D('M-32 1 Q-47-11 -28-14 Q-26-26 -15-23 C-7-37 13-33 17-19 Q31-19 32-9 C45-7 40 2 31 2 Q23 1 19 3 Q9 1 1 3 Q-6 1-14 3 Q-23 2-32 1Z'));
    for (const [x,y] of [[-17,13],[0,20],[17,13]]) {
      c.save(); c.translate(x,y); c.lineWidth=2.8;
      c.stroke(new Path2D('M2 -4 C2 2 7 10 0 10 C-7 10 -2 2 2 -4Z')); c.restore();
    }
  });
  // Unlabelled impressions in existing saves and the original note.
  H.imprints.set(undefined,H.rainCloud);
})();
