/* Mouse dragging is independent of navigation, active links and form controls. Touch uses native scrolling. */
(Hall => {
  'use strict';
  const controls = 'a, button, input, select, textarea, summary, audio, video, iframe, [contenteditable]:not([contenteditable="false"])';
  Hall.register('drag', context => {
    if (!context.scroll) return;
    let state = null;
    let inertia = 0;
    let suppressClick = false;
    const stopInertia = () => { cancelAnimationFrame(inertia); inertia = 0; };
    context.scroll.onCancel(stopInertia);

    function finish(cancelled = false) {
      if (!state) return;
      const previous = state;
      state = null;
      context.track.classList.remove('is-dragging');
      if (context.viewport.hasPointerCapture(previous.id)) context.viewport.releasePointerCapture(previous.id);
      if (previous.dragged) setTimeout(() => { suppressClick = false; }, 0);
      if (cancelled || !previous.dragged || context.reducedMotion.matches) return;
      let velocity = previous.velocity;
      let time = performance.now();
      const coast = now => {
        const elapsed = Math.min(32, now - time);
        time = now;
        const before = window.scrollX;
        context.scroll.set(before + velocity * elapsed);
        velocity *= Math.pow(.875, elapsed / 15);
        if (Math.abs(velocity) > .02 && Math.abs(window.scrollX - before) > .1) inertia = requestAnimationFrame(coast);
        else inertia = 0;
      };
      inertia = requestAnimationFrame(coast);
    }
    context.viewport.addEventListener('pointerdown', event => {
      if (event.pointerType !== 'mouse' || event.button !== 0 || context.layout().vertical) return;
      if (!(event.target instanceof Element) || event.target.closest(controls)) return;
      context.scroll.cancel();
      state = { id: event.pointerId, startX: event.clientX, startScroll: window.scrollX, lastX: event.clientX, time: performance.now(), velocity: 0, dragged: false };
    });
    context.viewport.addEventListener('pointermove', event => {
      if (!state || state.id !== event.pointerId) return;
      const distance = state.startX - event.clientX;
      if (!state.dragged && Math.abs(distance) < 10) return;
      if (!state.dragged) {
        state.dragged = true;
        suppressClick = true;
        context.track.classList.add('is-dragging');
        context.viewport.setPointerCapture(state.id);
      }
      event.preventDefault();
      const now = performance.now();
      state.velocity = (state.lastX - event.clientX) / Math.max(1, now - state.time);
      state.lastX = event.clientX;
      state.time = now;
      context.scroll.set(state.startScroll + distance);
    });
    window.addEventListener('pointerup', event => { if (state?.id === event.pointerId) finish(); });
    window.addEventListener('pointercancel', event => { if (state?.id === event.pointerId) finish(true); });
    context.viewport.addEventListener('lostpointercapture', () => finish(true));
    context.viewport.addEventListener('click', event => {
      if (!suppressClick) return;
      event.preventDefault();
      event.stopPropagation();
      suppressClick = false;
    }, true);
    context.viewport.addEventListener('dragstart', event => {
      if (event.target instanceof HTMLImageElement) event.preventDefault();
    });
    window.addEventListener('blur', () => { stopInertia(); finish(true); });
    window.addEventListener('resize', () => { stopInertia(); finish(true); });
  });
})(window.RaineyHall);
