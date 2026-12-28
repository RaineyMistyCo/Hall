(() => {
  'use strict';
  const {piece,cut,circle} = window.Hall.shapes;
  cut('leaf','银杏叶 · 轻转',904,674,193,230,
    'M906 891 Q946 840 976 794 Q985 752 930 730 C913 719 930 698 952 693 L960 686 Q974 672 991 679 Q1000 682 1008 677 L1031 677 Q1055 683 1042 717 L1057 706 Q1070 700 1077 718 L1085 751 Q1102 795 1079 794 Q1011 763 977 803 L912 901 Q902 902 906 891 Z');
  for(const id of ['copper','penny']) {
    piece(id,'铜币 · 轻弹',84,84,circle(42,42,41.5),(c,a)=>c.drawImage(a.original,-745,-733));
  }
  const gearPath = new Path2D();
  for(let i=0;i<16;i++) {
    for(const [offset,r] of [[-.5,48],[-.23,48],[-.18,57],[.19,57],[.23,48]]) {
      const angle = (i+offset)*Math.PI/8;
      gearPath.lineTo(59+r*Math.cos(angle),59+r*Math.sin(angle));
    }
  }
  gearPath.closePath();
  for(let i=0;i<8;i++) {
    const a=i*Math.PI/4;
    gearPath.moveTo(59+17*Math.cos(a+.22),59+17*Math.sin(a+.22));
    gearPath.arc(59,59,37,a+.09,a+.69);
    gearPath.arc(59,59,17,a+.58,a+.22,true);
    gearPath.closePath();
  }
  gearPath.addPath(circle(59,59,7));
  piece('gear','铜齿轮 · 转动',118,118,gearPath,(c,a)=>c.drawImage(a.original,-978,-799),{hit:circle(59,59,57)});
})();
