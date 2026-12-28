(() => {
  'use strict';
  const {piece,cut,circle} = window.Hall.shapes;
  cut('pencil','铅笔 · 自由涂写',1135,171,120,375,
    'M1254 172 L1248 234 L1162 538 Q1152 551 1136 534 L1222 230Z',{tool:true});
  cut('stamp','雨云印章 · 盖章',1179,518,222,253,
    'M1181 694 L1189 638 Q1190 629 1199 622 L1214 606 Q1220 600 1227 601 L1263 617 Q1273 609 1287 611 Q1297 594 1295 571 C1294 513 1366 501 1390 552 Q1407 592 1360 617 Q1334 629 1330 646 L1332 658 Q1351 665 1345 691 L1340 716 Q1339 724 1330 738 L1311 764 Q1305 771 1290 766 L1188 708 Q1181 703 1181 694Z',{tool:true});
  cut('pad','朱砂印泥 · 蘸印',1345,557,327,370,
    'M1414 660 Q1414 649 1444 577 Q1451 552 1479 561 L1646 618 Q1675 627 1668 659 L1643 731 Q1639 744 1615 745 Q1633 755 1624 789 L1584 904 Q1578 933 1546 924 L1365 851 Q1338 839 1353 798 L1395 696 Q1404 679 1428 682 Q1414 673 1414 660Z');
  const clip = new Path2D('M891 812 L926 774 Q935 763 926 755 Q917 746 906 755 L846 817 Q837 828 846 838 Q856 848 867 836 L911 787 Q920 775 912 770 Q905 765 897 774 L866 808 Q862 817 868 819 Q876 822 882 814 L880 810 Q874 818 870 815 Q868 812 871 808 L901 777 Q908 770 912 776 Q915 781 907 788 L863 833 Q854 841 848 834 Q842 828 850 820 L910 758 Q918 752 924 759 Q930 765 923 772 L888 810 Z');
  const clipShape=new Path2D();
  clipShape.addPath(clip,new DOMMatrix().translate(-839,-749));
  piece('clip','回形针 · 夹住两张纸',96,99,clipShape,(c,a)=>{
    c.drawImage(a.original,-839,-749);
    c.strokeStyle='#ffe4a0'; c.lineWidth=1.35;
    c.stroke(new Path2D('M51 61 L86 23 Q94 14 86 8 Q78 1 69 8 L9 70 Q1 79 8 87 Q16 95 26 85 L70 37 Q77 28 71 24 Q66 20 60 27 L29 61 Q26 67 30 68 Q36 70 41 63'));
  },{
    hit:new Path2D('M0 79L76 0H96V20L20 99H0Z')
  });
  // A clear opening and the original brass rim. The renderer draws the scene below through the opening.
  const lens = { x:222, y:102, r:87 };
  const ring = circle(lens.x,lens.y,101);
  ring.addPath(circle(lens.x,lens.y,lens.r));
  const handle = new Path2D('M0 345L104 207 Q105 196 120 192 Q118 180 135 182 L146 169 L171 189 L160 199 Q164 210 150 212 Q153 229 136 234 L35 373Q-2 378 0 345Z');
  const brass = new Path2D();
  brass.addPath(handle); brass.addPath(ring);
  piece('lens','放大镜 · 拖动观察',324,378,brass,(c,a)=>{
    c.save();
    c.translate(120,217); c.rotate(.66);
    const g=c.createLinearGradient(-24,0,24,0);
    ['#200f06','#7c3019','#af6640','#622617','#351607','#200e05'].forEach((s,i)=>g.addColorStop(i/5,s));
    c.fillStyle=g; c.fillRect(-36,-10,72,235);
    c.restore();
    c.drawImage(a.original,-146,-651);
  },{lens,hit:circle(lens.x,lens.y,101)});
})();
