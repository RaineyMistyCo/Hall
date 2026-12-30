(() => {
  'use strict';
  const H=window.Hall,paper=H.cardPaper;
  const front=paper.front.print(),back=paper.back.print();
  H.shapes.piece('card','名片 · 联系方式',paper.front.width,paper.front.height,front.path,front.paint,{
    assets:{...front.assets,...back.assets},artScale:3,
    properties:{...H.sheet,reversible:{...back,front}},
    state:{reverse:false},straighten:front.straighten,crop:front.crop,detail:1.65
  });
})();
