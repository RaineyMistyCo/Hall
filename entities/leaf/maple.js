(() => {
  'use strict';
  Hall.leaf({
    id:'maple',name:'枫叶',w:192,h:210,
    art:{file:'maple',x:612,y:1239,scale:.1575},
    stem:{x:96,y:202,dx:0,dy:-60},spine:194,
    colors:['#722415','#ffac5e','#841c12'],
    underside(c,painting,w,h){
      // Lighten the dark pigments towards amber while preserving the vein network.
      const wash=c.createLinearGradient(0,0,w*.4,h);
      wash.addColorStop(0,'#5a441a');
      wash.addColorStop(.67,'#797522');
      wash.addColorStop(1,'#391709');
      c.globalCompositeOperation='screen';
      c.fillStyle=wash;c.fillRect(0,0,w,h);
      c.globalCompositeOperation='destination-in';
      c.drawImage(painting,0,0,w,h);
    }
  });
})();
