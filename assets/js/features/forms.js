(Hall => {
  'use strict';
  Hall.register('forms', context => {
    // The form is explicitly static; removing it cannot interrupt navigation or scrolling.
    context.root.querySelectorAll('[data-hall-static-form]').forEach(form => {
      form.addEventListener('submit', event => event.preventDefault());
    });
  });
})(window.RaineyHall);
