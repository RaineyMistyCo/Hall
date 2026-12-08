/* RaineyMisty & Co. — Hall: header state, active section nav, scroll reveal. */
(() => {
  const root = document.documentElement;
  root.classList.add('js');

  // Header border once the page is scrolled.
  const header = document.querySelector('.site-header');
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Highlight the section-nav link for the section in view.
  const links = [...document.querySelectorAll('.section-nav a')];
  const sections = links.map(a => document.querySelector(a.hash)).filter(Boolean);
  const setActive = id => links.forEach(a => {
    if (a.hash === '#' + id) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  });
  if ('IntersectionObserver' in window) {
    const seen = new Map();
    const spy = new IntersectionObserver(entries => {
      entries.forEach(e => seen.set(e.target.id, e.isIntersecting));
      const current = sections.find(s => seen.get(s.id));
      if (current) setActive(current.id);
      else if (window.scrollY < 200) setActive('');
    }, { rootMargin: '-40% 0px -55% 0px' });
    sections.forEach(s => spy.observe(s));

    // Gentle fade-in for content blocks.
    const revealables = document.querySelectorAll(
      '.section-label, .intro-grid > *, .study-card, .interests, .section-head, .course-card, .museum-inner, .profile-grid > *, .contact-card'
    );
    const reveal = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-visible');
        reveal.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    revealables.forEach(el => { el.classList.add('reveal'); reveal.observe(el); });
  }

  // Move focus to in-page targets for keyboard and screen-reader users.
  document.addEventListener('click', event => {
    const anchor = event.target.closest('a[href^="#"]');
    if (!anchor) return;
    const target = document.getElementById(anchor.hash.slice(1));
    if (!target) return;
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    setTimeout(() => target.focus({ preventScroll: true }), 0);
  });

  // This static site has no message delivery service yet.
  const form = document.querySelector('.contact form');
  if (form) form.addEventListener('submit', event => event.preventDefault());
})();
