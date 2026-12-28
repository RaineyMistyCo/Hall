(() => {
  'use strict';
  const H=window.Hall;
  const {cut}=H.shapes;
  const leaf=cut('leaf','银杏叶',904,674,193,230,
    'M906 891 Q946 840 976 794 Q985 752 930 730 C913 719 930 698 952 693 L960 686 Q974 672 991 679 Q1000 682 1008 677 L1031 677 Q1055 683 1042 717 L1057 706 Q1070 700 1077 718 L1085 751 Q1102 795 1079 794 Q1011 763 977 803 L912 901 Q902 902 906 891 Z',{
      properties:{...H.portable,flat:true,stampable:true,reversible:{links:[],description:'银杏叶背面'}},
      state:{reverse:false}
    });
  // Mirror only the cut-out artwork. Stamps belong to the side that received them.
  const front=leaf.path,back=new Path2D();
  back.addPath(front,new DOMMatrix().translate(leaf.w,0).scale(-1,1));
  let mirrored;
  Object.defineProperties(leaf,{
    path:{get:()=>leaf.state.reverse?back:front},
    backBitmap:{get(){
      if(!mirrored){
        mirrored=leaf.bitmap.cloneNode();
        const c=mirrored.getContext('2d');
        c.translate(mirrored.width,0);c.scale(-1,1);
        c.drawImage(leaf.bitmap,0,0);
      }
      return mirrored;
    }}
  });
})();
