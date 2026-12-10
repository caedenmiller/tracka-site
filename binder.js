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
   While the binder loads, the cover's shape holds its place.
   Page turns (12-03, his ask: "look just like it does on the app"): app/binder/[id].tsx BinderFrame
   and binder-art.tsx Leaf. A page is a leaf (the board and its page) hinged on the spine: it rises
   toward you, goes edge-on, and lands on the left showing its back (the same sleeves, the frame
   widened like leafWiden). The page it uncovers sits in its shadow (0.35 x sin, deepest mid-turn).
   The left side (12-09, his phone test: "the pages are really squished on the left"): a page lying
   on the left, and the open cover on page 1, rest as the app's do, REST degrees over under the
   app's PERSPECTIVE, the eye over the page's middle: a wide wedge at its natural shape, running
   off the screen's left edge. The binder sits right (the app's HINGE_MIN and RIGHT_MARGIN) to
   give it room, and #bp-root clips it (binder.css), so it never scrolls the page sideways. It
   used to be a thin strip (board 6A's sliver) that held the whole page, all three columns.
   An arrow, a key or a quick swipe turns a page in 520 ms on the app's ease; a finger dragging the page moves it with the finger (a
   width x 1.15 of travel is a whole turn) and on release a fling (500 px/s) decides, else past
   45%, finishing on an ease-out in what's left of 520 (at least 140). Taps made mid-turn queue,
   like the app's aim (lib/binder-page-queue): the turn in flight lands, then the next goes,
   240 ms while 2+ are left and 340 for the last; ‹ queued past page 1 closes the binder. A swipe
   made while a page turns or lands queues the same way. The count shows where the taps are
   heading. Every leaf is built and its pictures decoded before it shows, so no pocket fills in
   mid-turn. Reduce Motion: a fade straight to where you're going.
   The pager (12-08, his phone test): one row as wide as the binder, bare ‹ and › at its edges and
   `1 / 2 · Happiny` between them, the name in the second ink, cut with an ellipsis if it's long.
   The header's page count is the pages shown, as the pager's is. */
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
  // components/binder/binder-art.tsx REST_DEG and PERSPECTIVE: a page lying on the left, and the
  // open cover, turned this far on the hinge (tilted up toward you, not flat), seen from this far.
  // app/binder/[id].tsx HINGE_MIN and RIGHT_MARGIN: at least this share of the screen's width
  // shows of what lies on the left, and the open page ends this far from the right edge.
  var REST = 122, PERSPECTIVE = 1400, HINGE_MIN = 0.16, RIGHT = 6;
  // lib/binders.ts leafWiden at rest: how much wider the frame of what lies on the left is drawn.
  var WIDEN = 1 / Math.max(Math.abs(Math.cos(REST * Math.PI / 180)), 0.4);
  // The binder (w) in a box `t` taller above and below: the free edge of what lies on the left is
  // nearer the eye, so it stands a little taller than the page. Nothing else is in the box: the
  // wedge on the left reaches out of it, to the screen's edge.
  function box(w) {
    var t = 8 * w / 300, g = geo(w);
    return { g: g, t: t, width: w, height: g.h + t * 2 };
  }
  // The stage's width: the column (440 at most), the screen on a phone.
  function stageW() { return Math.min(document.documentElement.clientWidth || window.innerWidth || 390, 440); }
  // The binder sits centred while closed; open, it slides this far right, to RIGHT from the right
  // edge, the hinge HINGE_MIN or more in (more when the binder is held smaller by the height).
  function openX(w) { return stageW() / 2 - RIGHT - w / 2; }
  function width() {
    var s = stageW();
    var byWidth = s - Math.round(s * HINGE_MIN) - RIGHT;
    var byHeight = ((window.innerHeight || 800) - 372) / 1.337;
    return Math.round(Math.max(240, Math.min(byWidth, Math.max(byHeight, 270))));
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
  // leaf's back, turned), the panel's frame widened for the tilt (leafWiden at rest).
  function coverBack(mat, g) {
    var w = g.w, fx = g.frame * WIDEN, round = w * 0.075, hinge = w * 0.012;
    return '<span class="bp-cv-in" style="border-radius:' + px(round) + ' ' + px(hinge) + ' ' + px(hinge) + ' ' + px(round) + ';background:' + mat.cover + '">' +
      '<span style="left:' + px(fx) + ';top:' + px(g.frame) + ';width:' + px(w - fx * 2) + ';height:' + px(g.pageH) + ';border-radius:' + px(g.radius * WIDEN) +
        ';background:' + mat.inside + ';box-shadow:inset 0 0 0 1px ' + mat.insideLine + '"></span>' +
      '<span class="bp-cv-inlight"></span></span>';
  }
  // binder-art.tsx Leaf: a leaf of width w turned `deg` on its left edge (0 flat on the right, 180
  // flat on the left), seen from PERSPECTIVE away with the eye over the leaf's middle. The CSS
  // origin is the leaf's centre (binder.css), so it moves to the hinge to turn and back, as the
  // app's does.
  function leafAt(w, deg) {
    return 'perspective(' + PERSPECTIVE + 'px) translateX(' + px(-w / 2) + ') rotateY(' + (-deg).toFixed(2) + 'deg) translateX(' + px(w / 2) + ')';
  }
  // binder-art.tsx edgeOnDeg: where the leaf goes edge-on to that eye, and its back takes over.
  function edgeOn(w) { return Math.atan(PERSPECTIVE / (w / 2)) * 180 / Math.PI; }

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

    var cards = num(b.cards) || 0, total = num(b.total), hearts = num(b.hearts), value = num(b.value);
    var stat = [kind === 'master' && total != null ? count(cards) + '/' + count(total) + ' cards' : count(cards) + (cards === 1 ? ' card' : ' cards')];
    // The pages shown, as the pager counts them (12-08). The server's binder.pageCount is the whole
    // binder's, empty pages and all, but it sends only the pages holding a card of theirs, so a
    // Pokémon binder said "7 pages" over a pager of 1 / 2.
    stat.push(count(pages.length) + (pages.length === 1 ? ' page' : ' pages'));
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
          '<span class="bp-count" aria-hidden="true"></span><span class="bp-sr" aria-live="polite"></span>' +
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
    var flip = root.querySelector('.bp-flip'), countEl = root.querySelector('.bp-count'), srEl = root.querySelector('.bp-sr');
    var prev = root.querySelector('.bp-prev'), next = root.querySelector('.bp-next');
    var logo = url(b.logo);
    // shut: the binder is closed on its cover (how every link opens, 12-03). busy: the cover is moving.
    var at = 0, w = 0, shut = true, busy = false, stale = false, opened = false;
    var motion = typeof Element.prototype.animate === 'function';
    function calm() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
    function el(sel) { return spread.querySelector(sel); }
    // The page turn's state. now: the turn in flight (a leaf moving, or Reduce Motion's fade). aim:
    // where taps are taking the binder (-1: shut), null when nowhere past the turn in flight.
    // leftEl: the page lying on the left, its back up (none on page 1: the open cover lies there).
    var now = null, aim = null, leftEl = null;
    var TURN_MS = 520, TURN_FAST = 240, TURN_RUN = 340, OUT = 'cubic-bezier(.33,1,.68,1)';
    var last = pages.length - 1;

    function pocketOf(p) {
      if (!p || typeof p !== 'object') return null;
      return {
        name: str(p.name, 80) || 'Card', image: url(p.image), set: str(p.set, 80), number: str(p.number, 20),
        missing: p.missing === true, value: num(p.value)
      };
    }

    // Page i's nine sleeves. live: the page you're on (a card is a button); otherwise a drawing of it
    // on a turning leaf, nothing to tap or read.
    function pocketsHTML(i, live) {
      var g = geo(w), r = g.pw * 0.055, pockets = pages[i].pockets, html = '';
      for (var n = 0; n < 9; n++) {
        var p = pocketOf(pockets[n]);
        var col = n % 3, row = Math.floor(n / 3);
        var pos = 'left:' + (g.pad + col * (g.pw + g.gap)).toFixed(2) + 'px;top:' + (g.pad + row * (g.ph + g.gap)).toFixed(2) + 'px;width:' + g.pw + 'px;height:' + g.ph.toFixed(2) + 'px;border-radius:' + r.toFixed(2) + 'px;background:' + mat.sleeve;
        var lip = '<span class="bp-lip" style="height:' + (g.ph * 0.06).toFixed(2) + 'px"></span>';
        var art = p && p.image ? '<img src="' + esc(p.image) + '" alt="" decoding="async">' : '';
        if (!live) { html += '<span class="bp-pc' + (p && p.missing ? ' bp-gh' : '') + '" style="' + pos + '">' + art + lip + '</span>'; continue; }
        if (!p) { html += '<div class="bp-pk" style="' + pos + '">' + lip + '</div>'; continue; }
        html += '<button type="button" class="bp-pk' + (p.missing ? ' bp-gh' : '') + '" data-i="' + n + '" style="' + pos + '" aria-label="' + esc(p.name) + '">' + art + lip + '</button>';
      }
      return html;
    }
    function nodeOf(html) {
      var d = document.createElement('div');
      d.innerHTML = html;
      var node = d.firstChild, imgs = node.querySelectorAll('img');
      for (var j = 0; j < imgs.length; j++) imgs[j].addEventListener('error', function () { if (this.parentNode) this.parentNode.removeChild(this); });
      return node;
    }
    function pageStyle(g) {
      return 'left:' + g.frame.toFixed(2) + 'px;top:' + g.frame.toFixed(2) + 'px;width:' + g.pageW.toFixed(2) + 'px;height:' + g.pageH.toFixed(2) + 'px;border-radius:' + g.radius.toFixed(2) + 'px;background:' + mat.page;
    }
    // The page you're on, lying on the right.
    function livePage(i) {
      var g = geo(w);
      return nodeOf('<div class="bp-page" style="' + pageStyle(g) + '">' + pocketsHTML(i, true) + '<span class="bp-shade" style="width:' + (w * 0.05).toFixed(1) + 'px"></span></div>');
    }
    // Page i as a leaf (binder-art.tsx Leaf, PageLeaf): the whole right half (board, page, sleeves)
    // hinged on the spine. Front: the page lying on the right, as it draws there. Back: the page
    // lying on the left (LeafFace 'pages': free edge left, the frame widened as leafWiden has it at
    // rest, where the back is seen most, the sleeves narrowed by only what the frame took, a few
    // points, the leaf's light). t: 0 flat on the right .. 1 lying on the left.
    function leafOf(i, t) {
      var g = geo(w), hinge = w * 0.012, round = w * 0.075, fx = g.frame * WIDEN;
      var squeeze = Math.max(0.5, (g.pageW - g.frame * 2 * (WIDEN - 1)) / g.pageW);
      var leaf = nodeOf('<div class="bp-pl" aria-hidden="true" style="width:' + w + 'px;height:' + g.h + 'px">' +
        '<span class="bp-pl-f">' +
          '<span style="inset:0;background:' + mat.cover + ';border-radius:' + px(hinge) + ' ' + px(round) + ' ' + px(round) + ' ' + px(hinge) + '"></span>' +
          '<span style="left:0;top:0;bottom:0;width:' + Math.max(1.5, w * 0.006).toFixed(1) + 'px;background:rgba(0,0,0,.22)"></span>' +
          '<span class="bp-pgc" style="' + pageStyle(g) + '">' + pocketsHTML(i, false) + '<span class="bp-shade" style="width:' + (w * 0.05).toFixed(1) + 'px"></span></span>' +
        '</span>' +
        '<span class="bp-pl-b"><span class="bp-cv-in" style="border-radius:' + px(round) + ' ' + px(hinge) + ' ' + px(hinge) + ' ' + px(round) + ';background:' + mat.cover + '">' +
          '<span style="left:' + px(fx) + ';top:' + px(g.frame) + ';width:' + px(w - fx * 2) + ';height:' + px(g.pageH) + ';border-radius:' + px(g.radius * WIDEN) + ';background:' + mat.page + ';box-shadow:inset 0 0 0 1px rgba(255,255,255,.06)"></span>' +
          '<span class="bp-pgc" style="left:' + px(g.frame) + ';top:' + px(g.frame) + ';width:' + px(g.pageW) + ';height:' + px(g.pageH) + ';transform:scaleX(' + squeeze.toFixed(4) + ')">' + pocketsHTML(i, false) + '</span>' +
          '<span class="bp-cv-inlight"></span>' +
        '</span></span></div>');
      poseLeaf(leaf, t);
      return leaf;
    }
    // A leaf t of the way over: REST x t degrees, its front up until it's edge-on.
    function poseAt(t) { return leafAt(w, t * REST); }
    function frontUp(t) { return t * REST < edgeOn(w) ? 1 : 0; }
    function poseLeaf(leaf, t) {
      var f = frontUp(t);
      leaf.style.transform = poseAt(t);
      leaf.firstChild.style.opacity = String(f);
      leaf.lastChild.style.opacity = String(1 - f);
    }
    // Resolves once every picture in the nodes is decoded (or failed), a quarter second at most.
    function ready(nodes) {
      var waits = [];
      nodes.forEach(function (n) {
        if (!n) return;
        var imgs = n.querySelectorAll('img');
        for (var j = 0; j < imgs.length; j++) if (imgs[j].decode) waits.push(imgs[j].decode().catch(function () { /* fine */ }));
      });
      if (!waits.length) return Promise.resolve();
      return Promise.race([Promise.all(waits), new Promise(function (res) { setTimeout(res, 250); })]);
    }

    function draw() {
      var bx = box(w), g = bx.g, t = bx.t;
      var hinge = w * 0.012, round = w * 0.075;
      spread.style.width = px(bx.width);
      spread.style.height = px(bx.height);
      // the pager: one row as wide as the binder, under the open page
      flip.style.width = px(w);
      flip.style.transform = 'translateX(' + px(openX(w)) + ')';
      spread.innerHTML =
        '<div class="bp-binder" style="left:0;top:' + t.toFixed(1) + 'px;width:' + w + 'px;height:' + g.h + 'px">' +
          '<div style="inset:0;background:' + mat.cover + ';border-radius:' + hinge.toFixed(1) + 'px ' + round.toFixed(1) + 'px ' + round.toFixed(1) + 'px ' + hinge.toFixed(1) + 'px;box-shadow:0 ' + (w * 0.05).toFixed(1) + 'px ' + (w * 0.065).toFixed(1) + 'px rgba(0,0,0,.32)"></div>' +
          '<div style="left:0;top:0;bottom:0;width:' + Math.max(1.5, w * 0.006).toFixed(1) + 'px;background:rgba(0,0,0,.22)"></div>' +
          '<div class="bp-page"></div>' +
          // the shadow a turning page casts on the page it uncovers, deepest mid-turn
          '<div class="bp-unc" style="left:0;top:0;width:' + (w * 0.5).toFixed(1) + 'px;height:' + g.h + 'px"></div>' +
          // the shadow the cover casts on the page as it lifts off it
          '<div class="bp-cast" style="left:0;top:0;width:' + w + 'px;height:' + g.h + 'px;border-radius:' + hinge.toFixed(1) + 'px ' + round.toFixed(1) + 'px ' + round.toFixed(1) + 'px ' + hinge.toFixed(1) + 'px"></div>' +
          // the front cover: a real button, closed over the page, hinged on the spine; open, it
          // lies on the left at rest, under the pages turned over it (pose(), lift())
          '<button type="button" class="bp-leaf" aria-label="Open binder" style="width:' + w + 'px;height:' + g.h + 'px">' +
            '<span class="bp-leaf-f">' + coverFront(mat, name, logo, w, g.h) + '</span>' +
            '<span class="bp-leaf-b">' + coverBack(mat, g) + '</span>' +
          '</button>' +
        '</div>';
      var slot = el('.bp-page');
      slot.parentNode.replaceChild(livePage(at), slot);
      leftEl = !shut && at > 0 ? leafOf(at - 1, 1) : null;
      if (leftEl) el('.bp-binder').insertBefore(leftEl, el('.bp-unc'));
      var lg = el('.bp-cv-logo');
      if (lg) {
        var shown = function () { lg.classList.add('on'); };
        if (lg.complete && lg.naturalWidth) shown();
        else { lg.addEventListener('load', shown); lg.addEventListener('error', function () { if (lg.parentNode) lg.parentNode.removeChild(lg); }); }
      }
      pose();
      ahead();
    }

    // The count and arrows follow where the taps are taking the binder, like the app's label. A
    // dragged page heads nowhere new while the finger holds it; once let go, where it will land.
    function heading() {
      if (aim !== null) return aim;
      if (!now) return at;
      if (!now.drag) return now.to;
      return now.end !== null && (now.end === 1) === (now.dir > 0) ? now.to : at;
    }
    function label() {
      var h = shut ? 0 : heading(), i = Math.max(0, h);
      var pageName = str(pages[i].name, 40);
      // `1 / 2` in the ink, ` · Happiny` in the second ink; a screen reader hears "Page 1 of 2, Happiny"
      var shown = (i + 1) + ' / ' + pages.length + (pageName ? '<span class="bp-pn"> · ' + esc(pageName) + '</span>' : '');
      var said = 'Page ' + (i + 1) + ' of ' + pages.length + (pageName ? ', ' + pageName : '');
      if (countEl.innerHTML !== shown) countEl.innerHTML = shown;
      if (srEl.textContent !== said) srEl.textContent = said; // set only on a change, so it's said once
      next.disabled = h >= last;
      prev.disabled = shut;
      prev.setAttribute('aria-label', h <= 0 ? 'Close binder' : 'Previous page');
    }
    // The art of the pages next on the way, ahead of the turn.
    var warm = {};
    function ahead() {
      [at + 1, heading() + 1, heading()].forEach(function (i) {
        var pg = pages[i];
        if (!pg) return;
        for (var n = 0; n < 9; n++) {
          var q = pocketOf(pg.pockets[n]);
          if (q && q.image && !has(warm, q.image)) { warm[q.image] = 1; new Image().src = q.image; }
        }
      });
    }

    // Everything at rest for `shut`: closed, the cover lies on the page and the binder sits centred;
    // open, the binder slides right and the cover lies on the left at rest, its inside up, a
    // drawing (nothing to tap or focus) under any page turned over it. ‹ on page 1 closes it.
    function pose() {
      var leaf = el('.bp-leaf'), page = el('.bp-page');
      spread.style.transform = shut ? '' : 'translateX(' + px(openX(w)) + ')';
      leaf.style.transform = shut ? '' : leafAt(w, REST);
      leaf.style.opacity = '';
      leaf.style.cursor = shut ? '' : 'default';
      leaf.firstChild.style.opacity = shut ? '' : '0';
      leaf.lastChild.style.opacity = shut ? '' : '1';
      if (shut) { leaf.removeAttribute('tabindex'); leaf.removeAttribute('aria-hidden'); }
      else { leaf.setAttribute('tabindex', '-1'); leaf.setAttribute('aria-hidden', 'true'); }
      lift(shut);
      if (shut) { page.setAttribute('inert', ''); page.setAttribute('aria-hidden', 'true'); }
      else { page.removeAttribute('inert'); page.removeAttribute('aria-hidden'); }
      flip.classList.toggle('bp-off', shut);
      label();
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
    // The cover on top of everything in the binder (closed, and while it swings), or at the bottom,
    // under the pages lying on the left (open, at rest). Moved only when it's somewhere else, so a
    // focused cover keeps its focus.
    function lift(top) {
      var binder = el('.bp-binder'), leaf = el('.bp-leaf');
      if (top && binder.lastChild !== leaf) binder.appendChild(leaf);
      if (!top && binder.firstChild !== leaf) binder.insertBefore(leaf, binder.firstChild);
    }
    function settled() {
      busy = false;
      pump();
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
    // slides right to make room for it on the left; it lands at rest, where pose() holds it.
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
      var opt = { duration: OPEN_MS, easing: EASE };
      pose(); // the open layout, the cover at rest; the swing rides over it and ends on the same pose
      onward();
      focused = false;
      lift(true); // over the page while it swings
      spread.animate([{ transform: 'translateX(0px)' }, { transform: 'translateX(' + px(openX(w)) + ')' }], opt);
      el('.bp-cast').animate([{ opacity: 0.5 }, { opacity: 0 }], opt);
      var faces = flipFaces(leaf, edgeOn(w) / REST, true, opt);
      leaf.animate([{ transform: leafAt(w, 0) }, { transform: leafAt(w, REST) }], opt).onfinish = function () {
        // landed: its last frame is pose()'s rest, so the styles underneath take over unseen
        faces[0].cancel(); faces[1].cancel();
        lift(false);
        done();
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
      var opt = { duration: CLOSE_MS, easing: EASE };
      pose(); // the closed layout, the cover on top; it swings back over the page
      spread.animate([{ transform: 'translateX(' + px(openX(w)) + ')' }, { transform: 'translateX(0px)' }], opt);
      el('.bp-cast').animate([{ opacity: 0 }, { opacity: 0.5 }], opt);
      flipFaces(el('.bp-leaf'), 1 - edgeOn(w) / REST, false, opt);
      el('.bp-leaf').animate([{ transform: leafAt(w, REST) }, { transform: leafAt(w, 0) }], opt).onfinish = done;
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

    // ---------- turning a page ----------
    // A turn from `at` one page in `dir`. Its leaf, the page it lands on and (going back) the page
    // that will lie on the left are built and their pictures decoded first; then they go in, all
    // in one frame. drag: the finger moves it (T.t); otherwise it runs for `ms`.
    function startTurn(dir, ms, drag) {
      var T = { dir: dir, from: at, to: at + dir, t: dir > 0 ? 0 : 1, drag: !!drag, ready: false, anims: null, end: null, raf: 0 };
      now = T;
      spread.classList.add('bp-turning');
      if (!motion || calm()) {
        // Reduce Motion (or no Web Animations): straight to where the taps are heading, one fade.
        var dest = aim !== null ? Math.max(0, aim) : T.to;
        T.to = dest;
        var swap = function () { at = dest; draw(); };
        var done = function () { now = null; pump(); };
        if (!motion) { swap(); done(); } else fade(swap, done);
        return T;
      }
      T.leaf = leafOf(dir > 0 ? T.from : T.to, T.t);
      T.page = livePage(T.to); // forward: uncovered at once; back: swapped in when the leaf lies flat on it
      T.under = dir < 0 && T.to > 0 ? leafOf(T.to - 1, 1) : null;
      ready([T.leaf, T.page, T.under]).then(function () {
        if (now !== T) return;
        var binder = el('.bp-binder'), live = el('.bp-page');
        if (dir > 0) {
          // the page you were on lifts; the next one is already under it
          T.old = live;
          binder.replaceChild(T.page, live);
        } else {
          // the page on the left comes back over; the one before it is under it
          if (leftEl) binder.removeChild(leftEl);
          leftEl = T.under;
          if (leftEl) binder.insertBefore(leftEl, el('.bp-unc'));
        }
        binder.insertBefore(T.leaf, el('.bp-cast'));
        T.ready = true;
        if (!T.drag) play(T, dir > 0 ? 1 : 0, ms, EASE);
        else if (T.end !== null) release(T);
        else paint(T);
      });
      return T;
    }
    function paint(T) {
      poseLeaf(T.leaf, T.t);
      el('.bp-unc').style.opacity = (0.35 * Math.sin(Math.PI * T.t)).toFixed(3);
    }
    // The leaf from where it is to `to` (0 or 1), the faces swapping where it's edge-on, the page
    // under it in its shadow. Keyframes are laid along the turn, so the ease moves them all as one.
    function play(T, to, ms, easing) {
      var from = T.t;
      if (from === to) { land(T); return; }
      var n = Math.max(2, Math.ceil(Math.abs(to - from) * 24)), turnF = [], shadeF = [];
      for (var k = 0; k <= n; k++) {
        var u = k / n, t = from + (to - from) * u;
        turnF.push({ transform: poseAt(t), offset: u });
        shadeF.push({ opacity: 0.35 * Math.sin(Math.PI * t), offset: u });
      }
      var a = frontUp(from), b = frontUp(to), edge = (edgeOn(w) / REST - from) / (to - from);
      var faceF = function (o0, o1) {
        return o0 === o1 ? [{ opacity: o0 }, { opacity: o0 }] :
          [{ opacity: o0, offset: 0 }, { opacity: o0, offset: edge }, { opacity: o1, offset: edge }, { opacity: o1, offset: 1 }];
      };
      var opt = { duration: ms, easing: easing, fill: 'forwards' };
      T.anims = [
        T.leaf.animate(turnF, opt),
        T.leaf.firstChild.animate(faceF(a, b), opt),
        T.leaf.lastChild.animate(faceF(1 - a, 1 - b), opt),
        el('.bp-unc').animate(shadeF, opt)
      ];
      T.anims[0].onfinish = function () {
        T.t = to;
        paint(T);
        T.anims.forEach(function (x) { x.cancel(); });
        T.anims = null;
        land(T);
      };
    }
    // The leaf is down: on the left (t 1) or back on the right (t 0). Whatever it covers goes.
    function land(T) {
      var binder = el('.bp-binder'), onLeft = T.t === 1;
      if (T.dir > 0) {
        if (onLeft) { if (leftEl) binder.removeChild(leftEl); leftEl = T.leaf; at = T.to; }
        else { binder.replaceChild(T.old, T.page); binder.removeChild(T.leaf); }
      } else if (!onLeft) {
        binder.replaceChild(T.page, el('.bp-page'));
        binder.removeChild(T.leaf);
        at = T.to;
      } else {
        if (leftEl) binder.removeChild(leftEl);
        leftEl = T.leaf;
      }
      now = null;
      pump();
    }
    // After every landing: on toward the aim, a page at a time, quicker while 2+ are left; ‹ queued
    // past page 1 closes the binder. Nothing left: at rest.
    function pump() {
      if (busy || now) return;
      if (aim !== null && !shut && aim !== at) {
        if (aim < 0 && at === 0) { aim = null; closeBook(); return; }
        startTurn(aim > at ? 1 : -1, Math.abs(aim - at) >= 2 ? TURN_FAST : TURN_RUN, false);
        return;
      }
      aim = null;
      spread.classList.remove('bp-turning');
      if (stale) { stale = false; draw(); } else { label(); ahead(); }
    }

    // An arrow, a key or a swipe: one page on from where the binder is already heading. Idle, it
    // turns now at the full pace; mid-turn it only moves the aim, and pump() picks it up.
    function step(dir) {
      if (shut) { if (dir > 0 && !busy) openBook(); return; }
      // A page still under the finger may yet spring back: drop the tap, as the app does. Let go,
      // its landing is known, so the tap queues after it like any other (12-08: it was dropped too).
      if (now && now.drag && now.end === null) return;
      var head = heading(), to = Math.max(-1, Math.min(last, head + dir));
      if (to === head) return;
      var lone = !busy && !now && aim === null;
      aim = to;
      label();
      ahead();
      if (!lone) return;
      if (to < 0) { aim = null; closeBook(); return; }
      startTurn(dir, TURN_MS, false);
    }
    prev.addEventListener('click', function () { step(-1); });
    next.addEventListener('click', function () { step(1); });

    // A finger on the binder or the column beside it (round 3, the app's Pan): past 10 px sideways
    // (before 14 up or down) it takes the page under it, left = forward, right = back, and the page
    // follows the finger; the page then never scrolls under it. Anything else, the cover included,
    // is a swipe read when the finger lifts, a long one or a quick flick (left on the cover opens it,
    // right on page 1 closes it). A swipe while a page is still turning queues, like a tap. A swipe
    // or drag never also opens a card.
    // The finger's moves are heard on the element it first touched, not on the stage (12-08): a
    // turn takes the page you're on out of the binder, and a touch stays with the element it began
    // on even once that is out of the page, so the stage heard no more of it. The page hung half
    // turned until the next touch let it go, and that touch did nothing else.
    var touch = null, swiped = 0;
    function clamp01(x) { return Math.min(1, Math.max(0, x)); }
    function release(T) {
      T.end = T.end === null ? (T.t > 0.5 ? 1 : 0) : T.end;
      label();
      if (!T.ready) return; // it goes once its leaf is in
      if (T.raf) { cancelAnimationFrame(T.raf); T.raf = 0; }
      play(T, T.end, Math.max(140, TURN_MS * Math.abs(T.end - T.t)), OUT);
    }
    function letGo(tc, v) {
      var T = tc.T, progress = T.dir > 0 ? T.t : 1 - T.t, fling = T.dir > 0 ? -v : v;
      var landed = Math.abs(v) > 500 ? fling > 0 : progress > 0.45;
      T.end = landed === (T.dir > 0) ? 1 : 0;
      release(T);
    }
    // The finger's speed in px/s over its last 100 ms, 0 when it stopped before lifting.
    function speed(tc, t) {
      var s = tc.trail, i = s.length - 1;
      if (i < 1 || t - s[i][1] > 100) return 0;
      var j = i;
      while (j > 0 && s[i][1] - s[j - 1][1] <= 100) j--;
      if (j === i) j = i - 1;
      var dt = s[i][1] - s[j][1];
      return dt > 0 ? (s[i][0] - s[j][0]) / dt * 1000 : 0;
    }
    function unbind(tc) {
      tc.el.removeEventListener('touchmove', onMove);
      tc.el.removeEventListener('touchend', onEnd);
      tc.el.removeEventListener('touchcancel', onCancel);
    }
    function finger(list, id) {
      for (var i = 0; i < list.length; i++) if (list[i].identifier === id) return list[i];
      return null;
    }
    function onMove(e) {
      var tc = touch, p = tc && finger(e.touches, tc.id);
      if (!p) return;
      var dx = p.clientX - tc.x, dy = p.clientY - tc.y;
      tc.trail.push([p.clientX, e.timeStamp]);
      if (tc.trail.length > 12) tc.trail.shift();
      if (tc.mode === 'no') return;
      if (!tc.mode) {
        if (Math.abs(dy) > 14 && Math.abs(dy) >= Math.abs(dx)) { tc.mode = 'no'; return; }
        if (Math.abs(dx) <= 10) return;
        var dir = dx < 0 ? 1 : -1;
        if (shut || busy || now || aim !== null || !motion || calm() || at + dir < 0 || at + dir > last) { tc.mode = 'no'; return; }
        tc.mode = 'drag';
        tc.T = startTurn(dir, 0, true);
      }
      if (e.cancelable) e.preventDefault(); // the page is the finger's now: no scroll or bounce under it
      var T = tc.T, q = clamp01((T.dir > 0 ? -dx : dx) / (w * 1.15));
      T.t = T.dir > 0 ? q : 1 - q;
      if (T.ready && !T.raf) T.raf = requestAnimationFrame(function () { T.raf = 0; if (!T.anims && T.end === null) paint(T); });
    }
    function onEnd(e) {
      var tc = touch, p = tc && finger(e.changedTouches, tc.id);
      if (!p) return;
      touch = null;
      unbind(tc);
      var v = speed(tc, e.timeStamp);
      if (tc.T) {
        swiped = Date.now();
        letGo(tc, v);
        return;
      }
      var dx = p.clientX - tc.x, dy = p.clientY - tc.y;
      var flick = Math.abs(dx) > 10 && Math.abs(v) > 500 && (v < 0) === (dx < 0);
      if ((Math.abs(dx) > 40 || flick) && Math.abs(dx) > Math.abs(dy) * 1.2) { swiped = Date.now(); step(dx < 0 ? 1 : -1); }
    }
    // An in-app browser taking the gesture over: the page settles by how far it got.
    function onCancel(e) {
      var tc = touch;
      if (!tc || (e.changedTouches.length && !finger(e.changedTouches, tc.id))) return;
      touch = null;
      unbind(tc);
      if (tc.T) letGo(tc, 0);
    }
    stage.addEventListener('touchstart', function (e) {
      stopNudge();
      if (touch) { // a second finger (or a touch whose end never came): let the page go
        var tc = touch;
        touch = null;
        unbind(tc);
        if (tc.T) letGo(tc, 0);
      }
      if (e.touches.length > 1) return;
      var p = e.changedTouches[0], tg = e.target;
      touch = { el: tg, id: p.identifier, x: p.clientX, y: p.clientY, trail: [[p.clientX, e.timeStamp]], mode: null, T: null };
      tg.addEventListener('touchmove', onMove, { passive: false });
      tg.addEventListener('touchend', onEnd, { passive: true });
      tg.addEventListener('touchcancel', onCancel, { passive: true });
    }, { passive: true });
    // Here as well as on the finger's element: a blocking touchmove listener on the stage itself
    // has the browser send the stage's moves as ones that can still stop a scroll.
    stage.addEventListener('touchmove', function (e) {
      if (touch && touch.mode === 'drag' && e.cancelable) e.preventDefault();
    }, { passive: false });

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
      if (now) return; // a page is turning: no card opens under it
      var btn = e.target.closest && e.target.closest('button.bp-pk');
      if (!btn) return;
      var p = pocketOf(pages[at].pockets[+btn.getAttribute('data-i')]);
      if (p) open(p, btn);
    });
    document.addEventListener('keydown', function (e) {
      if (lb && !lb.hidden) { if (e.key === 'Escape') close(); return; }
      if (e.altKey || e.metaKey || e.ctrlKey) return;
      stopNudge();
      if (e.key === 'ArrowRight') step(1);
      else if (e.key === 'ArrowLeft') step(-1);
    });

    w = width();
    var across = stageW(); // the binder's place depends on the stage's width as well as w
    draw();
    window.addEventListener('resize', function () {
      fitTitle();
      var n = width(), s = stageW();
      if (Math.abs(n - w) <= 2 && Math.abs(s - across) <= 2) return;
      w = n;
      across = s;
      stopNudge();
      if (busy || now) stale = true; else draw();
    });
    if (motion && !calm()) nudgeTimer = setTimeout(function () {
      if (!shut || busy) return;
      nudge = el('.bp-leaf').animate([
        { transform: leafAt(w, 0), easing: 'cubic-bezier(.3,0,.2,1)' },
        { transform: leafAt(w, 30), offset: 0.4, easing: 'cubic-bezier(.5,0,.3,1)' },
        { transform: leafAt(w, 0) }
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
      '<div class="bp-stage"><div class="bp-spread" style="width:' + px(bx.width) + ';height:' + px(bx.height) + '">' +
        '<div class="bp-ghost" style="left:0;top:' + bx.t.toFixed(1) + 'px;width:' + w + 'px;height:' + bx.g.h + 'px;border-radius:' + l + ' ' + r + ' ' + r + ' ' + l + '"></div>' +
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
