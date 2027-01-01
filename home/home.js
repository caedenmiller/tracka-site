/* HOME, DIRECTION B, AFTER THE PAYWALL. Loaded before kit.js: it adds one thing to the kit's binder (a card's art across
   two pockets, the seam closed), then the header, and what moves: the reviews, the shelves, the features. */
(function () {
  'use strict';
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // data-joined="0 /home/img/a.webp;4 /home/img/b.webp": the picture, already cut to size, from that pocket over the next one.
  var define = customElements.define, P = 0.282667, STEP = 0.304667, STEPY = 0.416583, PAD = 0.028, PH = 0.394583;
  customElements.define = function (name, C) {
    if (name === 'k-binder') {
      var fill = C.prototype.fill;
      C.prototype.fill = function (i, back) {
        var l = this.leaves[i], k = back ? 'b1' : 'f1', had = !l || l[k];
        fill.call(this, i, back);
        var j = !had && this.faces[i].dataset.joined; if (!j) return;
        var gl = (back ? l.back : l.front).querySelector('.k-pg'), html = j.split(';').map(function (s) {
          var m = s.trim().split(' '), a = +m[0], both = [a, a + 1], of = function (v) { return 'calc(var(--w)*' + v.toFixed(5) + ')'; };
          // The picture is cut to the two pockets; into the gaps round them it goes on as its own edge, a hair larger.
          var wide = STEP + P, tall = PH, more = STEP - P + 0.003, k = Math.max((wide + more) / wide, (tall + more) / tall), W = wide * k, H = tall * k;
          return C.cells(both, both, function (i, x, y) {
            return 'background-image:url(' + new URL(m[1], document.baseURI).href + ');background-size:' + of(W) + ' ' + of(H) + ';background-position:' + of(a % 3 * STEP - (W - wide) / 2 - x) + ' ' + of(Math.floor(a / 3) * STEPY - (H - tall) / 2 - y);
          });
        }).join('');
        // Over the pockets, under the page's gloss.
        var last = gl.querySelectorAll('.k-pk'); last[last.length - 1].insertAdjacentHTML('afterend', html);
      };
    }
    return define.call(customElements, name, C);
  };

  document.addEventListener('DOMContentLoaded', function () {
    // The name stays at the top of the page; the button comes along.
    var nav = document.querySelector('.nav'), tick = false;
    function head() { tick = false; nav.classList.toggle('off', scrollY > 30); }
    addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(head); } }, { passive: true }); head();

    var eyes = 'IntersectionObserver' in window, slides = document.getElementById('slides');
    // Told when something is on the screen, and when it no longer is.
    function seen(el, share, f, margin) {
      if (!eyes) { f(true); return; }
      new IntersectionObserver(function (es) { f(es[es.length - 1].isIntersecting); }, { threshold: share, rootMargin: margin || '0px' }).observe(el);
    }

    // ---- the front binder's pages, a dot to each: nine at most, the rest slide by, small at an end with more beyond it (the app's lib/page-dots).
    var first = document.getElementById('first'), turns = document.getElementById('turns'), many = first.querySelectorAll('k-page').length || first.count, shows = Math.min(9, many), up;
    turns.innerHTML = Array(many + 1).join('<i></i>') + '<b></b>'; up = turns.lastChild;
    function at(page) {
      var from = Math.max(0, Math.min(many - shows, page - 1 - (shows - 1) / 2)), x = function (i) { return 'translateX(' + (i - from - (shows - 1) / 2) * 19 + 'px)'; };
      var edge = function (d) { return d < 0 ? 0 : Math.min(1, .5 + d / 4); };
      for (var i = 0; i < many; i++) turns.children[i].style.transform = x(i) + ' scale(' + Math.min(from > 0 ? edge(i - from) : 1, from < many - shows ? edge(from + shows - 1 - i) : 1) + ')';
      up.style.transform = x(page - 1);
    }
    at(1); first.addEventListener('k-turn', function (e) { if (e.detail.page) at(e.detail.page); });

    // ---- the pictures made here: the nine on the desk, and the pages, built a screen before they are seen.
    var K = '/kit/cards/', pic = function (src, extra) { return '<img src="' + src + '" width="264" height="369" alt="" loading="lazy" decoding="async" draggable="false" ' + (extra || '') + '>'; };
    document.getElementById('nine').innerHTML = [['/home/img/pika-hat.webp', -1.1], ['/home/img/swsh9-154.webp', .7], [K + 'umbreon-vmax-s.webp', 1.3], [K + 'swsh8-271-s.webp', .9], ['/home/img/sv4pt5-232.webp', -.8], [K + 'sylveon-vmax-s.webp', -1.2], ['/home/img/151-170.webp', -.6], ['/home/img/swsh12-186.webp', 1.2], ['/home/img/151-166.webp', -.9]].map(function (c) { return pic(c[0], 'class="k-lying" style="transform:rotate(' + c[1] + 'deg)"'); }).join('') + '<i class="k-frame"></i>';
    var wide = matchMedia('(min-width:700px)');
    // Whole pages, as many as there is room for: the art set, two more beside it on a desk, and the page the slips go into.
    var PAGES = {
      art: ['data-scene="ember" data-cards=",,sv3pt5-199,,,base1-46,me6-107,me6-111,"', 'data-joined="0 /home/img/s-magikarp.webp;4 /home/img/s-lapras.webp;6 /home/img/s-blastoise.webp" data-cards=",,sv2-203,sv10-194,,,,,sv3pt5-200"', 'data-scene="moon" data-cards="umbreon-vmax,,/home/img/neo2-13.webp,,,,/home/img/swsh7-189.webp,,sv8pt5-161"'],
      prints: ['data-cards="sv3pt5-1,/home/img/slip-2.svg,sv3pt5-3,,sv3pt5-5,sv3pt5-6,sv3pt5-7,sv3pt5-8,/home/img/slip-9.svg"']
    };
    var made = false;
    function make() {
      if (made) return; made = true;
      [].forEach.call(document.querySelectorAll('[data-made]'), function (el) {
        var all = PAGES[el.dataset.made];
        el.innerHTML = (wide.matches ? all : [all[all.length >> 1]]).map(function (p) { return '<k-binder still aria-hidden="true" data-cover="bubblegum"><k-page ' + p + '></k-page></k-binder>'; }).join('');
      });
      if (wide.matches) document.getElementById('beside').innerHTML = [['sv8pt5-156', -.94, -12, -12], ['me1-138', -.87, 54, 8], ['sv3-199', -1.4, 34, -6], ['sv8-238', .57, -14, 8], ['me6-116', .62, 53, -9], ['pgo-57', 1.1, 16, 12]].map(function (c) {
        return pic(K + c[0] + '.webp', 'class="k-lying" style="left:calc(50% + var(--H)*' + c[1] + ');top:' + c[2] + '%;transform:rotate(' + c[3] + 'deg)"');
      }).join('');
    }
    seen(slides, 0, function (is) { if (is) make(); }, '1200px 0px');
    if (wide.addEventListener) wide.addEventListener('change', function () { if (made) { made = false; make(); } });

    // ---- a row that goes sideways: a finger or a trackpad has it as it is, a mouse can pull it, the arrows and keys step it.
    function rail(el, step, count, moved, took) {
      var to = 0, still = 0, near = function () { return Math.max(0, Math.min(count() - 1, Math.round(el.scrollLeft / step()))); };
      function go(i, soft) { to = Math.max(0, Math.min(count() - 1, i)); el.scrollTo({ left: to * step(), behavior: calm || soft === false ? 'auto' : 'smooth' }); }
      var tick = false;
      el.addEventListener('scroll', function () {
        clearTimeout(still); still = setTimeout(function () { to = near(); }, 140);
        if (!tick) { tick = true; requestAnimationFrame(function () { tick = false; moved(el.scrollLeft / step()); }); }
      }, { passive: true });
      el.addEventListener('keydown', function (e) { var by = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!by) return; e.preventDefault(); took(); go(to + by); });
      var x = null;
      el.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse' && !e.button) x = { at: e.clientX, left: el.scrollLeft, on: false }; });
      addEventListener('pointermove', function (e) {
        if (!x) return; var dx = e.clientX - x.at;
        if (!x.on) { if (Math.abs(dx) < 6) return; x.on = true; took(); el.style.scrollSnapType = 'none'; el.style.userSelect = 'none'; }
        el.scrollLeft = x.left - dx;
      });
      addEventListener('pointerup', function (e) {
        if (!x) return; var was = x, dx = e.clientX - x.at; x = null; if (!was.on) return;
        var start = was.left / step(), i = Math.abs(dx) > 40 ? (dx < 0 ? Math.max(Math.ceil(start + .001), near()) : Math.min(Math.floor(start - .001), near())) : Math.round(start);
        go(i); setTimeout(function () { el.style.scrollSnapType = ''; el.style.userSelect = ''; }, calm ? 0 : 520);
      });
      return { go: go, step: function (by) { took(); go(to + by); }, at: function () { return to; } };
    }
    function arrows(root, r, end) {
      var bs = root.querySelectorAll('[data-by]');
      [].forEach.call(bs, function (b) { b.addEventListener('click', function () { r.step(+b.dataset.by); }); });
      return function (first, last) { bs[0].setAttribute('aria-disabled', first); bs[1].setAttribute('aria-disabled', last); };
    }

    // ---- what people wrote
    var quotes = document.getElementById('quotes'), says = quotes.children;
    var qStep = function () { return says[1].offsetLeft - says[0].offsetLeft; };
    var qEnds, qRail = rail(quotes, qStep, function () { return Math.ceil((quotes.scrollWidth - quotes.clientWidth) / qStep() - .05) + 1; }, function () { ends(); }, function () {});
    qEnds = arrows(document.getElementById('reviews'), qRail);
    function ends() { qEnds(quotes.scrollLeft < 8, quotes.scrollLeft > quotes.scrollWidth - quotes.clientWidth - 8); } ends();

    // ---- the features: they go by on their own until somebody takes them (feature-slides), there and back.
    var LOOK = 3400, taken = false, held = false, on = false, by = 1, n = slides.children.length, dots = document.getElementById('dots'), lit = [];
    for (var i = 0; i < n; i++) (function (i) {
      var b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', slides.children[i].querySelector('h2').textContent); b.innerHTML = '<i></i>';
      b.addEventListener('click', function () { taken = true; f.go(i); }); dots.appendChild(b); lit.push(b);
    })(i);
    var fEnds, was = -1, f = rail(slides, function () { return slides.clientWidth; }, function () { return n; }, light, function () { taken = true; });
    fEnds = arrows(document.getElementById('features'), f);
    function light(at) {
      lit.forEach(function (b, i) { b.firstChild.style.opacity = Math.max(0, 1 - Math.abs(at - i)); });
      var i = Math.round(at); if (i === was) return; was = i;
      lit.forEach(function (b, k) { if (k === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); fEnds(i === 0, i === n - 1);
    }
    light(0);
    if (!calm) {
      seen(slides, 0.6, function (is) { on = is; });
      setInterval(function () {
        if (taken || held || !on || document.hidden) return;
        if (f.at() + by < 0 || f.at() + by >= n) by = -by;
        f.go(f.at() + by);
      }, LOOK);
      // A finger going sideways takes them, one going up or down only holds them. A mouse over them holds them.
      var t0 = null;
      slides.addEventListener('touchstart', function (e) { held = true; t0 = e.touches[0]; }, { passive: true });
      slides.addEventListener('touchmove', function (e) { var t = e.touches[0]; if (t0 && Math.abs(t.clientX - t0.clientX) > 8 && Math.abs(t.clientX - t0.clientX) > Math.abs(t.clientY - t0.clientY)) taken = true; }, { passive: true });
      ['touchend', 'touchcancel'].forEach(function (e) { slides.addEventListener(e, function () { held = false; }); });
      slides.addEventListener('wheel', function (e) { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) taken = true; }, { passive: true });
      slides.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') held = true; });
      slides.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') held = false; });
      slides.parentNode.addEventListener('focusin', function (e) { if (e.target.matches(':focus-visible')) taken = true; });
    }

    // ---- the shelves go round (binder-loop): one animation, on the compositor. A finger moves its clock, and from then on it is theirs.
    var round = document.getElementById('round'), strip = round.firstElementChild;
    if (strip.animate) {
      var ms = 28 * 1.12948 / 0.1157 / 2 * 1000, a = strip.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-50%)' }], { duration: ms, iterations: Infinity }), mine = calm, inView = false, raf = 0, hand = null;
      a.pause(); a.currentTime = 0;
      var shift = function (px) { a.currentTime = ((a.currentTime + px / (strip.offsetWidth / 2) * ms) % ms + ms) % ms; };
      var run = function () { if (inView && !mine) a.play(); else a.pause(); };
      seen(round, 0, function (is) { inView = is; run(); });
      round.addEventListener('pointerdown', function (e) { if (e.button) return; cancelAnimationFrame(raf); hand = { x: e.clientX, t: e.timeStamp, v: 0, on: false }; });
      round.addEventListener('pointermove', function (e) {
        if (!hand) return; var dx = e.clientX - hand.x;
        if (!hand.on) { if (Math.abs(dx) < 8) return; hand.on = mine = true; run(); try { round.setPointerCapture(e.pointerId); } catch (x) {} }
        var dt = Math.max(1, e.timeStamp - hand.t); hand.v = hand.v * 0.5 + dx / dt * 0.5; hand.x = e.clientX; hand.t = e.timeStamp; shift(-dx);
      });
      var drop = function (e) {
        if (!hand) return; var v = hand.on && !calm && e.timeStamp - hand.t < 90 ? Math.max(-2.6, Math.min(2.6, hand.v)) : 0, last = 0; hand = null;
        (function glide(t) { if (last) { var dt = Math.min(40, t - last); shift(-v * dt); v *= Math.pow(0.998, dt); } last = t; if (Math.abs(v) > 0.02) raf = requestAnimationFrame(glide); })(0);
      };
      round.addEventListener('pointerup', drop); round.addEventListener('pointercancel', drop);
    }
  });
})();
