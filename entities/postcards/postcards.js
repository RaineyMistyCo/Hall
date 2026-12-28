(() => {
  'use strict';
  const H=window.Hall;
  const {piece,deckle}=H.shapes;
  const photos = [
    {id:'train',name:'山城列车',x:24,site:'Museum',ink:'#903920',title:'山城来信',
      lines:['铁轨越过山谷，','沿途的作品都收在馆里。'],go:'进入馆藏'},
    {id:'lake',name:'雾中湖',x:575,site:'World',ink:'#25556a',title:'雾中的湖',
      lines:['翻开《万象之书》，','从王都西门外','走进这个世界。'],go:'翻开万象之书'},
    {id:'mill',name:'风车岛',x:1126,site:'Guest',ink:'#385c40',title:'风车岛',
      lines:['沿着小路走过桥，','去看看海上的风车。'],go:'登岛'}
  ];
  function letter(c,a,{x,site,ink,title,lines,go}){
    c.drawImage(a.stationery,175,115,546,700,-2,-2,270,347);
    c.fillStyle=ink;
    c.font='bold 14px Georgia, serif';c.letterSpacing='2px';
    c.fillText('POSTCARD',24,41);c.letterSpacing='0px';
    c.font='italic 30px Georgia, serif';c.fillText(site,23,77);
    // Each stamp carries the scene on the other side of this postcard.
    c.save();
    c.translate(210,58);c.rotate(.065);
    c.fillStyle=c.strokeStyle='#fff6db';c.lineWidth=4;c.setLineDash([3,2]);
    c.fillRect(-32,-39,64,78);c.strokeRect(-32,-39,64,78);
    c.drawImage(a.cards,x+27,157,469,595,-28,-35,56,70);
    c.strokeStyle=ink;c.lineWidth=1.4;c.setLineDash([]);c.strokeRect(-28,-35,56,70);
    c.strokeStyle='#402613a0';
    for(let v=12;v<=26;v+=7){
      c.beginPath();c.moveTo(-64,v);c.bezierCurveTo(-44,v-14,-31,v+14,-9,v);c.stroke();
    }
    c.restore();
    c.fillStyle='#3c261b';c.font='bold 30px "Songti SC", SimSun, serif';
    c.fillText(title,23,142);
    c.font='20px "Songti SC", SimSun, serif';
    for(let i=0;i<3;i++){
      const y=183+i*33;
      c.fillStyle='#92653b61';c.fillRect(23,y+6,220,1);
      c.fillStyle='#493126';if(lines[i])c.fillText(lines[i],24,y,220);
    }
    c.fillStyle=ink;c.font='bold 23px "Songti SC", SimSun, serif';
    const label=go+' ↗';
    c.fillText(label,23,304);c.fillRect(23,311,c.measureText(label).width,1.6);
  }
  for(const photo of photos) {
    const {id,name,x,site,title,lines,go}=photo;
    const reversible={
      paint:(c,a)=>letter(c,a,photo),description:title+' · '+site+' · '+lines.join(''),
      links:[{label:go,to:site.toLowerCase(),rect:[9,259,go.length*23+62,72]}]
    };
    piece(id,name+' · '+site,266,343,deckle(266,343),(c,a)=>c.drawImage(a.cards,x,120,523,703,0,0,266,343),
      {group:'postcards',properties:{...H.sheet,reversible},state:{reverse:false}});
  }
})();
