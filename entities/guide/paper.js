(() => {
  'use strict';
  const H=window.Hall,w=172,h=246;
  H.guideCover=H.Paper.define({
    width:w,height:h,path:H.shapes.deckle(w,h),stock:'card',pages:['guide.cover'],
    draw(c){
      const teal='#204d42',brass='#a37837';
      c.strokeStyle=teal;c.lineWidth=5;c.strokeRect(6,6,w-12,h-12);
      c.strokeStyle=brass;c.lineWidth=1;c.strokeRect(12,12,w-24,h-24);
      c.translate(w/2,92);
      for(const r of [33,37,42]){
        c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();
      }
      for(let i=0;i<32;i++){
        c.beginPath();c.moveTo(0,37);c.lineTo(0,40);c.stroke();
        c.rotate(Math.PI/16);
      }
      for(let i=0;i<8;i++){
        const r=i%2?24:46;
        c.beginPath();c.moveTo(-7,0);c.lineTo(0,-r);c.lineTo(7,0);
        c.fillStyle=i?teal:'#9c361d';c.fill();
        c.beginPath();c.moveTo(0,0);c.lineTo(0,-r);c.lineTo(7,0);
        c.fillStyle='#ce9852';c.fill();c.rotate(Math.PI/4);
      }
      c.beginPath();c.arc(0,0,5,0,2*Math.PI);c.fillStyle='#f8e2ad';c.fill();c.stroke();
    }
  });
})();
