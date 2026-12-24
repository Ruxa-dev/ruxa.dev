// Ruxa site behaviour: the menu on small screens, the Products dropdown, old home-page anchors sent on to /contracts
// (only when that page is in the build), the copy buttons, and the footer signature.
// Everything here is an enhancement; the pages read without it.
(function () {
  // Old addresses. The old home page held the Contracts story; its places moved to /contracts, which the page
  // says is part of this build (data-contracts on <html>), so nobody is sent to a page that is not there.
  // On the Checkouts page "How it works" became "How it would work" (#co-how), on the same page.
  var path = window.location.pathname.replace(/(.)\/$/, '$1');
  var hash = window.location.hash;
  if (path === '/' && document.documentElement.hasAttribute('data-contracts')) {
    var moved = { '#how-it-works': '#ct-how', '#example-report': '#ct-report', '#what-it-checks': '#ct-limits' };
    if (moved[hash]) { window.location.replace('/contracts/' + moved[hash]); return; }
  }
  if (path === '/checkouts' && hash === '#how-it-works') window.location.replace('/checkouts/#co-how');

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
  }

  // The Products dropdown is a <details>: it opens and closes without script. Script adds Escape, a click elsewhere
  // and leaving it with the keyboard.
  var products = document.querySelector('[data-nav-products]');
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (products && products.open) {
      var inside = products.contains(document.activeElement);
      products.open = false;
      if (inside) products.querySelector('summary').focus();
      return;
    }
    if (toggle && toggle.getAttribute('aria-expanded') === 'true') { header.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false'); toggle.focus(); }
  });
  document.addEventListener('click', function (e) {
    if (products && products.open && !products.contains(e.target)) products.open = false;
  });
  if (products) products.addEventListener('focusout', function (e) {
    // relatedTarget is where focus goes; none (a click on nothing) is left to the click handler above.
    if (products.open && e.relatedTarget && !products.contains(e.relatedTarget)) products.open = false;
  });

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
