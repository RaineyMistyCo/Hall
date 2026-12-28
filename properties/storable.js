(() => {
  'use strict';
  Hall.properties.storable=(item,options)=>{
    item.thumbnail=()=>item.icon?.() || Hall.picture(item,undefined,options.resolution??320);
  };
})();
