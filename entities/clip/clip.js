(() => {
  'use strict';
  const H=window.Hall;
  const {piece}=H.shapes;
  const clip = new Path2D('M891 812 L926 774 Q935 763 926 755 Q917 746 906 755 L846 817 Q837 828 846 838 Q856 848 867 836 L911 787 Q920 775 912 770 Q905 765 897 774 L866 808 Q862 817 868 819 Q876 822 882 814 L880 810 Q874 818 870 815 Q868 812 871 808 L901 777 Q908 770 912 776 Q915 781 907 788 L863 833 Q854 841 848 834 Q842 828 850 820 L910 758 Q918 752 924 759 Q930 765 923 772 L888 810 Z');
  const clipShape=new Path2D();
  clipShape.addPath(clip,new DOMMatrix().translate(-839,-749));
  piece('clip','回形针 · 夹住两张纸',96,99,clipShape,(c,a)=>{
    c.drawImage(a.original,-839,-749);
    c.strokeStyle='#ffe4a0'; c.lineWidth=1.35;
    c.stroke(new Path2D('M51 61 L86 23 Q94 14 86 8 Q78 1 69 8 L9 70 Q1 79 8 87 Q16 95 26 85 L70 37 Q77 28 71 24 Q66 20 60 27 L29 61 Q26 67 30 68 Q36 70 41 63'));
  },{
    hit:new Path2D('M0 79L76 0H96V20L20 99H0Z'),
    group:'clips',properties:H.portable,
    interact(p,ctx){
      return {
        tap(){
          if(ctx.joined()){
            ctx.edit(ctx.detach);
            ctx.say('已松开回形针');
          }else ctx.say('拖到两张纸的重叠处，可以夹住它们');
        },
        grab:ctx.detach,
        drop({below}){
          const papers=below.filter(i=>i.properties.writable).slice(-2);
          if(papers.length===2){
            ctx.join(papers);
            ctx.say('夹好了 · 点回形针松开');
          }else ctx.say('把回形针放在两张纸重叠的地方');
        }
      };
    }
  });
})();
