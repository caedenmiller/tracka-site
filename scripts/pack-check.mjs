#!/usr/bin/env node
// Checks for the first-visit pack's loader and page handling (11-11 review),
// headless, against this checkout served on a local port. Each one failed
// before its fix on branch site-pack:
//   J  TikTok (11-25, the hold): a store tap opens the hold sheet in place, its button the store link with the
//      tapped ct; a tap on that button shakes it and goes nowhere; Safari on an old ?app= address still goes to the store
//   A  Android: hero Get notified tapped first, so no pack (and a waitlist
//      sheet built before the pack is never inert)
//   B  closing puts a scrolled page back at once (no smooth glide)
//   C  a ?pack=1 preview's store tap says ct=pack-preview
//   D  first visit: shown once, flag set, delay_ms real, nothing on reload
//   E  slow pictures and a dragging finger: never opens under the finger
//   G  no tap, at any moment, reaches the page or a hero clip behind the pack (11-11: a tap
//      on the pack sometimes brought up the video player on his iPhone)
//   I  the seen flag is set at the results or by X / Esc, never by a page leave mid-pack; one
//      back stays in the pack; closing drops our history entry
//   H  no video takes a tap or opens a player, pack or no pack; the reel still turns on a swipe
//   F  one tap opens the pack (11-11: TikTok's swipe took the tear); no drag is read in TikTok
//      and the Tap to open cue is gone within 200 ms of that tap, for good
//   K  the results (his pick 11-16): Tracka's row with the foil Download on the App Store button, ct=pack, inside 375 px
//      (Android: Coming to Android, Notify me, no Apple mark)
//   M  a creator page (/go/<code>/) hands off from TikTok to the store like the site (11-24)
//   L  a close at the results leaves the white bar: ct=packbar, web_pack_bar_shown once, the tap counted; Android's
//      waitlist; TikTok hands off ?app=packbar and Safari on it goes to the store with ct=packbar
//   N  tracking (11-25): every event carries entry_source and entry_path, kept for the whole tab; a TikTok hold sends
//      web_tiktok_hold, and TikTok leaving after it sends web_tiktok_hold_left + web_app_store_opened via hold; an
//      iPhone Safari tap, a /go redirect and the old handoff send web_app_store_opened; WebKit sends nothing real
//   P-V  public binder pages (11-26), b/index.html at /b/?u=<handle>&b=<slug> since 12-02 (the old /@<handle>/<slug>
//      on 404.html forwards there), with the public-binder function routed to fixtures:
//      P renders (name, stat line, 9 pockets, flipper, swipe, keys, lightbox); Q the bar's ct and creator code (Android:
//      the waitlist); R TikTok opens the hold sheet with the creator's code; S a miss is the dark state with the bar;
//      T any other unknown address is still the plain 404; U user text stays text; V values only when sent;
//      W 404.html and b/index.html preview as "Tracka binder" (og tags, read without script), the tab says Page not found
//      off a binder route; X (12-02) a binder answers 200, and /@handle/slug forwards to /b/ keeping its query and hash;
//      Y (12-03) a link opens on the closed cover (colour, logo, name), a tap, Enter or a swipe left opens it to page 1
//      (one web_binder_opened), ‹ on page 1 closes it, the cover's shape stands in while it loads, Reduce Motion fades
//      Z (12-03) pages turn like the app's: a leaf on the spine, 520 ms on its ease, landing on the left; back the same
//      way; taps made mid-turn queue and land where they point; ‹ queued past page 1 closes; a finger drags the page
//      and a slow let-go springs back, a long or quick one turns; Reduce Motion fades; nothing left moving at rest
//      AA (12-08) his phone test: the pager is one row as wide as the binder that never squishes (320, 375, 430), a screen
//      reader hears Page 1 of 2, Happiny, the header counts the pages shown; real touches (Chromium's touch input) turn
//      the page from a card's picture, a flick while a page lands queues, a swipe beside the binder turns it
//      AB (12-09) his phone test: what lies on the left rests as the app's does (122 degrees, its own shape, off the screen's
//      left edge, the binder moved right), the swing lands on that pose, nothing scrolls sideways (320, 390, 440), and a
//      drag that starts on the page lying left turns it back
// Needs Playwright with Chromium and WebKit. Run it from a folder where
// `playwright` is installed (it is loaded from the current folder):
//   node ~/projects/tracka-site-pack/scripts/pack-check.mjs
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, join } from 'node:path';

const { chromium, webkit } = createRequire(join(process.cwd(), 'x.js'))('playwright');
const SITE = new URL('..', import.meta.url).pathname;
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.jpg': 'image/jpeg' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try {
    let body = await readFile(join(SITE, path));
    // The pack is off for visitors since 12-18 (ON in start.js); these checks are about it being on
    if (path === '/pack/start.js') body = String(body).replace('var ON = false;', 'var ON = true;');
    res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }); res.end(body); }
  catch {
    // GitHub Pages answers a page address it doesn't have with 404.html (status 404); the binder pages live on that
    if (!extname(path) || extname(path) === '.html') { res.writeHead(404, { 'Content-Type': 'text/html' }); res.end(await readFile(join(SITE, '404.html'))); }
    else { res.writeHead(404); res.end(); }
  }
}).listen(0, '127.0.0.1');
await new Promise(r => server.once('listening', r));
const BASE = `http://127.0.0.1:${server.address().port}/`;
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
const AND = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36';

let failed = 0;
function check(name, ok, detail) { if (!ok) failed++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  (' + detail + ')' : ''}`); }

async function open(engine, ua, setup) {
  const b = await engine.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, userAgent: ua });
  const events = [];
  // WebKit's sendBeacon skips Playwright's routing, so a WebKit check used to reach the real PostHog (host
  // 127.0.0.1 rows, found 11-25). sendBeacon says no here, track.js falls back to fetch, and the route catches
  // that in every engine: nothing from a check leaves this machine.
  await c.addInitScript(() => { try { Object.defineProperty(Navigator.prototype, 'sendBeacon', { value: () => false, configurable: true }); } catch {} });
  await c.route('**/us.i.posthog.com/**', r => { try { const j = JSON.parse(r.request().postData()); events.push({ event: j.event, _id: j.distinct_id, ...j.properties }); } catch {} r.fulfill({ status: 200, body: '1', headers: { 'Access-Control-Allow-Origin': '*' } }); });
  await c.route('**/functions/v1/**', r => r.fulfill({ status: 200, body: '{}' }));
  if (setup) await setup(c);
  const p = await c.newPage();
  await p.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
  p.on('pageerror', e => check('no page errors', false, e.message));
  return { b, c, p, events };
}
async function toResults(p) {
  await p.keyboard.press('Enter');
  await p.waitForSelector('.tp-skip', { state: 'visible', timeout: 8000 });
  await p.click('.tp-skip');
  await p.waitForSelector('.tp-app', { timeout: 5000 });
  await p.waitForTimeout(400);
}

