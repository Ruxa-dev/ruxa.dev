// The company waitlist form (page /checkouts/waitlist), served as written.
//
// It is sent to the group's shared form service, whose address is in the form's data-endpoint, as site
// "ruxa" and form "waitlist". The entry is confirmed only when the service answers { "ok": true }. On any
// other answer what was typed is kept and the form says so; it never pretends. Nothing typed goes in a URL,
// in storage or in a cookie. All wording is in the form's markup (src/content/pages/waitlist.json).
//
// The Cloudflare Turnstile check: Cloudflare's own script (loaded by the page, from its one address) draws
// the widget and puts a token in a hidden field named "cf-turnstile-response". The token is sent with the
// entry. With no token the form does not send and says the check has not finished. A token works once, so
// the widget is reset after every answer.
(function () {
  var form = document.querySelector('form[data-wl-form]');
  if (!form) return;
  var wrap = form.parentNode;
  // Until this line has run the page shows the "needs JavaScript" line and no fields (see site.css).
  wrap.classList.add('wl-ready');
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var TOKEN = 'cf-turnstile-response';
  var TIMEOUT_MS = 30000;
  var startedAt = Date.now();
  var button = form.querySelector('[type="submit"]');
  var summary = form.querySelector('[data-errors]');
  var failed = form.querySelector('[data-failed]');
  var status = form.querySelector('[data-status]');
  var success = wrap.querySelector('[data-success]');
  var widget = form.querySelector('.cf-turnstile');
  var checkNote = form.querySelector('[data-check-error]');
  var endpoint = form.getAttribute('data-endpoint');
  var BROWSERS = ['browserChrome', 'browserEdge', 'browserFirefox', 'browserSafari'];
  var unconfirmed = null; // { entry, id }: an entry that was not confirmed keeps its id, so a retry is stored once

  var all = function (sel, root) { return Array.prototype.slice.call((root || form).querySelectorAll(sel)); };
  var $ = function (id) { return document.getElementById(id); };

  // The widget's box has no height until Cloudflare shows something in it.
  if (widget && window.ResizeObserver) {
    var fit = function () { checkNote.parentNode.classList.toggle('form-check--shown', widget.offsetHeight > 0); };
    var watch = new ResizeObserver(fit);
    watch.observe(widget);
  }

  form.noValidate = true;
  button.disabled = false; // it starts disabled, so that nothing typed can be submitted before this script runs

  // What each part of the form needs to be right. Groups (the choices) are fieldsets; the rest are inputs.
  var emailInput = $('wl-email');
  var ack = $('wl-ack');
  function problem(el) {
    if (el === emailInput) {
      var v = el.value.trim();
      return !v || !EMAIL.test(v) || v.length > 254 ? el.getAttribute('data-error') : '';
    }
    if (el === ack) return ack.checked ? '' : ack.getAttribute('data-error');
    return '';
  }
  function mark(el, message) {
    var note = $(el.id + '-err');
    // A group of choices (a fieldset) takes no aria-invalid; its message and the summary say what is wrong.
    if (el.tagName !== 'FIELDSET') {
      if (message) el.setAttribute('aria-invalid', 'true');
      else el.removeAttribute('aria-invalid');
    }
    if (note) { note.textContent = message || ''; note.hidden = !message; }
  }
  function summarize(bad) {
    var list = summary.querySelector('ul');
    list.textContent = '';
    bad.forEach(function (x) {
      var item = document.createElement('li');
      var link = document.createElement('a');
      link.href = '#' + x.el.id;
      link.textContent = x.message;
      link.addEventListener('click', function (e) {
        e.preventDefault();
        var target = x.el.matches('fieldset') ? x.el.querySelector('input') : x.el;
        target.focus();
      });
      item.appendChild(link);
      list.appendChild(item);
    });
    summary.hidden = bad.length === 0;
    if (bad.length) summary.focus();
  }
  function say(text) { status.textContent = text; }
  function busy(on) {
    button.disabled = on;
    if (on) { form.setAttribute('aria-busy', 'true'); say(form.getAttribute('data-msg-sending')); }
    else { form.removeAttribute('aria-busy'); say(''); }
  }
  function renew() {
    if (widget && window.turnstile && typeof window.turnstile.reset === 'function') {
      try { window.turnstile.reset(widget); } catch (e) { /* the widget is not ready */ }
    }
  }
  function refuse(message) {
    checkNote.textContent = message || '';
    checkNote.hidden = !message;
    if (message) checkNote.focus();
  }
  function stopped(message) {
    busy(false);
    renew();
    failed.textContent = message;
    failed.hidden = false;
    failed.focus();
  }

  // A field marked wrong is checked again as it is changed, not only on leaving it: a message that went away
  // on leaving the field would move the button just as it is being pressed.
  [emailInput, ack].forEach(function (el) {
    var again = function () { if (el.hasAttribute('aria-invalid')) mark(el, problem(el)); };
    el.addEventListener('input', again);
    el.addEventListener('change', again);
    el.addEventListener('blur', again);
  });

  function id() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, function () { return Math.floor(Math.random() * 16).toString(16); });
  }
  function checked(name) {
    var el = form.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : '';
  }
  function entry() {
    var data = {
      email: emailInput.value.trim(),
      company: $('wl-company').value.trim(),
      employees: checked('employees'),
      role: checked('role'),
      ack: ack.checked,
      news: $('wl-news').checked,
    };
    BROWSERS.forEach(function (name) { data[name] = form.querySelector('input[name="' + name + '"]').checked; });
    return data;
  }
  // The element that shows the message for each field the service can refuse.
  function elementFor(name) {
    if (name === 'email') return emailInput;
    if (name === 'company') return $('wl-company');
    if (name === 'employees' || name === 'role') return $('wl-' + name);
    if (name === 'ack') return ack;
    if (BROWSERS.indexOf(name) >= 0) return $('wl-browsers');
    return null;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    failed.hidden = true;
    refuse('');
    var bad = [emailInput, ack].filter(function (el) { return problem(el); });
    [emailInput, ack].forEach(function (el) { mark(el, problem(el)); });
    summarize(bad.map(function (el) { return { el: el, message: problem(el) }; }));
    if (bad.length) return;

    if (!endpoint) { stopped(form.getAttribute('data-msg-failed')); return; }
    var field = form.querySelector('input[name="' + TOKEN + '"]');
    var token = field && field.value;
    if (!token) { refuse(checkNote.getAttribute('data-message-missing')); return; }

    var data = entry();
    var key = JSON.stringify(data);
    if (!unconfirmed || unconfirmed.entry !== key) unconfirmed = { entry: key, id: id() };
    var body = {};
    Object.keys(data).forEach(function (k) { body[k] = data[k]; });
    body.site = form.getAttribute('data-site');
    body.form = form.getAttribute('data-form');
    body.website = form.querySelector('[data-honeypot] input').value;
    body.noticeVersion = form.getAttribute('data-notice-version');
    body.startedAt = startedAt;
    body.submissionId = unconfirmed.id;
    body[TOKEN] = token;

    busy(true);
    var abort = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (abort) abort.abort(); }, TIMEOUT_MS);
    // Plain text, so the browser asks the service no permission first (Google Apps Script answers none).
    fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow', credentials: 'omit', signal: abort ? abort.signal : undefined })
      .then(function (res) { if (!res.ok) throw new Error('status'); return res.json(); })
      .then(function (json) {
        clearTimeout(timer);
        if (json && json.ok === true) {
          unconfirmed = null;
          busy(false);
          form.hidden = true;
          success.hidden = false;
          success.focus();
          return;
        }
        var errors = json && typeof json.errors === 'object' && json.errors ? json.errors : {};
        if (json && json.error === 'verification') {
          busy(false);
          renew();
          refuse(checkNote.getAttribute('data-message-failed'));
          return;
        }
        // Core refused the notice version: this page was loaded before the notice changed. Say so; nothing the person can fix here.
        if (errors.noticeVersion) { stopped(form.getAttribute('data-msg-reload')); return; }
        var named = [];
        Object.keys(errors).forEach(function (name) {
          var el = elementFor(name);
          if (el && !named.some(function (x) { return x.el === el; })) named.push({ el: el, message: el.getAttribute('data-error') });
        });
        if (named.length) {
          busy(false);
          renew();
          named.forEach(function (x) { mark(x.el, x.message); });
          summarize(named);
          return;
        }
        stopped(json && json.error === 'rate_limited' ? form.getAttribute('data-msg-busy') : form.getAttribute('data-msg-failed'));
      })
      .catch(function () { clearTimeout(timer); stopped(form.getAttribute('data-msg-failed')); });
  });
})();
