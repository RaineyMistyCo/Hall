(async () => {
  'use strict';
  const H = window.Hall;
  try {
    const art = await H.loadArt();
    const canvas = document.getElementById('desk');
    const renderer = H.createRenderer(canvas, art);
    const desk = H.createDesk(canvas, renderer);
    H.mountInspector(desk);
    await new Promise(requestAnimationFrame);
    document.body.classList.add('ready');
  } catch (err) {
    console.error('Hall', err);
    document.getElementById('directory').hidden=false;
  } finally {
    document.documentElement.classList.remove('loading');
  }
})();
