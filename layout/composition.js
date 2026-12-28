// Coordinates describe the centres of objects. Order is back to front.
(() => {
  'use strict';
  const wide = {
    map:[214,778,12], ticket:[243,72,-10], lake:[767,185,-5], train:[526,227,-18],
    mill:[983,247,11], passport:[221,276,0], book:[1568,300,11,.87],
    pencil:[1195,358,0], note:[1214,795,-12], pad:[1508,742,0],
    copper:[748,736,-9], penny:[787,775,0], gear:[1037,858,0],
    leaf:[1000,789,0], clip:[888,786,0], stamp:[1290,644,0],
    lens:[321,840,0], card:[788,466,0]
  };
  const tall = {
    map:[87,1312,12,.90], book:[804,248,10,.74],
    ticket:[225,75,-11,1.05], passport:[178,249,1,.94],
    pencil:[424,222,-4,.89], lake:[406,501,-5,1.02], train:[191,547,-14,1.05],
    mill:[632,549,14,1.04], pad:[666,1327,1,.92], note:[613,1098,-13,.94],
    gear:[435,1351,0,1.03], copper:[561,362,-16], penny:[619,352,24],
    leaf:[295,1076,18,.84], clip:[437,1076,-8], stamp:[703,1035,5,.92],
    lens:[183,1380,0,1.1],card:[415,797,-4,1.09]
  };
  const clamp = (v,min,max)=>Math.max(min,Math.min(v,max));
  Hall.composition = (w,h) => {
    const portrait = w/h < .93;
    const ref = portrait ? tall : wide;
    const W=portrait ? 820 : 1672, H=portrait ? 1500 : 941;
    const scale = Math.min(w/W,h/H);
    const width=w/scale, height=h/scale;
    const gapX=width-W, gapY=height-H;
    const base = {};
    for (const [id,[x,y,degrees,k=1]] of Object.entries(ref)) {
      const stretch = portrait ? Math.min(1.12,1+gapX/1900) : Math.min(1.12,1+gapY/2400);
      base[id]={
        x:x+gapX*clamp((x/W-.5)*1.2+.5,0,1),
        y:y+gapY*clamp((y/H-.5)*1.25+.5,0,1),
        angle:degrees*Math.PI/180, size:k*stretch
      };
    }
    // Preserve the small still life around the lighthouse as the viewport changes.
    base.lens.x=base.map.x+107*base.map.size;
    base.lens.y=base.map.y+62*base.map.size;
    if(portrait) {
      base.lens.x=base.map.x+105*base.map.size;
      base.lens.y=base.map.y+70*base.map.size;
      base.ticket.y+=gapX*.13;
      base.passport.y+=gapX*.10;
      base.book.y+=Math.min(42,gapX*.13);
      base.card.size*=1-Math.min(.13,gapX/2300);
      base.gear.x+=gapX*.15;
      base.leaf.x+=gapX*.09;
      base.clip.x+=gapX*.1;
    }
    if(h<570 && !portrait) { base.clip.y-=38; base.gear.y-=14; }
    return {base,scale,width,height,portrait};
  };
  Hall.localPoint = (item,p) => {
    const dx=(p.x-item.x)/item.size, dy=(p.y-item.y)/item.size;
    const cos=Math.cos(item.angle),sin=Math.sin(item.angle);
    return {x:dx*cos+dy*sin+item.w/2,y:dy*cos-dx*sin+item.h/2};
  };
  Hall.globalPoint = (item,p) => {
    const dx=(p.x-item.w/2)*item.size,dy=(p.y-item.h/2)*item.size;
    return {x:item.x+dx*Math.cos(item.angle)-dy*Math.sin(item.angle),
            y:item.y+dy*Math.cos(item.angle)+dx*Math.sin(item.angle)};
  };
  Hall.clamp = clamp;
})();
