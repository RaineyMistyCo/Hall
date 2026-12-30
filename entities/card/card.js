(() => {
  'use strict';
  const H=window.Hall,front=H.print('card.front'),back=H.print('card.back');
  H.shapes.piece('card','名片 · 联系方式',652,384,front.path,front.paint,{
    assets:{...front.assets,...back.assets},artScale:3,
    properties:{...H.sheet,reversible:{...back,front}},
    state:{reverse:false},straighten:front.straighten,crop:front.crop,detail:1.65
  });
})();
