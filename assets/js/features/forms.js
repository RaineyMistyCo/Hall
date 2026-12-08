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
        const subject = `[RaineyMisty & Co.] 来自 ${name} 的留言`;
        const body = `姓名：${name}\r\n回复邮箱：${email}\r\n\r\n${message}`;
        const recipient = form.getAttribute('action');
        window.location.href = `${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        const note = context.root.getElementById(form.getAttribute('aria-describedby'));
        if (note) note.textContent = '已请求打开邮件应用，请在草稿中确认并发送；未打开时可使用左侧邮箱。';
      });
    });
  });
})(window.RaineyHall);
