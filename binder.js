/* Public binder pages (11-26): gettracka.com/b/?u=<handle>&b=<slug> (12-02). b/index.html is a
   real page, so a shared link answers 200 (GitHub Pages has no routes; the first address,
   /@<handle>/<slug>, only lived on 404.html, which answers 404, and 404.html now forwards it
   here). It fetches the binder from the public-binder Edge Function and draws it over the 404 page
   (board 6A: dark, like the creator pages). A miss (404, error, bad answer) is a plain dark
   "This binder isn't public" with the same Get Tracka bar, never a blank page.
   The open page uses the app's own numbers: spreadGeometry in components/binder/binder-art.tsx
   and binderMaterial / BINDER_COLORS in lib/binders.ts (copied below; keep them in step).
   Get Tracka is a plain App Store link (ct=binder, or c-<CODE> when a creator is attached), so
   track.js counts the tap, escape.js turns it into the hold sheet in TikTok (the creator's code
   sits in #code b, which gives the dark sheet with the code, like /go pages) and android.js
   into the Android waitlist. Every string from the server is user text: escaped.
   Pokémon binders (12-03): the server lays out their pages exactly as the app does (each
   Pokémon on a fresh page, null pockets where one's run ends, drawn empty here like any
   empty pocket) and names each page's Pokémon (page.name), shown beside the count.
   No sprites on the web.
   The cover (12-03, his ask): a link opens on the binder CLOSED, its cover drawn like the app's
   BinderCover (colour, spine, the set logo when the server sends one, the name). A tap, Enter or
   a swipe left swings it open to page 1 (one web_binder_opened); ‹ on page 1 swings it shut.
   While the binder loads, the cover's shape holds its place. */
