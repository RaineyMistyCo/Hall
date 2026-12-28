(() => {
  'use strict';
  const H=window.Hall;
  H.createStamp({
    id:'stamp',name:'雨云印章',body:H.roundWood,design:H.rainCloud,
    legacy:data=>Number.isFinite(data?.ink)?{ink:data.ink}:{}
  });
})();
