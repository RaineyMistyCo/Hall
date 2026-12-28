// A fitted cap, drawn separately from the glass. Its seam and outline use
// the original illustration's coordinates. It has no opening gesture yet.
(() => {
  'use strict';
  const edge='M370 264 Q356 260 356 249 L356 109 C356 46 749 46 749 109 '+
    'L749 249 Q749 260 736 264';
  const seam=264;
  function paint(c,image){
    c.drawImage(image,352,58,401,seam-58,352,58,401,seam-58);
  }
  window.Hall.inkCap={edge,seam,outline:new Path2D(edge+'Z'),paint};
})();
