(() => {
  'use strict';
  const H=window.Hall;
  const {cut}=H.shapes;
  const links=[
    {label:'tic128@pitt.edu',href:'mailto:tic128@pitt.edu',rect:[170,200,312,52]},
    {label:'GitHub',href:'https://github.com/RaineyMisty',rect:[64,252,154,65]},
    {label:'LinkedIn',href:'https://www.linkedin.com/in/tingxu-chen-cs/',rect:[218,257,177,65]},
    {label:'保存联系人',href:'Tingxu-Chen.vcf',download:true,rect:[395,262,194,65]}
  ];
  function paint(c,a){
    c.drawImage(a.stationery,200,120,980,550,0,0,652,384);
    c.translate(326,192);c.rotate(Math.PI/100);c.translate(-326,-192);
    c.drawImage(a.stationery,4,9,644,366);
    c.textAlign='center';
    c.fillStyle='#833524';c.font='bold 19px Georgia, serif';
    c.letterSpacing='3px';
    c.fillText('RAINEYMISTY & CO.',326,82);
    c.letterSpacing='0px';
    c.fillRect(104,75,78,1);c.fillRect(470,75,78,1);
    c.fillStyle='#382218';c.font='68px Georgia, serif';
    c.fillText('Tingxu Chen',326,169);
    c.fillStyle='#84321e';
    for(const [i,link] of links.entries()){
      const x=link.rect[0]+link.rect[2]/2,y=i?298:231;
      c.font=i?'26px Georgia, "Songti SC", SimSun, serif':'italic 34px Georgia, serif';
      const label=link.label+(i?(link.download?' ↓':' ↗'):'');
      c.fillText(label,x,y);
      const w=c.measureText(label).width;
      c.fillRect(x-w/2,y+6,w,1.3);
    }
  }
  cut('card','名片 · 联系方式',462,274,652,384,
    'M484 282 Q484 275 491 275 L1104 295 Q1113 295 1112 303 L1103 649 Q1103 657 1095 656 L470 637 Q462 637 463 629 Z',
    {
      properties:{...H.sheet,reversible:{paint,links,description:'Tingxu Chen · 联系方式'}},
      state:{reverse:false},straighten:-1.8,crop:[644,370],detail:1.65,priority:1,shortcut:'contact'
    });
})();
