/* Read-only geometry observer: changing active navigation never changes scroll position. */
(Hall => {
  'use strict';
  Hall.register('active-section', context => {
    const links = [...context.root.querySelectorAll('[data-hall-navigation] a[href^="#"]')];
    if (!links.length) return;
    const update = Hall.createFrameTask(() => {
      let active;
      let largestArea = 0;
      context.panels.forEach(panel => {
        const rect = panel.getBoundingClientRect();
        const width = Math.max(0, Math.min(rect.right, innerWidth) - Math.max(rect.left, 0));
        const height = Math.max(0, Math.min(rect.bottom, innerHeight) - Math.max(rect.top, 0));
        const area = width * height;
        if (area > largestArea) { largestArea = area; active = panel; }
      });
      if (!active) return;
      links.forEach(anchor => {
        if (anchor.hash === '#' + active.id) anchor.setAttribute('aria-current', 'location');
        else anchor.removeAttribute('aria-current');
      });
    });
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    window.addEventListener('load', update, { once: true });
    update();
  });
})(window.RaineyHall);
