(() => {
  'use strict';
  // A flat object's outline stays the same on either side, regardless of ink.
  Hall.properties.flat=(item,options)=>{
    item.shadow={
      rest:{height:1.05,blur:8.4,color:'#240900aa',...options.rest},
      raised:{height:2.36,blur:19,color:'#24090080',...options.raised},
      draw(ctx){ctx.fill(item.path,'evenodd');}
    };
  };
})();
