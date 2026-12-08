(Hall => {
  'use strict';
  Hall.register('navigation', context => {
    if (!context.scroll) return;
    function findTarget(hash) {
      if (!hash || hash === '#') return null;
      try { return context.root.getElementById(decodeURIComponent(hash.slice(1))); }
      catch { return null; }
    }
    context.root.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (!(event.target instanceof Element)) return;
      const anchor = event.target.closest('a[href^="#"]');
      if (!anchor) return;
      const target = findTarget(anchor.hash);
      if (!target) return;
      event.preventDefault();
      context.scroll.to(target);
      history.replaceState(null, '', anchor.hash);
    });
    function restoreHash() {
      const target = findTarget(location.hash);
      if (target) context.scroll.to(target, { instant: true, focus: false });
    }
    window.addEventListener('hashchange', restoreHash);
    window.addEventListener('load', restoreHash, { once: true });
    let vertical = context.layout().vertical;
    window.addEventListener('resize', Hall.createFrameTask(() => {
      const next = context.layout().vertical;
      if (next === vertical) return;
      vertical = next;
      context.scroll.cancel();
      restoreHash();
    }));
  });
})(window.RaineyHall);
