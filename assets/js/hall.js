/* Native navigation additions for the Ethereal Hall adaptation. */
(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = window.matchMedia('(max-width: 736px)');
  const navigation = [...document.querySelectorAll('.hall-navigation a')];

  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const anchor = event.target.closest('a[href^="#"]');
    if (!anchor) return;
    const target = document.getElementById(anchor.hash.slice(1));
    if (!target) return;
    event.preventDefault();
    event.stopPropagation();
    const rect = target.getBoundingClientRect();
    const behavior = reducedMotion.matches ? 'instant' : 'smooth';
    const gutter = window.innerWidth > 1280 ? 80 : 48;
    // Stop the template's current drag or scroll animation before explicit navigation.
    if (window.jQuery) window.jQuery('body,html').stop();
    if (narrow.matches) window.scrollTo({ top: window.scrollY + rect.top, left: 0, behavior });
    else window.scrollTo({ left: Math.max(0, window.scrollX + rect.left - gutter), top: 0, behavior });
    history.replaceState(null, '', anchor.hash);
    target.focus({ preventScroll: true });
  }, true);

  const sections = [...document.querySelectorAll('#wrapper > section')];
  function updateNavigation() {
    let active;
    let largestArea = 0;
    sections.forEach(section => {
      const rect = section.getBoundingClientRect();
      const visibleWidth = Math.max(0, Math.min(rect.right, innerWidth) - Math.max(rect.left, 0));
      const visibleHeight = Math.max(0, Math.min(rect.bottom, innerHeight) - Math.max(rect.top, 0));
      const area = visibleWidth * visibleHeight;
      if (area > largestArea) { largestArea = area; active = section; }
    });
    if (!active) return;
    navigation.forEach(anchor => {
      if (anchor.hash === '#' + active.id) anchor.setAttribute('aria-current', 'location');
      else anchor.removeAttribute('aria-current');
    });
  }
  let pending = false;
  function scheduleNavigationUpdate() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => { updateNavigation(); pending = false; });
  }
  window.addEventListener('scroll', scheduleNavigationUpdate, { passive: true });
  window.addEventListener('resize', scheduleNavigationUpdate);
  window.addEventListener('load', scheduleNavigationUpdate);

  // This static site has no message delivery service.
  document.querySelector('form').addEventListener('submit', event => event.preventDefault());
})();
