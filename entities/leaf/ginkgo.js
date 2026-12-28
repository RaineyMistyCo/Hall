(() => {
  'use strict';
  const w=193;
  Hall.leaf({
    id:'leaf',name:'银杏叶',w,h:230,
    art:{file:'ginkgo',x:557,y:1373,scale:.172},
    stem:{x:7.25,y:220,dx:66,dy:-96},spine:192,
    colors:['#814519','#ffd070','#6c3515'],
    legacy(record,mirror,turn){
      // Early saves reflected impressions about the vertical instead of the stem.
      if(record.state?.stemAxis || !Array.isArray(record.marks))return;
      for(const m of record.marks)if(m?.back){
        const p=mirror.transformPoint({x:w-m.x,y:m.y});
        m.x=p.x;m.y=p.y;m.angle+=turn;
      }
    }
  });
})();