try {
  { // A
    const { b, p } = await open(chromium, AND);
    await p.goto(BASE, { waitUntil: 'commit' });
    // Tap before the pack's 0.7 s (DOMContentLoaded + 700 ms): as soon as the button exists.
    await p.waitForSelector('.cta-row a.store', { state: 'attached' });
    await p.evaluate(() => document.querySelector('.cta-row a.store').click());
    await p.waitForSelector('.aw-scrim.on');
    await p.click('.aw-close');
    const opened = await p.waitForSelector('.tp', { timeout: 8000 }).then(() => true, () => false);
    check('A  Android: no pack after the hero Get notified', !opened);
    await b.close();
  }
  { // A, the sheet itself: built before the pack, then shown over it
    const { b, p } = await open(chromium, AND);
    await p.goto(BASE + '?pack=1');
    await p.evaluate(() => { document.querySelector('.nav-cta, .close-pill').click(); });
    await p.waitForSelector('.aw-scrim.on');
    await p.click('.aw-close');
    await p.waitForSelector('.tp.on', { timeout: 9000 });
    await toResults(p);
    await p.click('.tp-app');
    await p.waitForSelector('.aw-scrim.on');
    const closes = await p.click('.aw-close', { timeout: 2000 }).then(() => p.waitForFunction(() => !document.querySelector('.aw-scrim.on'), null, { timeout: 2000 })).then(() => true, () => false);
    check('A  Android: the waitlist sheet over the pack closes', closes);
    await b.close();
  }
  { // B
    const { b, p } = await open(webkit, IOS);
    await p.goto(BASE + '?pack=1');
    await p.evaluate(() => window.scrollTo({ top: 1400, behavior: 'instant' }));
    await p.waitForSelector('.tp.on', { timeout: 9000 });
    await p.waitForTimeout(500);
    await p.click('.tp-x');
    const trace = await p.evaluate(async () => { const out = []; const t0 = performance.now(); while (performance.now() - t0 < 700) { out.push(Math.round(window.scrollY)); await new Promise(r => requestAnimationFrame(r)); } return out; });
    const moving = trace.filter(v => v !== 0 && v !== 1400);
    check('B  close puts the page back at once', trace[trace.length - 1] === 1400 && !moving.length, trace.join(' '));
    await b.close();
  }
  { // C
    const { b, p, events } = await open(chromium, IOS);
    await p.goto(BASE + '?pack=1');
    await p.waitForSelector('.tp.on', { timeout: 9000 });
    await toResults(p);
    await p.evaluate(() => document.querySelector('.tp-app').addEventListener('click', e => e.preventDefault()));
    await p.click('.tp-app');
    await p.waitForTimeout(300);
    const taps = events.filter(e => e.event === 'web_store_tap').map(e => e.ct);
    check('C  preview store tap is ct=pack-preview', taps.length === 1 && taps[0] === 'pack-preview', taps.join(','));
    check('C  preview sends no web_pack_* events', !events.some(e => /^web_pack_/.test(e.event)));
    await b.close();
  }
  { // D
    const { b, p, events } = await open(chromium, IOS);
    await p.goto(BASE);
    await p.waitForSelector('.tp.on', { timeout: 12000 });
    const flag = await p.evaluate(() => localStorage.getItem('tv_pack_seen'));
    await p.keyboard.press('Escape');
    await p.waitForTimeout(400);
    const shown = events.find(e => e.event === 'web_pack_shown');
    const declined = events.find(e => e.event === 'web_pack_declined');
    check('D  flag not set by showing alone', flag === null, String(flag));
    check('D  flag set by Esc', (await p.evaluate(() => localStorage.getItem('tv_pack_seen'))) === '1');
    check('D  web_pack_shown delay_ms is real', shown && shown.delay_ms >= 700 && shown.delay_ms !== 700, shown && shown.delay_ms);
    check('D  Esc sends web_pack_declined via esc', declined && declined.via === 'esc' && declined.step === 'sealed');
    await p.reload();
    await p.waitForTimeout(6000);
    check('D  nothing on reload', !(await p.$('.tp')));
    await b.close();
  }
  { // I: an accidental exit keeps the pack; the pull or the X settles it; one back stays in the pack
    const { b, p, events } = await open(chromium, IOS);
    const flag = () => p.evaluate(() => localStorage.getItem('tv_pack_seen'));
    await p.goto(BASE + 'privacy.html');
    await p.goto(BASE);
    await p.waitForSelector('.tp.on', { timeout: 12000 });
    await p.touchscreen.tap(195, 330);
    await p.waitForSelector('.tp-skip', { state: 'visible', timeout: 6000 });
    await p.goBack(); // a back swipe: our entry goes, the pack and the page stay
    await p.waitForTimeout(400);
    check('I  one back keeps the pack and the page', !!(await p.$('.tp.on')) && new URL(p.url()).pathname === '/', p.url());
    await p.reload(); // leaves mid-pack
    await p.waitForTimeout(300);
    const left = events.find(e => e.event === 'web_pack_left');
    check('I  leaving mid-pack sends web_pack_left with the step', left && left.step === 'reveal', left && left.step);
    check('I  flag unset after leaving mid-pack', (await flag()) === null);
    check('I  the pack comes back on the next visit', await p.waitForSelector('.tp.on', { timeout: 12000 }).then(() => true, () => false));
    await toResults(p);
    check('I  flag set at the results', (await flag()) === '1');
    await p.evaluate(() => localStorage.removeItem('tv_pack_seen'));
    await p.goto(BASE + 'privacy.html');
    await p.goto(BASE);
    await p.waitForSelector('.tp.on', { timeout: 12000 });
    await p.waitForTimeout(300);
    await p.click('.tp-x');
    await p.waitForFunction(() => !document.querySelector('.tp'), null, { timeout: 3000 });
    await p.waitForTimeout(500);
    check('I  flag set by the X', (await flag()) === '1');
    check('I  closing drops our history entry and stays on the page', new URL(p.url()).pathname === '/' && (await p.evaluate(() => !history.state)));
    await p.goBack();
    check('I  the next back is the page before', new URL(p.url()).pathname === '/privacy.html', p.url());
    await b.close();
  }
  { // E
    const { b, c, p } = await open(chromium, IOS, c => c.route('**/cards/pack/**', async r => { await new Promise(res => setTimeout(res, 2500)); r.continue(); }));
    await p.goto(BASE);
    await p.waitForFunction(() => !!window.tvPackRun, null, { timeout: 12000 });
    const cdp = await c.newCDPSession(p);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 200, y: 600 }] });
    let under = false;
    for (let i = 0; i < 60; i++) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 200, y: 600 - (i % 20) * 5 }] });
      if (await p.$('.tp')) { under = true; break; }
      await p.waitForTimeout(80);
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    check('E  never opens under a dragging finger', !under);
    check('E  opens once the finger lifts', await p.waitForSelector('.tp.on', { timeout: 6000 }).then(() => true, () => false));
    await b.close();
  }
  { // J: the TikTok handoff. In TikTok a store tap loads ?app=<ct> with the sheet up; in Safari ?app= goes to the store, no pack
    const TT = IOS + ' musical_ly_36.0.0 BytedanceWebview/d8a21c6';
    const store = [];
    let handoffUrl = '', visitId = '';
    const watch = c => c.route('**/apps.apple.com/**', r => { store.push(r.request().url()); r.fulfill({ status: 204 }); }); // 204: the jump does not fire and the page stays
    {
      const { b, p, events } = await open(chromium, TT, watch);
      await p.goto(BASE, { waitUntil: 'commit' });
      await p.waitForSelector('.cta-row a.store', { state: 'attached' });
      await p.waitForSelector('.tt-bar', { timeout: 4000 }).catch(() => {});
      check('J  TikTok: the bar says press and hold', /Press and hold/.test(await p.textContent('.tt-bar').catch(() => '')));
      const before = p.url();
      await p.evaluate(() => document.querySelector('.cta-row a.store').click());
      check('J  TikTok: a store tap opens the hold sheet', await p.waitForSelector('.tt-hold.on', { timeout: 3000 }).then(() => true, () => false));
      check('J  TikTok: no reload, no navigation', p.url() === before, p.url());
      const go = await p.evaluate(() => { const a = document.querySelector('.tt-hold .tt-go'); const r = a.getBoundingClientRect(); return { href: a.href, h: r.height, w: r.width, callout: getComputedStyle(a).webkitTouchCallout, text: a.textContent.trim() }; });
      check('J  TikTok: the held button is the store link with ct=home', /^https:\/\/apps\.apple\.com\/.*[?&]ct=home(&|$)/.test(go.href), go.href);
      check('J  TikTok: the button is big, says Tap and hold, and keeps the iOS link menu', go.h >= 56 && go.w >= 300 && go.text === 'Tap and hold to open' && go.callout !== 'none', JSON.stringify(go));
      await p.evaluate(() => document.querySelector('.tt-hold .tt-go').click());
      await p.waitForTimeout(500);
      check('J  TikTok: a tap on the held button shakes, goes nowhere', p.url() === before && !store.length && await p.$('.tt-go.tt-shake') !== null, p.url());
      const shown = events.find(e => e.event === 'web_tiktok_sheet_shown');
      check('J  TikTok: web_tiktok_sheet_shown carries the ct', shown && shown.ct === 'home', shown && shown.ct);
      check('J  TikTok: web_tiktok_hold_tapped counted', events.some(e => e.event === 'web_tiktok_hold_tapped'));
      await p.click('.tt-x');
      await p.waitForTimeout(400);
      check('J  TikTok: Close hides the sheet', await p.evaluate(() => document.querySelector('.tt-hold').hidden));
      check('J  TikTok: no store navigation', !store.length, store.join(' '));
      await b.close();
    }
    { // an old handoff address opened in TikTok: the hold sheet on load, with its ct; one visit id kept
      const { b, p, events } = await open(chromium, TT, watch);
      await p.goto(BASE + '?app=home&v=web-abc123');
      check('J  TikTok: an old ?app= address opens the hold sheet', await p.waitForSelector('.tt-hold.on', { timeout: 4000 }).then(() => true, () => false));
      check('J  TikTok: no pack on it, nothing marked seen', !(await p.$('.tp')) && (await p.evaluate(() => localStorage.getItem('tv_pack_seen'))) === null);
      handoffUrl = BASE + '?app=home&v=web-abc123';
      visitId = 'web-abc123';
      await b.close();
    }
    { // 11-17: Open in browser hands Safari the handoff address; Safari keeps the same id
      const { b, p, events } = await open(chromium, IOS, watch);
      await p.goto(handoffUrl).catch(() => {});
      await p.waitForTimeout(2500);
      const l = events.find(e => e.event === 'web_tiktok_handoff_landed');
      check('J  Safari: the handoff address keeps the TikTok visit id', l && l._id === visitId && events.every(e => e._id === visitId), l && l._id);
      store.length = 0;
      await b.close();
    }
    {
      const { b, p } = await open(chromium, TT, watch);
      await p.goto(BASE + '?pack=1');
      await p.waitForSelector('.tp.on', { timeout: 9000 });
      await toResults(p);
      const before = p.url();
      await p.click('.tp-app');
      check('J  TikTok: the pack\'s store button opens the hold sheet over the pack', await p.waitForSelector('.tt-hold.on', { timeout: 3000 }).then(() => true, () => false) && p.url() === before && !store.length, p.url());
      check('J  TikTok: the held button carries the pack\'s ct', /[?&]ct=pack-preview(&|$)/.test(await p.evaluate(() => document.querySelector('.tt-go').href)));
      check('J  TikTok: the sheet sits above the pack', await p.evaluate(() => { const r = document.querySelector('.tt-go').getBoundingClientRect(); const el = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !!el && !!el.closest('.tt-go'); }));
      await b.close();
    }
    {
      const { b, p, events } = await open(chromium, IOS, watch);
      await p.goto(BASE + '?app=pack').catch(() => {});
      await p.waitForTimeout(2500);
      check('J  Safari: ?app=pack goes for the store with ct=pack', store.length >= 1 && /[?&]ct=pack(&|$)/.test(store[0]), store[0]);
      check('J  Safari: no pack, nothing marked seen', !(await p.$('.tp')) && (await p.evaluate(() => localStorage.getItem('tv_pack_seen'))) === null);
      check('J  Safari: a Get the app button stays if the jump does not fire', await p.evaluate(() => { const a = document.querySelector('.tt-sheet .tt-get'); return !!a && /ct=pack/.test(a.href) && a.getBoundingClientRect().height >= 44; }));
      const l = events.find(e => e.event === 'web_tiktok_handoff_landed');
      check('J  Safari: web_tiktok_handoff_landed carries the ct', l && l.ct === 'pack', l && l.ct);
      await b.close();
    }
  }
  { // M (11-24): a creator page hands off like the site. In TikTok its badge loads ?app=<its ct> with the code
    // sheet; Safari on that address goes to the store with the creator's ct; a plain Safari visit stays on the page.
    const TT = IOS + ' musical_ly_36.0.0 BytedanceWebview/d8a21c6';
    const GO = BASE + 'go/faithlovesfish/';
    const store = [];
    const watch = c => c.route('**/apps.apple.com/**', r => { store.push(r.request().url()); r.fulfill({ status: 204 }); });
    let handoff = '';
    {
      const { b, p } = await open(chromium, TT, watch);
      await p.goto(GO);
      // 12-26: the creator pages are the front page cut down, the creator in a bar at the foot (scripts/build-go.mjs)
      await p.waitForSelector('a.get', { state: 'attached' });
      check('M  TikTok: the bar holds the creator\'s code beside the button', (await p.textContent('#by #code b')).trim() === 'FAITHLOVESFISH' && await p.isVisible('#by a.get'));
      await p.evaluate(() => document.querySelector('a.get').click());
      check('M  TikTok: a tap on Get the app opens the hold sheet with the code', await p.waitForSelector('.tt-hold.on .tt-code b', { timeout: 3000 }).then(() => true, () => false) && /\/go\/faithlovesfish\/$/.test(p.url()), p.url());
      check('M  TikTok: the code on the sheet is the creator\'s', (await p.textContent('.tt-hold .tt-code b')).trim() === 'FAITHLOVESFISH');
      check('M  TikTok: the held button carries the creator ct', /[?&]ct=c-FAITHLOVESFISH(&|$)/.test(await p.evaluate(() => document.querySelector('.tt-go').href)));
      check('M  TikTok: no store navigation', !store.length, store.join(' '));
      handoff = GO + '?app=c-FAITHLOVESFISH&v=web-abc123';
      await b.close();
    }
    {
      const { b, p } = await open(chromium, IOS, watch);
      await p.goto(handoff).catch(() => {});
      await p.waitForTimeout(2500);
      check('M  Safari: the handoff address goes to the store with the creator ct', store.length >= 1 && /[?&]ct=c-FAITHLOVESFISH(&|$)/.test(store[0]), store[0]);
      check('M  Safari: the code stays on screen with Get the app', await p.evaluate(() => { const b = document.querySelector('.tt-sheet .tt-code b'); const a = document.querySelector('.tt-sheet .tt-get'); return !!b && b.textContent.trim().length > 0 && !!a && /ct=c-FAITHLOVESFISH/.test(a.href); }));
      await b.close();
    }
    {
      store.length = 0;
      const { b, p } = await open(chromium, IOS, watch);
      await p.goto(GO).catch(() => {});
      await p.waitForTimeout(2000);
      check('M  Safari: a plain visit stays on the creator page', !store.length && new URL(p.url()).pathname === '/go/faithlovesfish/', store.join(' '));
      await b.close();
    }
  }
  { // F: a tap opens it; inside TikTok a sideways drag is never read as a tear
    const TT = IOS + ' musical_ly_36.0.0 BytedanceWebview/d8a21c6';
    for (const [name, engine, ua] of [['Safari', webkit, IOS], ['TikTok', chromium, TT]]) {
      const { b, c, p } = await open(engine, ua);
      await p.goto(BASE + '?pack=1');
      await p.waitForSelector('.tp.on', { timeout: 9000 });
      check(`F  ${name}: the cue says Tap to open`, (await p.textContent('.tp-cue')) === 'Tap to open');
      if (name === 'TikTok') {
        const cdp = await c.newCDPSession(p);
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 90, y: 260 }] });
        for (let x = 100; x <= 300; x += 20) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: 260 }] });
        await p.waitForTimeout(300);
        check('F  TikTok: a drag across the pack tears nothing', !(await p.$('.tp-torn')));
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
        await p.waitForTimeout(100);
      }
      { // nothing on the sealed pack moves sideways (a sweeping shine read as "swipe right", 11-11)
        await p.waitForTimeout(1300);
        const drift = await p.evaluate(async () => {
          const seen = new Map(); let worst = 0; const t0 = performance.now();
          while (performance.now() - t0 < 4200) {
            for (const n of document.querySelectorAll('.tp-stage *')) {
              const x = new DOMMatrixReadOnly(getComputedStyle(n).transform).e;
              if (!seen.has(n)) seen.set(n, x);
              worst = Math.max(worst, Math.abs(x - seen.get(n)));
            }
            await new Promise(r => requestAnimationFrame(r));
          }
          return worst;
        });
        const cueMoves = await p.evaluate(() => { const c = document.querySelector('.tp-cue'); return !c || !c.querySelector('.tp-ring') ? ['no ring'] : c.getAnimations({ subtree: true }).flatMap(a => a.effect.getKeyframes().map(k => k.transform || '')).filter(t => /translate|matrix|skew|rotate/.test(t)); });
        check(`F  ${name}: the tap cue only pulses in place`, !cueMoves.length, cueMoves.join(' '));
        check(`F  ${name}: nothing sweeps across the sealed pack`, drift < 0.5 && !(await p.$('.tp-sheen')), drift.toFixed(2) + ' px');
      }
      // The cue goes the instant the pack is touched (a real visit, 11-11: it stayed up while the pack tore and fell)
      await p.evaluate(() => {
        window.__cueGone = new Promise(res => document.addEventListener('pointerdown', () => {
          const t0 = performance.now(), cue = document.querySelector('.tp-cue');
          (function poll() {
            const cs = getComputedStyle(cue);
            if (cs.visibility === 'hidden' || +cs.opacity < 0.02) return res(performance.now() - t0);
            if (performance.now() - t0 > 2000) return res(Infinity);
            requestAnimationFrame(poll);
          })();
        }, { capture: true, once: true }));
      });
      await p.touchscreen.tap(195, 330);
      const cueMs = await p.evaluate(() => window.__cueGone);
      check(`F  ${name}: the cue is gone within 200 ms of the tap`, cueMs <= 200, Math.round(cueMs) + ' ms');
      check(`F  ${name}: one tap opens the pack`, await p.waitForSelector('.tp-skip', { state: 'visible', timeout: 4000 }).then(() => true, () => false));
      check(`F  ${name}: the cue never comes back`, await p.evaluate(() => { const c = document.querySelector('.tp-cue'); return !c || getComputedStyle(c).visibility === 'hidden'; }));
      await b.close();
    }
  }
  { // G: while the pack is up no tap reaches the page behind, and no clip behind plays or goes full screen
    const { b, p } = await open(webkit, IOS);
    await p.addInitScript(() => {
      window.__leaks = [];
      const up = () => !!document.querySelector('.tp');
      const name = n => (n && n.tagName ? n.tagName.toLowerCase() + (n.className && n.className.baseVal === undefined ? '.' + n.className : '') : String(n));
      for (const t of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup', 'click'])
        document.addEventListener(t, e => { if (up() && !(e.target.closest && e.target.closest('.tp, .tp-tick'))) window.__leaks.push(t + ' on ' + name(e.target)); }, true);
      for (const t of ['play', 'playing', 'webkitbeginfullscreen', 'webkitpresentationmodechanged'])
        document.addEventListener(t, e => { if (up() && e.target.tagName === 'VIDEO') window.__leaks.push(t + ' on video'); }, true);
      for (const t of ['fullscreenchange', 'webkitfullscreenchange'])
        document.addEventListener(t, () => { if (document.fullscreenElement || document.webkitFullscreenElement) window.__leaks.push(t); }, true);
    });
    await p.goto(BASE + '?pack=1');
    const probe = when => p.evaluate(w => {
      const t = document.elementFromPoint(195, 330);
      if (!t || !t.closest('.tp')) window.__leaks.push(w + ': the page is on top at the pack');
      for (const v of document.querySelectorAll('video')) if (!v.paused || v.webkitDisplayingFullscreen) window.__leaks.push(w + ': a clip behind is playing');
      for (const c of document.body.children) if (c.tagName !== 'SCRIPT' && !c.matches('.tp, .tt-sheet, .aw-scrim') && (!c.inert || getComputedStyle(c).pointerEvents !== 'none')) window.__leaks.push(w + ': ' + c.tagName.toLowerCase() + ' can take a tap');
    }, when);
    const tapAt = async when => { await probe(when); await p.touchscreen.tap(195, 330); };
    await p.waitForSelector('.tp', { state: 'attached', timeout: 9000 });
    await tapAt('entrance start');
    await p.waitForTimeout(300); await tapAt('0.3 s');
    await p.waitForTimeout(500); await tapAt('0.8 s');
    await p.waitForSelector('.tp-skip', { state: 'visible', timeout: 6000 });
    await p.waitForTimeout(900); await tapAt('after open');
    await p.waitForTimeout(2500); await tapAt('mid cards'); // long enough for the reel behind to want its next clip
    await p.click('.tp-skip');
    await p.waitForSelector('.tp-app', { timeout: 5000 });
    await p.waitForTimeout(400); await tapAt('results');
    await p.waitForTimeout(300);
    const leaks = await p.evaluate(() => window.__leaks);
    check('G  no tap reaches the page or a clip behind the pack', !leaks.length, leaks.slice(0, 4).join('; '));
    await p.click('.tp-x');
    await p.waitForFunction(() => !document.querySelector('.tp'), null, { timeout: 3000 });
    const back = await p.evaluate(() => Array.prototype.every.call(document.body.children, c => !c.inert && getComputedStyle(c).pointerEvents !== 'none'));
    check('G  the page takes taps again after close', back);
    await b.close();
  }
  { // H: no pack. A tap on a hero clip never reaches the video and never opens a player; a swipe over one still turns the reel
    const { b, p } = await open(webkit, IOS);
    await p.addInitScript(() => {
      window.__vid = [];
      for (const t of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'click'])
        document.addEventListener(t, e => { if (e.target.tagName === 'VIDEO') window.__vid.push(t + ' on video'); }, true);
      for (const t of ['webkitbeginfullscreen', 'webkitpresentationmodechanged', 'fullscreenchange', 'webkitfullscreenchange'])
        document.addEventListener(t, e => { if (e.target.tagName === 'VIDEO' || document.fullscreenElement || document.webkitFullscreenElement) window.__vid.push(t); }, true);
    });
    await p.goto(BASE + '?nopack');
    await p.waitForTimeout(1200);
    const vids = await p.evaluate(() => Array.prototype.map.call(document.querySelectorAll('video'), v => {
      const r = v.getBoundingClientRect();
      return { x: Math.min(innerWidth - 6, Math.max(6, r.left + r.width / 2)), y: Math.min(innerHeight - 6, Math.max(6, r.top + r.height / 2)), pe: getComputedStyle(v).pointerEvents, controls: v.controls, inline: v.playsInline || v.hasAttribute('playsinline') };
    }));
    check('H  every video ignores taps, has no controls, plays inline', vids.length >= 3 && vids.every(v => v.pe === 'none' && !v.controls && v.inline), JSON.stringify(vids.map(v => v.pe)));
    for (const v of vids) { await p.touchscreen.tap(v.x, v.y); await p.waitForTimeout(900); }
    const bad = await p.evaluate(() => window.__vid.concat(Array.prototype.filter.call(document.querySelectorAll('video'), v => v.webkitDisplayingFullscreen || (v.webkitPresentationMode && v.webkitPresentationMode !== 'inline')).map(() => 'a video left the page')));
    check('H  a tap on a video opens no player', !bad.length, bad.slice(0, 4).join('; '));
    // the hero is a reel turned by a sideways drag (site.js), not a scroller: a drag across the front clip still turns it
    await p.waitForFunction(() => !document.querySelector('.hero-stage .phone').getAnimations().length, null, { timeout: 3000 }).catch(() => {});
    await p.waitForTimeout(1500);
    const front = () => p.evaluate(() => { let best = null, z = -1; for (const ph of document.querySelectorAll('.hero-stage .phone')) { const n = +ph.style.zIndex; if (n > z) { z = n; best = ph.querySelector('img').getAttribute('src'); } } return best; });
    const before = await front();
    const box = await p.evaluate(() => { const r = document.querySelector('.hero-stage').getBoundingClientRect(); return { x: r.left + r.width / 2, y: Math.min(innerHeight - 40, r.top + r.height / 2) }; });
    await p.mouse.move(box.x + 70, box.y); await p.mouse.down();
    for (let i = 1; i <= 8; i++) { await p.mouse.move(box.x + 70 - i * 20, box.y); await p.waitForTimeout(16); }
    await p.mouse.up();
    await p.waitForTimeout(1200);
    const after = await front();
    check('H  a swipe over the clips still turns the reel', before && after && before !== after, before + ' -> ' + after);
    await b.close();
  }
  { // K: the results end on Tracka's row; the button is the homepage's App Store button in foil; the store link is untouched
    for (const [name, engine, ua] of [['Safari', webkit, IOS], ['Android', chromium, AND]]) {
      const { b, p } = await open(engine, ua);
      await p.setViewportSize({ width: 375, height: 812 });
      await p.goto(BASE);
      await p.waitForSelector('.tp.on', { timeout: 9000 });
      await toResults(p);
      const r = await p.evaluate(() => {
        const a = document.querySelector('.tp-app'), badge = a.querySelector('.tp-badge'), get = a.querySelector('.tp-get');
        const inside = e => { const q = e.getBoundingClientRect(); return q.left >= 0 && q.right <= innerWidth; };
        const btn = badge || get;
        return { title: a.querySelector('.tp-app-t b').textContent, sub: a.querySelector('.tp-app-t span').textContent,
          badge: badge && badge.querySelector('small').textContent + ' ' + badge.querySelector('b').textContent, get: get && get.textContent, apple: !!a.querySelector('svg use[href="#i-apple"]'),
          foil: badge ? getComputedStyle(badge).backgroundImage : '', href: a.getAttribute('href'), fits: inside(a) && inside(btn) && btn.getClientRects().length === 1,
          old: !!document.querySelector('.tp-store') };
      });
      if (/Android/i.test(name)) check(`K  ${name}: Tracka, Coming to Android, Notify me, no Apple mark`, r.title === 'Tracka' && r.sub === 'Coming to Android' && r.get === 'Notify me' && !r.apple && !r.badge, JSON.stringify(r));
      else {
        check(`K  ${name}: Tracka, Free on iPhone, Download on the App Store with the Apple mark`, r.title === 'Tracka' && r.sub === 'Free on iPhone' && r.badge === 'Download on the App Store' && r.apple, JSON.stringify(r));
        check(`K  ${name}: the button wears the header pill's foil`, /gradient/.test(r.foil), r.foil.slice(0, 40));
      }
      check(`K  ${name}: the row and its button sit inside 375 px`, r.fits);
      check(`K  ${name}: no old teal button`, !r.old);
      check(`K  ${name}: the store link says ct=pack`, /ct=pack(&|$)/.test(r.href || ''), r.href);
      await b.close();
    }
  }
  { // L: the bar after a close at the results (a real first visit, not a preview)
    const storeL = [];
    const watchL = c => c.route('**/apps.apple.com/**', r => { storeL.push(r.request().url()); r.fulfill({ status: 204 }); });
    const toBar = async p => {
      await p.goto(BASE);
      await p.waitForSelector('.tp.on', { timeout: 12000 });
      await toResults(p);
      await p.click('.tp-x');
      await p.waitForFunction(() => !document.querySelector('.tp') && document.querySelector('.tp-bar.on'), null, { timeout: 4000 });
      await p.waitForTimeout(600);
    };
    {
      const { b, p, events } = await open(chromium, IOS, watchL);
      await toBar(p);
      const r = await p.evaluate(() => { const a = document.querySelector('.tp-bar a'), q = a.getBoundingClientRect(); return { href: a.getAttribute('href'), badge: !!a.querySelector('.tp-badge:not(.tp-badge-foil)'), bg: getComputedStyle(a).backgroundColor, fits: q.left >= 0 && q.right <= innerWidth && q.bottom <= innerHeight }; });
      const shown = events.filter(e => e.event === 'web_pack_bar_shown');
      const finished = events.find(e => e.event === 'web_pack_finished');
      check('L  Safari: the white bar holds the black App Store button, on screen', r.badge && r.bg === 'rgb(255, 255, 255)' && r.fits, JSON.stringify(r));
      check('L  Safari: the bar link says ct=packbar', /ct=packbar(&|$)/.test(r.href || ''), r.href);
      check('L  Safari: web_pack_bar_shown once, with the card and its tier', shown.length === 1 && /^me6-/.test(shown[0].card) && shown[0].tier === (finished && finished.tier) && shown[0].os === 'ios' && shown[0].set === 'me6', JSON.stringify(shown));
      await p.click('.tp-bar a');
      await p.waitForTimeout(500);
      const taps = events.filter(e => e.event === 'web_store_tap').map(e => e.ct);
      check('L  Safari: the bar tap is counted with ct=packbar', taps.length === 1 && taps[0] === 'packbar', taps.join(','));
      check('L  Safari: the bar tap goes to the store with ct=packbar', storeL.some(u => /ct=packbar&/.test(u)), storeL.join(' '));
      check('L  Safari: still one web_pack_bar_shown', events.filter(e => e.event === 'web_pack_bar_shown').length === 1);
      await b.close();
    }
    {
      const { b, p, events } = await open(chromium, IOS);
      await p.goto(BASE);
      await p.waitForSelector('.tp.on', { timeout: 12000 });
      await p.click('.tp-x');
      await p.waitForTimeout(800);
      check('L  a close before the results leaves no bar and no web_pack_bar_shown', !(await p.$('.tp-bar')) && !events.some(e => e.event === 'web_pack_bar_shown'));
      await b.close();
    }
    {
      const { b, p } = await open(chromium, AND);
      await toBar(p);
      const r = await p.evaluate(() => { const a = document.querySelector('.tp-bar a'); return { t: a.querySelector('.tp-bar-get') && a.querySelector('.tp-bar-get').textContent, apple: !!a.querySelector('svg use[href="#i-apple"]') }; });
      check('L  Android: the bar says Get notified, no Apple mark', r.t === 'Get notified' && !r.apple, JSON.stringify(r));
      await p.click('.tp-bar a');
      check('L  Android: the bar tap opens the waitlist sheet', await p.waitForSelector('.aw-scrim.on', { timeout: 3000 }).then(() => true, () => false));
      await b.close();
    }
    {
      const TT = IOS + ' musical_ly_36.0.0 BytedanceWebview/d8a21c6';
      const before = storeL.length;
      const { b, p } = await open(chromium, TT, watchL);
      await toBar(p);
      await p.click('.tp-bar a');
      const ok = await p.waitForSelector('.tt-hold.on', { timeout: 3000 }).then(() => true, () => false);
      check('L  TikTok: the bar opens the hold sheet with ct=packbar', ok && /[?&]ct=packbar(&|$)/.test(await p.evaluate(() => document.querySelector('.tt-go').href)) && storeL.length === before);
      await b.close();
    }
    {
      const { b, p, events } = await open(chromium, IOS, watchL);
      await p.goto(BASE + '?app=packbar', { waitUntil: 'commit' });
      await p.waitForTimeout(1500);
      check('L  Safari: ?app=packbar goes for the store with ct=packbar', storeL.some(u => /ct=packbar&/.test(u)), storeL.slice(-1).join(''));
      const l = events.find(e => e.event === 'web_tiktok_handoff_landed');
      check('L  Safari: web_tiktok_handoff_landed carries ct=packbar', l && l.ct === 'packbar', l && l.ct);
      await b.close();
    }
  }
  { // N: tracking (11-25)
    const TT = IOS + ' musical_ly_36.0.0 BytedanceWebview/d8a21c6';
    const store = [];
    const watch = c => c.route('**/apps.apple.com/**', r => { store.push(r.request().url()); r.fulfill({ status: 204 }); });
    const opened = evs => evs.filter(e => e.event === 'web_app_store_opened');
    { // TikTok on the homepage: the source on every event, a real hold, then TikTok goes to the background
      const { b, c, p, events } = await open(chromium, TT, watch);
      await p.goto(BASE + '?nopack');
      await p.waitForSelector('.cta-row a.store', { state: 'attached' });
      await p.evaluate(() => document.querySelector('.cta-row a.store').click());
      await p.waitForSelector('.tt-hold.on', { timeout: 3000 });
      const cdp = await c.newCDPSession(p);
      const r = await p.evaluate(() => { const q = document.querySelector('.tt-go').getBoundingClientRect(); return { x: q.x + q.width / 2, y: q.y + q.height / 2 }; });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r.x, y: r.y }] });
      await p.waitForTimeout(650);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await p.evaluate(() => {
        Object.defineProperty(document, 'hidden', { get: () => true, configurable: true });
        Object.defineProperty(document, 'visibilityState', { get: () => 'hidden', configurable: true });
        document.dispatchEvent(new Event('visibilitychange'));
      });
      await p.waitForTimeout(300);
      const pv = events.find(e => e.event === 'web_pageview');
      const tap = events.find(e => e.event === 'web_store_tap');
      const hold = events.filter(e => e.event === 'web_tiktok_hold');
      const left = events.filter(e => e.event === 'web_tiktok_hold_left');
      check('N  TikTok: the pageview says entry_source tiktok, entry_path /', pv && pv.entry_source === 'tiktok' && pv.entry_path === '/', pv && pv.entry_source + ' ' + pv.entry_path);
      check('N  TikTok: every event carries the same entry_source', events.length > 3 && events.every(e => e.entry_source === 'tiktok'), [...new Set(events.map(e => e.event + ':' + e.entry_source))].join(' '));
      check('N  TikTok: the store tap sends no App Store arrival (the sheet holds it)', tap && tap.ct === 'home' && !opened(events).some(e => e.via === 'tap'));
      check('N  TikTok: a hold sends web_tiktok_hold once, with the ct', hold.length === 1 && hold[0].ct === 'home', JSON.stringify(hold.map(e => e.ct)));
      check('N  TikTok: leaving after the hold sends web_tiktok_hold_left and web_app_store_opened via hold, ct home',
        left.length === 1 && opened(events).length === 1 && opened(events)[0].via === 'hold' && opened(events)[0].ct === 'home' && opened(events)[0]._id === pv._id,
        JSON.stringify(opened(events).map(e => [e.via, e.ct])));
      check('N  TikTok: a hold opens nothing by itself', !store.length, store.join(' '));
      await b.close();
    }
    { // Safari, tagged link: the tag is the source and the ct tag, kept on the next page of the tab
      store.length = 0;
      const { b, p, events } = await open(chromium, IOS, watch);
      await p.goto(BASE + 'privacy.html?utm_source=Discord'); // the local server has no /privacy rewrite
      await p.goto(BASE + '?nopack');
      await p.waitForSelector('.cta-row a.store', { state: 'attached' });
      await p.evaluate(() => document.querySelector('.cta-row a.store').click());
      await p.waitForTimeout(600);
      const pvs = events.filter(e => e.event === 'web_pageview');
      const o = opened(events);
      check('N  Safari: ?utm_source= is the source, kept on the next page with the first path', pvs.length === 2 && pvs.every(e => e.entry_source === 'utm:discord' && e.entry_path === '/privacy.html' && e._id === pvs[0]._id), JSON.stringify(pvs.map(e => [e.path, e.entry_source, e.entry_path])));
      check('N  Safari: a tap on the next page keeps the tag in its ct and is the arrival (via tap, ct home-discord)', o.length === 1 && o[0].via === 'tap' && o[0].ct === 'home-discord' && store.some(u => /ct=home-discord&/.test(u)), JSON.stringify(o.map(e => [e.via, e.ct])) + ' ' + store.join(' '));
      await b.close();
    }
    { // a creator page in Safari: its source, and a badge tap is the arrival with the creator's ct
      const { b, p, events } = await open(chromium, IOS, watch);
      await p.goto(BASE + 'go/sampark/');
      await p.waitForSelector('a.badge', { state: 'attached' });
      await p.evaluate(() => document.querySelector('a.badge').click());
      await p.waitForTimeout(600);
      const pv = events.find(e => e.event === 'web_pageview');
      const o = opened(events);
      check('N  creator page: entry_source go/sampark', pv && pv.entry_source === 'go/sampark' && pv.entry_path === '/go/sampark/', pv && pv.entry_source);
      check('N  creator page: a badge tap sends web_app_store_opened with ct c-SAMPARK', o.length === 1 && o[0].ct === 'c-SAMPARK' && o[0].via === 'tap', JSON.stringify(o.map(e => [e.via, e.ct])));
      await b.close();
    }
    { // /go/reddit/ in Safari jumps by itself: the jump is the arrival
      store.length = 0;
      const { b, p, events } = await open(chromium, IOS, watch);
      await p.goto(BASE + 'go/reddit/').catch(() => {});
      await p.waitForTimeout(1500);
      const o = opened(events);
      check('N  /go/reddit/: the redirect sends web_app_store_opened via redirect, ct reddit, source go/reddit', o.length === 1 && o[0].via === 'redirect' && o[0].ct === 'reddit' && o[0].entry_source === 'go/reddit' && store.some(u => /ct=reddit&/.test(u)), JSON.stringify(o.map(e => [e.via, e.ct, e.entry_source])));
      await b.close();
    }
    { // a computer on /go/reddit/: the jump is Apple's web page, not an arrival; Android taps never are
      const DESK = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';
      const { b, p, events } = await open(chromium, DESK, watch);
      await p.goto(BASE + 'go/reddit/').catch(() => {});
      await p.waitForTimeout(1200);
      check('N  computer: a /go jump is not an App Store arrival', !opened(events).length);
      await b.close();
      const a = await open(chromium, AND);
      await a.p.goto(BASE + '?nopack');
      await a.p.waitForSelector('.cta-row a.store', { state: 'attached' });
      await a.p.evaluate(() => document.querySelector('.cta-row a.store').click());
      await a.p.waitForTimeout(500);
      check('N  Android: a store tap opens the waitlist, not an App Store arrival', !opened(a.events).length && a.events.some(e => e.event === 'web_android_sheet_shown' && e.entry_source === 'direct'), a.events.map(e => e.event).join(' '));
      await a.b.close();
    }
    { // the old TikTok Safari landing: the arrival via handoff, same id
      const { b, p, events } = await open(chromium, IOS, watch);
      await p.goto(BASE + '?app=home&v=web-abc123').catch(() => {});
      await p.waitForTimeout(1500);
      const o = opened(events);
      check('N  old handoff: web_app_store_opened via handoff, the passed id, source tiktok-handoff', o.length === 1 && o[0].via === 'handoff' && o[0]._id === 'web-abc123' && o[0].entry_source === 'tiktok-handoff', JSON.stringify(o.map(e => [e.via, e._id, e.entry_source])));
      await b.close();
    }
    { // WebKit: events reach the route (so none reach the real PostHog)
      const { b, p, events } = await open(webkit, IOS);
      await p.goto(BASE + '?nopack');
      await p.waitForTimeout(800);
      check('N  WebKit: the pageview is caught locally, not sent to PostHog', events.some(e => e.event === 'web_pageview' && e.host === '127.0.0.1'));
      await b.close();
    }
  }
  { // P-V: public binder pages (11-26)
    const TT = IOS + ' musical_ly_36.0.0 BytedanceWebview/d8a21c6';
    const card = (n, extra) => ({ name: 'Card ' + n, image: 'https://images.scrydex.com/pokemon/sv8pt5-' + n + '/small', set: 'Prismatic Evolutions', number: String(n), missing: false, value: null, ...extra });
    const nine = (from, holes = []) => Array.from({ length: 9 }, (_, i) => holes.includes(i) ? null : card(from + i));
    const FIX = {
      'pinkmorpeko/eevee-collection': {
        owner: { name: 'PinkMorpeko', handle: 'pinkmorpeko', avatar: null },
        binder: { name: 'Eevee Collection', slug: 'eevee-collection', kind: 'custom', color: 'bubblegum', logo: null, cards: 48, total: null, pageCount: 6, hearts: 128, value: null },
        pages: [{ index: 0, pockets: nine(1) }, { index: 2, pockets: nine(10, [7, 8]) }, { index: 5, pockets: nine(20, [1, 2, 3, 4, 5, 6, 7, 8]) }],
        creator: { code: 'PINK' },
      },
      'devpatel/151': {
        owner: { name: 'Dev Patel', handle: 'devpatel', avatar: 'https://example.com/a.png' },
        binder: { name: '151', slug: '151', kind: 'master', color: 'green', logo: null, cards: 84, total: 207, pageCount: 23, hearts: 0, value: 1234.56 },
        pages: [{ index: 0, pockets: nine(1).map((p, i) => ({ ...p, missing: i % 2 === 1, value: 12.34 })) }, { index: 1, pockets: nine(10) }],
        creator: null,
      },
      // a Pokémon binder (12-08, like his Blissey): 7 pages in its layout, 2 hold a card of theirs, each page named
      'testowner/blissey': {
        owner: { name: 'Test Owner', handle: 'testowner', avatar: null },
        binder: { name: 'Blissey', slug: 'blissey', kind: 'master', color: 'bubblegum', logo: null, cards: 13, total: 53, pageCount: 7, hearts: 0, value: null },
        pages: [{ index: 0, pockets: nine(1, [4, 5, 6, 7, 8]), name: 'Happiny' }, { index: 3, pockets: nine(10, [6, 7, 8]), name: 'Galarian Mr. Mime' }],
        creator: null,
      },
      'evil_user/xss': {
        owner: { name: '<img src=x onerror="window.__xss=1">', handle: 'evil_user', avatar: 'javascript:alert(1)' },
        binder: { name: '<b>bold</b><img src=x onerror="window.__xss=2">', slug: 'xss', kind: 'custom', color: 'constructor', logo: null, cards: 1, total: null, pageCount: 1, hearts: 0, value: null },
        pages: [{ index: 0, pockets: [{ name: '<img src=x onerror="window.__xss=3">', image: '"><img src=x onerror="window.__xss=4">', set: '<i>s</i>', number: '1', missing: false, value: null }, null, null, null, null, null, null, null, null] }],
        creator: { code: '<script>' },
      },
    };
    const PNG = await readFile(join(SITE, 'go/icon.png'));
    const asked = [];
    const binder = (extra) => async c => {
      await c.route('**/functions/v1/public-binder**', r => {
        const u = new URL(r.request().url());
        asked.push(u.search);
        const key = u.searchParams.get('handle') + '/' + u.searchParams.get('slug');
        if (key === 'broken/net') return r.abort();
        const hit = FIX[key];
        r.fulfill({ status: hit ? 200 : 404, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(hit || { error: 'not_found' }) });
      });
      await c.route('**/images.scrydex.com/**', r => r.fulfill({ status: 200, contentType: 'image/png', body: PNG }));
      await c.route('**/example.com/**', r => r.fulfill({ status: 404 }));
      if (extra) await extra(c);
    };
    const store = [];
    const watch = c => c.route('**/apps.apple.com/**', r => { store.push(r.request().url()); r.fulfill({ status: 204 }); });
    const swipe = (p, dx) => p.evaluate(dx => {
      const el = document.querySelector('#bp-spread'), r = el.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
      const t = (cx) => new Touch({ identifier: 1, target: el, clientX: cx, clientY: y });
      el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [t(x)], changedTouches: [t(x)] }));
      el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, touches: [], changedTouches: [t(x + dx)] }));
    }, dx);
    const count = p => p.textContent('.bp-count');
    // the cover has swung open and landed / swung shut (binder.js openBook, closeBook). Open, it lies on the left
    // (12-09), a drawing hidden from a screen reader; shut, it's the button over the page
    const isOpen = p => p.waitForFunction(() => { const l = document.querySelector('.bp-leaf'); return l && l.getAttribute('aria-hidden') === 'true' && !document.querySelector('.bp-flip.bp-off') && !document.getAnimations().some(a => a.playState === 'running'); }, null, { timeout: 3000 }).then(() => true, () => false);
    const isShut = p => p.waitForFunction(() => { const l = document.querySelector('.bp-leaf'); return l && !l.hasAttribute('aria-hidden') && document.querySelector('.bp-flip.bp-off') && !document.getAnimations().some(a => a.playState === 'running'); }, null, { timeout: 3000 }).then(() => true, () => false);
    const openUp = async p => { await p.click('.bp-leaf'); return isOpen(p); };
    // no page turning, nothing moving (binder.js marks the spread bp-turning while a turn or a queue runs)
    const still = p => p.waitForFunction(() => !document.querySelector('.bp-turning') && !document.getAnimations().some(a => a.playState === 'running'), null, { timeout: 5000 }).then(() => true, () => false);

    { // P: a custom binder renders, flips, swipes, keys, opens a card
      const { b, p, events } = await open(chromium, IOS, binder(watch));
      await p.goto(BASE + 'b/?u=pinkmorpeko&b=eevee-collection');
      const shown = await p.waitForSelector('.bp-name', { timeout: 6000 }).then(() => true, () => false);
      check('P  binder: /b/?u=&b= renders', shown, p.url());
      check('P  binder: name, owner and title', (await p.textContent('.bp-name')) === 'Eevee Collection' && (await p.textContent('.bp-owner')) === 'PinkMorpeko' && (await p.title()) === 'Eevee Collection by PinkMorpeko · Tracka', await p.title());
      check('P  binder: the stat line counts the pages shown (3), not the server\'s pageCount (6), as the pager does', (await p.textContent('.bp-stat')) === '48 cards · 3 pages · ♥ 128', await p.textContent('.bp-stat'));
      check('P  binder: 9 pockets, 9 cards on page 1, the 404 body gone', (await p.$$('.bp-pk')).length === 9 && (await p.$$('.bp-pk img')).length === 9 && !(await p.$('main.lost')) && !(await p.$('header.nav')));
      check('P  binder: still noindex, dark', await p.evaluate(() => document.querySelector('meta[name=robots]').content === 'noindex' && getComputedStyle(document.body).backgroundColor === 'rgb(8, 8, 10)'));
      const cover = await p.evaluate(() => {
        const l = document.querySelector('.bp-leaf'), r = l.getBoundingClientRect(), page = document.querySelector('.bp-page');
        return { tag: l.tagName, label: l.getAttribute('aria-label'), name: l.querySelector('.bp-cv-name').textContent, board: getComputedStyle(l.querySelector('.bp-cv-board')).backgroundColor,
          mid: r.x + r.width / 2, inert: page.hasAttribute('inert'), flip: getComputedStyle(document.querySelector('.bp-flip')).visibility, top: document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2).closest('.bp-leaf') === l };
      });
      check('Y  a link opens on the closed cover: a button, Open binder, the name on it, bubblegum, centred, on top', cover.tag === 'BUTTON' && cover.label === 'Open binder' && cover.name === 'Eevee Collection' && cover.board === 'rgb(246, 161, 192)' && Math.abs(cover.mid - 195) < 2 && cover.top, JSON.stringify(cover));
      check('Y  closed: the page under it is inert and the flipper hidden', cover.inert && cover.flip === 'hidden', JSON.stringify(cover));
      check('Y  closed: no web_binder_opened yet', !events.some(e => e.event === 'web_binder_opened'));
      check('Y  a tap on the cover opens it to page 1', await openUp(p) && (await count(p)) === '1 / 3' && !(await p.evaluate(() => document.querySelector('.bp-page').hasAttribute('inert'))));
      const c1 = await count(p);
      await p.click('.bp-next');
      const c2 = await count(p);
      await still(p);
      check('P  binder: the flipper goes 1 / 3 to 2 / 3, empty pockets stay sleeves', c1 === '1 / 3' && c2 === '2 / 3' && (await p.$$('.bp-pk img')).length === 7, c1 + ' → ' + c2);
      await swipe(p, -120);
      const c3 = await count(p);
      await swipe(p, 120);
      const c4 = await count(p);
      check('P  binder: a swipe left turns on, a swipe right turns back', c3 === '3 / 3' && c4 === '2 / 3', c3 + ' ' + c4);
      await p.keyboard.press('ArrowRight');
      const c5 = await count(p);
      check('P  binder: the arrow keys turn; the last page disables ›', c5 === '3 / 3' && await p.isDisabled('.bp-next'), c5);
      await p.keyboard.press('ArrowLeft'); await p.keyboard.press('ArrowLeft');
      check('P  binder: back on page 1, ‹ there says Close binder', (await count(p)) === '1 / 3' && !(await p.isDisabled('.bp-prev')) && (await p.getAttribute('.bp-prev', 'aria-label')) === 'Close binder');
      await p.click('.bp-prev');
      check('Y  ‹ on page 1 closes the binder onto its cover', await isShut(p));
      await p.keyboard.press('ArrowRight');
      check('Y  → on the cover opens it again; web_binder_opened sent once', await isOpen(p) && (await count(p)) === '1 / 3' && events.filter(e => e.event === 'web_binder_opened').length === 1, JSON.stringify(events.filter(e => e.event === 'web_binder_opened')));
      const op = events.find(e => e.event === 'web_binder_opened');
      check('Y  web_binder_opened carries handle, slug, kind, pages', op && op.handle === 'pinkmorpeko' && op.slug === 'eevee-collection' && op.kind === 'custom' && op.pages === 3, JSON.stringify(op));
      await p.waitForTimeout(450); // past the swipe's guard on taps
      await p.click('.bp-pk >> nth=4');
      const lb = await p.waitForSelector('.bp-lb.on', { timeout: 2000 }).then(() => true, () => false);
      const cap = lb ? await p.textContent('.bp-lb figcaption') : '';
      check('P  binder: a pocket opens the card, name and Set · #number', lb && /Card 5/.test(cap) && /Prismatic Evolutions · #5/.test(cap) && !/\$/.test(cap), cap);
      await p.keyboard.press('Escape');
      check('P  binder: Esc closes the card and the arrows still turn', await p.evaluate(() => document.querySelector('.bp-lb').hidden) && (await p.keyboard.press('ArrowRight'), (await count(p)) === '2 / 3'));
      const v = events.filter(e => e.event === 'web_binder_view');
      check('P  binder: one web_binder_view with handle, slug, kind, creator', v.length === 1 && v[0].handle === 'pinkmorpeko' && v[0].slug === 'eevee-collection' && v[0].kind === 'custom' && v[0].creator === 'PINK', JSON.stringify(v.map(e => [e.handle, e.slug, e.kind, e.creator])));
      check('P  binder: the function is asked for handle and slug', asked.some(q => q === '?handle=pinkmorpeko&slug=eevee-collection'), asked.join(' '));
      const fit = await p.evaluate(() => ({ over: document.documentElement.scrollWidth - window.innerWidth, bar: document.querySelector('.bp-bar').getBoundingClientRect().width }));
      check('P  binder: no sideways scroll at 390, the bar 12 px in from each side (378 at most)', fit.over <= 0 && Math.round(fit.bar) === 366, JSON.stringify(fit));
      await p.setViewportSize({ width: 1280, height: 900 });
      await p.waitForTimeout(150);
      const desk = await p.evaluate(() => { const m = document.querySelector('.bp-main').getBoundingClientRect(), s = document.querySelector('#bp-spread').getBoundingClientRect(); return { w: m.width, mid: m.x + m.width / 2, sw: s.width, over: document.documentElement.scrollWidth - window.innerWidth }; });
      check('P  binder: desktop keeps it a centred column', desk.w <= 440 && Math.abs(desk.mid - 640) < 2 && desk.sw < 440 && desk.over <= 0, JSON.stringify(desk));
      await b.close();
    }
    { // P on WebKit (Safari's engine): it renders the same
      const { b, p } = await open(webkit, IOS, binder());
      await p.goto(BASE + 'b/?u=pinkmorpeko&b=eevee-collection');
      const ok = await p.waitForSelector('.bp-leaf', { timeout: 6000 }).then(() => true, () => false);
      check('P  WebKit: the binder renders on its cover', ok && (await count(p)) === '1 / 3' && (await p.textContent('.bp-cv-name')) === 'Eevee Collection');
      await p.tap('.bp-leaf');
      check('Y  WebKit: a tap opens it, the cards show', await isOpen(p) && (await p.$$('.bp-pk img')).length === 9);
      await b.close();
    }
    { // Q: the bar's link and code
      store.length = 0;
      const { b, p, events } = await open(chromium, IOS, binder(watch));
      await p.goto(BASE + 'b/?u=pinkmorpeko&b=eevee-collection');
      await p.waitForSelector('.bp-bar');
      const href = await p.getAttribute('.bp-get', 'href');
      check('Q  creator: the code box says PINK, Get Tracka has ct=c-PINK', (await p.textContent('#code b')) === 'PINK' && /CREATOR CODE/.test(await p.textContent('#code small')) && /[?&]ct=c-PINK&mt=8$/.test(href) && !(await p.$('.bp-app')), href);
      await p.click('.bp-get').catch(() => {});
      await p.waitForTimeout(300);
      const tap = events.find(e => e.event === 'web_store_tap');
      check('Q  creator: the tap is counted with ct c-PINK', tap && tap.ct === 'c-PINK', tap && tap.ct);
      await b.close();
    }
    {
      const { b, p } = await open(chromium, IOS, binder());
      await p.goto(BASE + 'b/?u=devpatel&b=151');
      await p.waitForSelector('.bp-bar');
      const href = await p.getAttribute('.bp-get', 'href');
      check('Q  no creator: Tracka / Free on iPhone, ct=binder, no code box', !(await p.$('#code')) && /Free on iPhone/.test(await p.textContent('.bp-app')) && /[?&]ct=binder&mt=8$/.test(href), href);
      await b.close();
    }
    {
      const { b, p } = await open(chromium, AND, binder());
      await p.goto(BASE + 'b/?u=devpatel&b=151');
      await p.waitForSelector('.bp-bar');
      await p.click('.bp-get');
      const ok = await p.waitForSelector('.aw-scrim.on', { timeout: 2000 }).then(() => true, () => false);
      check('Q  Android: Get notified opens the waitlist', ok && (await p.textContent('.bp-get')) === 'Get notified' && /iPhone only/.test(await p.textContent('.bp-app')));
      await b.close();
    }
    { // R: TikTok
      store.length = 0;
      const { b, p } = await open(chromium, TT, binder(watch));
      await p.goto(BASE + 'b/?u=pinkmorpeko&b=eevee-collection');
      await p.waitForSelector('.bp-get');
      const before = p.url();
      check('R  TikTok: no pinned bar on a binder page', !(await p.$('.tt-bar')));
      await p.evaluate(() => document.querySelector('.bp-get').click());
      const ok = await p.waitForSelector('.tt-hold.on .tt-code b', { timeout: 3000 }).then(() => true, () => false);
      check('R  TikTok: Get Tracka opens the dark hold sheet with PINK', ok && (await p.textContent('.tt-hold .tt-code b')).trim() === 'PINK' && !(await p.$('.tt-hold.tt-light')));
      check('R  TikTok: the held button carries ct=c-PINK', /[?&]ct=c-PINK(&|$)/.test(await p.evaluate(() => document.querySelector('.tt-go').href)));
      check('R  TikTok: no navigation, no store load', p.url() === before && !store.length, p.url() + ' ' + store.join(' '));
      await b.close();
    }
    {
      const { b, p, events } = await open(chromium, TT, binder(watch));
      await p.goto(BASE + 'b/?u=devpatel&b=151');
      await p.waitForSelector('.bp-get');
      await p.evaluate(() => document.querySelector('.bp-get').click());
      const ok = await p.waitForSelector('.tt-hold.on', { timeout: 3000 }).then(() => true, () => false);
      const shown = events.find(e => e.event === 'web_tiktok_sheet_shown');
      check('R  TikTok, no creator: the plain sheet with ct=binder, page binder', ok && !(await p.$('.tt-hold .tt-code')) && /[?&]ct=binder(&|$)/.test(await p.evaluate(() => document.querySelector('.tt-go').href)) && shown && shown.page === 'binder', shown && shown.page);
      await b.close();
    }
    { // S: a miss
      for (const [label, addr] of [['not_found', 'b/?u=nobody&b=eevee'], ['network error', 'b/?u=broken&b=net'], ['no handle', 'b/'], ['bad handle', 'b/?u=a%3Cb&b=x']]) {
        const { b, p } = await open(chromium, IOS, binder());
        const errs = [];
        p.on('pageerror', e => errs.push(e.message));
        await p.goto(BASE + addr);
        const ok = await p.waitForSelector('.bp-miss', { timeout: 6000 }).then(() => true, () => false);
        const st = await p.evaluate(() => ({ h: document.querySelector('.bp-miss h1')?.textContent, bg: getComputedStyle(document.body).backgroundColor, lost: !!document.querySelector('main.lost'), href: document.querySelector('.bp-get')?.getAttribute('href') }));
        check('S  ' + label + ': the dark miss state with the bar, ct=binder', ok && st.h === 'This binder isn’t public' && st.bg === 'rgb(8, 8, 10)' && !st.lost && /[?&]ct=binder&/.test(st.href || '') && !errs.length, JSON.stringify(st) + ' ' + errs.join(' '));
        await b.close();
      }
    }
    { // T: every other unknown address is the plain 404, no binder script
      for (const addr of ['nope', '@ab/x', '@pinkmorpeko', '@pinkmorpeko/eevee/extra', 'go/Nope-At-All']) {
        const { b, p } = await open(chromium, IOS, binder());
        const scripts = [];
        p.on('request', r => { if (/binder\.(js|css)/.test(r.url())) scripts.push(r.url()); });
        await p.goto(BASE + addr);
        await p.waitForTimeout(400);
        const st = await p.evaluate(() => ({ h: document.querySelector('main.lost h1')?.textContent, bp: document.documentElement.classList.contains('bp'), vis: !!document.querySelector('main.lost')?.offsetHeight }));
        check('T  /' + addr + ' is still the plain 404', /^Nothing here/.test(st.h || '') && !st.bp && st.vis && !scripts.length, JSON.stringify(st) + ' ' + scripts.join(' '));
        await b.close();
      }
    }
    { // W: a shared binder link previews as a Tracka binder (link previews read 404.html as served, no script);
      // the tab still says Page not found off a binder address, and a binder titles itself
      const raw = await readFile(join(SITE, '404.html'), 'utf8');
      const meta = (attr, key) => (raw.match(new RegExp('<meta ' + attr + '="' + key.replace(/[.:]/g, '\\$&') + '" content="([^"]*)"')) || [])[1];
      const title = (raw.match(/<title>([^<]*)<\/title>/) || [])[1];
      const og = { title: meta('property', 'og:title'), desc: meta('property', 'og:description'), image: meta('property', 'og:image'), tw: meta('name', 'twitter:card'), d: meta('name', 'description') };
      check('W  404.html as served: og:title Tracka binder, an image, a neutral description and title',
        og.title === 'Tracka binder' && /^https:\/\/gettracka\.com\/og\.jpg/.test(og.image || '') && og.tw === 'summary_large_image' && title === 'Tracka'
          && ![og.title, og.desc, og.d, title].some(t => /not found|nothing at/i.test(t || '')), JSON.stringify({ ...og, title }));
      for (const addr of ['nope', 'go/Nope-At-All']) {
        const { b, p } = await open(chromium, IOS, binder());
        await p.goto(BASE + addr);
        await p.waitForTimeout(300);
        check('W  /' + addr + ': the tab says Page not found, the page Nothing here', (await p.title()) === 'Page not found: Tracka' && /^Nothing here/.test(await p.textContent('main.lost h1')), await p.title());
        await b.close();
      }
      const page = await readFile(join(SITE, 'b/index.html'), 'utf8');
      const bmeta = (attr, key) => (page.match(new RegExp('<meta ' + attr + '="' + key.replace(/[.:]/g, '\\$&') + '" content="([^"]*)"')) || [])[1];
      const bog = { title: bmeta('property', 'og:title'), image: bmeta('property', 'og:image'), tw: bmeta('name', 'twitter:card'), robots: bmeta('name', 'robots') };
      check('W  b/index.html as served: og:title Tracka binder, the share image, noindex', bog.title === 'Tracka binder' && /^https:\/\/gettracka\.com\/og\.jpg/.test(bog.image || '') && bog.tw === 'summary_large_image' && bog.robots === 'noindex', JSON.stringify(bog));
      const { b, p } = await open(chromium, IOS, binder());
      await p.goto(BASE + 'b/?u=pinkmorpeko&b=eevee-collection');
      await p.waitForSelector('.bp-name', { timeout: 6000 });
      check('W  a binder address never says Page not found', (await p.title()) === 'Eevee Collection by PinkMorpeko · Tracka', await p.title());
      await b.close();
    }
    { // X (12-02): the binder page answers 200; the old address forwards with its query and hash
      const { b, p } = await open(chromium, IOS, binder());
      const res = await p.goto(BASE + 'b/?u=pinkmorpeko&b=eevee-collection');
      await p.waitForSelector('.bp-name', { timeout: 6000 });
      check('X  /b/?u=&b= answers 200 and renders', res.status() === 200 && (await p.textContent('.bp-name')) === 'Eevee Collection', String(res.status()));
      await b.close();
    }
    {
      const { b, p } = await open(chromium, AND, binder());
      await p.goto(BASE + '@devpatel/151?preview_android=1#top');
      await p.waitForSelector('.bp-name', { timeout: 6000 }).catch(() => {}); // the forward lives on 404.html, not on main yet
      check('X  /@handle/slug forwards to /b/ with its query and hash', /\/b\/\?u=devpatel&b=151&preview_android=1#top$/.test(p.url()) && (await p.textContent('.bp-get')) === 'Get notified', p.url());
      await b.close();
    }
    { // U: user text stays text
      const { b, p } = await open(chromium, IOS, binder());
      await p.goto(BASE + 'b/?u=evil_user&b=xss');
      await p.waitForSelector('.bp-name', { timeout: 6000 });
      const coverName = await p.evaluate(() => ({ t: document.querySelector('.bp-cv-name').textContent, kids: document.querySelectorAll('.bp-cv-name *').length }));
      check('U  the name on the cover stays text', coverName.t.startsWith('<b>bold</b><img') && coverName.kids === 0, JSON.stringify(coverName));
      await openUp(p);
      await p.click('.bp-pk >> nth=0');
      await p.waitForTimeout(400);
      const st = await p.evaluate(() => ({ xss: window.__xss, name: document.querySelector('.bp-name').textContent, owner: document.querySelector('.bp-owner').textContent, imgs: document.querySelectorAll('.bp-head img, .bp-name *, .bp-owner *, .bp-lb figcaption img, .bp-lb figcaption i').length, code: !!document.querySelector('#code'), ct: document.querySelector('.bp-get').getAttribute('href') }));
      check('U  names and card text stay text, nothing runs', st.xss === undefined && st.name.startsWith('<b>bold</b><img') && st.owner.startsWith('<img') && st.imgs === 0, JSON.stringify(st));
      check('U  a bad creator code and a bad avatar are dropped', !st.code && /ct=binder&/.test(st.ct));
      check('U  the title is plain text', (await p.title()).startsWith('<b>bold</b>'));
      await b.close();
    }
    { // V: values only when sent; a master binder's missing cards are ghosted
      const { b, p } = await open(chromium, IOS, binder());
      await p.goto(BASE + 'b/?u=devpatel&b=151');
      await p.waitForSelector('.bp-name', { timeout: 6000 });
      await openUp(p);
      const stat = await p.textContent('.bp-stat');
      check('V  master: owned/total, pages, the value, no hearts at 0', stat === '84/207 cards · 2 pages · $1,235', stat);
      const ghost = await p.evaluate(() => { const g = document.querySelectorAll('.bp-pk.bp-gh img'); const s = g[0] && getComputedStyle(g[0]); return { n: g.length, op: s && s.opacity, f: s && s.filter, full: getComputedStyle(document.querySelector('.bp-pk:not(.bp-gh) img')).opacity }; });
      check('V  master: missing cards ghosted (grayscale, faded), owned in full', ghost.n === 4 && Math.abs(+ghost.op - 0.28) < 0.01 && /grayscale/.test(ghost.f) && ghost.full === '1', JSON.stringify(ghost));
      await p.click('.bp-pk >> nth=0');
      await p.waitForSelector('.bp-lb.on');
      check('V  master: the card shows its value', /\$12\.34/.test(await p.textContent('.bp-lb figcaption')));
      const cover = await p.evaluate(() => getComputedStyle(document.querySelector('.bp-binder > div')).backgroundColor);
      check('V  master: a legacy color key maps (green → deep teal)', cover === 'rgb(47, 111, 102)', cover);
      await b.close();
    }
    {
      const { b, p } = await open(chromium, IOS, binder());
      await p.goto(BASE + 'b/?u=pinkmorpeko&b=eevee-collection');
      await p.waitForSelector('.bp-name', { timeout: 6000 });
      check('V  custom with values off: no $ anywhere on the page', !/\$/.test(await p.textContent('#bp-root')));
      await b.close();
    }
    { // Y: a set's logo on the cover; Enter opens; a swipe left opens; one page still closes
      const { b, p, events } = await open(chromium, IOS, binder());
      FIX['devpatel/logo'] = { ...FIX['devpatel/151'], binder: { ...FIX['devpatel/151'].binder, slug: 'logo', logo: 'https://images.scrydex.com/pokemon/sv8pt5-logo/logo' }, pages: [FIX['devpatel/151'].pages[0]] };
      await p.goto(BASE + 'b/?u=devpatel&b=logo');
      await p.waitForSelector('.bp-leaf', { timeout: 6000 });
      const logo = await p.waitForSelector('.bp-cv-logo.on', { timeout: 3000 }).then(() => true, () => false);
      const board = await p.evaluate(() => getComputedStyle(document.querySelector('.bp-cv-board')).backgroundColor);
      check('Y  a set binder: its logo on the cover, deep teal for green', logo && board === 'rgb(47, 111, 102)', board);
      await p.focus('.bp-leaf');
      await p.keyboard.press('Enter');
      check('Y  Enter on the cover opens it, focus moves on to the arrows', await isOpen(p) && await p.evaluate(() => document.activeElement.classList.contains('bp-prev') || document.activeElement.classList.contains('bp-next')));
      check('Y  one page: the flipper shows 1 / 1, › off, ‹ closes', (await count(p)) === '1 / 1' && await p.isDisabled('.bp-next') && !(await p.isDisabled('.bp-prev')));
      await p.click('.bp-prev');
      check('Y  one page: ‹ closes it', await isShut(p));
      await swipe(p, -120);
      check('Y  a swipe left on the cover opens it', await isOpen(p));
      check('Y  one web_binder_opened for the visit', events.filter(e => e.event === 'web_binder_opened').length === 1);
      await b.close();
    }
    { // Y: while the binder loads, the cover's shape holds its place; nothing moves when it arrives
      const { b, p } = await open(chromium, IOS, async c => {
        await binder()(c);
        await c.route('**/functions/v1/public-binder**', async r => { await new Promise(res => setTimeout(res, 1200)); r.fallback(); });
      });
      await p.goto(BASE + 'b/?u=pinkmorpeko&b=eevee-collection');
      const ghost = await p.waitForSelector('.bp-ghost', { timeout: 2000 }).then(() => p.evaluate(() => { const r = document.querySelector('.bp-ghost').getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round).join(','); }), () => null);
      const words = await p.evaluate(() => document.querySelector('#bp-root main').innerText.replace(/TRACKA/, '').trim());
      await p.waitForSelector('.bp-leaf', { timeout: 6000 });
      const leaf = await p.evaluate(() => { const r = document.querySelector('.bp-leaf').getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round).join(','); });
      check('Y  loading: the cover\'s shape where the cover lands, no words', ghost && ghost === leaf && !words, ghost + ' / ' + leaf + ' ' + JSON.stringify(words));
      await b.close();
    }
    { // Y: Reduce Motion cross-fades, no swing
      const { b, p } = await open(chromium, IOS, binder());
      await p.emulateMedia({ reducedMotion: 'reduce' });
      await p.goto(BASE + 'b/?u=pinkmorpeko&b=eevee-collection');
      await p.waitForSelector('.bp-leaf', { timeout: 6000 });
      await p.waitForTimeout(1800); // no nudge either
      await p.click('.bp-leaf');
      const kinds = await p.evaluate(() => document.getAnimations().map(a => Object.keys(a.effect.getKeyframes()[0]).filter(k => k === 'transform' || k === 'opacity').join('+') + '@' + (a.effect.target.className || '')));
      check('Y  Reduce Motion: a fade of the stage, nothing turns', kinds.length === 1 && /^opacity@bp-stage/.test(kinds[0]), kinds.join(' '));
      check('Y  Reduce Motion: it opens', await isOpen(p) && (await count(p)) === '1 / 3');
      await b.close();
    }
    // Z (12-03): page turns, like the app's (app/binder/[id].tsx BinderFrame, binder-art.tsx Leaf)
    const IMGS = ['9', '7', '1']; // the cards on each of the eevee fixture's pages
    const rest = p => p.evaluate(() => {
      const pl = document.querySelectorAll('.bp-pl');
      return {
        count: document.querySelector('.bp-count').textContent, pages: document.querySelectorAll('.bp-page').length,
        imgs: String(document.querySelectorAll('.bp-page .bp-pk img').length), leaves: pl.length, anims: document.getAnimations().length,
        left: pl[0] ? { t: pl[0].style.transform, back: pl[0].lastChild.style.opacity, front: pl[0].firstChild.style.opacity, pe: getComputedStyle(pl[0]).pointerEvents } : null,
        shut: !!document.querySelector('.bp-flip.bp-off'), next: document.querySelector('.bp-next').disabled
      };
    });
    // sane at rest: one live page, its cards the page the count says, a page lying left past page 1, nothing animating
    const sane = st => {
      const i = +st.count.split(' / ')[0] - 1;
      return st.pages === 1 && st.imgs === IMGS[i] && st.anims === 0 && st.leaves === (st.shut || i === 0 ? 0 : 1);
    };
    const leafTurn = p => p.waitForFunction(() => document.getAnimations().find(a => a.effect.target.classList.contains('bp-pl') && a.playState === 'running'), null, { timeout: 3000 })
      .then(() => p.evaluate(() => {
        const a = document.getAnimations().find(a => a.effect.target.classList.contains('bp-pl')), k = a.effect.getKeyframes(), tm = a.effect.getTiming();
        return { ms: tm.duration, ease: tm.easing, from: k[0].transform, to: k[k.length - 1].transform, count: document.querySelector('.bp-count').textContent,
          under: document.querySelectorAll('.bp-page .bp-pk img').length, live: document.querySelectorAll('.bp-page').length };
      }), () => null);
    const deg = tf => +((/rotateY\((-?[\d.]+)deg\)/.exec(tf || '') || [])[1]);
    const touchAt = (p, steps, wait) => p.evaluate(async ([steps, wait]) => {
      const el = document.querySelector('#bp-spread'), r = el.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
      const t = cx => new Touch({ identifier: 7, target: el, clientX: cx, clientY: y });
      const pause = ms => new Promise(res => setTimeout(res, ms));
      el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [t(x)], changedTouches: [t(x)] }));
      for (const dx of steps) { await pause(16); el.dispatchEvent(new TouchEvent('touchmove', { bubbles: true, touches: [t(x + dx)], changedTouches: [t(x + dx)] })); }
      await pause(wait);
      const pl = document.querySelector('.bp-pl');
      const mid = { angle: pl && pl.style.transform, running: document.getAnimations().filter(a => a.playState === 'running').length, count: document.querySelector('.bp-count').textContent };
      const end = steps[steps.length - 1];
      el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, touches: [], changedTouches: [t(x + end)] }));
      return mid;
    }, [steps, wait]);

    { // Z: arrows, queued taps, the cover, analytics (Chromium)
      const { b, p, events } = await open(chromium, IOS, binder());
      await p.goto(BASE + 'b/?u=pinkmorpeko&b=eevee-collection');
      await p.waitForSelector('.bp-leaf', { timeout: 6000 });
      await p.waitForTimeout(2600); // past the cover's nudge
      await openUp(p);
      // every picture on a leaf is in before the leaf shows
      await p.evaluate(() => {
        window.__bare = 0;
        new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.classList && n.classList.contains('bp-pl')) for (const i of n.querySelectorAll('img')) if (!i.complete || !i.naturalWidth) window.__bare++; })
          .observe(document.querySelector('#bp-spread'), { childList: true, subtree: true });
      });
      await p.click('.bp-next');
      const fw = await leafTurn(p);
      check('Z  › turns the page as a leaf on the spine: 520 ms on the app\'s ease, from flat to lying left', fw && fw.ms === 520 && /0\.65, 0, 0\.35, 1/.test(fw.ease) && deg(fw.from) === 0 && deg(fw.to) === -122, JSON.stringify(fw));
      check('Z  mid-turn: the count already says 2 / 3, page 2 is under the leaf, one live page', fw && fw.count === '2 / 3' && fw.under === 7 && fw.live === 1, JSON.stringify(fw));
      await still(p);
      let st = await rest(p);
      check('Z  › lands on 2 / 3: page 2 live, page 1 lying left (its back up, never touchable), nothing moving', sane(st) && st.count === '2 / 3' && st.left && st.left.back === '1' && st.left.front === '0' && st.left.pe === 'none' && deg(st.left.t) < -90, JSON.stringify(st));
      check('Z  no leaf showed a pocket without its picture', await p.evaluate(() => window.__bare === 0), String(await p.evaluate(() => window.__bare)));
      await p.click('.bp-prev');
      const bk = await leafTurn(p);
      check('Z  ‹ turns it back the same way: from lying left to flat, 520 ms', bk && bk.ms === 520 && deg(bk.from) < -90 && deg(bk.to) === 0 && bk.count === '1 / 3', JSON.stringify(bk));
      await still(p);
      st = await rest(p);
      check('Z  ‹ lands on 1 / 3: no page on the left, the cover\'s inside shows, ‹ says Close binder', sane(st) && st.count === '1 / 3' && await p.evaluate(() => { const l = document.querySelector('.bp-leaf'); return l.lastChild.style.opacity === '1' && l.firstChild.style.opacity === '0' && /rotateY\(-122/.test(l.style.transform); }) && (await p.getAttribute('.bp-prev', 'aria-label')) === 'Close binder', JSON.stringify(st));
      // three quick taps: they queue and land on the last page, not one or two
      const t0 = Date.now();
      await p.evaluate(() => { const n = document.querySelector('.bp-next'); n.click(); n.click(); n.click(); });
      const label = await count(p);
      await still(p);
      st = await rest(p);
      check('Z  three quick › taps: the count says 3 / 3 at once and the binder lands there, › off', label === '3 / 3' && sane(st) && st.count === '3 / 3' && st.next, label + ' ' + JSON.stringify(st));
      check('Z  the queued page turns quicker (both pages in well under two full turns)', Date.now() - t0 < 1000, (Date.now() - t0) + ' ms');
      // a tap back mid-turn: the turn in flight lands, then it turns back
      await p.evaluate(() => { document.querySelector('.bp-prev').click(); });
      await leafTurn(p);
      await p.evaluate(() => { document.querySelector('.bp-next').click(); });
      await still(p);
      st = await rest(p);
      check('Z  ‹ then › mid-turn: back on 3 / 3, whole', sane(st) && st.count === '3 / 3', JSON.stringify(st));
      // rage taps, then rest: always a whole page, the count true to it
      await p.evaluate(async () => {
        const seq = 'nppnnpnpppnnnpn', pause = ms => new Promise(r => setTimeout(r, ms));
        for (const c of seq) { document.querySelector(c === 'n' ? '.bp-next' : '.bp-prev').click(); await pause(35); }
      });
      await still(p);
      st = await rest(p);
      check('Z  fifteen rage taps (one queued ‹ past page 1 among them): lands whole, open or shut, the count true to the page, nothing left moving', sane(st), JSON.stringify(st));
      // ‹ queued past page 1 closes the binder onto its cover
      if (st.shut) await openUp(p);
      if ((await count(p)) === '1 / 3') { await p.click('.bp-next'); await still(p); }
      await p.evaluate(() => { const v = document.querySelector('.bp-prev'); for (let i = 0; i < 4; i++) v.click(); });
      check('Z  ‹ tapped past page 1 mid-turn: the binder closes onto its cover', await isShut(p) && sane(await rest(p)), JSON.stringify(await rest(p)));
      // › during the cover's opening: it opens, then turns to page 2
      await p.click('.bp-leaf');
      await p.waitForTimeout(120);
      await p.evaluate(() => document.querySelector('.bp-next').click());
      await still(p);
      st = await rest(p);
      check('Z  › while the cover is opening: it lands on 2 / 3', sane(st) && st.count === '2 / 3', JSON.stringify(st));
      await p.click('.bp-prev'); await still(p);
      await p.click('.bp-prev');
      check('Z  ‹ on page 1 still closes the cover after turns', await isShut(p));
      await p.keyboard.press('ArrowRight');
      check('Z  → still opens it', await isOpen(p) && (await count(p)) === '1 / 3');
      check('Z  turns send nothing new: one web_binder_view, one web_binder_opened, no other binder event',
        events.filter(e => e.event === 'web_binder_view').length === 1 && events.filter(e => e.event === 'web_binder_opened').length === 1 && !events.some(e => /binder|turn|page_/.test(e.event) && !/^web_binder_(view|opened)$/.test(e.event)),
        [...new Set(events.map(e => e.event))].join(' '));
      await b.close();
    }
    for (const engine of [chromium, webkit]) { // Z: a finger drags the page
      const name = engine === webkit ? 'WebKit' : 'Chromium';
      const { b, p } = await open(engine, IOS, binder());
      await p.goto(BASE + 'b/?u=pinkmorpeko&b=eevee-collection');
      await p.waitForSelector('.bp-leaf', { timeout: 6000 });
      await p.waitForTimeout(2600);
      await openUp(p);
      if (engine === webkit) {
        await p.tap('.bp-next');
        const fw = await leafTurn(p);
        check('Z  WebKit: › plays the leaf turn and lands on 2 / 3', fw && fw.ms === 520 && await still(p) && sane(await rest(p)) && (await count(p)) === '2 / 3', JSON.stringify(fw));
        await p.tap('.bp-prev');
        check('Z  WebKit: ‹ turns back to 1 / 3', !!(await leafTurn(p)) && await still(p) && sane(await rest(p)) && (await count(p)) === '1 / 3');
      }
      const canTouch = await p.evaluate(() => { try { new Touch({ identifier: 1, target: document.body, clientX: 0, clientY: 0 }); return true; } catch { return false; } });
      if (!canTouch) { console.log('NOTE  ' + name + ': no Touch constructor here, drag checks run in Chromium only'); await b.close(); continue; }
      let mid = await touchAt(p, [-12, -30, -50, -70], 160);
      check('Z  ' + name + ': a finger dragging left lifts the page with it, nothing playing on its own, count still 1 / 3', deg(mid.angle) < -5 && deg(mid.angle) > -60 && mid.running === 0 && mid.count === '1 / 3', JSON.stringify(mid));
      await still(p);
      let st = await rest(p);
      check('Z  ' + name + ': a slow let-go short of the middle springs back to 1 / 3', sane(st) && st.count === '1 / 3', JSON.stringify(st));
      mid = await touchAt(p, [-20, -60, -120, -180, -240, -280], 160);
      await still(p);
      st = await rest(p);
      check('Z  ' + name + ': a long drag left turns to 2 / 3', deg(mid.angle) < -60 && sane(st) && st.count === '2 / 3', JSON.stringify(mid) + ' ' + JSON.stringify(st));
      mid = await touchAt(p, [20, 60, 120, 180, 240, 280], 160);
      await still(p);
      st = await rest(p);
      check('Z  ' + name + ': a long drag right turns back to 1 / 3', sane(st) && st.count === '1 / 3', JSON.stringify(mid) + ' ' + JSON.stringify(st));
      await touchAt(p, [-12, -24, -36], 0);
      await still(p);
      st = await rest(p);
      check('Z  ' + name + ': a quick flick left turns the page, short as it is', sane(st) && st.count === '2 / 3', JSON.stringify(st));
      await p.waitForTimeout(450);
      check('Z  ' + name + ': a drag never opens a card', !(await p.$('.bp-lb.on')));
      await b.close();
    }
    { // Z: Reduce Motion: a fade, nothing turns, straight to where the taps point
      const { b, p } = await open(chromium, IOS, binder());
      await p.emulateMedia({ reducedMotion: 'reduce' });
      await p.goto(BASE + 'b/?u=pinkmorpeko&b=eevee-collection');
      await p.waitForSelector('.bp-leaf', { timeout: 6000 });
      await openUp(p);
      await p.click('.bp-next');
      const kinds = await p.evaluate(() => document.getAnimations().map(a => Object.keys(a.effect.getKeyframes()[0]).filter(k => k === 'transform' || k === 'opacity').join('+') + '@' + (a.effect.target.className || '')));
      check('Z  Reduce Motion: › is a fade of the stage, nothing turns', kinds.length === 1 && /^opacity@bp-stage/.test(kinds[0]) && !(await p.$('.bp-pl')), kinds.join(' '));
      await p.evaluate(() => document.querySelector('.bp-next').click());
      await still(p);
      const st = await rest(p);
      check('Z  Reduce Motion: lands whole on 3 / 3', sane(st) && st.count === '3 / 3', JSON.stringify(st));
      await b.close();
    }
    // AA (12-08): his phone test. The pager: one row as wide as the binder, bare chevrons at its edges, the count
    // between in 14 px, the Pokémon's name after it in the second ink, never squished (a long one ends in an ellipsis)
    for (const vw of [320, 375, 430]) {
      const { b, p } = await open(chromium, IOS, binder());
      await p.setViewportSize({ width: vw, height: 844 });
      await p.goto(BASE + 'b/?u=testowner&b=blissey');
      await p.waitForSelector('.bp-leaf', { timeout: 6000 });
      await openUp(p);
      const pager = () => p.evaluate(() => {
        const r = e => e.getBoundingClientRect(), nav = document.querySelector('.bp-flip'), bd = r(document.querySelector('.bp-binder'));
        const pv = r(document.querySelector('.bp-prev')), nx = r(document.querySelector('.bp-next')), cEl = document.querySelector('.bp-count'), c = r(cEl), cs = getComputedStyle(cEl);
        const btn = getComputedStyle(document.querySelector('.bp-prev'));
        return { navL: r(nav).left - bd.left, navR: r(nav).right - bd.right, prevL: pv.left - bd.left, nextR: nx.right - bd.right, gapL: c.left - pv.right, gapR: nx.left - c.right,
          mid: Math.abs((c.left + c.right) / 2 - (bd.left + bd.right) / 2), btn: [pv.width, pv.height, btn.borderTopWidth, btn.color], font: [cs.fontSize, cs.fontWeight, cs.textOverflow],
          cut: cEl.scrollWidth > cEl.clientWidth + 0.5, text: cEl.textContent, name: document.querySelector('.bp-pn') && getComputedStyle(document.querySelector('.bp-pn')).color,
          ink: cs.color, hidden: cEl.getAttribute('aria-hidden'), said: document.querySelector('.bp-sr').textContent, live: document.querySelector('.bp-sr').getAttribute('aria-live'),
          over: document.documentElement.scrollWidth - innerWidth };
      });
      let g = await pager();
      const edges = g => Math.abs(g.navL) < 1 && Math.abs(g.navR) < 1 && Math.abs(g.prevL) < 1 && Math.abs(g.nextR) < 1 && g.gapL >= -0.5 && g.gapR >= -0.5 && g.over <= 0;
      check('AA ' + vw + ': the pager is the binder\'s width, ‹ and › at its edges, the count between them, touching neither', edges(g) && g.mid < 1, JSON.stringify(g));
      check('AA ' + vw + ': bare 44 px chevrons in the second ink; the count 14 px, 600; the name in the second ink', Math.round(g.btn[0]) === 44 && Math.round(g.btn[1]) === 44 && g.btn[2] === '0px' && g.btn[3] === 'rgb(150, 156, 164)' && g.font[0] === '14px' && g.font[1] === '600' && g.name === 'rgb(150, 156, 164)' && g.ink === 'rgb(255, 255, 255)' && g.text === '1 / 2 · Happiny', JSON.stringify(g));
      check('AA ' + vw + ': a screen reader hears Page 1 of 2, Happiny (the drawn count is hidden from it)', g.hidden === 'true' && g.said === 'Page 1 of 2, Happiny' && g.live === 'polite', JSON.stringify(g));
      check('AA ' + vw + ': the header counts the pages the pager does', (await p.textContent('.bp-stat')) === '13/53 cards · 2 pages', await p.textContent('.bp-stat'));
      await p.click('.bp-next'); await still(p);
      g = await pager();
      // (12-09: the binder is wider at 320 now, the app's width, and the name fits; the ellipsis stays set for one that doesn't)
      check('AA ' + vw + ': a long name (Galarian Mr. Mime) stays in its row, an ellipsis ready if it ran long', edges(g) && g.text === '2 / 2 · Galarian Mr. Mime' && g.font[2] === 'ellipsis' && g.said === 'Page 2 of 2, Galarian Mr. Mime', JSON.stringify(g));
      await b.close();
    }
    { // AA: real touches (Chromium's own touch input, not events sent to the spread). A turn takes the page you're on
      // out of the binder; a finger that began on it kept its moves and its lift there, the spread heard none of them,
      // and the page hung half turned until the next touch let it go
      const { b, c, p } = await open(chromium, IOS, binder());
      await p.goto(BASE + 'b/?u=pinkmorpeko&b=eevee-collection');
      await p.waitForSelector('.bp-leaf', { timeout: 6000 });
      await p.waitForTimeout(2600);
      await openUp(p);
      const cdp = await c.newCDPSession(p);
      let clock = 0;
      const send = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, timestamp: clock / 1000, touchPoints: pts.map(([x, y]) => ({ x, y, id: 1, radiusX: 4, radiusY: 4, force: 1 })) });
      const drag = async (x, y, dx, steps, ms) => { // a straight finger, each event stamped with its own time
        clock = Date.now();
        await send('touchStart', [[x, y]]);
        for (let i = 1; i <= steps; i++) { clock += ms / steps; const w = clock - Date.now(); if (w > 0) await p.waitForTimeout(w); await send('touchMove', [[x + dx * i / steps, y]]); }
        await send('touchEnd', []);
      };
      const at = i => p.evaluate(i => { const r = document.querySelectorAll('.bp-pk')[i].getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, i);
      let [x, y] = await at(4);
      const hit = await p.evaluate(([x, y]) => document.elementFromPoint(x, y).tagName, [x, y]);
      await drag(x, y, -220, 22, 700);
      await still(p);
      let st = await rest(p);
      check('AA touch: a slow drag left that starts on a card\'s picture turns to 2 / 3, nothing left hanging', hit === 'IMG' && sane(st) && st.count === '2 / 3', hit + ' ' + JSON.stringify(st));
      const side = await p.evaluate(() => { const r = document.querySelector('#bp-spread').getBoundingClientRect(); return [Math.min(innerWidth - 2, r.right + 8), r.y + r.height / 2]; });
      await drag(side[0], side[1], 200, 20, 500);
      await still(p);
      st = await rest(p);
      check('AA touch: a swipe that starts beside the binder turns it too (back to 1 / 3)', sane(st) && st.count === '1 / 3', JSON.stringify(st));
      [x, y] = await at(4);
      await drag(x, y, -70, 4, 60);
      await p.waitForTimeout(150);
      await drag(x, y, -70, 4, 60); // while the flicked page is still landing
      await still(p);
      st = await rest(p);
      check('AA touch: two flicks back to back, the second while the first page lands, reach 3 / 3 (the second was dropped)', sane(st) && st.count === '3 / 3', JSON.stringify(st));
      await p.waitForTimeout(450);
      [x, y] = await at(0);
      clock = Date.now(); await send('touchStart', [[x, y]]); await send('touchEnd', []);
      check('AA touch: after all that, a tap on a card still opens it', await p.waitForSelector('.bp-lb.on', { timeout: 2000 }).then(() => true, () => false));
      await b.close();
    }
    // AB (12-09) his phone test: "the pages are really squished on the left". What lies on the left (the open cover on
    // page 1, a turned page after it) rests as the app's does: 122 degrees over, at its own shape, running off the
    // screen's left edge, the binder moved right to give it room, cut so nothing scrolls sideways
    for (const [vw, vh] of [[320, 568], [390, 844], [440, 956]]) {
      const { b, c, p } = await open(chromium, IOS, binder());
      await p.setViewportSize({ width: vw, height: vh });
      await p.goto(BASE + 'b/?u=pinkmorpeko&b=eevee-collection');
      await p.waitForSelector('.bp-leaf', { timeout: 6000 });
      await p.waitForTimeout(2600);
      // the swing's last frame, read as it ends, against the pose it leaves behind
      await p.evaluate(() => {
        const l = document.querySelector('.bp-leaf'), seen = [];
        window.__swing = seen;
        const t0 = performance.now(), tick = () => { seen.push(l.getBoundingClientRect().left); if (performance.now() - t0 < 1400) requestAnimationFrame(tick); };
        requestAnimationFrame(tick);
      });
      const opened = await openUp(p);
      const look = () => p.evaluate(() => {
        const r = e => e.getBoundingClientRect(), bd = r(document.querySelector('.bp-binder')), cv = r(document.querySelector('.bp-leaf'));
        const pl = document.querySelector('.bp-pl'), lp = pl && r(pl), nav = r(document.querySelector('.bp-flip'));
        return { hinge: bd.left, right: innerWidth - bd.right, cover: [cv.left, cv.right], page: lp ? [lp.left, lp.right] : null, navL: nav.left - bd.left, navR: nav.right - bd.right,
          over: document.documentElement.scrollWidth - innerWidth, under: document.elementFromPoint(bd.left / 2, bd.top + bd.height / 2).closest('#bp-spread') !== null };
      });
      let g = await look();
      const swing = await p.evaluate(() => window.__swing);
      check('AB ' + vw + ': open, the cover lies on the left past the screen\'s edge (it held the whole page in a strip before), the hinge 16% in or more, the page 6 px from the right',
        opened && g.cover[0] < -20 && Math.abs(g.cover[1] - g.hinge) < 2 && g.hinge >= vw * 0.16 - 1 && Math.abs(g.right - 6) < 1 && g.under, JSON.stringify(g));
      // frame to frame near the end of the swing it moves a little at most; the frame it hands over moves nothing
      const steps = swing.slice(1).map((x, i) => Math.abs(x - swing[i])), settledAt = swing.findIndex(x => Math.abs(x - g.cover[0]) < 0.5);
      check('AB ' + vw + ': the swing lands on that pose, no jump at its end', swing.length > 20 && settledAt > 5 && Math.abs(swing[swing.length - 1] - g.cover[0]) < 0.5 && steps.slice(settledAt).every(d => d < 0.5) && steps[settledAt - 1] < 12,
        JSON.stringify(swing.slice(Math.max(0, settledAt - 4), settledAt + 3).map(Math.round)) + ' at ' + settledAt + ' of ' + swing.length + ', rest ' + g.cover[0]);
      check('AB ' + vw + ': nothing scrolls sideways, the pager under the page', g.over <= 0 && Math.abs(g.navL) < 1 && Math.abs(g.navR) < 1, JSON.stringify(g));
      // mid-turn too, the page rising toward the eye
      await p.evaluate(() => { window.__over = 0; const t0 = performance.now(); const tick = () => { window.__over = Math.max(window.__over, document.documentElement.scrollWidth - innerWidth); if (performance.now() - t0 < 700) requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
      await p.click('.bp-next'); await still(p);
      g = await look();
      check('AB ' + vw + ': page 1 lies on the left the same way, over the cover, nothing sideways mid-turn', g.page && g.page[0] < -20 && Math.abs(g.page[1] - g.hinge) < 2 && Math.abs(g.page[0] - g.cover[0]) < 1 && g.over <= 0 && await p.evaluate(() => window.__over) <= 0, JSON.stringify(g));
      // a finger that starts on the page lying on the left still turns it back
      const cdp = await c.newCDPSession(p);
      let clock = Date.now();
      const send = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, timestamp: clock / 1000, touchPoints: pts.map(([x, y]) => ({ x, y, id: 1, radiusX: 4, radiusY: 4, force: 1 })) });
      const y = await p.evaluate(() => { const r = document.querySelector('.bp-binder').getBoundingClientRect(); return r.top + r.height / 2; });
      await send('touchStart', [[g.hinge / 2, y]]);
      for (let i = 1; i <= 20; i++) { clock += 25; const w = clock - Date.now(); if (w > 0) await p.waitForTimeout(w); await send('touchMove', [[g.hinge / 2 + 220 * i / 20, y]]); }
      await send('touchEnd', []);
      await still(p);
      check('AB ' + vw + ': a drag that starts on the page lying on the left turns back to 1 / 3', (await count(p)) === '1 / 3' && sane(await rest(p)), await count(p));
      await b.close();
    }
  }
} finally {
  server.close();
}
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
