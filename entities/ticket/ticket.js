(() => {
  'use strict';
  const H=window.Hall,paper=H.ticketPaper;
  const front=paper.front.print(),back=paper.back.print();
  H.shapes.piece('ticket','车票 · Play',paper.front.width,paper.front.height,front.path,front.paint,{
    assets:{...front.assets,...back.assets},artScale:3,
    properties:{...H.sheet,reversible:{...back,front}},state:{reverse:false}
  });
})();
