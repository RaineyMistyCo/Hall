// The same stock and trim are used for the finished print and the editor proof.
// Only the entity knows how a sheet is made. No manuscript or layout runs here.
(() => {
  'use strict';
  const H=window.Hall;
  const plates=new Map();
  H.print=(id,stock)=>{
    if(!stock)return plates.get(id);
    const page=H.printPages[id];
    if(!page?.file)throw Error('Missing print: '+id);
    if(plates.has(id))throw Error('Duplicate print: '+id);
    function compose(c,a,overlay){
      c.save();
      stock.draw(c,a);
      c.restore();
      if(overlay)c.drawImage(overlay,0,0,page.width,page.height);
      stock.finish?.(c);
    }
    const plate={
      ...page,path:stock.path,crop:stock.crop,straighten:stock.straighten,
      assets:{...stock.assets,[id]:page.file},
      paint(c,a){compose(c,a,a[id]);},
      async proof(c,overlay){
        const [assets]=await Promise.all([H.loadArt(stock.assets),stock.ready]);
        c.save();
        c.clip(stock.path,'evenodd');
        c.imageSmoothingQuality='high';
        compose(c,assets,overlay);
        c.restore();
      }
    };
    plates.set(id,plate);
    return plate;
  };
  H.proof=(id,c,overlay=null)=>H.print(id).proof(c,overlay);
})();
