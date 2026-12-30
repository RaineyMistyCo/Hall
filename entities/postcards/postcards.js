(() => {
  'use strict';
  const H=window.Hall;
  for(const {id,front,letter,back:paper} of H.postcardPapers){
    const back=paper.print();
    const {name,site}=H.page(letter).data;
    H.shapes.piece(id,name+' · '+site,paper.width,paper.height,back.path,front,{
      assets:back.assets,group:'postcards',artScale:3,
      properties:{...H.sheet,reversible:back},state:{reverse:false}
    });
  }
})();
