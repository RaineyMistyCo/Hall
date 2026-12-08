/* Classic deferred modules keep HTTP hosting and direct local-file opening available. */
(() => {
  'use strict';
  const features = [];
  let started = false;

  function createFrameTask(callback) {
    let pending = false;
    return () => {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => { pending = false; callback(); });
    };
  }

  function start(root = document) {
    if (started) return;
    const viewport = root.querySelector('[data-hall-viewport]');
    const track = root.querySelector('[data-hall-track]');
    if (!viewport || !track) return;
    started = true;
    const context = {
      root, viewport, track,
      panels: [...track.querySelectorAll('[data-hall-panel]')],
      reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)'),
      // CSS owns breakpoints and gutters. JavaScript reads the resolved layout contract.
      layout() {
        return {
          vertical: getComputedStyle(track).getPropertyValue('--hall-axis').trim() === 'y',
          gutter: parseFloat(getComputedStyle(viewport).paddingLeft) || 0
        };
      }
    };
    features.forEach(({ name, initialize }) => {
      try { initialize(context); }
      catch (error) { console.error(`[Hall/${name}]`, error); }
    });
  }

  window.RaineyHall = {
    register(name, initialize) { features.push({ name, initialize }); },
    createFrameTask,
    start
  };
})();
