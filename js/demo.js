// The two pictures on the home, Checkouts and Contracts pages that react to a button: the pretend checkout and "find the change".
// Both are enhancements. Without this file every step of the checkout, the marked line and the sample report are on the page, in order.
// Nothing here sends or stores anything, and no wording lives here: it reads it from the page (data- attributes).
// Motion happens only after a press, and never when the visitor asks for less motion.
(function () {
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var one = function (q, e) { return (e || document).querySelector(q); };
  var all = function (q, e) { return Array.prototype.slice.call((e || document).querySelectorAll(q)); };

  // The pretend checkout: one step at a time.
  var co = one('[data-demo]');
  if (co) {
    var beats = all('.beat', co);
    var current = 0;
    var am = co.getAttribute('data-am');
    var pm = co.getAttribute('data-pm');
    var minutes = function (t) {
      var m = t.match(/(\d+):(\d+) (\S+)/);
      return ((m[1] % 12) + (m[3] === pm ? 12 : 0)) * 60 + Number(m[2]);
    };
    var put = function (el, v) {
      v = (v + 1440) % 1440;
      var h = Math.floor(v / 60);
      el.firstChild.nodeValue = (h % 12 || 12) + ':' + ('0' + (v % 60)).slice(-2);
      el.querySelector('small').textContent = h < 12 ? am : pm;
    };
    var show = function (n, pressed) {
      var from = beats[current];
      beats.forEach(function (b, i) { b.hidden = i !== n; });
      var b = beats[n];
      current = n;
      co.classList.toggle('day', b.classList.contains('day'));
      if (!pressed) return;
      b.classList.remove('go');
      void b.offsetWidth;
      b.classList.add('go');
      // Focus goes to the new heading, so a screen reader reads where it is now.
      one('h2', b).focus({ preventScroll: true });
      var top = co.getBoundingClientRect().top;
      if (top < -40 || top > window.innerHeight * 0.35 || window.innerWidth < 900) co.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' });
      // The clock runs on to the new time.
      var clock = one('.ck span[aria-hidden]', b);
      if (calm.matches) return;
      var start = minutes(from.getAttribute('data-t'));
      var end = minutes(b.getAttribute('data-t'));
      var span = (end - start + 1440) % 1440;
      if (span <= 5) return;
      var t0 = performance.now();
      (function step(t) {
        var k = Math.max(0, Math.min(1, (t - t0) / 1300));
        var ease = 1 - Math.pow(1 - k, 3);
        if (k < 1 && current === n) { put(clock, Math.round(start + span * ease)); window.requestAnimationFrame(step); }
        else put(clock, end);
      })(t0);
    };
    co.addEventListener('click', function (e) {
      var t = e.target.closest('[data-go]');
      if (!t) return;
      var out = t.getAttribute('data-out');
      if (out) {
        all('.out', co).forEach(function (o) { o.hidden = o.getAttribute('data-o') !== out; });
        beats[3].classList.toggle('lift', out === 'ok');
      }
      show(Number(t.getAttribute('data-go')), true);
    });
    all('.out', co).forEach(function (o) { o.hidden = o.getAttribute('data-o') !== 'ok'; });
    show(0, false);
  }

  // "Find the change": the changed line is found by pressing it, with the mouse or the keyboard.
  var find = one('[data-find]');
  if (find) {
    var ct = find.closest('.ct');
    var now = one('#now');
    var analysis = one('.an');
    var msg = one('#msg');
    var showBtn = one('#show');
    var report = one('#rep');
    var run = one('#run');
    if (run) { report.hidden = true; run.hidden = false; }
    // Each line of the "after" list becomes a button.
    var list = document.createElement('ol');
    all('.rw', now).forEach(function (r) {
      var li = document.createElement('li');
      var b = document.createElement('button');
      b.type = 'button';
      b.className = r.className;
      b.innerHTML = r.innerHTML;
      li.appendChild(b);
      list.appendChild(li);
    });
    all('ol', now).forEach(function (o) { o.remove(); });
    now.appendChild(list);
    var done = function (by) {
      ct.classList.add('done');
      all('.rw', now).forEach(function (i) { i.setAttribute('aria-disabled', 'true'); });
      if (run) { report.hidden = false; run.hidden = true; analysis.classList.add('go'); }
      showBtn.hidden = true;
      msg.textContent = find.getAttribute(by ? 'data-found' : 'data-shown');
      if (!by) (by === null ? one('.tm') : msg).focus({ preventScroll: by === null });
    };
    var misses = 0;
    now.addEventListener('click', function (e) {
      var line = e.target.closest('.rw');
      if (!line || ct.classList.contains('done')) return;
      if (line.classList.contains('hit')) { done(true); return; }
      line.classList.add('miss');
      misses += 1;
      msg.textContent = find.getAttribute(misses < 3 ? 'data-miss' : 'data-miss-more');
    });
    showBtn.addEventListener('click', function () { done(false); });
    if (run) run.addEventListener('click', function () { done(null); });
  }
})();
