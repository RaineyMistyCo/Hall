(() => {
  'use strict';
  const H=window.Hall;
  const parts=new Image(),side=new Image();
  parts.src=new URL('wood-parts.webp',document.currentScript.src);
  side.src=new URL('round-wood.webp',document.currentScript.src);
  const d=107,r=d/2;
  const path=H.shapes.circle(r,r,r);
  function handleShadow(c){
    const shade=c.createRadialGradient(5,8,22,5,8,42);
    shade.addColorStop(0,'#260900a8');
    shade.addColorStop(.55,'#26090075');
    shade.addColorStop(1,'#26090000');
    c.fillStyle=shade;
    c.fillRect(-r,-r,d,d);
  }
  function handleLight(c){
    // Only the curved annulus catches the specular light. Keep the cut face flat.
    c.save();
    const curve=H.shapes.circle(0,0,33.8);
    curve.addPath(H.shapes.circle(0,0,21));
    c.clip(curve,'evenodd');
    const tone=c.createRadialGradient(-13,-22,2,-10,-17,53);
    tone.addColorStop(0,'#ffddb765');
    tone.addColorStop(.28,'#f09e5412');
    tone.addColorStop(.58,'#45120550');
    tone.addColorStop(1,'#1a0501b5');
    c.fillStyle=tone;c.fillRect(-34,-34,68,68);
    c.translate(-13,-21.5);c.rotate(-.54);c.scale(1.65,1);
    const gleam=c.createRadialGradient(0,0,0,0,0,7);
    gleam.addColorStop(0,'#fff9f4de');
    gleam.addColorStop(.45,'#fff6ec78');
    gleam.addColorStop(1,'#fff0de00');
    c.fillStyle=gleam;c.fillRect(-7,-7,14,14);
    c.restore();
  }
  function relief(c,design,layers,angle=0){
    for(const [color,dy] of layers){
      c.save();
      c.translate(Math.sin(angle)*dy,Math.cos(angle)*dy);
      c.strokeStyle=c.fillStyle=color;
      design.draw(c);
      c.restore();
    }
  }
  // In the side view the back of the cap faces away. Cut a straight chord
  // in the same frame as the rubber face, perpendicular to the handle axis.
  const axis=Math.atan2(1485-1239,662-211);
  // The projected silhouette reaches -166. Only the final six pixels of
  // the sphere are lost at this viewing angle, not the full overhead cap.
  const cut=-160;
  function held(design){
    const silhouette=new Path2D('M124 7L141 16Q151 44 124 61Q104 71 98 84Q116 98 112 118L100 152C87 191 -9 156 4 113L19 85Q27 74 50 79Q68 67 69 42Q67 6 102 4Q115 2 124 7Z');
    return {w:144,h:176,path:silhouette,draw(c,angle=0){
      c.save();
      c.scale(144/648,176/792);
      c.translate(-1016,-30);
      c.save();
      c.translate(1485,211);
      c.rotate(axis);
      c.beginPath();c.rect(-1000,cut,2000,1200);c.clip();
      c.rotate(-axis);
      c.drawImage(side,-1485,-211);
      c.rotate(axis);
      c.globalCompositeOperation='source-atop';
      c.fillStyle='#421802';c.fillRect(-47,cut,94,3);
      c.fillStyle='#ecab66';c.fillRect(-42,cut+3,84,1.5);
      c.restore();
      c.translate(1239,662);
      c.rotate(axis);
      // At zero, express the print in the handle frame and flip it over
      // the long rim of the die. Then spin with the guide before projection.
      c.scale(3.10,1.93);
      c.rotate(angle);
      c.scale(1,-1);
      c.rotate(-axis);
      // Keep the relief light fixed along the handle through the same flip.
      relief(c,design,[['#541512',2.4],['#ff9c72',-1.1],['#c44930',0]],Math.PI-axis-angle);
      c.restore();
    }};
  }
  H.roundWood={
    diameter:d,path,held,ready:Promise.all([parts.decode(),side.decode()]),
    paint(c){c.drawImage(parts,68,52,746,769,0,0,d,d);},
    top(c,design,angle){
      c.save();
      c.clip(path);
      c.translate(r,r);
      // Light stays in desk space while the grain and engraving turn.
      c.save();c.rotate(-angle);handleShadow(c);c.restore();
      c.drawImage(parts,952,70,715,742,-34,-34,68,68);
      c.save();c.rotate(-angle);handleLight(c);c.restore();
      c.scale(.335,.335);
      relief(c,design,[['#ffe5ab',2],['#4c1d07',0]],angle);
      c.restore();
    }
  };
})();
