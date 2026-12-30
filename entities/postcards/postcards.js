(() => {
  'use strict';
  const H=window.Hall;
  for(const [id,x] of H.postcardCrops){
    const back=H.print('postcards.'+id+'.back');
    const {name,site}=back.data;
    H.shapes.piece(id,name+' · '+site,266,343,back.path,(c,a)=>c.drawImage(a.cards,x,120,523,703,0,0,266,343),{
      assets:back.assets,group:'postcards',artScale:3,
      properties:{...H.sheet,reversible:back},state:{reverse:false}
    });
  }
})();
