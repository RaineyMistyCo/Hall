// A dry impression keeps the exact transferred beads, including their load.
// It has no movable highlight and cannot offer ink to another surface.
(() => {
  'use strict';
  Hall.defineMark('blot',{
    legacy:(m,material)=>!m.points && m.kind==='metal' && material.impression==='stamp' && !!m.drops,
    validate:m=>Hall.ink.validPrint(m) && Hall.ink.validDrops(m.drops),
    rasterBounds:Hall.dropBounds,
    draw:(ctx,m,angle,region)=>Hall.drawDrops(ctx,m,undefined,region)
  });
})();
