/* The only feature that decides how the document's scroll position is written. */
(Hall => {
  'use strict';
  Hall.register('scroll', context => {
    const cancelListeners = new Set();
    function set(left, top = window.scrollY, behavior = 'instant') {
      window.scrollTo({ left: Math.max(0, left), top: Math.max(0, top), behavior });
    }
    function cancel() {
      cancelListeners.forEach(listener => listener());
      set(window.scrollX, window.scrollY);
    }
    context.scroll = {
      set,
      cancel,
      onCancel(listener) { cancelListeners.add(listener); },
      by(delta) { cancel(); set(window.scrollX + delta); },
      to(target, { instant = false, focus = true } = {}) {
        cancel();
        const { vertical, gutter } = context.layout();
        const rect = target.getBoundingClientRect();
        const behavior = instant || context.reducedMotion.matches ? 'instant' : 'smooth';
        if (vertical) set(0, window.scrollY + rect.top, behavior);
        else set(window.scrollX + rect.left - gutter, 0, behavior);
        if (focus) {
          if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
          target.focus({ preventScroll: true });
        }
      }
    };
  });
})(window.RaineyHall);
