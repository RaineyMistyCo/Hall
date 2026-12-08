/* Contact drafts use the visitor's email application; no server or delivery claim. */
(Hall => {
  'use strict';
  Hall.register('forms', context => {
    context.root.querySelectorAll('[data-hall-contact-form]').forEach(form => {
      form.addEventListener('submit', event => {
        event.preventDefault();
        if (!form.reportValidity()) return;
        const values = new FormData(form);
        const name = String(values.get('name') || '').trim();
        const email = String(values.get('email') || '').trim();
        const message = String(values.get('message') || '').trim();
        const subject = `[RaineyMisty & Co.] Message from ${name}`;
        const body = `Name: ${name}\r\nReply email: ${email}\r\n\r\n${message}`;
        const recipient = form.getAttribute('action');
        window.location.href = `${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        const note = context.root.getElementById(form.getAttribute('aria-describedby'));
        if (note) note.textContent = 'Email app requested. Review the draft before sending.';
      });
    });
  });
})(window.RaineyHall);
