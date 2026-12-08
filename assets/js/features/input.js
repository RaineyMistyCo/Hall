/* Wheel and keyboard input adapt to the layout; inner vertical scroll areas retain native scrolling. */
(Hall => {
  'use strict';
  const controls = 'input, select, textarea, button, a, summary, audio, video, iframe, [contenteditable]:not([contenteditable="false"])';
  Hall.register('input', context => {
    if (!context.scroll) return;
    function canScrollInside(target, delta) {
      for (let element = target; element && element !== context.viewport; element = element.parentElement) {
        if (!/(auto|scroll)/.test(getComputedStyle(element).overflowY)) continue;
        if (element.scrollHeight <= element.clientHeight + 1) continue;
        if (delta < 0 && element.scrollTop > 0) return true;
        if (delta > 0 && element.scrollTop + element.clientHeight < element.scrollHeight - 1) return true;
      }
      return false;
    }
    context.viewport.addEventListener('wheel', event => {
      if (context.layout().vertical || event.ctrlKey || event.defaultPrevented) return;
      if (!(event.target instanceof Element)) return;
      const factor = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerWidth : 1;
      const dx = event.deltaX * factor;
      const dy = event.deltaY * factor;
      if (Math.abs(dy) > Math.abs(dx) && canScrollInside(event.target, dy)) {
        context.scroll.cancel();
        return;
      }
      if (event.target.closest('select, textarea, audio, video, iframe, [contenteditable="true"]')) return;
      const delta = Math.abs(dx) > Math.abs(dy) ? dx : dy;
      if (!delta) return;
      event.preventDefault();
      context.scroll.by(Math.sign(delta) * Math.min(Math.abs(delta), 150));
    }, { passive: false });

    window.addEventListener('keydown', event => {
      if (context.layout().vertical || event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.target instanceof Element && event.target.closest(controls)) return;
      const selection = window.getSelection();
      if (selection && !selection.isCollapsed) return;
      const page = Math.max(50, innerWidth - 100);
      let delta;
      switch (event.key) {
        case 'ArrowLeft': delta = -50; break;
        case 'ArrowRight': delta = 50; break;
        case 'PageUp': delta = -page; break;
        case 'PageDown': delta = page; break;
        case ' ': delta = event.shiftKey ? -page : page; break;
        case 'Home': delta = -window.scrollX; break;
        case 'End': delta = document.documentElement.scrollWidth - window.scrollX; break;
        default: return;
      }
      event.preventDefault();
      context.scroll.by(delta);
    });
  });
})(window.RaineyHall);
