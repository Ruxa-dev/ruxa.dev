// Ruxa site behaviour: the menu on small screens, the copy buttons, and the footer signature.
// Everything here is an enhancement; the pages read without it.
(function () {
  // Menu on small screens.
  var header = document.querySelector('[data-header]');
  var toggle = header && header.querySelector('[data-nav-toggle]');
  if (toggle) {
    var setOpen = function (open) {
      header.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    toggle.addEventListener('click', function () { setOpen(toggle.getAttribute('aria-expanded') !== 'true'); });
    // A link to a place on the same page leaves the menu open otherwise.
    header.addEventListener('click', function (e) { if (e.target.closest('.site-nav a')) setOpen(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') { setOpen(false); toggle.focus(); }
    });
  }

  // Copy buttons. Where the browser refuses, the button says so; the text can still be selected.
  Array.prototype.forEach.call(document.querySelectorAll('[data-copy]'), function (button) {
    var said = button.parentNode.querySelector('[role="status"]');
    var timer;
    button.hidden = false;
    button.addEventListener('click', function () {
      var say = function (text) {
        said.textContent = text;
        window.clearTimeout(timer);
        timer = window.setTimeout(function () { said.textContent = ''; }, 5000);
      };
      var text = button.closest('.code').querySelector('pre').textContent;
      if (!navigator.clipboard) { say(button.getAttribute('data-failed')); return; }
      navigator.clipboard.writeText(text).then(
        function () { say(button.getAttribute('data-done')); },
        function () { say(button.getAttribute('data-failed')); }
      );
    });
  });

  // Footer signature: the first letter alone leads to the group's site.
  document.addEventListener('click', function (e) {
    var egg = e.target && e.target.closest ? e.target.closest('[data-egg]') : null;
    if (!egg) return;
    var holder = egg.closest('[data-egg-url]');
    if (holder) window.location.href = holder.getAttribute('data-egg-url');
  });
})();
