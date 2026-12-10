// Measurement, only with the visitor's agreement.
// Shows the banner until a choice is made, remembers the choice in this browser's local storage, and loads
// Google Tag Manager and Microsoft Clarity only after "Agree". "Decline", or no choice at all, loads nothing.
(function () {
  var KEY = 'ruxa-consent';
  var banner = document.querySelector('[data-measure]');
  if (!banner) return;
  var gtm = banner.getAttribute('data-gtm');
  var clarity = banner.getAttribute('data-clarity');
  var reopen = document.querySelector('[data-measure-open]');
  var loaded = false;

  function read() { try { return window.localStorage.getItem(KEY); } catch (e) { return null; } }
  function write(value) { try { window.localStorage.setItem(KEY, value); } catch (e) { /* the choice lasts for this page only */ } }

  function script(src) {
    var s = document.createElement('script');
    s.async = true;
    s.src = src;
    document.head.appendChild(s);
  }
  function gtag() { window.dataLayer.push(arguments); }
  function load() {
    if (loaded) return;
    loaded = true;
    if (gtm) {
      window.dataLayer = window.dataLayer || [];
      // Agreeing covers measurement. Advertising stays off.
      gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
      window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
      script('https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(gtm));
    }
    if (clarity) {
      window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
      script('https://www.clarity.ms/tag/' + encodeURIComponent(clarity));
    }
  }
  // Removes the cookies the tools set for this site, on this page or on the holding page before it.
  function removeCookies() {
    if (gtm && loaded) gtag('consent', 'update', { analytics_storage: 'denied' });
    if (typeof window.clarity === 'function') window.clarity('consent', false);
    document.cookie.split('; ').forEach(function (c) {
      var name = c.split('=')[0];
      if (!/^(_ga|_gid|_cl)/.test(name)) return;
      ['', '; domain=' + window.location.hostname].forEach(function (domain) { document.cookie = name + '=; path=/; max-age=0' + domain; });
    });
  }
  // Keeps whatever has keyboard focus clear of the banner.
  function makeRoom() {
    var covers = !banner.hidden && window.getComputedStyle(banner).position === 'sticky';
    document.documentElement.style.setProperty('--banner', covers ? banner.offsetHeight + 16 + 'px' : '0px');
  }
  function show(on) {
    banner.hidden = !on;
    if (reopen) reopen.hidden = on;
    makeRoom();
  }
  function choose(value) {
    var hadTools = loaded && (gtm || clarity);
    write(value);
    show(false);
    // Agreeing loads the tools now. Withdrawing takes effect from the next page: what is already loaded
    // cannot be unloaded, so the page is reloaded without it.
    if (value === 'yes') load();
    else {
      removeCookies();
      if (hadTools) { window.location.reload(); return; }
    }
    // The pressed button is gone. Focus moves to where the answer can be changed, without moving the page.
    if (reopen) reopen.focus({ preventScroll: true });
  }

  banner.querySelector('[data-measure-accept]').addEventListener('click', function () { choose('yes'); });
  banner.querySelector('[data-measure-decline]').addEventListener('click', function () { choose('no'); });
  if (reopen) reopen.addEventListener('click', function () { show(true); banner.querySelector('[data-measure-decline]').focus(); });
  window.addEventListener('resize', makeRoom);
  // "Decline" in another tab, or before coming back to this page with the Back button, counts here too.
  function recheck() {
    if (!loaded || !(gtm || clarity) || read() !== 'no') return;
    removeCookies();
    window.location.reload();
  }
  window.addEventListener('storage', function (e) { if (e.key === KEY) recheck(); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) recheck(); });

  // The holding page kept its answer under another name. It asked a different question, so it is not reused.
  try { window.localStorage.removeItem('site-consent'); } catch (e) { /* nothing kept */ }

  var choice = read();
  if (choice === 'yes') load();
  // A tool still running when the visitor declined may have set its cookie again as that page closed.
  if (choice === 'no') removeCookies();
  show(choice !== 'yes' && choice !== 'no');
})();
