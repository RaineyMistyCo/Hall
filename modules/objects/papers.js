(() => {
  'use strict';
  const {piece,cut,deckle} = window.Hall.shapes;
  cut('card','名片 · 联系方式',462,274,652,384,
    'M484 282 Q484 275 491 275 L1104 295 Q1113 295 1112 303 L1103 649 Q1103 657 1095 656 L470 637 Q462 637 463 629 Z',
    {paper:true, straighten:-1.8});
  cut('passport','护照 · Profile',33,51,376,450,
    'M35 130 Q32 116 50 111 L307 53 Q324 49 328 68 L407 408 Q409 417 404 422 L403 435 Q401 443 392 445 L124 499 Q109 503 109 486 Z',
    {paper:true, straighten:12});
  const photos = [
    ['train','山城列车 · Museum',24,'museum'],
    ['lake','雾中湖 · World',575,'world'],
    ['mill','风车岛 · Guest',1126,'guest']
  ];
  for(const [id,name,x,to] of photos) {
    piece(id,name,266,343,deckle(266,343),(c,a)=>c.drawImage(a.cards,x,120,523,703,0,0,266,343),
      {paper:true,to});
  }
  piece('map','群岛地图 · 各站入口',798,598,deckle(798,598),
    (c,a)=>c.drawImage(a.map,5,5,1438,1076,0,0,798,598),{paper:true});
  piece('book','手稿 · 机械鸟',916,610,new Path2D(
    'M0 45 Q0 1 46 1 L420 1 Q447 1 458 7 Q472 1 497 1 L870 1 Q916 1 916 47 L916 527 Q916 574 871 574 L472 574 L472 606 L460 601 L449 606 L448 574 L43 574 Q1 574 0 529Z'),
    (c,a)=>c.drawImage(a.book,30,31,1476,983,0,0,916,610),{paper:true});
  piece('note','便笺 · 翻面',163,161,deckle(163,161),(c,a)=>{
    c.drawImage(a.stationery,500,220,380,370,-3,-3,180,180);
    window.Hall.seal(c,{x:76,y:83,angle:.19,size:1.08,ink:.84});
  },{paper:true});
  piece('ticket','车票 · Play',206,108,deckle(206,108),(c,a)=>{
    c.fillStyle='#ffe9c9';c.fillRect(-3,-3,212,115);
    c.save();
    c.beginPath(); c.rect(17,6,173,35); c.clip();
    c.rotate(.18);c.translate(-138,-36);
    c.drawImage(a.original,130,0,220,76,130,0,220,76);
    c.restore();
    c.drawImage(a.stationery,200,120,490,148,-1,41,210,67);
    c.strokeStyle='#a43f22';c.lineWidth=1.5;c.strokeRect(7,7,192,94);
    c.fillStyle='#4a2a1a';c.font='bold 20px Georgia';c.textAlign='center';
    c.fillText('PLAY EXPRESS',103,68);
    c.fillStyle='#993114';c.font='12px monospace';c.fillText('ONE WAY   ·   001',103,88);
  },{paper:true});
})();
