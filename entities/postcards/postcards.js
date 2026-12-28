(() => {
  'use strict';
  const H=window.Hall;
  const {piece,deckle}=H.shapes;
  const chapters={
    train:['山城来信','Museum','铁轨越过山谷，沿途的作品都收在馆里。','进入馆藏'],
    lake:['雾中的湖','World','翻开《万象之书》，从王都西门外走进这个世界。','翻开万象之书'],
    mill:['风车岛','Guest','沿着小路走过桥，去看看海上的风车。','登岛']
  };
  const photos = [
    ['train','山城列车 · Museum',24,'museum'],
    ['lake','雾中湖 · World',575,'world'],
    ['mill','风车岛 · Guest',1126,'guest']
  ];
  for(const [id,name,x,to] of photos) {
    piece(id,name,266,343,deckle(266,343),(c,a)=>c.drawImage(a.cards,x,120,523,703,0,0,266,343),
      {
        group:'postcards',properties:H.sheet,
        interact(p,ctx){
          const [title,site,text,go]=chapters[id];
          return {tap:()=>ctx.show('postcard',`<div class="post"><figure></figure>
            <article><div class="kicker">Postcard &nbsp; / &nbsp; ${site}</div>
            <h2 id="title">${title}</h2><p>${text}</p>
            <a class="go" href="${ctx.link(to)}">${go}</a></article></div>`)};
        }
      });
  }
})();
