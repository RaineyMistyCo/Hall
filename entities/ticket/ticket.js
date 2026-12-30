(() => {
  'use strict';
  const H=window.Hall,front=H.print('ticket.front'),back=H.print('ticket.back');
  H.shapes.piece('ticket','车票 · Play',206,108,front.path,front.paint,{
    assets:{...front.assets,...back.assets},artScale:3,
    properties:{...H.sheet,reversible:{...back,front}},state:{reverse:false}
  });
})();
