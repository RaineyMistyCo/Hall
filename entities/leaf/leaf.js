(() => {
  'use strict';
  const H=window.Hall;
  const {cut}=H.shapes;
  // From the centre of the cut stem to the base of the fan, in artwork units.
  const stem={x:7.25,y:220,dx:66,dy:-96};
  const turn=2*Math.atan2(stem.dx,-stem.dy);
  const mirror=new DOMMatrix().translate(stem.x,stem.y).rotate(turn*180/Math.PI)
    .scale(-1,1).translate(-stem.x,-stem.y);
  // The round stem stays visible even when both flat faces turn edge-on.
  // A narrow strip along the hinge sits beneath the artwork during the turn.
  function edge(factor){
    const strip=document.createElement('canvas');
    strip.width=16;strip.height=484;
    const c=strip.getContext('2d');
    c.translate(8,470);c.scale(2,2);
    const gold=c.createLinearGradient(-2,0,2,0);
    gold.addColorStop(0,'#814519');gold.addColorStop(.4,'#ffd070');gold.addColorStop(1,'#6c3515');
    c.fillStyle=gold;
    c.fill(new Path2D('M-2.8 3 Q-1 -22 -1 -110 L-.5 -228 Q0 -235 .5 -228 L1 -110 Q1 -22 2.8 3 Q0 8 -2.8 3Z'));
    Object.assign(strip.style,{
      width:8*factor+'px',height:242*factor+'px',left:(stem.x-4)*factor+'px',
      top:(stem.y-235)*factor+'px',transformOrigin:'50% '+235*factor+'px',transform:'rotate('+turn/2+'rad)'
    });
    return strip;
  }
  const leaf=cut('leaf','银杏叶',904,674,193,230,
    'M906 891 Q946 840 976 794 Q985 752 930 730 C913 719 930 698 952 693 L960 686 Q974 672 991 679 Q1000 682 1008 677 L1031 677 Q1055 683 1042 717 L1057 706 Q1070 700 1077 718 L1085 751 Q1102 795 1079 794 Q1011 763 977 803 L912 901 Q902 902 906 891 Z',{
      properties:{...H.portable,flat:true,stampable:true,
        reversible:{links:[],description:'银杏叶背面',mirrorAxis:stem,edge}},
      state:{reverse:false,stemAxis:true},
      legacy(_,record){
        // Carry stamps on the old vertically mirrored back to the same veins.
        if(record.state?.stemAxis || !Array.isArray(record.marks))return;
        for(const m of record.marks)if(m?.back){
          const p=mirror.transformPoint({x:this.w-m.x,y:m.y});
          m.x=p.x;m.y=p.y;m.angle+=turn;
        }
      }
    });
  // Mirror only the cut-out artwork. Stamps belong to the side that received them.
  const front=leaf.path,back=new Path2D();
  back.addPath(front,mirror);
  let mirrored;
  Object.defineProperties(leaf,{
    path:{get:()=>leaf.state.reverse?back:front},
    backBitmap:{get(){
      if(!mirrored){
        mirrored=leaf.bitmap.cloneNode();
        const c=mirrored.getContext('2d');
        c.scale(mirrored.width/leaf.w,mirrored.height/leaf.h);
        c.transform(mirror.a,mirror.b,mirror.c,mirror.d,mirror.e,mirror.f);
        c.drawImage(leaf.bitmap,0,0,leaf.w,leaf.h);
      }
      return mirrored;
    }}
  });
})();
