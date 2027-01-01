/* Public binder pages (11-26): gettracka.com/b/?u=<handle>&b=<slug> (12-02). b/index.html is a
   real page, so a shared link answers 200 (GitHub Pages has no routes; the first address,
   /@<handle>/<slug>, only lived on 404.html, which answers 404, and 404.html now forwards it
   here). It fetches the binder from the public-binder Edge Function and draws it. A miss (404) is
   "This binder isn't public"; anything else that keeps it away (no connection, an error, too many
   requests, a slow or bad answer) says so with Try again (12-31). Both keep the way to the app, never a blank page.
   Get Tracka is a plain App Store link (ct=binder, or c-<CODE> when a creator is attached), so
   track.js counts the tap, escape.js turns it into the hold sheet in TikTok (the creator's code
   sits in #code b, which gives the sheet with the code, like /go pages) and android.js into the
   Android waitlist. Every string from the server is user text: escaped, its numbers checked.

   THE LOOK (12-23, app 1.6.0) is the web kit's: kit/kit.css has the colours, the type and every part of
   the binder (k-c the shut cover, k-os to k-sh the board and the pile of pages, k-fr a page, k-bk what lies on
   the left, k-pk a pocket, k-lk a linked picture's cell, k-ct a cast shadow), each a share of --w, each
   the app's own (next/components/binder/binder-art.tsx). binder.css has only what is this page's.
   kit.js is not loaded: its <k-binder> turns by itself; this one is the visitor's, and keeps
   what was learned about in-app browsers since 11-26 (below).
   Whose it is and the count are the app's line for somebody else's binder (next/screens/people-binder.tsx).

   THE PICTURES ON ITS PAGES (12-23, the Michi method). data.art, by page: where each lies is
   next/lib/page-art-geometry.ts, copied below (pocketArtFrame, linkCell); how it is drawn is
   next/components/binder/page-art.tsx. CHANGE THEM TOGETHER, or a shared page stops matching its owner's.
   A pocket's own part lies under its card and the sleeve clips it, so the white gap stays. A linked
   pocket is a cell that goes on to the middle of the gap. A page that holds only a picture
   isn't in data.pages (the server's own note), so it is put in here, by its index. A picture that doesn't
   load is gone, lines and all, and its pockets are empty ones. One thin line round a piece and a soft fold at each join (12-31, the app since 12-23).

   Pokémon binders (12-03): the server lays out their pages exactly as the app does (each
   Pokémon on a fresh page, null pockets where one's run ends, drawn empty here like any
   empty pocket) and names each page's Pokémon (page.name), shown beside the count.
   No sprites on the web.

   THE SHAPE OF ITS PAGES (12-30, next/lib/page-shape.ts): binder.pagePockets is 4, 12 (four across, three down) or 16, and
   nine where it isn't there. All that differs by it is GRID, set once by show(). Shut they all have one shape, and
   a binder is as high shut as it is open. 4 by 3's page is about as high as 3 by 3's and wider: as in the app
   (binder-frame.tsx NARROW, his word 12-31) it opens from a cover that shape and widens to the page. The rest are as wide (12-31, his ask: "consistent sizing between 3x3 and 4x4, 2x2, all that"): place() knows nothing of GRID.

   The cover (12-03, his ask): a link opens on the binder CLOSED, its cover drawn like the app's
   BinderCover (colour, spine, the set logo when the server sends one, the name). A tap, Enter or
   a swipe left swings it open to page 1 (one web_binder_opened); ‹ on page 1 swings it shut.
   While the binder loads, the cover's shape holds its place.
   A picture on the cover (12-23): binder.cover is the app's cover word as saved
   (binders.cover_set_id, next/lib/cover-art.ts): `scene:<name>` a painted page, `scene:card-<id>@x.y.w`
   a card, `scene:photo-<owner>.<file>` a photo of their own (1-1), each with `:<sticker>` after it where one was picked. It is bound round the whole board, spine and edge, as
   binder-art.tsx CoverPrint draws it. A word not known here, or a picture that doesn't load, is the
   plain coloured cover. A server that doesn't send `cover` changes nothing.
   Page turns (12-03, his ask: "look just like it does on the app"): binder-frame.tsx and binder-art.tsx
   Leaf. A page is a sheet hinged on the spine: it rises toward you, goes edge-on, and lands on the
   left showing its back, a band of light crossing it as it lifts and its shadow going before it over the page it
   uncovers. The cover stands open REST degrees over, so its edge and corners are on the screen, and turned pages lie on it.
   An arrow, a key or a quick swipe turns a page in 520 ms on the app's ease; a finger dragging the page moves it with
   the finger (held where it took it, dragTurn) and on release a fling (500 px/s) decides, else past
   45%, finishing on an ease-out in what's left of 520 (at least 140). Taps made mid-turn queue,
   like the app's aim (lib/binder-page-queue): the turn in flight lands, then the next goes,
   240 ms while 2+ are left and 340 for the last; ‹ queued past page 1 closes the binder. A swipe
   made while a page turns or lands queues the same way. The count shows where the taps are
   heading. Every leaf is built and its pictures decoded before it shows, so no pocket fills in
   mid-turn. Reduce Motion: a fade straight to where you're going.
   The pager (12-08, his phone test): one row as wide as the binder, ‹ and › at its edges and
   `1 / 2 · Happiny` between them, the name in the second ink, cut with an ellipsis if it's long. */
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
  var PHOTOS = 'https://xnqpgtpgzpctuyretdwe.supabase.co/storage/v1/object/public/cover-photos/';
  var STORE = 'https://apps.apple.com/app/apple-store/id6778956833?pt=129011221&ct=';
  var android = /Android/i.test(navigator.userAgent) || /[?&]preview_android=1(&|$)/.test(location.search);
  var has = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };

  // The colours a cover can have: kit.css [data-cover], and the pack binder's graphite (binder.css). next/lib/binders.ts DRAWN.
  var COLORS = ' stone rose ink strawberry peach butter pistachio mint sky lavender bubblegum wine terracotta ochre moss deep-teal azure ocean navy indigo raspberry black pack-graphite ';
  // next/lib/binders.ts LEGACY_COLORS. Azure and Navy are saved as blue and purple.
  var LEGACY = { green: 'deep-teal', red: 'wine', gold: 'ochre', blue: 'azure', purple: 'navy', orange: 'peach' };
  // Or any colour at all, a hex (b/shade.js, the app's own rules): next/lib/ombre.ts gives a shelf its shades.
  var SHADE = window.trackaShade;
  function color(key) {
    if (SHADE && SHADE.is(key)) return SHADE.of(key).tone === 'deep' ? 'shade-deep' : 'shade';
    var k = typeof key === 'string' && has(LEGACY, key) ? LEGACY[key] : key;
    return typeof k === 'string' && /^[a-z-]+$/.test(k) && COLORS.indexOf(' ' + k + ' ') >= 0 ? k : 'mint';
  }

  // The spread in its colour: a hex's own cover and spine, and for every colour the cover as it deepens under a white name.
  function dress(spread, key) {
    if (!SHADE || !spread) return;
    var set = function (k, v) { spread.style.setProperty(k, v); };
    if (SHADE.is(key)) {
      var c = SHADE.of(key);
      set('--cover', c.cover); set('--spine', c.spine);
    }
    var css = getComputedStyle(spread), cover = css.getPropertyValue('--cover').trim(), spine = css.getPropertyValue('--spine').trim();
    if (!SHADE.is(cover) || !SHADE.is(spine)) return;
    var f = SHADE.face(cover, spine, css.getPropertyValue('--tone-edge').trim() === '40%');
    set('--face', f.cover); set('--face-spine', f.spine); set('--face-edge', f.edge); set('--face-foot', f.foot); set('--glow', f.glow);
  }

  // ---------- the picture on a cover ----------
  // next/lib/michi-pages.ts SCENES: each painted page's three tones, there at once while it loads, and
  // the board's edge under it (its middle tone, 0.6 of the way to #101318: binder-art.tsx printEdge).
  var SCENES = {
    ember: ['#b0507c', '#f2a06e', '#5a2430', '#6a4b3a'], moon: ['#3a5590', '#7fd0dc', '#1b4458', '#3c5f66'], storm: ['#9a9cae', '#eec38a', '#c79a48', '#695946'],
    night: ['#d1aafc', '#b085c2', '#563f8a', '#50415c'], sea: ['#4a6786', '#7c9fb0', '#2c6a80', '#3b4b55'], blossom: ['#d3c6e6', '#e3cfe2', '#a9cc92', '#645e69'],
    forest: ['#8cc27c', '#b5dc9a', '#3f7f58', '#52634c']
  };
  // next/lib/page-art-geometry.ts: a pocket is 1 wide and R high, the gap between two is SEAM.
  var R = 342 / 245, SEAM = 33 / 424;
  function artBox(align, cols, rows) { var s = align ? SEAM : 0; return { w: cols + (cols - 1) * s, h: rows * R + (rows - 1) * s, stepX: 1 + s, stepY: R + s }; }
  // boxShape(true): the picture's width over its height, 3 by 3's for every cover. A card's picture is CARD_PICTURE.
  var SHAPE = artBox(true, 3, 3).w / artBox(true, 3, 3).h;
  function cropHeight(cw) { return cw * 1000 / (1397 * SHAPE); }
  // lib/binders.ts coverParts
  function coverParts(word) {
    if (typeof word !== 'string' || word.indexOf('scene:') !== 0) return { art: null, sticker: word || null };
    var p = word.slice(6).split(':');
    return { art: p[0] || null, sticker: p[1] || null };
  }
  // next/lib/cover-art.ts publicCoverArt: what a word draws, null for one not known here.
  function picture(word) {
    var art = coverParts(word).art;
    if (!art) return null;
    if (has(SCENES, art)) return { tones: SCENES[art].slice(0, 3), src: ['/art/covers/' + art + '.webp?v=2'], edge: SCENES[art][3] };
    // Their own photo, shown to everyone (1-1): cut to the cover by the app, so it lies over all of it. Ink under it until it is in.
    var own = /^photo-([0-9a-f-]{36})\.([0-9a-f-]{36}\.(?:jpg|png))$/.exec(art);
    if (own) return { src: [PHOTOS + own[1] + '/' + own[2]], edge: '#33373d' };
    var m = /^card-([\w.%!?-]{1,40})@(\d{1,3})\.(\d{1,3})\.(\d{1,4})$/.exec(art);
    if (!m) return null;
    var x = m[2] / 1000, y = m[3] / 1000, cw = m[4] / 1000;
    // a place that isn't on the card is the usual one, its art window
    if (cw < 0.2 || x + cw > 1.002 || y + cropHeight(cw) > 1.002) { x = 0.315; y = 0.118; cw = 0.37; }
    var card = 'https://images.scrydex.com/pokemon/' + m[1].replace(/\?/g, '%3F');
    return { crop: { x: x, y: y, w: cw, h: cropHeight(cw) }, src: [card + '/small', card + '/large'], edge: '#33373d' };
  }
  // lib/binders.ts coverSticker, over the one logo the server sends (a set binder's own set, else the set
  // named by the whole word). Another set's is never drawn in its place, nor any over a picked None.
  function coverLogo(b) {
    var logo = url(b.logo), pick = coverParts(b.cover).sticker;
    if (!logo || !pick) return logo;
    if (pick === 'none') return null;
    return logo.indexOf('/' + pick + '-logo/') > 0 ? logo : null;
  }

  // ---------- where the binder stands ----------
  // binder-art.tsx REST_DEG and PERSPECTIVE (the kit's 6.9565 of the width): how far over the cover stands, the eye over
  // the page's middle. binder-frame.tsx HINGE_MIN and RIGHT_MARGIN: the least share of the screen left of the hinge, and what is right of the page.
  var REST = 94.5, EYE = 6.9565, HINGE_MIN = 0.16, RIGHT = 6, ASPECT = 1.33575;
  // Where a leaf goes edge-on to that eye, and over how many degrees its back then comes in.
  var EDGE = Math.atan(EYE * 2) * 180 / Math.PI, FADE = 2.5;
  // spreadGeometry in shares of the width: the page's own frame, and the page in it.
  var FRAME = 0.026, PAGE_W = 0.948, PAGE_H = 1.28375;
  // A page by its pockets: its columns and rows, its margin, a pocket, a step across and down, and how much sooner than the
  // cover it ends. 2 by 2 and 4 by 4 stand in 3 by 3's outline; 4 by 3 is 4 by 4 without its last row.
  function gridOf(n) {
    if (n !== 4 && n !== 12 && n !== 16) return { n: 9, cols: 3, rows: 3, pad: 0.028, pocket: 0.282667, step: 0.304667, stepY: 0.416583, less: 0 };
    var cols = n === 4 ? 2 : 4, rows = n / cols, gaps = (cols - 1) * SEAM, w = cols + gaps, h = cols * R + gaps;
    var pad = (PAGE_W * h - PAGE_H * w) / (2 * (h - w)), p = (PAGE_W - pad * 2) / w;
    return { n: n, cols: cols, rows: rows, pad: pad, pocket: p, step: p * (1 + SEAM), stepY: p * (R + SEAM), less: (cols - rows) * p * (R + SEAM) };
  }
  var GRID = gridOf(9);
  var DPR = window.devicePixelRatio || 1;
  // On a whole pixel of the screen, so a line is as thick as the next one.
  function snap(v) { return Math.round(v * DPR) / DPR; }
  function px(n) { return n.toFixed(2) + 'px'; }
  function pct(v) { return 'calc(var(--w)*' + v.toFixed(5) + ')'; }
  // The binder's width, one for every kind of page, and how far right it slides as it opens (shut it is centred).
  // On a phone as binder-frame.tsx spreadPlace has 3 by 3: the page as wide as the screen lets it be, the cover standing on what is left; held
  // smaller by the height, what is left over goes half to each side.
  // Two looks more, both classes on <html> for binder.css, and neither may ever make the binder smaller:
  // bp-tall, the words on a row of their own (a long name on two lines), once that leaves the page its whole width;
  // bp-desk, the words on the left and the binder on the right, where it is at least as big that way. Cover and page together are centred.
  function place() {
    var H = window.innerHeight || 800, S = document.documentElement.clientWidth || window.innerWidth || 390, s = Math.min(S, 760);
    var hinge = Math.round(s * HINGE_MIN), most = s - hinge - RIGHT;
    // 236, 330 and 210: all that is above and under it on the page
    var w = Math.max(230, Math.min(most, Math.floor((H - 236) / ASPECT)));
    var d = S < 1000 ? 0 : Math.round(Math.max(300, Math.min(S * 0.44, (H - 210) / ASPECT, 660)));
    var on = document.documentElement.classList;
    on.toggle('bp-desk', d >= w);
    on.toggle('bp-tall', d < w && s >= 360 && (H - 330) / ASPECT >= most);
    if (GRID.less) {
      // As high as 3 by 3's page where there is the width for it; on a phone from side to side, its right edge where 3 by 3's is.
      var a = ASPECT - GRID.less, desk = d >= w, room = desk ? (S - 200) * 0.56 : s - RIGHT;
      var W = Math.min(room, Math.floor((desk ? d * ASPECT - 40 : H - 236) / a));
      return { w: W, x: desk ? Math.round(W * 0.05) : Math.min(s - RIGHT - W, (s - W) / 2) - (s - W) / 2, slim: a / ASPECT };
    }
    if (d >= w) return { w: d, x: Math.round(d * 0.085) };
    var spare = most - w + hinge * (1 - w / most);
    return { w: w, x: Math.round(s - RIGHT - w - spare / 2 - (s - w) / 2) };
  }
  function desk() { return document.documentElement.classList.contains('bp-desk'); }

  // ---------- the cover (12-03, his ask: a shared link opens on the closed binder) ----------
  // binder-art.tsx BinderCover, in the kit's parts. pic (picture()): bound round all of it (CoverPrint, PrintBinding).
  function coverFront(name, logo, pic) {
    var c = pic && pic.crop;
    var at = c ? ' style="left:' + (-c.x / c.w * 100).toFixed(3) + '%;top:' + (-c.y / c.h * 100).toFixed(3) + '%;width:' + (100 / c.w).toFixed(3) + '%;height:' + (100 / c.h).toFixed(3) + '%"' : '';
    var print = !pic ? '' : '<span class="k-ci"' + (pic.tones ? ' style="background:linear-gradient(' + pic.tones.join(',') + ')"' : '') + '>' +
      pic.src.map(function (s) { return '<img src="' + esc(s) + '" alt="" draggable="false"' + at + '>'; }).join('') + '</span><i class="k-cd"></i>';
    return '<span class="k-c' + (pic ? ' k-art' : '') + '"><i class="k-ce"' + (pic ? ' style="background:' + pic.edge + '"' : '') + '></i><span class="k-cf">' + print +
      '<i class="k-cs"></i>' + (pic ? '<i class="k-cb"></i>' : '') + '<i class="k-cl"></i>' +
      (logo ? '<span class="k-cg"><img src="' + esc(logo) + '" alt="" draggable="false"></span>' : '') +
      (name ? '<span class="k-cn">' + esc(name) + '</span>' : '') + '</span><i class="k-cz"></i></span>';
  }
  // What stands on the left with the binder open: the inside of the front cover (CoverInside).
  var COVER_BACK = '<i class="k-in"></i><i class="k-ib"></i><i class="k-if"></i><i class="k-il"></i><i class="k-is"></i>';
  // The open binder under its pages (BinderBase): the board, the fold, the pile of pages still to come and its one shadow.
  var BASE = '<div class="bp-base" aria-hidden="true"><i class="k-os"></i><i class="k-of"></i><i class="k-oh"></i><i class="k-sh bp-block"></i><i class="k-sh k-2"></i><i class="k-sh"></i></div>';

  // binder-art.tsx Leaf: a leaf of width w turned `deg` on its left edge (0 flat on the right, 180
  // flat on the left), the eye over its middle. The CSS origin is the leaf's centre (binder.css), so
  // it moves to the hinge to turn and back, as the app's does.
  function leafAt(w, deg) {
    return 'perspective(' + px(w * EYE) + ') translateX(' + px(-w / 2) + ') rotateY(' + (-deg).toFixed(2) + 'deg) translateX(' + px(w / 2) + ')';
  }
  function backOn(deg) { return Math.min(1, Math.max(0, (deg - EDGE) / FADE)); }
  // LeafCast: the shadow a leaf `deg` off the page throws on it, ahead of its own edge, gone as it comes to stand.
  function castAt(deg) {
    var a = deg * Math.PI / 180;
    return {
      opacity: deg > 0.01 ? Math.min(1, deg / 8, Math.max(0, (88 - deg) / 14)) : 0,
      transform: 'scaleX(' + Math.min(1, Math.max(0, Math.cos(a) + 0.3 * Math.sin(a))).toFixed(4) + ')'
    };
  }
  // The band of light over a sheet as it lifts: past its free edge flat, past the hinge edge-on.
  function sheenAt(deg) { return 'translateX(' + (347.6 - 479.4 * Math.min(1, deg / EDGE)).toFixed(1) + '%) skewX(-12deg)'; }
  // binder-swipe.ts dragTurn: how far over a leaf is when the spot held has gone `q` of the way across, so the page stays under the finger.
  function dragTurn(q) {
    var r = REST * Math.PI / 180, held = Math.acos(1 - q * (1 - Math.cos(r))) / r, k = Math.min(1, q / 0.12);
    return q * (1 - k) + held * k;
  }

  // ---------- the pictures under the cards (next/lib/page-art-geometry.ts, whole and in its words) ----------
  // The seams of a page: first those that part two pockets side by side, a row at a time, then those with one above the other.
  // 0 to 5 and 6 to 11 on a page of nine.
  function across() { return GRID.rows * (GRID.cols - 1); }
  function seams() { return across() + (GRID.rows - 1) * GRID.cols; }
  /** The two pockets a seam parts. */
  function seamPockets(seam) {
    var side = seam < across(), c = GRID.cols, a = side ? Math.floor(seam / (c - 1)) * c + seam % (c - 1) : seam - across();
    return [a, side ? a + 1 : a + c];
  }
  function seamBetween(a, b) {
    var lo = Math.min(a, b), hi = Math.max(a, b), c = GRID.cols;
    if (lo < 0 || hi > GRID.n - 1) return -1;
    if (hi === lo + 1 && lo % c < c - 1) return Math.floor(lo / c) * (c - 1) + lo % c;
    return hi === lo + c ? across() + lo : -1;
  }
  // The pocket on that side of one (left -1, right 1, a row up or down), or -1 at the page's edge.
  function beside(i, side) { return seamBetween(i, i + side) < 0 ? -1 : i + side; }
  /** The cards that lie on one linked picture all round them (page-art-geometry.ts cardOnSheet): the picture goes on behind each. */
  function onSheet(pieces, holds) {
    var c = GRID.cols, out = [];
    for (var n = 0; n < GRID.n; n++) {
      var a = holds(n) ? pieceAt(pieces, n) : null;
      if (a && [-c, -1, 1, c].every(function (side) {
        var to = beside(n, side);
        return to >= 0 && !holds(to) && a.slots.indexOf(to) >= 0 && a.links.indexOf(seamBetween(n, to)) >= 0;
      })) out.push(n);
    }
    return out;
  }
  function pieceAt(pieces, n) { for (var k = 0; k < pieces.length; k++) if (pieces[k].slots.indexOf(n) >= 0) return pieces[k]; return null; }
  /** Where the WHOLE picture lies for a pocket `p` wide, from that pocket's top left. */
  function pocketArtFrame(crop, i, p, align) {
    var b = artBox(align, GRID.cols, GRID.rows), width = p * b.w / crop.w, height = p * b.h / crop.h;
    return { left: -crop.x * width - (i % GRID.cols) * b.stepX * p, top: -crop.y * height - Math.floor(i / GRID.cols) * b.stepY * p, width: width, height: height };
  }
  /** What pocket i of a linked piece paints, in pocket widths from its own top left. links: the ones showing; art: every pocket of the page a picture shows in; line: the line's thickness.
      on: the sides it goes on past. turns: the corners where the piece turns round a card, and how far its line reaches in along each side (null: not there). */
  function linkCell(i, links, art, line) {
    var row = GRID.cols, linked = function (a, b) { return links.indexOf(seamBetween(a, b)) >= 0; };
    var goesOn = function (n, side) { var to = beside(n, side); return to >= 0 && linked(n, to); };
    var reach = SEAM / 2 + line / 2, showing = function (n) { return art.indexOf(n) >= 0; };
    var past = function (n, side) {
      if (beside(n, side) < 0) return 0;
      if (goesOn(n, side)) return reach;
      // The straight edge it is part of, both ways along the piece, so it has no step: a picture over the gap anywhere, or an end in line with another pocket's edge, keeps the gap.
      if (showing(beside(n, side))) return 0;
      var ways = Math.abs(side) === 1 ? [-row, row] : [-1, 1];
      for (var w = 0; w < 2; w++) {
        for (var at = n; beside(at, ways[w]) >= 0;) {
          if (!goesOn(at, ways[w])) return 0;
          at = beside(at, ways[w]);
          if (goesOn(at, side)) break;
          if (showing(beside(at, side))) return 0;
        }
      }
      return reach;
    };
    var l = past(i, -1), t = past(i, -row), r = past(i, 1), b = past(i, row), turns = [];
    [[-row, 'top', t], [row, 'bottom', b]].forEach(function (y) {
      [[-1, 'left', l], [1, 'right', r]].forEach(function (x) {
        if (!goesOn(i, x[0]) || !goesOn(i, y[0])) return;
        var side = beside(i, x[0]), over = beside(i, y[0]), far = beside(side, y[0]);
        var up = linked(side, far) ? null : y[2] - past(side, y[0]), along = linked(over, far) ? null : x[2] - past(over, x[0]);
        if (up !== null || along !== null) turns.push({ x: x[1], y: y[1], up: up, along: along });
      });
    });
    return { x: -l, y: -t, w: 1 + l + r, h: R + t + b, on: { left: goesOn(i, -1), top: goesOn(i, -row), right: goesOn(i, 1), bottom: goesOn(i, row) }, turns: turns };
  }
  // page-art.tsx `folds`: a cell's half of each, darkest at the join.
  function folds(on) {
    return [['left', 'right'], ['right', 'left'], ['top', 'bottom'], ['bottom', 'top']].filter(function (s) { return on[s[0]]; }).map(function (s) {
      return 'linear-gradient(to ' + s[1] + ',var(--crease),var(--crease-mid) calc(var(--p)*.014),var(--crease-0) calc(var(--p)*.04))';
    }).join(',');
  }
  // The answer's `art`, by page. Its shape is lib/page-art.ts PageArt; anything that isn't one is left out.
  function artByPage(list) {
    var out = {};
    (Array.isArray(list) ? list : []).forEach(function (a) {
      if (!a || typeof a !== 'object' || !a.crop || typeof a.crop !== 'object') return;
      var c = { x: num(a.crop.x), y: num(a.crop.y), w: num(a.crop.w), h: num(a.crop.h) }, page = num(a.page), image = url(a.image);
      var whole = function (l, most) { return (Array.isArray(l) ? l : []).filter(function (n) { return typeof n === 'number' && n % 1 === 0 && n >= 0 && n <= most; }); };
      var slots = whole(a.slots, GRID.n - 1);
      if (!image || page === null || page < 0 || page % 1 || !slots.length) return;
      if (c.x === null || c.y === null || c.w === null || c.h === null || !(c.w >= 0.02 && c.w <= 20 && c.h >= 0.02 && c.h <= 20) || Math.abs(c.x) > 20 || Math.abs(c.y) > 20) return;
      var align = a.align_seams !== false;
      (out[page] = out[page] || []).push({ image: image, slots: slots, crop: c, align: align, links: align ? whole(a.links, seams() - 1) : [] });
    });
    return out;
  }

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
  function track(event, props) { try { if (window.tvTrack) window.tvTrack(event, props); } catch (e) { /* fine */ } }


  // ---------- the page round the binder ----------
  // The one way to the app. A creator's code beside it: words, not a thing to press.
  function bar(code) {
    return '<div class="bp-bar">' +
      (code ? '<div class="bp-code" id="code"><small>Creator code</small><b>' + esc(code) + '</b></div>' : '') +
      '<a class="bp-get k-pour" href="' + STORE + (code ? 'c-' + code : 'binder') + '&amp;mt=8"><span>' + (android ? 'Get notified' : 'Get Tracka') + '</span></a></div>';
  }
  var LOCK = '<a class="bp-lock" href="/" aria-label="Tracka home" translate="no"><svg viewBox="207 216 610 610" aria-hidden="true"><defs><linearGradient id="bp-t" x1="0" y1="0" x2=".7" y2="1"><stop stop-color="#f9a9b8"/><stop offset="1" stop-color="#e8607a"/></linearGradient></defs>' +
    '<path d="M222 235.2C222 230.05 226.05 226 231.2 226L792.8 226C797.95 226 802 230.05 802 235.2L802 378.8C802 383.95 797.95 388 792.8 388L690.1 388C642.44 388 605 425.44 605 473.1L605 564L419 611L419 473.1C419 425.44 381.56 388 333.9 388L231.2 388C226.05 388 222 383.95 222 378.8Z" fill="url(#bp-t)"/>' +
    '<path d="M605 618L605 806.8C605 811.95 600.95 816 595.8 816L428.2 816C423.05 816 419 811.95 419 806.8L419 665Z" fill="#e6465a"/></svg><span>Tracka</span></a>';

  function mount(html) {
    var old = document.getElementById('bp-root');
    if (old) old.parentNode.removeChild(old);
    var root = document.createElement('div');
    root.id = 'bp-root';
    root.innerHTML = html;
    document.body.insertBefore(root, document.body.firstChild);
    return root;
  }

  // No binder to show: a shut one with nothing on it, and why.
  function blank(line, more) {
    document.title = 'Tracka';
    place();
    var root = mount('<main class="bp-main bp-gone">' + LOCK + '<div class="bp-miss"><div class="bp-spread" data-cover="bubblegum" aria-hidden="true">' + coverFront('', null, null) + '</div><h1 class="bp-name">' + line + '</h1>' + (more || '') + '</div>' + bar(null) + '</main>');
    dress(root.querySelector('.bp-spread'), null);
    return root;
  }
  // Not there, or not to be seen.
  function miss() {
    blank('This binder isn’t public');
    track('web_binder_missing', {});
  }
  // It may well be there: it couldn't be fetched. why: offline (no answer at all), slow, status (the server's, with its number) or answer (one that makes no sense).
  function fail(why, status) {
    blank('Couldn’t load this binder', '<button type="button" class="bp-again k-btn">Try again</button>').querySelector('.bp-again').addEventListener('click', load);
    track('web_binder_failed', { reason: why, status: status || null });
  }

  // ---------- the binder ----------
  function show(data) {
    var owner = data.owner, b = data.binder;
    var ownerName = str(owner.name, 60) || handle;
    var name = str(b.name, 120) || 'Binder';
    var kind = b.kind === 'master' ? 'master' : 'custom';
    GRID = gridOf(b.pagePockets);
    var code = data.creator && typeof data.creator.code === 'string' && /^[A-Za-z0-9-]{1,30}$/.test(data.creator.code) ? data.creator.code.toUpperCase() : null;
    // The pages that hold a card of theirs are all the server sends, so that is what the pager counts (12-08); and
    // since 12-23 the ones that hold only a picture, each in its place. Pictures are on a person's own binders only.
    var arts = kind === 'custom' ? artByPage(data.art) : {};
    var pages = (Array.isArray(data.pages) ? data.pages : []).filter(function (p) { return p && Array.isArray(p.pockets); })
      .map(function (p, i) { var n = num(p.index); return { index: n === null ? i : n, pockets: p.pockets, name: p.name }; });
    Object.keys(arts).forEach(function (k) {
      if (!pages.some(function (p) { return p.index === +k; })) pages.push({ index: +k, pockets: [] });
    });
    pages.sort(function (p, q) { return p.index - q.index; });
    if (!pages.length) pages = [{ index: 0, pockets: [] }];

    var cards = num(b.cards) || 0, total = num(b.total);
    var stat = kind === 'master' && total != null ? count(cards) + '/' + count(total) + ' cards' : count(cards) + (cards === 1 ? ' card' : ' cards');

    var avatar = url(owner.avatar);
    var letter = (Array.from ? Array.from(ownerName)[0] : ownerName.charAt(0)).toUpperCase();

    document.title = name + ' by ' + ownerName + ' · Tracka';
    var root = mount(
      '<main class="bp-main">' + LOCK +
        '<div class="bp-title"><h1 class="bp-name">' + esc(name) + '</h1>' +
          '<p class="bp-line"><b>' + esc(ownerName) + '</b><span>&nbsp;· ' + esc(stat) + '</span></p></div>' +
        '<div class="bp-av" aria-hidden="true">' + (avatar ? '<img src="' + esc(avatar) + '" alt="">' : esc(letter)) + '</div>' +
        '<div class="bp-book"><div class="bp-stage"><div class="bp-spread" id="bp-spread" data-cover="' + color(b.color) + '"></div></div>' +
        '<nav class="bp-flip bp-off" aria-label="Pages">' +
          '<button type="button" class="bp-prev k-round" aria-label="Previous page"><i class="k-i k-i-left"></i></button>' +
          '<span class="bp-count" aria-hidden="true"></span><span class="bp-sr" aria-live="polite"></span>' +
          '<button type="button" class="bp-next k-round" aria-label="Next page"><i class="k-i k-i-right"></i></button>' +
        '</nav></div>' + bar(code) +
      '</main>');

    var av = root.querySelector('.bp-av img');
    if (av) av.addEventListener('error', function () { av.parentNode.textContent = letter; });

    // The name, never cut: a long one shrinks a little, then takes two lines (up to four on a desk), smaller only if it must. binder.css .bp-two
    // keeps the header as tall, so nothing under it moves.
    var title = root.querySelector('.bp-name');
    function fitTitle() {
      title.style.fontSize = '';
      title.parentNode.classList.remove('bp-two');
      var big = desk(), size = parseFloat(getComputedStyle(title).fontSize), fits = title.clientWidth / title.scrollWidth;
      if (!big) {
        if (title.scrollWidth <= title.clientWidth + 0.5) return;
        if (fits >= 0.85) { title.style.fontSize = px(size * fits * 0.985); return; }
        title.parentNode.classList.add('bp-two');
        size *= 0.8;
      }
      for (; ; size -= 0.5) {
        title.style.fontSize = px(size);
        if (size <= 13 || title.offsetHeight <= parseFloat(getComputedStyle(title).lineHeight) * (big ? 4 : 2) + 1) return;
      }
    }
    fitTitle();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fitTitle(); fit(); });
    var stage = root.querySelector('.bp-stage'), spread = root.querySelector('#bp-spread');
    dress(spread, b.color);
    var flip = root.querySelector('.bp-flip'), countEl = root.querySelector('.bp-count'), srEl = root.querySelector('.bp-sr');
    var prev = root.querySelector('.bp-prev'), next = root.querySelector('.bp-next');
    var logo = coverLogo(b), pic = picture(b.cover);
    // shut: the binder is closed on its cover (how every link opens, 12-03). busy: the cover is moving.
    var at = 0, w = 0, openX = 0, slim = 1, shut = true, busy = false, stale = false, opened = false;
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
        missing: p.missing === true, value: num(p.value),
        version: p.version === 'Reverse' || p.version === 'Holo' ? p.version : null, foil: p.foil === 'reverse' || p.foil === 'holo' ? p.foil : null
      };
    }
    // A reverse holo or a holo in a pocket of its own whose picture is the card's usual one: its foil, drawn (the app's version-mark.tsx). Never a word on a card.
    function foilOf(p) { return p.foil ? '<b class="bp-foil bp-foil-' + p.foil + (p.missing ? ' bp-faint' : '') + '"></b>' : ''; }
    function called(p) { return p.name + (p.version === 'Reverse' ? ', reverse holo' : p.version === 'Holo' ? ', holo' : ''); }

    // A pocket of 2 by 2 is wider than the catalog's small picture: the middle one takes its place once it is in (next/lib/card-art.ts pocketPicture).
    function finer(src) { return GRID.cols === 2 && /^https:\/\/images\.scrydex\.com\/pokemon\/[^/?]+\/small$/.test(src) ? src.replace(/small$/, 'medium') : null; }

    // The pictures on page i that load, its pockets with a card, and the piece in a pocket.
    var gone = {};
    function piecesOf(i) { return (arts[pages[i].index] || []).filter(function (a) { return !has(gone, a.image); }); }
    // page-art.tsx `laid`: the whole picture from the top left of what it is drawn in, a hair larger all round.
    function laid(a, f, dx, dy) {
      return '<img class="bp-pic" src="' + esc(a.image) + '" alt="" draggable="false" style="left:' + px(f.left - dx - 0.5) + ';top:' + px(f.top - dy - 0.5) + ';width:' + px(f.width + 1) + ';height:' + px(f.height + 1) + '">';
    }

    // Page i's sleeves, and over them the cells of its linked pictures. live: the page you're on (a card
    // is a button); otherwise a drawing of it on a turning leaf, nothing to tap or read.
    function pocketsHTML(i, live) {
      var pockets = pages[i].pockets, pieces = piecesOf(i), p = w * GRID.pocket, html = '', cells = '', under = '', n;
      var holds = function (k) { return !!pocketOf(pockets[k]); };
      var on = onSheet(pieces, holds), over = function (k) { return holds(k) && on.indexOf(k) < 0; };
      var art = [];
      for (n = 0; n < GRID.n; n++) if (!over(n) && pieceAt(pieces, n)) art.push(n);
      var line = Math.max(1 / DPR, snap(p * 0.008)), round = (p * 0.055).toFixed(2) + 'px';
      for (n = 0; n < GRID.n; n++) {
        var card = pocketOf(pockets[n]), a = pieceAt(pieces, n), col = n % GRID.cols, row = Math.floor(n / GRID.cols);
        var pos = 'left:' + pct(GRID.pad + col * GRID.step) + ';top:' + pct(GRID.pad + row * GRID.stepY);
        var linked = a && !over(n) && a.links.some(function (s) { return seamPockets(s).indexOf(n) >= 0; });
        var frame = a && pocketArtFrame(a.crop, n, p, a.align);
        var inside = (a && (!linked || card) ? '<i class="bp-art">' + laid(a, frame, 0, 0) + '</i>' : '') +
          (card && card.image ? '<img src="' + esc(card.image) + '" alt="" decoding="async" draggable="false"' + (card.missing ? ' class="k-miss"' : '') + '>' +
            (finer(card.image) ? '<img class="bp-fine bp-wait' + (card.missing ? ' k-miss' : '') + '" src="' + esc(finer(card.image)) + '" alt="" decoding="async" draggable="false">' : '') + '<i></i>' + foilOf(card) : '');
        html += card && live ? '<button type="button" class="k-pk" data-i="' + n + '" style="' + pos + '" aria-label="' + esc(called(card)) + (card.missing ? ', missing' : '') + '">' + inside + '</button>'
          : '<div class="k-pk" style="' + pos + '">' + inside + '</div>';
        if (!linked) continue;
        var links = a.links.filter(function (s) { var two = seamPockets(s); return a.slots.indexOf(two[0]) >= 0 && a.slots.indexOf(two[1]) >= 0 && !over(two[0]) && !over(two[1]); });
        // Its four sides on whole pixels of the screen, counted from the binder's own corner.
        var c = linkCell(n, links, art, line / p), x = (FRAME + GRID.pad + col * GRID.step) * w, y = (FRAME + GRID.pad + row * GRID.stepY) * w;
        var l = snap(x + c.x * p), t = snap(y + c.y * p), r = snap(x + (c.x + c.w) * p), bt = snap(y + (c.y + c.h) * p), goes = c.on;
        var corners = [goes.top || goes.left, goes.top || goes.right, goes.bottom || goes.right, goes.bottom || goes.left].map(function (q) { return q ? '0' : round; }).join(' ');
        var turn = function (u, wide, high) { return '<b class="bp-turn" style="' + u.x + ':0;' + u.y + ':0;width:' + wide + ';height:' + high + '"></b>'; }, ln = 'var(--ln)';
        var cell = '<i class="bp-cell k-lk" style="--ln:' + (line + 0.02).toFixed(3) + 'px;left:' + px(l - FRAME * w) + ';top:' + px(t - FRAME * w) + ';width:' + px(r - l) + ';height:' + px(bt - t) + ';border-radius:' + corners + '">' +
          laid(a, frame, l - x, t - y) +
          '<b class="bp-fold" style="background:' + folds(goes) + '"></b>' +
          '<b class="bp-rim" style="border-width:' + ['top', 'right', 'bottom', 'left'].map(function (q) { return goes[q] ? '0' : ln; }).join(' ') + '"></b>' +
          c.turns.map(function (u) { return (u.up === null ? '' : turn(u, ln, 'calc(' + ln + ' + ' + px(u.up * p) + ')')) + (u.along === null ? '' : turn(u, 'calc(' + ln + ' + ' + px(u.along * p) + ')', ln)); }).join('') + '</i>';
        if (card) under += cell; else cells += cell;
      }
      return under + html + cells;
    }
    // A picture not in yet leaves its pockets empty, lines and all; one that won't load is gone for good.
    function nodeOf(html) {
      var d = document.createElement('div');
      d.innerHTML = html;
      var node = d.firstChild;
      [].forEach.call(node.querySelectorAll('img'), function (img) {
        var own = img.classList.contains('bp-pic') ? img.parentNode : null;
        if (own && !(img.complete && img.naturalWidth)) {
          own.classList.add('bp-wait');
          img.addEventListener('load', function () { own.classList.remove('bp-wait'); });
        }
        if (img.classList.contains('bp-fine')) {
          var small = img.previousSibling, swap = function () { img.classList.remove('bp-wait'); if (small.parentNode) small.parentNode.removeChild(small); };
          if (img.decode) img.decode().then(swap, function () { /* the small one stays */ });
          else img.addEventListener('load', swap);
        }
        img.addEventListener('error', function () {
          if (own) gone[img.getAttribute('src')] = 1;
          var out = own || img;
          if (out.parentNode) out.parentNode.removeChild(out);
        });
      });
      return node;
    }
    // One page as a sheet (BinderSheet): its bound margin into the fold, its pockets, the shade by the hinge and the light over it.
    function sheet(i, live) {
      return '<div class="k-pg">' + pocketsHTML(i, live) + '<i class="k-hs"></i><i class="k-gl"></i>' + (live ? '' : '<i class="k-sn"></i>') + '</div>';
    }
    // The page you're on, lying on the right.
    function livePage(i) { return nodeOf('<div class="bp-page k-fr">' + sheet(i, true) + '</div>'); }
    // Page i as a leaf hinged on the spine. Front: the page as it lies on the right. Back: the same sheet lying on the
    // left (SheetBack). t: 0 flat on the right .. 1 lying on the left.
    function leafOf(i, t) {
      var leaf = nodeOf('<div class="bp-pl k-l" aria-hidden="true"><div class="k-fr">' + sheet(i, false) + '</div>' +
        '<div class="k-bk"><div class="k-pg">' + pocketsHTML(i, false) + '</div></div></div>');
      poseLeaf(leaf, t);
      return leaf;
    }
    // A leaf t of the way over: REST x t degrees, its front up until it's edge-on.
    function poseLeaf(leaf, t) {
      var deg = t * REST;
      leaf.style.transform = leafAt(w, deg);
      leaf.firstChild.style.opacity = deg < EDGE ? '1' : '0';
      leaf.lastChild.style.opacity = String(backOn(deg));
      leaf.querySelector('.k-sn').style.transform = sheenAt(deg);
    }
    // How many pages lie under the one on top, counted through a turn, so the pile thins toward the back.
    function pile(under) {
      var n = Math.min(2, Math.max(0, under)), s = spread.querySelectorAll('.bp-base .k-sh');
      return [
        [s[0], { transform: 'translate(' + (0.475 * n).toFixed(3) + '%,' + (0.35 * n * PAGE_H / (PAGE_H - GRID.less)).toFixed(3) + '%)' }],
        [s[1], { opacity: Math.max(0, n - 1) }], [s[2], { opacity: Math.min(1, n) }]
      ];
    }
    function setPile(under) { pile(under).forEach(function (x) { for (var k in x[1]) x[0].style[k] = x[1][k]; }); }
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
      spread.style.setProperty('--w', w + 'px');
      // the pager: one row as wide as the binder, under the open page
      flip.style.width = px(slim < 1 && !desk() ? Math.min(w, window.innerWidth - 32) : w);
      flip.style.transform = 'translateX(' + px(slim < 1 && !desk() ? 0 : openX) + ')';
      spread.innerHTML = '<div class="bp-binder"' + (GRID.n === 9 ? '' : ' style="--p:' + pct(GRID.pocket) + ';--ph:' + pct(GRID.pocket * R) + '"') + '>' + BASE + '<div class="bp-page"></div>' +
        // the shadow a turning page throws on the page it uncovers, and the one the cover throws as it lifts
        '<i class="k-ct bp-unc"></i><i class="k-ct bp-cast"></i>' +
        // the front cover: a real button, closed over the page, hinged on the spine; open, it
        // stands on the left at rest, under the pages turned over it (pose(), lift())
        '<button type="button" class="bp-leaf k-l" aria-label="Open binder"><span class="k-fr">' + coverFront(name, logo, pic) + '</span><span class="k-bk">' + COVER_BACK + '</span></button></div>';
      var slot = el('.bp-page');
      slot.parentNode.replaceChild(livePage(at), slot);
      leftEl = !shut && at > 0 ? leafOf(at - 1, 1) : null;
      if (leftEl) el('.bp-binder').insertBefore(leftEl, el('.bp-unc'));
      coverArt();
      pose();
      ahead();
    }

    // The logo and the picture as they arrive. A picture that won't load is gone, and with none left the
    // cover is the plain coloured one.
    function coverArt() {
      var lg = el('.k-cg img');
      if (lg) arrive(lg, function () { if (lg.parentNode) lg.parentNode.removeChild(lg); });
      var imgs = spread.querySelectorAll('.k-ci img'), left = imgs.length;
      [].forEach.call(imgs, function (img) {
        arrive(img, function () {
          if (!img.parentNode) return;
          img.parentNode.removeChild(img);
          if (--left) return;
          pic = null;
          el('.bp-leaf').firstChild.innerHTML = coverFront(name, logo, null);
          coverArt();
          fit();
        });
      });
    }
    function arrive(img, lost) {
      var shown = function () { img.classList.add('on'); };
      if (img.complete && img.naturalWidth) { shown(); return; }
      img.addEventListener('load', shown);
      img.addEventListener('error', lost);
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
      [at, at + 1, heading() + 1, heading()].forEach(function (i) {
        var pg = pages[i];
        if (!pg) return;
        for (var n = 0; n < GRID.n; n++) {
          var q = pocketOf(pg.pockets[n]);
          if (q && q.image) { fetchPic(q.image); if (finer(q.image)) fetchPic(finer(q.image)); }
        }
        piecesOf(i).forEach(function (a) { fetchPic(a.image); });
      });
    }
    function fetchPic(src) { if (!has(warm, src)) { warm[src] = new Image(); warm[src].src = src; } }

    // Where the binder stands: shut, in the middle; open, to the right.
    function stand(closed) { return standAt(closed ? 0 : REST); }
    // As the cover stands `deg` off the page. 4 by 3 is as wide as its page once the cover is half way up, and pressed to the cover's
    // width while it is shut; its front is drawn that much wider in it (binder.css .bp-low .k-fr), so shut it is itself.
    function standAt(deg) {
      if (slim === 1) return 'translateX(' + px(openX * deg / REST) + ')';
      var p = Math.min(1, deg / REST / 0.55), k = p * p * (3 - 2 * p);
      return 'translateX(' + px(w * (1 - slim) / 2 * (1 - k) + openX * k) + ') scaleX(' + (slim + (1 - slim) * k).toFixed(5) + ')';
    }
    // Everything at rest for `shut`: closed, the cover lies on the page and the binder sits centred;
    // open, the binder slides right and the cover stands on the left, its inside up, a
    // drawing (nothing to tap or focus) under any page turned over it. ‹ on page 1 closes it.
    function pose() {
      var leaf = el('.bp-leaf'), page = el('.bp-page');
      // shut, the board under the cover has the cover's round at the spine, or its colour shows past the corners
      el('.bp-binder').classList.toggle('bp-shut', shut);
      spread.style.transform = shut && slim === 1 ? '' : stand(shut);
      leaf.style.transform = shut ? '' : leafAt(w, REST);
      leaf.style.cursor = shut ? '' : 'default';
      leaf.firstChild.style.opacity = shut ? '' : '0';
      leaf.lastChild.style.opacity = shut ? '' : '1';
      if (shut) { leaf.removeAttribute('tabindex'); leaf.removeAttribute('aria-hidden'); }
      else { leaf.setAttribute('tabindex', '-1'); leaf.setAttribute('aria-hidden', 'true'); }
      lift(shut);
      setPile(last - at);
      if (shut) { page.setAttribute('inert', ''); page.setAttribute('aria-hidden', 'true'); }
      else { page.removeAttribute('inert'); page.removeAttribute('aria-hidden'); }
      flip.classList.toggle('bp-off', shut);
      label();
      if (shut) fit();
    }
    // One line on the cover, like the app: a long name shrinks to 80%, then ends in an ellipsis.
    function fit() {
      var n = el('.k-cn');
      if (!n) return;
      n.style.removeProperty('--fit');
      n.classList.add('bp-bare'); // without the room round it for its glow
      if (n.scrollWidth > n.clientWidth + 0.5) n.style.setProperty('--fit', Math.max(0.8, n.clientWidth / n.scrollWidth).toFixed(3));
      n.classList.remove('bp-bare');
    }
    // The cover on top of everything in the binder (closed, and while it swings), or over the board only,
    // under the pages lying on the left (open, at rest). Moved only when it's somewhere else, so a
    // focused cover keeps its focus.
    function lift(top) {
      var binder = el('.bp-binder'), leaf = el('.bp-leaf'), base = el('.bp-base');
      if (top && binder.lastChild !== leaf) binder.appendChild(leaf);
      if (!top && base.nextSibling !== leaf) binder.insertBefore(leaf, base.nextSibling);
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

    // A leaf going from one angle to another: its keyframes and those of all that moves with it, laid along the turn so one ease
    // moves them together. The faces swap where it is edge-on: the front goes at once, the back comes in over FADE degrees. Not left to
    // backface-visibility: WebKit (Safari, and the in-app browsers on iPhone) drew the inside of the cover from the first frame.
    function along(from, to, f) {
      var n = Math.max(2, Math.ceil(Math.abs(to - from) / 4)), out = [];
      for (var k = 0; k <= n; k++) { var o = f(from + (to - from) * k / n); o.offset = k / n; out.push(o); }
      return out;
    }
    function faces(leaf, from, to, opt) {
      var where = function (deg) { return (deg - from) / (to - from); }, front = function (deg) { return deg < EDGE ? 1 : 0; };
      var f = [{ opacity: front(from), offset: 0 }, { opacity: front(to), offset: 1 }];
      var b = [{ opacity: backOn(from), offset: 0 }, { opacity: backOn(to), offset: 1 }];
      if (front(from) !== front(to)) f.splice(1, 0, { opacity: front(from), offset: where(EDGE) }, { opacity: front(to), offset: where(EDGE) });
      var stops = [EDGE, EDGE + FADE].filter(function (d) { return where(d) > 0 && where(d) < 1; });
      if (to < from) stops.reverse();
      b.splice.apply(b, [1, 0].concat(stops.map(function (d) { return { opacity: backOn(d), offset: where(d) }; })));
      return [leaf.firstChild.animate(f, opt), leaf.lastChild.animate(b, opt)];
    }

    // The cover swings open on its spine (motion.ts binderOpen, binderClose; binder-frame.tsx TURN.swing) and the binder
    // slides right to make room for it on the left; it lands at rest, where pose() holds it.
    var OPEN_MS = 480, CLOSE_MS = 340, SWING = 'cubic-bezier(.45,.03,.55,.97)', EASE = 'cubic-bezier(.42,0,.6,.92)';
    function swing(from, to, ms, done) {
      var leaf = el('.bp-leaf'), opt = { duration: ms, easing: SWING, fill: 'both' }, opening = to > from;
      el('.bp-binder').classList.add('bp-swing');
      var anims = faces(leaf, from, to, opt).concat([
        spread.animate(along(from, to, function (deg) { return { transform: standAt(deg) }; }), opt),
        el('.k-os').animate([{ opacity: opening ? 0 : 1 }, { opacity: opening ? 1 : 0 }], opt),
        el('.bp-cast').animate(along(from, to, castAt), opt),
        leaf.animate(along(from, to, function (deg) { return { transform: leafAt(w, deg) }; }), opt)
      ]);
      anims[anims.length - 1].onfinish = function () {
        // landed: its last frame is pose()'s rest, so the styles underneath take over unseen
        anims.forEach(function (a) { a.cancel(); });
        el('.bp-binder').classList.remove('bp-swing');
        done();
      };
    }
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
      pose(); // the open layout, the cover at rest; the swing rides over it and ends on the same pose
      onward();
      focused = false;
      lift(true); // over the page while it swings
      swing(0, REST, OPEN_MS, function () { lift(false); done(); });
    }
    function closeBook() {
      if (shut || busy) return;
      var focused = document.activeElement === prev;
      shut = true;
      var done = function () { settled(); if (focused) el('.bp-leaf').focus(); };
      if (!motion) { pose(); done(); return; }
      busy = true;
      if (calm()) { fade(pose, done); return; }
      pose(); // the closed layout, the cover on top; it swings back over the page
      swing(REST, 0, CLOSE_MS, done);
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
      T.under0 = last - (dir > 0 ? T.from : T.to); // the pages under it when it lies flat on the right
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
    // Everything that goes with a leaf `t` of the way over.
    function paint(T) {
      poseLeaf(T.leaf, T.t);
      var c = castAt(T.t * REST), u = el('.bp-unc');
      u.style.opacity = c.opacity;
      u.style.transform = c.transform;
      setPile(T.under0 - T.t);
    }
    // The leaf from where it is to `to` (0 or 1), and with it the light on it, its shadow and the pile under it.
    function play(T, to, ms, easing) {
      var from = T.t;
      if (from === to) { land(T); return; }
      var a = from * REST, b = to * REST, opt = { duration: ms, easing: easing, fill: 'forwards' };
      T.anims = [
        T.leaf.animate(along(a, b, function (deg) { return { transform: leafAt(w, deg) }; }), opt),
        T.leaf.querySelector('.k-sn').animate(along(a, b, function (deg) { return { transform: sheenAt(deg) }; }), opt),
        el('.bp-unc').animate(along(a, b, castAt), opt)
      ].concat(faces(T.leaf, a, b, opt));
      // only the last pages of a binder thin the pile
      if (T.under0 - 1 < 2) {
        pile(T.under0).forEach(function (x, n) { T.anims.push(x[0].animate(along(a, b, function (deg) { return pile(T.under0 - deg / REST)[n][1]; }), opt)); });
      }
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
      var T = tc.T, progress = tc.q, fling = T.dir > 0 ? -v : v;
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
        // held where it was taken, never nearer the fold than half the page (binder-frame.tsx TURN.lever); a page off the left has no such place
        tc.grab = dx;
        tc.across = (dir > 0 ? Math.min(w, Math.max(w * 0.5, tc.x - el('.bp-binder').getBoundingClientRect().left)) : w * 0.8) * (1 - Math.cos(REST * Math.PI / 180));
        tc.T = startTurn(dir, 0, true);
      }
      if (e.cancelable) e.preventDefault(); // the page is the finger's now: no scroll or bounce under it
      var T = tc.T;
      tc.q = clamp01((T.dir > 0 ? -1 : 1) * (dx - tc.grab) / tc.across);
      T.t = dragTurn(T.dir > 0 ? tc.q : 1 - tc.q);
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
      touch = { el: tg, id: p.identifier, x: p.clientX, y: p.clientY, trail: [[p.clientX, e.timeStamp]], mode: null, T: null, q: 0 };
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
      // the small picture is there already: it stands in until the large one is
      var big = p.image && /\/small$/.test(p.image) ? p.image.replace(/\/small$/, '/large') : null;
      var line = [p.set, p.number ? '#' + p.number : null, p.version === 'Reverse' ? 'Reverse holo' : p.version].filter(Boolean).join(' · ');
      lb.setAttribute('aria-label', called(p));
      lb.innerHTML =
        '<button type="button" class="bp-lb-x k-round" aria-label="Close"><i class="k-i k-i-x"></i></button>' +
        '<figure>' + (p.image ? '<div class="bp-big' + (p.missing ? ' bp-gh' : '') + '"><img src="' + esc(p.image) + '" alt="">' + (big ? '<img src="' + esc(big) + '" alt="">' : '') + foilOf(p) + '</div>' : '') +
          '<figcaption><b>' + esc(p.name) + '</b>' + (line ? '<span>' + esc(line) + '</span>' : '') +
          (p.value != null ? '<span class="bp-worth">' + esc(money(p.value, true)) + '</span>' : '') + '</figcaption></figure>';
      [].forEach.call(lb.querySelectorAll('img'), function (img) { img.addEventListener('error', function () { if (img.parentNode) img.parentNode.removeChild(img); }); });
      lb.hidden = false;
      requestAnimationFrame(function () { requestAnimationFrame(function () { lb.classList.add('on'); }); });
      lb.querySelector('.bp-lb-x').focus();
      // out of its pocket and up, as the app opens one
      var it = lb.querySelector('.bp-big');
      if (!it || !motion || calm()) return;
      var a = from.getBoundingClientRect(), z = it.getBoundingClientRect();
      if (!a.width || !z.width) return;
      it.animate([{ transformOrigin: '0 0', transform: 'translate(' + px(a.left - z.left) + ',' + px(a.top - z.top) + ') scale(' + (a.width / z.width).toFixed(4) + ')' }, { transformOrigin: '0 0', transform: 'none' }], { duration: 360, easing: 'cubic-bezier(.2,.9,.3,1)' });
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
      var btn = e.target.closest && e.target.closest('button.k-pk');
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
    function measure() { var p = place(); w = p.w; openX = p.x; slim = p.slim || 1; spread.style.setProperty('--slim', slim); }
    // 4 by 3 is a row shorter (binder.css .bp-low).
    if (GRID.less) { root.querySelector('.bp-book').classList.add('bp-low'); spread.style.setProperty('--less', pct(GRID.less)); }
    measure();
    draw();
    window.addEventListener('resize', function () {
      var n = place();
      fitTitle();
      if (Math.abs(n.w - w) <= 2 && Math.abs(n.x - openX) <= 2) return;
      measure();
      stopNudge();
      if (busy || now) stale = true; else draw();
    });
    if (motion && !calm()) nudgeTimer = setTimeout(function () {
      if (!shut || busy) return;
      nudge = el('.bp-leaf').animate([
        { transform: leafAt(w, 0), easing: 'cubic-bezier(.3,0,.2,1)' },
        { transform: leafAt(w, 26), offset: 0.4, easing: 'cubic-bezier(.5,0,.3,1)' },
        { transform: leafAt(w, 0) }
      ], { duration: 1000 });
      nudge.onfinish = function () { nudge = null; };
    }, 1400);

    track('web_binder_view', { handle: handle, slug: slug, kind: kind, creator: code });
  }

  // While the binder loads: its closed cover's shape, where the cover will be, quiet. No spinner,
  // no words, and nothing moves when the binder arrives.
  function wait() {
    mount('<main class="bp-main bp-sk" aria-busy="true">' + LOCK +
      '<div class="bp-title" aria-hidden="true"><div class="bp-name"><i class="bp-ph" style="width:5.6em"></i></div><p class="bp-line"><i class="bp-ph" style="width:8em"></i></p></div>' +
      '<div class="bp-av" aria-hidden="true"></div>' +
      '<div class="bp-book"><div class="bp-stage"><div class="bp-spread" style="--w:' + place().w + 'px"><i class="bp-ghost"></i></div></div>' +
      '<div class="bp-flip bp-off"></div></div></main>');
  }

  function load() {
    if (!valid) { miss(); return; }
    wait();
    var ctl = window.AbortController ? new AbortController() : null, slow = false, status = 0;
    var timer = ctl ? setTimeout(function () { slow = true; ctl.abort(); }, 12000) : 0;
    fetch(API + '?handle=' + encodeURIComponent(handle) + '&slug=' + encodeURIComponent(slug), ctl ? { signal: ctl.signal } : {})
      .then(function (r) { status = r.status; if (!r.ok) throw new Error('status'); return r.json(); })
      .then(function (d) {
        clearTimeout(timer);
        if (!d || typeof d !== 'object' || !d.owner || !d.binder || typeof d.owner !== 'object' || typeof d.binder !== 'object') throw new Error('shape');
        show(d);
      })
      .catch(function () {
        clearTimeout(timer);
        if (status === 404) miss();
        else if (slow) fail('slow');
        else if (!status) fail('offline');
        else if (status >= 200 && status < 300) fail('answer', status);
        else fail('status', status);
      });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', load);
  else load();
})();
