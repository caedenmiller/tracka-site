/* TRACKA'S WEB KIT, the moving parts: <k-cover>, <k-binder>, <k-shelf>, <k-loop>, <k-card>, <k-pack>, and .k-seg.
   The binder is next/components/pro/turning-binder.tsx and binder/binder-art.tsx: the same hinge, eye, angles, casts and
   times. Transform and opacity only. Nothing runs off screen, and nothing moves by itself under reduced motion.
   kit/README.md says how to use each. */
(function () {
  'use strict';
  var BASE = new URL('.', document.currentScript.src).href;
  var calm = matchMedia('(prefers-reduced-motion: reduce)');
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

  // ---------------------------------------------------------------- pictures
  var SCENES = { ember: ['#b0507c', '#f2a06e', '#5a2430'], moon: ['#3a5590', '#7fd0dc', '#1b4458'], storm: ['#9a9cae', '#eec38a', '#c79a48'], night: ['#d1aafc', '#b085c2', '#563f8a'], sea: ['#4a6786', '#7c9fb0', '#2c6a80'], blossom: ['#d3c6e6', '#e3cfe2', '#a9cc92'], forest: ['#8cc27c', '#b5dc9a', '#3f7f58'],
    // Pages copied from collectors' own, each with a sheet painted for it (lib/michi-pages SHEETS).
    fall: ['#c9622a', '#e89a3c', '#b8502a'], wires: ['#22b6e5', '#bbd6e6', '#d0dbe3'], city: ['#534b53', '#423b4a', '#4a3a41'], lagoon: ['#4f96cf', '#cda37e', '#8f886b'],
    // His walkthroughs' pages, a place or a fight from the games (the same file, WALKED).
    'new-bark': ['#6a9162', '#8ca46e', '#dee7de'], red: ['#bcc4c9', '#c2cbd2', '#dee6df'], twinleaf: ['#9cd2a0', '#9ec498', '#928f89'], league: ['#888b9d', '#c5a287', '#dfe6df'], verity: ['#679095', '#629c80', '#dee7de'],
    cheryl: ['#82b47a', '#93af86', '#dee6df'], cynthia: ['#89aba9', '#8bac99', '#b2c6bd'], littleroot: ['#79a88a', '#7ab498', '#dee7df'], 'groudon-kyogre': ['#c8826a', '#dee6df', '#8f92ad'], lati: ['#c3d0d2', '#dee6df', '#b8d3bd'] };
  // The pockets a picture runs across with its seams closed (lib/michi-pages). A page of two pictures that touch has a list for each.
  var LINKED = { moon: [1, 3, 4, 5, 7], fall: [0, 1, 7, 8], wires: [1, 2, 4, 5], city: [0, 3, 2, 5], lagoon: [1, 2, 4, 5, 7, 8],
    'new-bark': [0, 1, 2, 3, 4, 5], red: [0, 1, 3, 4], twinleaf: [6, 7], league: [[0, 1], [4, 5]], verity: [0, 1, 2, 3, 4, 5], cynthia: [[1, 2, 4, 5], [7, 8]], littleroot: [0, 1, 2, 3, 4, 5], 'groudon-kyogre': [[0, 1], [7, 8]], lati: [[0, 1], [7, 8]] };
  // Those whose picture stops at the cards: a turned back shows its cards too, or their pockets would be empty.
  var BARE = /^(new-bark|red|twinleaf|league|verity|cheryl|cynthia|littleroot|groudon-kyogre|lati)$/;
  // Three sizes of each: a spine's or a turned back's (280), a phone's (640), the picture itself (960).
  var scene = function (k, px) { return BASE + 'art/' + k + (px <= 300 ? '-s' : px <= 900 ? '-m' : '') + '.webp'; };
  var DPR = window.devicePixelRatio || 1;
  // A card is a name in kit/cards, or any address of its own.
  var card = function (id, small) { return /[\/.]/.test(id) ? new URL(id, document.baseURI).href : BASE + 'cards/' + id + (small ? '-s' : '') + '.webp'; };
  function img(id, wide, alt, extra) {
    var own = /[\/.]/.test(id);
    return '<img src="' + esc(card(id)) + '"' + (own ? '' : ' srcset="' + card(id, 1) + ' 264w, ' + card(id) + ' 440w" sizes="' + Math.ceil(wide) + 'px"') + ' width="440" height="614" alt="' + esc(alt) + '" loading="lazy" decoding="async" draggable="false"' + (extra || '') + '>';
  }

  // ---------------------------------------------------------------- curves
  function bezier(a, b, c, d) {
    var at = function (t, p, q) { return ((1 - 3 * q + 3 * p) * t + 3 * q - 6 * p) * t * t + 3 * p * t; };
    return function (x) {
      if (x <= 0) return 0; if (x >= 1) return 1;
      for (var lo = 0, hi = 1, t = x, i = 0; i < 22; i++) { var v = at(t, a, c); if (Math.abs(v - x) < 1e-4) break; if (v < x) lo = t; else hi = t; t = (lo + hi) / 2; }
      return at(t, b, d);
    };
  }
  var EASE = { page: bezier(0.42, 0, 0.6, 0.92), swing: bezier(0.45, 0.03, 0.55, 0.97), slow: function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(2 - 2 * t, 3) / 2; }, out: function (t) { return 1 - Math.pow(1 - t, 3); } };
  var LOOK = 2900, TURN = 1000, PAGE = 520, OPEN = 480, SHUT = 340;

  // In view, told once each way.
  var seen = new WeakMap();
  var eye = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) { es.forEach(function (e) { var f = seen.get(e.target); if (f) f(e.isIntersecting, e.intersectionRatio); }); }, { threshold: [0, 0.2] }) : null;
  function watch(el, f) { seen.set(el, f); if (eye) eye.observe(el); else f(true, 1); }

  // ---------------------------------------------------------------- the cover (BinderCover)
  // Where each Pokémon is in art/sprites.webp, and its figure's box in its 96 px canvas.
  var SPRITES = {"25":[0,31,24,70,70],"6":[1,9,8,83,88],"94":[2,17,20,75,76],"7":[3,29,29,67,68],"197":[4,27,22,69,73],"1":[5,28,30,63,63],"150":[6,17,18,85,83],"143":[7,18,15,80,82],"39":[8,32,30,66,65],"54":[9,33,24,67,69],"384":[10,4,6,93,89],"133":[11,30,21,67,68],"151":[12,26,27,76,69],"130":[13,5,9,86,86],"59":[14,13,13,83,82],"249":[15,0,2,96,87],"4":[16,30,29,68,71],"149":[17,18,7,82,87],"700":[18,28,19,71,77],"196":[19,26,22,67,75],"9":[20,13,18,79,80],"658":[21,10,15,85,80],"282":[22,14,11,83,84],"2":[23,19,23,77,74],"5":[24,23,22,83,78],"8":[25,21,21,77,78],"3":[26,8,12,87,81]};
  // Up to three in a row: even gaps between the figures, feet on one line, true sizes (lib/pokemon-sprites spriteLayout). In shares of the cover's width.
  function sprites(list) {
    var on = list.split(',').map(function (n) { return SPRITES[n.trim()]; }).filter(Boolean).slice(0, 3);
    if (!on.length) return '';
    var W = 0.713, H = 0.45416, gap = on.length > 1 ? W * 0.05 : 0, sum = 0, tall = 0;
    on.forEach(function (b) { sum += b[3] - b[1]; tall = Math.max(tall, b[4] - b[2]); });
    var s = Math.min((W - gap * (on.length - 1)) / sum, H / tall, H * 1.6 / 96), foot = (H + tall * s) / 2, x = (W - sum * s - gap * (on.length - 1)) / 2;
    return on.map(function (b) {
      var left = 0.175 + x - b[1] * s, top = 0.16029 + foot - b[4] * s;
      x += (b[3] - b[1]) * s + gap;
      return '<i class="k-cp" style="left:' + (left * 100).toFixed(2) + '%;top:' + (top / 1.33575 * 100).toFixed(2) + '%;width:' + (s * 9600).toFixed(2) + '%;aspect-ratio:1;background-position:' + (b[0] % 7 / 6 * 100).toFixed(3) + '% ' + (Math.floor(b[0] / 7) / 3 * 100).toFixed(3) + '%"></i>';
    }).join('');
  }
  function coverHTML(d, wide) {
    var art = d.art;
    var print = !art ? '' : '<div class="k-ci"' + (SCENES[art] ? ' style="background:linear-gradient(' + SCENES[art] + ')"' : '') + '><img src="' + esc(SCENES[art] ? scene(art, wide * DPR) : new URL(art, document.baseURI).href) + '" alt="" loading="lazy" decoding="async" draggable="false"></div><i class="k-cd"></i>';
    return '<div class="k-c' + (art ? ' k-art' : '') + '" aria-hidden="true"><i class="k-ce"></i><div class="k-cf">' + print + '<i class="k-cs"></i>' + (art ? '<i class="k-cb"></i>' : '') + '<i class="k-cl"></i>' +
      (d.logo ? '<div class="k-cg"><img src="' + esc(new URL(d.logo, document.baseURI).href) + '" alt="" loading="lazy" decoding="async"></div>' : d.card ? d.card.split(',').slice(0, 2).map(function (c, i) { return '<div class="k-ck">' + img(c.trim(), wide * (i ? 0.24 : 0.4), '') + '</div>'; }).join('') : d.sprites ? sprites(d.sprites) : '') +
      (d.name ? '<span class="k-cn">' + esc(d.name) + '</span>' : '') + '</div><i class="k-cz"></i></div>';
  }
  // A long name shrinks to 80%, then ends in an ellipsis.
  function fit(root) {
    var n = root.querySelector('.k-cn');
    if (n && n.scrollWidth > n.clientWidth + 1) n.style.setProperty('--fit', Math.max(0.8, n.clientWidth / n.scrollWidth).toFixed(3));
  }
  var ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  function width(el) { return parseFloat(getComputedStyle(el).width) || 255; }

  class Cover extends HTMLElement {
    connectedCallback() {
      if (this.firstElementChild) return;
      if (!this.dataset.cover) this.dataset.cover = 'sky';
      this.innerHTML = coverHTML(this.dataset, width(this));
      if (this.dataset.name && !this.hasAttribute('aria-label')) { this.setAttribute('role', 'img'); this.setAttribute('aria-label', this.dataset.name + ' binder'); }
      ready.then(fit.bind(null, this));
    }
  }

  // ---------------------------------------------------------------- the open binder (TurningBinder)
  var REST = 94.5, EYE = 6.9565, EDGE = Math.atan(EYE * 2) * 180 / Math.PI, FADE = 2.5;
  var P = 0.282667, STEP = 0.304667, STEPY = 0.416583, PH = 0.394583, PAD = 0.028, SEAM = 33 / 424, R = 342 / 245;
  var pct = function (v) { return 'calc(var(--w)*' + v.toFixed(5) + ')'; };

  // A joined picture, a pocket at a time (the app's page-art-geometry linkCell): on to the middle of the gap where it goes on
  // into the next pocket, one thin line round the whole of it, and a soft fold at each join, half of it on each side. `shown`: those with no card.
  // `picture(i, x, y)`: its background, for a cell that starts at x, y from the first pocket.
  function cells(joined, shown, picture) {
    var has = function (i) { return shown.indexOf(i) >= 0; }, line = P * 0.008, reach = (STEP - P) / 2 + line / 2;
    var next = function (i, d) { return d === 1 ? (i % 3 < 2 ? i + 1 : -1) : d === -1 ? (i % 3 ? i - 1 : -1) : i + d >= 0 && i + d < 9 ? i + d : -1; };
    // An outside edge in line with another pocket's edge keeps the whole gap; one from the page's edge or a turn of the picture
    // to another goes on to the middle of it.
    var past = function (i, d) {
      if (next(i, d) < 0) return 0;
      if (has(next(i, d))) return reach;
      for (var w = 0; w < 2; w++) for (var way = (Math.abs(d) === 1 ? [-3, 3] : [-1, 1])[w], a = next(i, way); a >= 0; a = next(a, way)) { if (!has(a)) return 0; if (has(next(a, d))) break; }
      return reach;
    };
    return shown.map(function (i) {
      var c = i % 3, r = Math.floor(i / 3), on = [r > 0 && has(i - 3), c < 2 && has(i + 1), r < 2 && has(i + 3), c > 0 && has(i - 1)];
      var t = past(i, -3), e = past(i, 1), b = past(i, 3), l = past(i, -1), x = c * STEP - l, y = r * STEPY - t;
      var round = [on[0] || on[3], on[0] || on[1], on[2] || on[1], on[2] || on[3]].map(function (q) { return q ? '0' : 'calc(var(--p)*.055)'; }).join(' ');
      return '<i class="k-sc k-lk" style="--i:' + i + ';left:' + pct(PAD + x) + ';top:' + pct(PAD + y) + ';width:' + pct(P + l + e) + ';height:' + pct(PH + t + b) + ';border-radius:' + round + ';' + picture(i, x, y) + '">' +
        '<b style="border-width:' + on.map(function (q) { return q ? 0 : 'var(--ln)'; }).join(' ') + '"></b>' +
        (on.some(Boolean) ? '<b style="background:' + ['bottom', 'left', 'top', 'right'].filter(function (_, s) { return on[s]; }).map(function (way) { return 'linear-gradient(to ' + way + ',var(--crease),var(--crease-mid) calc(var(--p)*.014),var(--crease-0) calc(var(--p)*.04))'; }).join(',') + '"></b>' : '') + '</i>';
    }).join('');
  }

  // The small picture (264) is a hair under a pocket of a 390 to 402 wide phone, and half the weight of the next: asked for at .92 it gets it.
  // One page's nine pockets. `back`: as it is seen turned, nearly edge-on: no cards on a scene that is under them too.
  function pockets(page, wide, back) {
    var d = page.dataset, ids = (d.cards || '').split(',').map(function (s) { return s.trim(); }), tones = SCENES[d.scene], out = '';
    var bg = tones ? 'background-image:url(' + scene(d.scene, back ? 0 : wide * 0.9 * DPR) + ');' : '';
    var strips = (d.strips || '').split(';').filter(Boolean).map(function (s) {
      // "0-1 card-id x,y,w": that part of a card's picture run across those pockets of one row.
      var m = s.trim().split(/\s+/), to = m[0].split('-').map(Number), part = (m[2] || '.065,.12,.87').split(',').map(Number), a = to[0], b = to[1] == null ? a : to[1];
      var bw = 3 + 2 * SEAM, bh = 3 * R + 2 * SEAM, row = Math.floor(a / 3), x0 = a % 3 * (1 + SEAM) / bw, x1 = (b % 3 * (1 + SEAM) + 1) / bw, y0 = row * (R + SEAM) / bh;
      var w = part[2] / (x1 - x0), h = w * 733 / (1024 * bw / bh);
      return { a: a, b: b, url: card(m[1]), W: bw / w, H: bh / h, X: (part[0] - w * x0) * bw / w, Y: (part[1] - h * y0) * bh / h };
    });
    for (var i = 0; i < 9; i++) {
      var id = ids[i] || '', c = i % 3, r = Math.floor(i / 3), miss = /\?$/.test(id), st = null;
      id = id.replace(/\?$/, '');
      strips.forEach(function (s) { if (i >= s.a && i <= s.b) st = s; });
      out += '<div class="k-pk" style="--i:' + i + ';left:' + pct(PAD + c * STEP) + ';top:' + pct(PAD + r * STEPY) + '">' +
        (st ? '<i class="k-sc" style="background-image:url(' + esc(st.url) + ');background-size:calc(var(--p)*' + st.W.toFixed(4) + ') calc(var(--p)*' + st.H.toFixed(4) + ');background-position:calc(var(--p)*' + (-st.X - c * (1 + SEAM)).toFixed(4) + ') calc(var(--p)*' + (-st.Y - r * (R + SEAM)).toFixed(4) + ')"></i>'
          : tones ? '<i class="k-sc" style="background-color:' + tones[r] + ';' + bg + 'background-position:' + c * 50 + '% ' + r * 50 + '%"></i>' : '') +
        (id && !(back && tones && !BARE.test(d.scene)) ? img(id, back ? 1 : wide * P * .92, '', miss ? ' class="k-miss"' : '') + '<i></i>' : '') + '</div>';
    }
    // Pockets joined into one picture: each goes on to the middle of the gaps round it.
    var link = tones && LINKED[d.scene];
    if (link) (link[0].length ? link : [link]).forEach(function (one) {
      out += cells(one, one.filter(function (s) { return back || (!ids[s] && !strips.some(function (t) { return s >= t.a && s <= t.b; })); }), function (i, x, y) {
        return bg + 'background-position:' + pct(-x) + ' ' + pct(-y);
      });
    });
    return out;
  }

  class Binder extends HTMLElement {
    static cells(joined, shown, picture) { return cells(joined, shown, picture); }
    connectedCallback() {
      if (this.o) { this.listen(true); return; }
      var me = this, d = this.dataset, wide = this.box = width(this) / 1.18, pages = [].slice.call(this.querySelectorAll('k-page')), still = this.querySelector('.k-still');
      if (!d.cover) d.cover = 'sky';
      this.auto = this.hasAttribute('auto'); this.scrub = this.hasAttribute('scrub'); this.still = this.hasAttribute('still');
      this.count = pages.length || 1;
      if (!pages.length) pages = [document.createElement('k-page')];
      // Round and round needs four leaves: two on the left, the one you see, the one under it.
      this.loop = this.auto && pages.length > 1;
      var faces = pages.slice();
      while (this.loop && faces.length < 4) faces = faces.concat(pages);
      d.pages = pages.map(function (p) { return p.outerHTML; }).join(''); this.names = pages.map(function (p) { return p.dataset.name || ''; }); this.faces = faces;
      this.innerHTML = '<div class="k-o" aria-hidden="true"><i class="k-os"></i><i class="k-of"></i><i class="k-oh"></i><i class="k-sh k-2"></i><i class="k-sh"></i>' +
        faces.map(function () {
          return '<div class="k-l"><div class="k-fr"><div class="k-pg"><i class="k-hs"></i><i class="k-gl"></i><i class="k-sn"></i></div></div><div class="k-bk"><div class="k-pg"></div></div></div>';
        }).join('') +
        '<i class="k-ct"></i><i class="k-ct"></i><div class="k-l"><div class="k-fr">' + coverHTML(d, wide) + '</div><div class="k-bk"><i class="k-in"></i><i class="k-ib"></i><i class="k-if"></i><i class="k-il"></i><i class="k-is"></i></div></div></div>';
      var o = this.o = this.firstElementChild, leaves = [].slice.call(o.querySelectorAll('.k-l'));
      var part = function (l) { return { el: l, front: l.children[0], back: l.children[1], sheen: l.querySelector('.k-fr>.k-pg>.k-sn'), z: null, a: null }; };
      this.cover = part(leaves.pop()); this.leaves = leaves.map(part);
      this.shade = o.querySelector('.k-os'); this.sheets = [o.querySelectorAll('.k-sh')[1], o.querySelectorAll('.k-sh')[0]]; this.casts = o.querySelectorAll('.k-ct');
      // Where it is: 0 shut, 1 open on the first page, 2 on the second, and on.
      this.v = this.home = (this.auto && !this.hasAttribute('open')) || this.scrub || this.hasAttribute('shut') ? 0 : 1;
      if (calm.matches && this.auto) this.v = this.home = 1;
      if (!this.scrub && !this.still) { this.tabIndex = 0; this.setAttribute('role', 'slider'); this.setAttribute('aria-valuemin', 0); this.setAttribute('aria-valuemax', this.count); } else this.setAttribute('role', 'img');
      if (!this.hasAttribute('aria-label')) this.setAttribute('aria-label', (d.name ? d.name + ' ' : '') + 'binder');
      this.draw(); ready.then(function () { fit(me); });
      // The still stays over it until the first page's pictures are in, so nothing blinks.
      if (still) {
        this.appendChild(still);
        // Landed on shut (1-1, his note), the still is its cover and goes once the cover's own picture is in. It opens when the first page's pictures are, or soon after.
        var shut = this.auto && this.home < 1, load = function (i) { i.loading = 'eager'; return i.decode ? i.decode() : 0; }, gone = function () { o.style.visibility = ''; still.remove(); };
        var first = this.leaves[0].front, done = function () { if (!shut) gone(); else if (me.held) { me.held = false; if (me.seen) me.plan(); } }, urls = [].map.call(first.querySelectorAll('img'), load);
        // Not drawn until its cover's picture is in: the still can come a moment after the page, and the plain pink cover stood there (1-1).
        if (shut) { this.held = true; o.style.visibility = 'hidden'; urls.push(Promise.all([].map.call(this.cover.front.querySelectorAll('img'), load)).then(gone, gone)); setTimeout(function () { gone(); done(); }, 2500); }
        var bg = SCENES[pages[0].dataset.scene]; if (bg) { var b = new Image(); b.src = scene(pages[0].dataset.scene, wide * 0.9 * DPR); urls.push(b.decode()); }
        Promise.all(urls).then(done, done);
      }
      this.listen(true);
    }
    disconnectedCallback() { this.listen(false); }
    listen(on) {
      var me = this;
      if (!on) { cancelAnimationFrame(this.raf); clearTimeout(this.wait); if (eye) eye.unobserve(this); removeEventListener('scroll', this.onscroll); return; }
      watch(this, function (is, share) {
        me.seen = is;
        me.leaves.concat(me.cover).forEach(function (l) { l.el.style.willChange = is ? 'transform' : ''; });
        if (is && share >= 0.2) { me.plan(); setTimeout(function () { me.ahead(); }, 600); } else if (!is) clearTimeout(me.wait);
      });
      if (this.scrub && !this.bound) {
        var track = this.closest('[data-track]');
        if (track) {
          this.bound = true; var queued = false;
          this.onscroll = function () { if (queued || !me.seen) return; queued = true; requestAnimationFrame(function () { queued = false; var r = track.getBoundingClientRect(); me.progress = -r.top / Math.max(1, r.height - innerHeight); }); };
        }
      }
      if (this.onscroll) { addEventListener('scroll', this.onscroll, { passive: true }); requestAnimationFrame(function () { me.seen = true; me.onscroll(); }); }
      if (this.scrub || this.still || this.hands) return;
      this.hands = true;
      var from = null;
      this.addEventListener('pointerdown', function (e) { if (e.button || me.raf) return; from = { x: e.clientX, y: e.clientY, t: e.timeStamp, lx: e.clientX, v: 0, on: false, id: e.pointerId }; });
      this.addEventListener('pointermove', function (e) {
        if (!from || e.pointerId !== from.id) return;
        var dx = e.clientX - from.x;
        if (!from.on) { if (Math.abs(dx) < (e.pointerType === 'mouse' ? 4 : 10)) return; if (Math.abs(e.clientY - from.y) > Math.abs(dx)) { from = null; return; } from.on = true; from.x = e.clientX; dx = 0; me.took(); try { me.setPointerCapture(e.pointerId); } catch (x) {} }
        var dt = e.timeStamp - from.t; if (dt > 8) { from.v = from.v * 0.4 + (e.clientX - from.lx) / dt * 600; from.lx = e.clientX; from.t = e.timeStamp; }
        if (!calm.matches) me.set(clamp(me.home - dx / (me.wide() * 0.9), me.low(me.home - 1), me.high(me.home + 1)));
      });
      var up = function (e) {
        if (!from || e.pointerId !== from.id) return;
        var f = from; from = null;
        if (!f.on) { if (e.type === 'pointerup') { me.took(); var r = me.o.getBoundingClientRect(); me.go(me.v < 1 ? 1 : me.home + (e.clientX < r.left + r.width * 0.12 ? -1 : 1)); } return; }
        var gone = calm.matches ? (f.x - e.clientX) / 60 : me.v - me.home, by = Math.abs(f.v) > 420 ? (f.v < 0 && gone > 0 ? 1 : f.v > 0 && gone < 0 ? -1 : 0) : gone > 0.3 ? 1 : gone < -0.3 ? -1 : 0, to = clamp(me.home + by, me.low(me.home + by), me.high(me.home + by));
        me.go(to, Math.max(180, TURN * 0.6 * Math.abs(to - me.v)), EASE.out);
      };
      this.addEventListener('pointerup', up); this.addEventListener('pointercancel', up);
      this.addEventListener('keydown', function (e) { var by = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0; if (by) { e.preventDefault(); me.took(); me.go(me.home + by); } });
    }
    wide() { return this.offsetWidth / 1.18; }
    low(v) { return this.loop ? (this.v >= 1 ? v : 0) : Math.max(0, v); }
    high(v) { return this.loop ? v : Math.min(this.count, v); }
    // Somebody has it: it is theirs to turn.
    took() { this.auto = false; clearTimeout(this.wait); }
    plan() {
      var me = this; clearTimeout(this.wait);
      if (!this.auto || calm.matches || this.raf || this.held) return;
      var first = !this.turned; this.wait = setTimeout(function () { if (me.seen && me.auto) { me.turned = true; me.go(me.home + 1, me.home < 1 ? OPEN : TURN, me.home < 1 ? EASE.swing : EASE.slow); } }, this.home < 1 ? 460 : first ? +this.getAttribute('after') || LOOK : LOOK);
    }
    /** To a place: 0 shut, 1 the first page, 2 the second. */
    go(to, ms, ease) {
      var me = this, from = this.v; to = clamp(to, this.low(to), this.high(to)); this.home = to;
      cancelAnimationFrame(this.raf); this.raf = 0;
      if (to < 1 || from < 1) { ms = ms || (to < 1 ? SHUT : OPEN); ease = ease || EASE.swing; }
      var land = function () { me.raf = 0; me.set(to); me.ahead(); me.dispatchEvent(new CustomEvent('k-turn', { bubbles: true, detail: { page: to < 1 ? 0 : me.page() } })); if (me.seen) me.plan(); };
      if (calm.matches || from === to) { land(); return; }
      var t0 = 0; ms = ms || PAGE; ease = ease || EASE.page;
      this.raf = requestAnimationFrame(function step(t) { t0 = t0 || t; var k = (t - t0) / ms; if (k >= 1) { land(); return; } me.raf = requestAnimationFrame(step); me.set(from + (to - from) * ease(k)); });
    }
    next() { this.took(); this.go(this.home + 1); }
    prev() { this.took(); this.go(this.home - 1); }
    page() { var n = this.count; return ((Math.round(this.v) - 1) % n + n) % n + 1; }
    /** 0 shut, 1 the last page, for a scroll to drive. Each page lies still for a while before the next one lifts. */
    set progress(p) {
      var n = this.count, x = clamp(p, 0, 1) * n, i = Math.min(n - 1, Math.floor(x)), hold = +this.getAttribute('hold') || 0.3, f = clamp((x - i - (i ? hold : 0)) / (1 - (i ? hold : 0)), 0, 1);
      if (calm.matches) f = Math.round(f);
      this.home = i + f; this.set(i + EASE.swing(f));
    }
    get progress() { return this.v / this.count; }
    set(v) { if (v === this.v) return; this.v = v; this.draw(); }
    // A page is made when it is about to be seen: a front one page ahead, a back as its page starts to turn.
    fill(i, back) {
      var l = this.leaves[i], k = back ? 'b1' : 'f1'; if (!l || l[k]) return; l[k] = true;
      (back ? l.back : l.front).querySelector('.k-pg').insertAdjacentHTML('afterbegin', pockets(this.faces[i], this.box, back));
    }
    ahead() { var me = this, n = this.leaves.length, at = Math.round(this.home) - 1, i = function (k) { return me.loop ? ((at + k) % n + n) % n : at + k; }; this.fill(i(1)); this.fill(i(0), true); }
    leaf(l, angle, front, back, z) {
      if (l.z !== z) { l.z = z; l.el.style.zIndex = z; }
      if (l.a !== angle) { l.a = angle; l.el.style.transform = angle ? 'rotateY(' + -angle + 'deg)' : ''; }
      // The front until it is edge-on to the eye, then the back.
      var f = front && angle < EDGE ? 1 : 0, b = back ? clamp((angle - EDGE) / FADE, 0, 1) : 0;
      if (l.f !== f) { l.f = f; l.front.style.visibility = f ? '' : 'hidden'; }
      if (l.b !== b) { l.b = b; l.back.style.opacity = b; l.back.style.visibility = b ? '' : 'hidden'; }
    }
    cast(el, a) {
      if (el.a === a) return; el.a = a;
      var r = a * Math.PI / 180, on = a > 0.01 ? Math.min(1, a / 8, Math.max(0, (88 - a) / 14)) : 0;
      el.style.opacity = on; if (on) el.style.transform = 'scaleX(' + clamp(Math.cos(r) + 0.3 * Math.sin(r), 0, 1) + ')';
    }
    draw() {
      var v = this.v, sw = this.loop && v >= 1 ? 1 : clamp(v, 0, 1), at = this.loop ? (sw < 1 ? 0 : v - 1) : Math.max(0, v - 1), base = Math.floor(at + 1e-6), over = at - base < 1e-6 ? 0 : at - base, open = REST * sw, n = this.leaves.length, me = this;
      // Shut it stands in the middle: where the page sets it aside for its open cover already, it is there (--in, home/front.css).
      this.o.style.transform = sw < 1 ? 'translateX(calc(var(--w)*var(--in,-.09)*' + (1 - sw).toFixed(4) + '))' : '';
      this.shade.style.opacity = sw; this.shade.nextElementSibling.style.visibility = this.shade.style.visibility = sw ? '' : 'hidden';
      this.leaf(this.cover, open, true, true, 90);
      this.cast(this.casts[1], sw > 0 && sw < 1 ? open : 0); this.casts[1].style.zIndex = 85;
      this.cast(this.casts[0], over * open); this.casts[0].style.zIndex = 35;
      this.leaves.forEach(function (l, i) {
        var place = me.loop ? base - 2 + ((i - base + 2) % n + n) % n : i, k = place - base, o = k < 0 ? 1 : k > 0 ? 0 : over;
        var a = open * o;
        // Opened on its first page nothing has been turned yet: the left is the inside of the cover, as in the app (1-1). Once round, it is where it was turned to.
        var turned = place >= 0;
        if (k === 0 || (k === 1 && over > 0)) me.fill(i); if ((k === 0 && o > 0) || (k === -1 && turned)) me.fill(i, true);
        // Under a shut cover nothing shows; past the next page nothing shows; behind the last one turned nothing shows.
        me.leaf(l, a, sw > 0 && o < 1 && (k === 0 || (k === 1 && over > 0)), turned && o > 0 && (k === 0 || k === -1), k === 0 ? (o > 0 ? 130 : 40) : k > 0 ? 30 - k : 104 + k);
        var s = o > 0 && o < 1 ? a / EDGE : k === 0 && sw < 1 ? clamp((sw - 0.5) * 2, 0, 1) : 0;
        if (l.s !== s && l.sheen) { l.s = s; l.sheen.style.transform = 'translateX(' + (347.6 - 479.4 * s) + '%) skewX(-12deg)'; }
      });
      // The pile thins toward the back.
      var under = this.loop ? 2 : n - 1 - at;
      this.sheets.forEach(function (s, i) { s.style.opacity = clamp(under - i, 0, 1); });
      if (this.hasAttribute('aria-valuemin')) { var p = v < 0.5 && !this.loop ? 0 : this.page(); if (p !== this.said) { this.said = p; this.setAttribute('aria-valuenow', p); this.setAttribute('aria-valuetext', p ? (this.names[p - 1] || 'Page ' + p) : 'Shut'); } }
    }
  }

  // ---------------------------------------------------------------- the shelf (ShelfUnder)
  class Shelf extends HTMLElement {
    connectedCallback() {
      if (this.on) return; this.on = true;
      var me = this;
      this.spines = [].slice.call(this.querySelectorAll('k-spine')).map(function (s, i) {
        var d = s.dataset, b = document.createElement('button'), art = d.art;
        b.type = 'button'; b.dataset.cover = d.cover || 'sky'; b.setAttribute('aria-label', d.name || '');
        b.innerHTML = '<span class="k-sf' + (art ? ' k-worn' : '') + '" aria-hidden="true">' + (art ? '<img src="' + esc(SCENES[art] ? scene(art, 0) : new URL(art, document.baseURI).href) + '" alt="" decoding="async">' : '') + '<b>' + esc(d.name) + '</b></span>';
        // The picture lies under the light drawn on it.
        b.addEventListener('click', function () { me.pick(i); }); s.replaceWith(b); return b;
      });
      this.rail = this.getAttribute('for') && document.getElementById(this.getAttribute('for'));
      this.pick(+this.getAttribute('at') || 0, true);
      // A finger along the row runs through them.
      var id = null, x0 = 0;
      this.addEventListener('pointerdown', function (e) { id = e.pointerId; x0 = e.clientX; });
      this.addEventListener('pointermove', function (e) {
        if (e.pointerId !== id || (e.pointerType === 'mouse' && !e.buttons) || Math.abs(e.clientX - x0) < 8) return; x0 = -1e4;
        var near = 0, best = 1e9; me.spines.forEach(function (b, i) { var r = b.getBoundingClientRect(), d = Math.abs(e.clientX - (r.left + r.right) / 2); if (d < best) { best = d; near = i; } }); me.pick(near);
      });
      addEventListener('pointerup', function () { id = null; });
      if (this.rail) this.rail.addEventListener('scroll', function () {
        if (performance.now() < (me.hush || 0)) return; var c = me.rail.scrollLeft + me.rail.clientWidth / 2, near = 0, best = 1e9;
        [].forEach.call(me.rail.children, function (k, i) { var d = Math.abs(k.offsetLeft - me.rail.offsetLeft + k.offsetWidth / 2 - c); if (d < best) { best = d; near = i; } }); me.mark(near);
      }, { passive: true });
    }
    mark(i) { if (i === this.at) return; this.at = i; this.spines.forEach(function (b, n) { if (n === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); this.dispatchEvent(new CustomEvent('k-pick', { bubbles: true, detail: { index: i } })); }
    pick(i, first) {
      if (i === this.at) return; this.mark(i);
      var r = this.rail, c = r && r.children[i];
      if (c) { this.hush = performance.now() + 700; r.scrollTo({ left: c.offsetLeft - r.offsetLeft + c.offsetWidth / 2 - r.clientWidth / 2, behavior: first || calm.matches ? 'auto' : 'smooth' }); }
    }
  }

  // ---------------------------------------------------------------- shelves going round (BinderLoop)
  class Loop extends HTMLElement {
    connectedCallback() {
      if (this.rows) return;
      var me = this, all = [].slice.call(this.querySelectorAll('k-cover')), n = this.getAttribute('rows') === '1' ? 1 : 2, w = parseFloat(getComputedStyle(this).getPropertyValue('width')), cw = all.length ? width(all[0]) : 132, step = cw * 1.13;
      this.setAttribute('role', 'img'); if (!this.hasAttribute('aria-label')) this.setAttribute('aria-label', 'Shelves of binders');
      this.step = step; this.rows = [];
      for (var r = 0; r < n; r++) {
        var set = all.filter(function (_, i) { return n === 1 || (r ? i >= Math.ceil(all.length / 2) : i < Math.ceil(all.length / 2)); });
        var row = document.createElement('div'), track = document.createElement('div'); row.className = 'k-lr'; track.className = 'k-lt';
        set.forEach(function (c) { track.appendChild(c); });
        // Only as many again as fill the page: the row is one list, met by its own beginning.
        var more = Math.ceil(w / step) + 1; for (var i = 0; i < more; i++) { var again = set[i % set.length].cloneNode(true); again.setAttribute('aria-hidden', 'true'); track.appendChild(again); }
        row.appendChild(track); this.appendChild(row);
        this.rows.push({ el: track, n: set.length, off: r * 0.5 });
      }
      if (!calm.matches) this.rows.forEach(function (o) {
        // One animation a row, on the compositor. A drag moves its clock.
        var len = 'calc(var(--w)*' + (-1.13 * o.n) + ')';
        o.a = o.el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(' + len + ')' }], { duration: o.n * 1.13 / (+me.getAttribute('speed') || 0.106) * 1000, iterations: Infinity });
        o.a.pause(); o.d = o.a.effect.getTiming().duration; o.a.currentTime = o.d * o.off / o.n;
      });
      else this.rows.forEach(function (o) { o.el.style.transform = 'translateX(calc(var(--w)*' + -1.13 * o.off + '))'; });
      watch(this, function (is) { me.seen = is; me.run(); });
      if (calm.matches) return;
      var from = null, go = function (px) { me.rows.forEach(function (o) { var t = o.a.currentTime + px / (me.stepNow() * o.n) * o.d; o.a.currentTime = (t % o.d + o.d) % o.d; }); };
      this.addEventListener('pointerdown', function (e) { if (e.button) return; cancelAnimationFrame(me.raf); from = { x: e.clientX, y: e.clientY, t: e.timeStamp, v: 0, on: false }; });
      this.addEventListener('pointermove', function (e) {
        if (!from) return; var dx = e.clientX - from.x;
        if (!from.on) { if (Math.abs(dx) < 8) return; from.on = me.mine = true; me.run(); try { me.setPointerCapture(e.pointerId); } catch (x) {} }
        var dt = Math.max(1, e.timeStamp - from.t); from.v = from.v * 0.5 + dx / dt * 0.5; from.x = e.clientX; from.t = e.timeStamp; go(-dx);
      });
      var up = function () { if (!from) return; var v = from.on ? clamp(from.v, -2.6, 2.6) : 0, last = 0; from = null; (function glide(t) { if (last) { var dt = Math.min(40, t - last); go(-v * dt); v *= Math.pow(0.998, dt); } last = t; if (Math.abs(v) > 0.02) me.raf = requestAnimationFrame(glide); })(0); };
      this.addEventListener('pointerup', up); this.addEventListener('pointercancel', up);
    }
    stepNow() { return this.rows[0].el.children[1].offsetLeft - this.rows[0].el.children[0].offsetLeft; }
    // It drifts until a finger takes it.
    run() { var go = this.seen && !this.mine; this.rows.forEach(function (o) { if (o.a) { if (go) o.a.play(); else o.a.pause(); } }); }
  }

  // ---------------------------------------------------------------- a card in its pocket
  class Card extends HTMLElement {
    connectedCallback() {
      if (this.firstElementChild) return;
      var me = this, d = this.dataset; if (!d.cover) d.cover = 'stone';
      this.innerHTML = '<i class="k-pk"></i><div class="k-cc">' + img(d.card || '', width(this), d.name || '') + '</div><i class="k-card-top"></i>';
      if (this.hasAttribute('still')) return;
      this.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') me.out = true; }); this.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') me.out = false; });
      this.addEventListener('click', function (e) { if (e.pointerType !== 'mouse') me.out = !me.out; });
    }
    set out(on) { this.classList.toggle('k-out', !!on); }
    get out() { return this.classList.contains('k-out'); }
  }
  /** A card out of a pocket and onto a place of its own, as the app opens one (card-flight): `from` and `to` are pictures of the same card. Returns a promise. */
  function fly(from, to) {
    var a = from.getBoundingClientRect(), b = to.getBoundingClientRect(); from.style.visibility = 'hidden';
    if (calm.matches || !to.animate) { to.style.visibility = ''; return Promise.resolve(); }
    to.style.visibility = '';
    var ease = CSS.supports('transition-timing-function', 'linear(0,1)') ? getComputedStyle(document.documentElement).getPropertyValue('--spring').trim() : 'cubic-bezier(.3,1.35,.5,1)';
    return to.animate([{ transformOrigin: '0 0', transform: 'translate(' + (a.left - b.left) + 'px,' + (a.top - b.top) + 'px) scale(' + a.width / b.width + ')' }, { transformOrigin: '0 0', transform: 'none' }], { duration: 555, easing: ease }).finished;
  }

  // ---------------------------------------------------------------- the pack (packs/pouch.tsx)
  var SEAL = 'M2 4' + 'l2-2 2 2'.repeat(49) + 'V22H2Z', BODY = 'M2 22H198C197 26 196 29 196 35V297C196 303 197 306 198 310H2C3 306 4 303 4 297V35C4 29 3 26 2 22Z', INK = '#1d2422', packs = 0;
  var ribs = function (x) { for (var s = '', i = 0; i < 82; i++) s += 'M' + (x + i * 2.4).toFixed(2) + ' 2V22'; return s; };
  var crease = function (dx, h) { return [[16, 3, 16], [31, 2, 26], [50, 2.5, 18], [73, 0.8, 24], [98, 0, 15], [121, -0.6, 25], [146, -2, 18], [168, -2.4, 27], [184, -3, 15]].map(function (c) { return 'M' + (c[0] + dx - h) + ' 22L' + (c[0] + dx + c[1]) + ' ' + (22 + c[2]) + 'L' + (c[0] + dx + h) + ' 22Z'; }).join(''); };
  var T = 'M222 235.2C222 230.05 226.05 226 231.2 226L792.8 226C797.95 226 802 230.05 802 235.2L802 378.8C802 383.95 797.95 388 792.8 388L690.1 388C642.44 388 605 425.44 605 473.1L605 564L419 611L419 473.1C419 425.44 381.56 388 333.9 388L231.2 388C226.05 388 222 383.95 222 378.8ZM605 618L605 806.8C605 811.95 600.95 816 595.8 816L428.2 816C423.05 816 419 811.95 419 806.8L419 665Z';
  class Pack extends HTMLElement {
    connectedCallback() {
      if (this.firstElementChild) return;
      var d = this.dataset, u = 'kp' + ++packs, g = function (id, box, stops) { return '<linearGradient id="' + u + id + '" ' + box + '>' + stops.map(function (s) { return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '" stop-opacity="' + s[2] + '"/>'; }).join('') + '</linearGradient>'; }, W = '#fff', V = 'x1="0" y1="0" x2="0" y2="1"', f = function (id) { return 'fill="url(#' + u + id + ')"'; }, r = '<path d="M0 22H200V310H0Z" ';
      if (!d.cover) d.cover = 'lavender';
      var seal = '<path d="' + SEAL + '" fill="var(--spine)"/><path d="' + SEAL + '" ' + f('c') + '/><g clip-path="url(#' + u + 'z)" fill="none"><path d="' + ribs(2.45) + '" stroke="' + INK + '" stroke-opacity=".13" stroke-width=".9"/><path d="' + ribs(3.55) + '" stroke="#fff" stroke-opacity=".3" stroke-width=".6"/></g><g fill="none"><path d="M2 6.6H198M2 19.6H198" stroke="' + INK + '" stroke-opacity=".12" stroke-width=".7"/><path d="M2 7.4H198M2 20.4H198" stroke="#fff" stroke-opacity=".28" stroke-width=".5"/></g>';
      var folds = function (o) { return '<path d="' + crease(0, 1.5) + '" fill="' + INK + '" fill-opacity=".11"/><path d="' + crease(1.9, 1) + '" fill="#fff" fill-opacity="' + o + '"/>'; };
      this.innerHTML = '<svg viewBox="0 0 200 332" aria-hidden="true"><defs>' + g('l', 'gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="200" y2="332"', [[0, W, .24], [.5, W, 0], [1, INK, .1]]) + g('c', V, [[0, W, .22], [.6, W, 0], [1, INK, .12]]) +
        g('s', 'x1="0" y1="0" x2="1" y2="0"', [[0, INK, .2], [.045, INK, .07], [.15, INK, 0], [.8, INK, 0], [.94, INK, .12], [1, INK, .24]]) + g('g', V, [[0, INK, .16], [.07, INK, .02], [.12, W, .12], [.2, W, 0], [.84, INK, 0], [.95, INK, .06], [1, INK, .2]]) +
        '<radialGradient id="' + u + 'q"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".6" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><clipPath id="' + u + 'z"><path d="' + SEAL + '"/></clipPath><clipPath id="' + u + 'k"><path d="' + BODY + '"/></clipPath></defs>' +
        seal + '<g transform="translate(0 332) scale(1 -1)">' + seal + '</g><g clip-path="url(#' + u + 'k)">' + r + 'fill="var(--cover)"/><path d="M0 226C46 205 154 205 200 226V312H0Z" fill="var(--spine)" fill-opacity=".4"/>' +
        '<g class="k-disc"><circle cx="100" cy="134" r="112" fill-opacity=".28"/><circle cx="100" cy="134" r="94" fill-opacity=".45"/><circle cx="100" cy="134" r="76" fill-opacity=".75"/></g><path d="' + T + '" transform="translate(92.6 268) scale(.02542) translate(-222 -226)" class="k-maker" fill-opacity=".55"/>' +
        r + f('s') + '/>' + r + f('g') + '/><ellipse cx="38" cy="160" rx="22" ry="124" ' + f('q') + '/><ellipse cx="184" cy="170" rx="7" ry="104" opacity=".7" ' + f('q') + '/>' + folds(.38) + '<g transform="translate(200 332) scale(-1 -1)">' + folds(.26) + '</g><path d="M6 30H194" stroke="' + INK + '" stroke-opacity=".2" stroke-width=".9" stroke-dasharray="2.4 2.4"/><path d="M6 31H194" stroke="#fff" stroke-opacity=".45" stroke-width=".6" stroke-dasharray="2.4 2.4"/></g><path d="' + SEAL + ' M2 328' + 'l2 2 2-2'.repeat(49) + 'V310H2Z' + BODY + '" ' + f('l') + '/></svg>' +
        (d.logo ? '<img src="' + esc(new URL(d.logo, document.baseURI).href) + '" alt="' + esc(d.name) + '" decoding="async">' : d.name ? '<b>' + esc(d.name) + '</b>' : '');
      if (!this.hasAttribute('aria-label')) { this.setAttribute('role', 'img'); this.setAttribute('aria-label', (d.name ? d.name + ' ' : '') + 'pack'); }
    }
  }

  // ---------------------------------------------------------------- a segment, a toggle
  function segs(root) {
    root.querySelectorAll('.k-seg:not([data-on])').forEach(function (s) {
      s.dataset.on = ''; var bs = [].slice.call(s.querySelectorAll('button')); s.style.setProperty('--n', bs.length);
      var put = function (i, tell) { s.style.setProperty('--at', i); bs.forEach(function (b, n) { b.setAttribute('aria-checked', n === i); b.tabIndex = n === i ? 0 : -1; }); if (tell) s.dispatchEvent(new CustomEvent('k-pick', { bubbles: true, detail: { index: i } })); };
      put(Math.max(0, bs.findIndex(function (b) { return b.getAttribute('aria-checked') === 'true'; })));
      bs.forEach(function (b, i) { b.addEventListener('click', function () { put(i, true); }); });
      s.addEventListener('keydown', function (e) { var by = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!by) return; e.preventDefault(); var i = (bs.indexOf(document.activeElement) + by + bs.length) % bs.length; put(i, true); bs[i].focus(); });
    });
    root.querySelectorAll('.k-toggle:not([data-on])').forEach(function (t) { t.dataset.on = ''; if (!t.firstElementChild) t.appendChild(document.createElement('i')); t.addEventListener('click', function () { var on = t.getAttribute('aria-checked') !== 'true'; t.setAttribute('aria-checked', on); t.dispatchEvent(new CustomEvent('k-pick', { bubbles: true, detail: { on: on } })); }); });
  }

  function start() {
    [['k-cover', Cover], ['k-binder', Binder], ['k-shelf', Shelf], ['k-loop', Loop], ['k-card', Card], ['k-pack', Pack]].forEach(function (e) { if (!customElements.get(e[0])) customElements.define(e[0], e[1]); });
    segs(document);
  }
  window.Kit = { fly: fly, controls: segs };
  // Their children have to be there before they are made.
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
