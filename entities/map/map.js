(() => {
  'use strict';
  const H=window.Hall;
  const {piece,deckle}=H.shapes;
  const ports=[
    ['profile','Profile',34,30],['museum','Museum',63,65],['guest','Guest',88,24],
    ['play','Play',17,70],['world','World',13,12]
  ];
  piece('map','群岛地图 · 各站入口',798,598,deckle(798,598),
    (c,a)=>c.drawImage(a.map,5,5,1438,1076,0,0,798,598),{
      properties:H.sheet,priority:2,
      interact(p,ctx){
        return {tap(){
          const labels=ports.map(([id,label,x,y])=>
            `<a style="left:${x}%;top:${y}%" href="${ctx.link(id)}">${label}</a>`).join('');
          ctx.show('atlas','<h2 class="sr" id="title">群岛地图</h2><figure>'+labels+'</figure>',{dismissFace:true});
        }};
      }
    });
})();