(function () {
  if (!/^\/b\/(index\.html)?$/.test(location.pathname)) return;
  function param(k) {
    var m = new RegExp('[?&]' + k + '=([^&#]*)').exec(location.search);
    if (!m) return '';
    try { return decodeURIComponent(m[1].replace(/\+/g, ' ')).toLowerCase(); } catch (e) { return ''; }
  }
  // Checked here and again by the server. A bad or missing pair is the miss state, never a fetch.
  var handle = param('u'), slug = param('b');
  var valid = /^[a-z0-9_]{3,24}$/.test(handle) && /^[a-z0-9-]{1,60}$/.test(slug);
  var API = 'https://xnqpgtpgzpctuyretdwe.supabase.co/functions/v1/public-binder';
  var STORE = 'https://apps.apple.com/app/apple-store/id6778956833?pt=129011221&ct=';
  var ICON = '/go/icon.png?v=3';
  var android = /Android/i.test(navigator.userAgent) || /[?&]preview_android=1(&|$)/.test(location.search);

  // lib/binders.ts BINDER_COLORS: [cover, spine, tone]. pack-graphite is the pack binder's own cover.
  var COLORS = {
    strawberry: ['#f8afaf', '#f58989', 'light'], peach: ['#fdcc9b', '#fcb873', 'light'], butter: ['#fed986', '#fecc5e', 'light'],
    pistachio: ['#cfe5a7', '#bedc88', 'light'], mint: ['#95d4ca', '#78c8bb', 'light'], sky: ['#b6e3e8', '#97d7de', 'light'],
    lavender: ['#bab6dc', '#a09acf', 'light'], bubblegum: ['#f6a1c0', '#f27ca7', 'light'],
    wine: ['#8e3b45', '#722f37', 'deep'], terracotta: ['#9a5a34', '#7b482a', 'deep'], ochre: ['#8a6d22', '#6e571b', 'deep'],
    moss: ['#4f6b35', '#3f562a', 'deep'], 'deep-teal': ['#2f6f66', '#255952', 'deep'], ocean: ['#2c5f7a', '#234c62', 'deep'],
    indigo: ['#4c4380', '#3d3666', 'deep'], raspberry: ['#8a3561', '#6e2a4e', 'deep'],
    'pack-graphite': ['#2a2b2e', '#1c1d20', 'deep']
  };
  var LEGACY = { green: 'deep-teal', red: 'wine', blue: 'ocean', gold: 'ochre', purple: 'indigo', black: 'indigo' };
  var INK = '#0b0b0c';
  var has = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  function mix(a, b, t) {
    var out = '#';
    for (var i = 0; i < 3; i++) {
      var x = parseInt(a.slice(1 + i * 2, 3 + i * 2), 16), y = parseInt(b.slice(1 + i * 2, 3 + i * 2), 16);
      out += ('0' + Math.round(x + (y - x) * t).toString(16)).slice(-2);
    }
    return out;
  }
  // lib/binders.ts binderMaterial
  function material(key) {
    var k = typeof key === 'string' && has(LEGACY, key) ? LEGACY[key] : key;
    var c = typeof k === 'string' && has(COLORS, k) ? COLORS[k] : COLORS.mint, light = c[2] === 'light';
    return {
      cover: c[0], spine: c[1], light: light, edge: mix(c[1], INK, 0.35),
      page: mix(INK, c[0], 0.14), sleeve: mix(INK, c[0], 0.24), inside: mix(c[0], '#000000', 0.14),
      ink: light ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.24)', insideLine: light ? 'rgba(70,16,20,0.28)' : 'rgba(0,0,0,0.4)'
    };
  }
  // components/binder/binder-art.tsx spreadGeometry
  function geo(w) {
    var frame = w * 0.026, pageW = w - frame * 2, pad = w * 0.028, gap = w * 0.022;
    var pw = Math.floor(((pageW - pad * 2 - gap * 2) / 3) * 100) / 100;
    var ph = pw * 342 / 245;
    var pageH = ph * 3 + gap * 2 + pad * 2;
    return { w: w, h: Math.round(pageH + frame * 2), frame: frame, pageW: pageW, pageH: pageH, pad: pad, gap: gap, pw: pw, ph: ph, radius: w * 0.02 };
  }
  // The open spread: the open cover's sliver (sw), a gap, then the binder (w). Closed, the spread
  // slides left by `shut` so the closed binder sits centred.
  function box(w) {
    var k = w / 300, t = 8 * k, sw = 38 * k, gap = Math.max(1, k), g = geo(w);
    return { g: g, k: k, t: t, sw: sw, gap: gap, width: sw + gap + w, height: g.h + t * 2, shut: -(sw + gap) / 2 };
  }
  function width() {
    var room = Math.min(window.innerWidth || 390, 440) - 48;
    // the page, its cover sliver (38/300 of it) and a 1/300 gap: 1.13 page widths across
    var byWidth = room / 1.13;
    var byHeight = ((window.innerHeight || 800) - 372) / 1.337;
    return Math.round(Math.max(240, Math.min(340, byWidth, Math.max(byHeight, 270))));
  }
  function px(n) { return n.toFixed(2) + 'px'; }

  // ---------- the cover (12-03, his ask: a shared link opens on the closed binder) ----------
  // components/binder/binder-art.tsx BinderCover: the board's thickness (edge) right and below, the
  // spine, its catch of light, the set logo when there is one, the name pressed into the board, the
  // zip pull riding the top edge. All proportional to the width, like the app.
  function coverFront(mat, name, logo, w, h) {
    var t = Math.max(2, w * 0.012), spine = w * 0.075, l = w * 0.035, r = w * 0.075;
    var radii = 'border-radius:' + px(l) + ' ' + px(r) + ' ' + px(r) + ' ' + px(l);
    return '<span class="bp-cv-edge" style="' + radii + ';background:' + mat.edge + '"></span>' +
      '<span class="bp-cv-board" style="right:' + px(t) + ';bottom:' + px(t) + ';' + radii + ';background:' + mat.cover + '">' +
        '<span class="bp-cv-light"></span>' +
        '<span class="bp-cv-spine" style="width:' + px(spine) + ';background:' + mat.spine + '"></span>' +
        '<span class="bp-cv-catch" style="left:' + px(spine) + ';width:' + px(Math.max(1.5, w * 0.006)) + ';background:' + (mat.light ? 'rgba(255,255,255,.6)' : 'rgba(255,255,255,.16)') + '"></span>' +
        (logo ? '<img class="bp-cv-logo" src="' + esc(logo) + '" alt="" style="top:' + px(h * 0.14) + ';left:' + px(spine + w * 0.1) + ';width:' + px(w * 0.8 - spine - t) + ';height:' + px(h * 0.22) + '">' : '') +
        '<span class="bp-cv-name" style="left:' + px(spine + w * 0.08) + ';right:' + px(w * 0.08) + ';bottom:' + px(h * 0.065) + ';font-size:' + px(w * 0.1) +
          ';letter-spacing:' + px(-w * 0.002) + ';color:' + mat.ink + ';text-shadow:0 ' + px((mat.light ? 1 : -1) * w * 0.004) + ' 0 ' + (mat.light ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.28)') + '">' + esc(name) + '</span>' +
      '</span>' +
      '<span class="bp-cv-pull" style="left:' + px(spine + w * 0.05) + ';top:' + px(-w * 0.03) + ';width:' + px(w * 0.05) + ';height:' + px(w * 0.085) +
        ';border-radius:' + px(w * 0.018) + ';box-shadow:0 ' + px(w * 0.004) + ' ' + px(w * 0.008) + ' rgba(0,0,0,.3)"></span>';
  }
  // LeafFace 'inside': the inside of the front cover, its free edge on the left (this face is the
  // leaf's back, turned), the panel's frame widened for the tilt (leafWiden's cap).
  function coverBack(mat, g) {
    var w = g.w, fx = g.frame * 2.5, round = w * 0.075, hinge = w * 0.012;
    return '<span class="bp-cv-in" style="border-radius:' + px(round) + ' ' + px(hinge) + ' ' + px(hinge) + ' ' + px(round) + ';background:' + mat.cover + '">' +
      '<span style="left:' + px(fx) + ';top:' + px(g.frame) + ';width:' + px(w - fx * 2) + ';height:' + px(g.pageH) + ';border-radius:' + px(g.radius * 2.5) +
        ';background:' + mat.inside + ';box-shadow:inset 0 0 0 1px ' + mat.insideLine + '"></span>' +
      '<span class="bp-cv-inlight"></span></span>';
  }
  // The open cover is drawn flat, as the sliver left of the page. The 3D cover ends its swing where
  // its outline matches that sliver: the free edge at the sliver's left, 2t taller than the page
  // (nearer the eye). Past 90 degrees the perspective flattens out to reach it.
  function rest(w) {
    var b = box(w), s = 1 + 2 * b.t / b.g.h;
    var a = Math.acos(-(b.sw + b.gap) / (w * s));
    return { deg: a * 180 / Math.PI, far: w * Math.sin(a) * s / (s - 1), near: w * 5 };
  }
  function leafAt(p, deg) { return 'perspective(' + p.toFixed(0) + 'px) rotateY(' + (-deg).toFixed(2) + 'deg)'; }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function str(v, max) { return typeof v === 'string' && v.trim() ? v.trim().slice(0, max || 120) : null; }
  function url(v) { return typeof v === 'string' && /^https:\/\/[^\s"'<>]+$/.test(v) ? v : null; }
  function num(v) { return typeof v === 'number' && isFinite(v) ? v : null; }
  function count(n) { return Math.round(n).toLocaleString('en-US'); }
  function money(v, cents) {
    return '$' + v.toLocaleString('en-US', { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 });
  }
  function svg(d) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>'; }
  function track(event, props) { try { if (window.tvTrack) window.tvTrack(event, props); } catch (e) { /* fine */ } }

  function setMeta(name, value) {
    var m = document.querySelector('meta[name="' + name + '"]');
    if (m) m.setAttribute('content', value);
  }

  // ---------- the bar ----------
  function bar(code) {
    var ct = code ? 'c-' + code : 'binder';
    var left = code
      ? '<div class="bp-code" id="code"><small>CREATOR CODE</small><b style="font-size:' + Math.min(22, 150 / (code.length * 0.8)).toFixed(1) + 'px">' + esc(code) + '</b></div>'
      : '<div class="bp-app"><img src="' + ICON + '" width="42" height="42" alt=""><div><b>Tracka</b><span>' + (android ? 'iPhone only right now' : 'Free on iPhone') + '</span></div></div>';
    return '<div class="bp-bar">' + left +
      '<a class="bp-get" href="' + STORE + ct + '&amp;mt=8">' + (android ? 'Get notified' : 'Get Tracka') + '</a></div>';
  }
  var LOCK = '<a class="bp-lock" href="/" aria-label="Tracka home"><img src="' + ICON + '" width="30" height="30" alt=""><span translate="no">TRACKA</span></a>';

  function mount(html) {
    var old = document.querySelectorAll('header.nav, main.lost, #bp-root');
    for (var i = 0; i < old.length; i++) old[i].parentNode.removeChild(old[i]);
    var root = document.createElement('div');
    root.id = 'bp-root';
    root.innerHTML = html;
    document.body.insertBefore(root, document.body.firstChild);
    setMeta('color-scheme', 'dark');
    setMeta('theme-color', '#08080A');
    return root;
  }

  function miss() {
    document.title = 'Tracka';
    mount('<main class="bp-main">' + LOCK + '<div class="bp-miss"><h1>This binder isn’t public</h1></div></main>' + bar(null));
  }

  // ---------- the binder ----------
  function show(data) {
    var owner = data.owner, b = data.binder;
    var ownerName = str(owner.name, 60) || handle;
    var name = str(b.name, 80) || 'Binder';
    var kind = b.kind === 'master' ? 'master' : 'custom';
    var code = data.creator && typeof data.creator.code === 'string' && /^[A-Za-z0-9-]{1,30}$/.test(data.creator.code) ? data.creator.code.toUpperCase() : null;
    var mat = material(b.color);
    var pages = (Array.isArray(data.pages) ? data.pages : []).filter(function (p) { return p && Array.isArray(p.pockets); });
    if (!pages.length) pages = [{ pockets: [] }];

    var cards = num(b.cards) || 0, total = num(b.total), pageCount = num(b.pageCount), hearts = num(b.hearts), value = num(b.value);
    var stat = [kind === 'master' && total != null ? count(cards) + '/' + count(total) + ' cards' : count(cards) + (cards === 1 ? ' card' : ' cards')];
    if (pageCount != null) stat.push(count(pageCount) + (pageCount === 1 ? ' page' : ' pages'));
    if (hearts && hearts > 0) stat.push('♥ ' + count(hearts));
    if (value != null) stat.push(money(value, false));

    var avatar = url(owner.avatar);
    var letter = esc((Array.from ? Array.from(ownerName)[0] : ownerName.charAt(0)).toUpperCase());

    document.title = name + ' by ' + ownerName + ' · Tracka';
    var root = mount(
      '<main class="bp-main">' + LOCK +
        '<section class="bp-head">' +
          '<div class="bp-av" aria-hidden="true">' + (avatar ? '<img src="' + esc(avatar) + '" alt="">' : letter) + '</div>' +
          '<div class="bp-owner">' + esc(ownerName) + '</div>' +
          '<h1 class="bp-name">' + esc(name) + '</h1>' +
          '<div class="bp-stat">' + esc(stat.join(' · ')) + '</div>' +
        '</section>' +
        '<div class="bp-stage"><div class="bp-spread" id="bp-spread"></div></div>' +
        '<nav class="bp-flip bp-off" aria-label="Pages">' +
          '<button type="button" class="bp-prev" aria-label="Previous page">' + svg('M15 18l-6-6 6-6') + '</button>' +
          '<span class="bp-count" aria-live="polite"></span>' +
          '<button type="button" class="bp-next" aria-label="Next page">' + svg('M9 18l6-6-6-6') + '</button>' +
        '</nav>' +
      '</main>' + bar(code));

    var av = root.querySelector('.bp-av img');
    if (av) av.addEventListener('error', function () { av.parentNode.textContent = Array.from ? Array.from(ownerName)[0].toUpperCase() : ownerName.charAt(0).toUpperCase(); });

    // The name on one line, like the app's (and so nothing under it moves when the binder arrives):
    // a long one shrinks to 80%, then ends in an ellipsis.
    var title = root.querySelector('.bp-name');
    function fitTitle() {
      title.style.fontSize = '';
      if (title.scrollWidth > title.clientWidth + 0.5) title.style.fontSize = px(27 * Math.max(0.8, title.clientWidth / title.scrollWidth));
    }
    fitTitle();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitTitle);
    var stage = root.querySelector('.bp-stage'), spread = root.querySelector('#bp-spread');
    var flip = root.querySelector('.bp-flip'), countEl = root.querySelector('.bp-count');
    var prev = root.querySelector('.bp-prev'), next = root.querySelector('.bp-next');
    var logo = url(b.logo);
    // shut: the binder is closed on its cover (how every link opens, 12-03). busy: the cover is moving.
    var at = 0, w = 0, shut = true, busy = false, stale = false, opened = false;
    var motion = typeof Element.prototype.animate === 'function';
    function calm() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
    function el(sel) { return spread.querySelector(sel); }

    function pocketOf(p) {
      if (!p || typeof p !== 'object') return null;
      return {
        name: str(p.name, 80) || 'Card', image: url(p.image), set: str(p.set, 80), number: str(p.number, 20),
        missing: p.missing === true, value: num(p.value)
      };
    }

    function draw(dir) {
      var bx = box(w), g = bx.g, k = bx.k, t = bx.t, sw = bx.sw, gap = bx.gap;
      var hinge = w * 0.012, round = w * 0.075, r = g.pw * 0.055;
      var pockets = pages[at].pockets, html = '';
      for (var i = 0; i < 9; i++) {
        var p = pocketOf(pockets[i]);
        var col = i % 3, row = Math.floor(i / 3);
        var pos = 'left:' + (g.pad + col * (g.pw + g.gap)).toFixed(2) + 'px;top:' + (g.pad + row * (g.ph + g.gap)).toFixed(2) + 'px;width:' + g.pw + 'px;height:' + g.ph.toFixed(2) + 'px;border-radius:' + r.toFixed(2) + 'px;background:' + mat.sleeve;
        var lip = '<span class="bp-lip" style="height:' + (g.ph * 0.06).toFixed(2) + 'px"></span>';
        if (!p) { html += '<div class="bp-pk" style="' + pos + '">' + lip + '</div>'; continue; }
        html += '<button type="button" class="bp-pk' + (p.missing ? ' bp-gh' : '') + '" data-i="' + i + '" style="' + pos + '" aria-label="' + esc(p.name) + '">' +
          (p.image ? '<img src="' + esc(p.image) + '" alt="" loading="lazy" decoding="async">' : '') + lip + '</button>';
      }
      spread.style.width = px(bx.width);
      spread.style.height = px(bx.height);
      spread.innerHTML =
        // the open front cover lying left of the page (board 6A's sliver)
        '<div class="bp-sl" style="left:0;top:0;width:' + px(sw) + ';height:' + px(bx.height) + '">' +
          '<div style="left:0;top:0;width:' + sw.toFixed(1) + 'px;height:' + (g.h + t * 2).toFixed(1) + 'px;background:' + mat.cover + ';clip-path:polygon(0 0,100% ' + t.toFixed(1) + 'px,100% calc(100% - ' + t.toFixed(1) + 'px),0 100%);border-radius:' + (10 * k).toFixed(1) + 'px 0 0 ' + (10 * k).toFixed(1) + 'px"></div>' +
          '<div style="left:' + (7 * k).toFixed(1) + 'px;top:' + (9 * k).toFixed(1) + 'px;width:' + (26 * k).toFixed(1) + 'px;height:' + (g.h - 2).toFixed(1) + 'px;background:' + mat.inside + ';clip-path:polygon(0 0,100% ' + (6 * k).toFixed(1) + 'px,100% calc(100% - ' + (6 * k).toFixed(1) + 'px),0 100%);border-radius:' + (6 * k).toFixed(1) + 'px 0 0 ' + (6 * k).toFixed(1) + 'px"></div>' +
        '</div>' +
        '<div class="bp-binder" style="left:' + (sw + gap).toFixed(1) + 'px;top:' + t.toFixed(1) + 'px;width:' + w + 'px;height:' + g.h + 'px">' +
          '<div style="inset:0;background:' + mat.cover + ';border-radius:' + hinge.toFixed(1) + 'px ' + round.toFixed(1) + 'px ' + round.toFixed(1) + 'px ' + hinge.toFixed(1) + 'px;box-shadow:0 ' + (w * 0.05).toFixed(1) + 'px ' + (w * 0.065).toFixed(1) + 'px rgba(0,0,0,.32)"></div>' +
          '<div style="left:0;top:0;bottom:0;width:' + Math.max(1.5, w * 0.006).toFixed(1) + 'px;background:rgba(0,0,0,.22)"></div>' +
          '<div class="bp-page' + (dir ? ' bp-turn-' + dir : '') + '" style="left:' + g.frame.toFixed(2) + 'px;top:' + g.frame.toFixed(2) + 'px;width:' + g.pageW.toFixed(2) + 'px;height:' + g.pageH.toFixed(2) + 'px;border-radius:' + g.radius.toFixed(2) + 'px;background:' + mat.page + '">' +
            html + '<span class="bp-shade" style="width:' + (w * 0.05).toFixed(1) + 'px"></span></div>' +
          // the shadow the cover casts on the page as it lifts off it
          '<div class="bp-cast" style="left:0;top:0;width:' + w + 'px;height:' + g.h + 'px;border-radius:' + hinge.toFixed(1) + 'px ' + round.toFixed(1) + 'px ' + round.toFixed(1) + 'px ' + hinge.toFixed(1) + 'px"></div>' +
          // the front cover: a real button, closed over the page, hinged on the spine
          '<button type="button" class="bp-leaf" aria-label="Open binder" style="width:' + w + 'px;height:' + g.h + 'px">' +
            '<span class="bp-leaf-f">' + coverFront(mat, name, logo, w, g.h) + '</span>' +
            '<span class="bp-leaf-b">' + coverBack(mat, g) + '</span>' +
          '</button>' +
        '</div>';
      var imgs = spread.querySelectorAll('.bp-pk img');
      for (var j = 0; j < imgs.length; j++) imgs[j].addEventListener('error', function () { this.parentNode.removeChild(this); });
      var lg = el('.bp-cv-logo');
      if (lg) {
        var shown = function () { lg.classList.add('on'); };
        if (lg.complete && lg.naturalWidth) shown();
        else { lg.addEventListener('load', shown); lg.addEventListener('error', function () { if (lg.parentNode) lg.parentNode.removeChild(lg); }); }
      }
      var pageName = str(pages[at].name, 40);
      countEl.textContent = (at + 1) + ' / ' + pages.length + (pageName ? ' · ' + pageName : '');
      next.disabled = at === pages.length - 1;
      pose();
      // the next page's art, ahead of the turn
      var ahead = pages[at + 1];
      if (ahead) for (var n = 0; n < 9; n++) { var q = pocketOf(ahead.pockets[n]); if (q && q.image) new Image().src = q.image; }
    }

    // Everything at rest for `shut`: closed, the cover lies on the page and the spread slides so the
    // binder sits centred; open, the cover is the drawn sliver. ‹ on page 1 closes the binder.
    function pose() {
      var leaf = el('.bp-leaf'), page = el('.bp-page');
      spread.style.transform = shut ? 'translateX(' + px(box(w).shut) + ')' : '';
      leaf.style.display = shut ? '' : 'none';
      leaf.style.transform = '';
      leaf.style.opacity = '';
      el('.bp-sl').style.opacity = shut ? '0' : '';
      if (shut) { page.setAttribute('inert', ''); page.setAttribute('aria-hidden', 'true'); }
      else { page.removeAttribute('inert'); page.removeAttribute('aria-hidden'); }
      flip.classList.toggle('bp-off', shut);
      prev.disabled = shut;
      prev.setAttribute('aria-label', at === 0 ? 'Close binder' : 'Previous page');
      if (shut) fit();
    }
    // One line on the cover, like the app: a long name shrinks to 80%, then ends in an ellipsis.
    function fit() {
      var n = el('.bp-cv-name');
      if (!n) return;
      var size = w * 0.1;
      n.style.fontSize = px(size);
      if (n.scrollWidth > n.clientWidth + 0.5) n.style.fontSize = px(size * Math.max(0.8, n.clientWidth / n.scrollWidth));
    }
    function settled() {
      busy = false;
      if (stale) { stale = false; draw(null); }
    }
    // Reduce Motion: a cross-fade, no swing.
    function fade(swap, done) {
      var out = stage.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, easing: 'ease-in', fill: 'forwards' });
      out.onfinish = function () {
        swap();
        var back = stage.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
        out.cancel();
        back.onfinish = done;
      };
    }

    // The cover swings open on its spine (TIMING.binderOpen's ease, app/binder/[id]) and the binder
    // slides over to make room for it on the left; past edge-on it lands as the sliver.
    var OPEN_MS = 600, CLOSE_MS = 520, EASE = 'cubic-bezier(.65,0,.35,1)';
    function openBook() {
      if (!shut || busy) return;
      stopNudge();
      var leaf = el('.bp-leaf'), focused = document.activeElement === leaf;
      if (!opened) { opened = true; track('web_binder_opened', { handle: handle, slug: slug, kind: kind, pages: pages.length }); }
      shut = false;
      // a keyboard opening moves focus on as the cover starts to move, so no ring rides the swing
      var onward = function () { if (focused) (next.disabled ? prev : next).focus(); };
      var done = function () { settled(); onward(); };
      if (!motion) { pose(); done(); return; }
      busy = true;
      if (calm()) { fade(pose, done); return; }
      var r = rest(w), sl = el('.bp-sl'), opt = { duration: OPEN_MS, easing: EASE };
      pose(); // the open layout; the cover rides over it until it lands
      onward();
      focused = false;
      leaf.style.display = '';
      leaf.style.transform = leafAt(r.far, r.deg);
      sl.style.opacity = '0';
      spread.animate([{ transform: 'translateX(' + px(box(w).shut) + ')' }, { transform: 'translateX(0px)' }], opt);
      el('.bp-cast').animate([{ opacity: 0.5 }, { opacity: 0 }], opt);
      var faces = flipFaces(leaf, 90 / r.deg, true, opt);
      leaf.animate([
        { transform: leafAt(r.near, 0), offset: 0 },
        { transform: leafAt(r.near, 90), offset: 90 / r.deg },
        { transform: leafAt(r.far, r.deg), offset: 1 }
      ], opt).onfinish = function () {
        // the drawn sliver takes over from the 3D cover: the same outline
        sl.style.opacity = '';
        sl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140, easing: 'ease-out' });
        var gone = leaf.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: 'ease-out', fill: 'forwards' });
        gone.onfinish = function () {
          leaf.style.display = 'none'; leaf.style.transform = '';
          gone.cancel(); faces[0].cancel(); faces[1].cancel();
          done();
        };
      };
    }
    function closeBook() {
      if (shut || busy) return;
      var focused = document.activeElement === prev;
      shut = true;
      var done = function () { settled(); if (focused) el('.bp-leaf').focus(); };
      if (!motion) { pose(); done(); return; }
      busy = true;
      if (calm()) { fade(pose, done); return; }
      var r = rest(w), opt = { duration: CLOSE_MS, easing: EASE };
      pose(); // the closed layout; the cover swings back over the page
      spread.animate([{ transform: 'translateX(0px)' }, { transform: 'translateX(' + px(box(w).shut) + ')' }], opt);
      el('.bp-cast').animate([{ opacity: 0 }, { opacity: 0.5 }], opt);
      flipFaces(el('.bp-leaf'), 1 - 90 / r.deg, false, opt);
      el('.bp-leaf').animate([
        { transform: leafAt(r.far, r.deg), offset: 0 },
        { transform: leafAt(r.near, 90), offset: 1 - 90 / r.deg },
        { transform: leafAt(r.near, 0), offset: 1 }
      ], opt).onfinish = done;
    }

    // Front or back, switched where the cover is edge-on. Not left to backface-visibility: WebKit
    // (Safari, and the in-app browsers on iPhone) drew the inside of the cover from the first frame.
    function flipFaces(leaf, at, opening, opt) {
      var on = [{ opacity: 1, offset: 0 }, { opacity: 1, offset: at }, { opacity: 0, offset: at }, { opacity: 0, offset: 1 }];
      var off = on.map(function (f) { return { opacity: 1 - f.opacity, offset: f.offset }; });
      var o = { duration: opt.duration, easing: opt.easing, fill: 'forwards' };
      var f = leaf.querySelector('.bp-leaf-f').animate(opening ? on : off, o);
      var b = leaf.querySelector('.bp-leaf-b').animate(opening ? off : on, o);
      if (!opening) { f.onfinish = function () { f.cancel(); }; b.onfinish = function () { b.cancel(); }; }
      return [f, b];
    }

    // The closed cover's one hint that it opens: its free edge lifts once and settles. No words.
    var nudgeTimer = 0, nudge = null;
    function stopNudge() {
      clearTimeout(nudgeTimer);
      if (nudge) { nudge.cancel(); nudge = null; }
    }

    function turn(step) {
      if (busy) return;
      if (shut) { if (step > 0) openBook(); return; }
      var to = at + step;
      if (to < 0) { closeBook(); return; }
      if (to >= pages.length) return;
      at = to;
      draw(step > 0 ? 'r' : 'l');
    }
    prev.addEventListener('click', function () { turn(-1); });
    next.addEventListener('click', function () { turn(1); });

    // swipe the page left or right (left on the cover opens it); a swipe never also opens a card
    var sx = 0, sy = 0, swiped = 0;
    spread.addEventListener('touchstart', function (e) { var p = e.touches[0]; sx = p.clientX; sy = p.clientY; stopNudge(); }, { passive: true });
    spread.addEventListener('touchend', function (e) {
      var p = e.changedTouches[0], dx = p.clientX - sx, dy = p.clientY - sy;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) { swiped = Date.now(); turn(dx < 0 ? 1 : -1); }
    }, { passive: true });

    // ---------- a card, big ----------
    var lb = null, back = null;
    function open(p, from) {
      back = from;
      if (!lb) {
        lb = document.createElement('div');
        lb.className = 'bp-lb';
        lb.setAttribute('role', 'dialog');
        lb.setAttribute('aria-modal', 'true');
        lb.addEventListener('click', close);
        document.body.appendChild(lb);
      }
      var big = p.image && /\/small$/.test(p.image) ? p.image.replace(/\/small$/, '/large') : p.image;
      var line = [p.set, p.number ? '#' + p.number : null].filter(Boolean).join(' · ');
      lb.setAttribute('aria-label', p.name);
      lb.innerHTML =
        '<button type="button" class="bp-lb-x" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
        '<figure' + (p.missing ? ' class="bp-gh"' : '') + '>' + (big ? '<img src="' + esc(big) + '" alt="">' : '') +
          '<figcaption><b>' + esc(p.name) + '</b>' + (line ? '<span>' + esc(line) + '</span>' : '') +
          (p.value != null ? '<span>' + esc(money(p.value, true)) + '</span>' : '') + '</figcaption></figure>';
      var img = lb.querySelector('img');
      if (img) img.addEventListener('error', function () {
        if (img.getAttribute('src') !== p.image && p.image) img.setAttribute('src', p.image);
        else img.parentNode.removeChild(img);
      });
      lb.hidden = false;
      requestAnimationFrame(function () { requestAnimationFrame(function () { lb.classList.add('on'); }); });
      lb.querySelector('.bp-lb-x').focus();
    }
    function close() {
      if (!lb || lb.hidden) return;
      lb.classList.remove('on');
      lb.hidden = true;
      if (back && back.focus) back.focus();
    }
    spread.addEventListener('click', function (e) {
      if (Date.now() - swiped < 400) return;
      if (e.target.closest && e.target.closest('.bp-leaf')) { openBook(); return; }
      var btn = e.target.closest && e.target.closest('button.bp-pk');
      if (!btn) return;
      var p = pocketOf(pages[at].pockets[+btn.getAttribute('data-i')]);
      if (p) open(p, btn);
    });
    document.addEventListener('keydown', function (e) {
      if (lb && !lb.hidden) { if (e.key === 'Escape') close(); return; }
      if (e.altKey || e.metaKey || e.ctrlKey) return;
      stopNudge();
      if (e.key === 'ArrowRight') turn(1);
      else if (e.key === 'ArrowLeft') turn(-1);
    });

    w = width();
    draw(null);
    window.addEventListener('resize', function () {
      fitTitle();
      var n = width();
      if (Math.abs(n - w) <= 2) return;
      w = n;
      stopNudge();
      if (busy) stale = true; else draw(null);
    });
    if (motion && !calm()) nudgeTimer = setTimeout(function () {
      if (!shut || busy) return;
      var r = rest(w);
      nudge = el('.bp-leaf').animate([
        { transform: leafAt(r.near, 0), easing: 'cubic-bezier(.3,0,.2,1)' },
        { transform: leafAt(r.near, 30), offset: 0.4, easing: 'cubic-bezier(.5,0,.3,1)' },
        { transform: leafAt(r.near, 0) }
      ], { duration: 1000 });
      nudge.onfinish = function () { nudge = null; };
    }, 1400);

    track('web_binder_view', { handle: handle, slug: slug, kind: kind, creator: code });
  }

  // While the binder loads: its closed cover's shape, where the cover will be, quiet. No spinner,
  // no words, and nothing moves when the binder arrives.
  function wait() {
    var bx = box(width()), w = bx.g.w, l = px(w * 0.035), r = px(w * 0.075);
    mount('<main class="bp-main bp-sk" aria-busy="true">' + LOCK +
      '<section class="bp-head" aria-hidden="true">' +
        '<div class="bp-av"></div>' +
        '<div class="bp-sk-owner"><i class="bp-ph" style="width:96px"></i></div>' +
        '<div class="bp-sk-name"><i class="bp-ph" style="width:168px"></i></div>' +
        '<div class="bp-sk-stat"><i class="bp-ph" style="width:148px"></i></div>' +
      '</section>' +
      '<div class="bp-stage"><div class="bp-spread" style="width:' + px(bx.width) + ';height:' + px(bx.height) + ';transform:translateX(' + px(bx.shut) + ')">' +
        '<div class="bp-ghost" style="left:' + (bx.sw + bx.gap).toFixed(1) + 'px;top:' + bx.t.toFixed(1) + 'px;width:' + w + 'px;height:' + bx.g.h + 'px;border-radius:' + l + ' ' + r + ' ' + r + ' ' + l + '"></div>' +
      '</div></div></main>');
  }

  function load() {
    if (!valid) { miss(); return; }
    wait();
    var ctl = window.AbortController ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, 12000) : 0;
    fetch(API + '?handle=' + encodeURIComponent(handle) + '&slug=' + encodeURIComponent(slug), ctl ? { signal: ctl.signal } : {})
      .then(function (r) { if (!r.ok) throw new Error('status ' + r.status); return r.json(); })
      .then(function (d) {
        clearTimeout(timer);
        if (!d || typeof d !== 'object' || !d.owner || !d.binder || typeof d.owner !== 'object' || typeof d.binder !== 'object') throw new Error('shape');
        show(d);
      })
      .catch(function () { clearTimeout(timer); miss(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', load);
  else load();
})();
