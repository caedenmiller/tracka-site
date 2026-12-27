#!/usr/bin/env node
// Checks for the creator pages (scripts/build-go.mjs), headless, against this checkout on a local port.
// Every page in scripts/go/creators.json: iPhone Safari at four sizes, TikTok's and Instagram's own browsers (by their
// user agents), Android, a computer, no script, Reduce Motion. Nothing leaves this machine: PostHog, Supabase and the App
// Store are answered here, and what would have been sent is read. No tap ever reaches the App Store. It can't stand in for the real TikTok app on a phone.
//   cd <a folder with playwright> && node <this checkout>/scripts/go-check.mjs [folder for pictures]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { extname, join } from 'node:path';
import { gunzipSync } from 'node:zlib';
const { chromium, webkit } = createRequire(join(process.cwd(), 'x.js'))('playwright');
const SITE = decodeURIComponent(new URL('..', import.meta.url).pathname), SHOTS = process.argv[2];
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.jpg': 'image/jpeg' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  try { const body = await readFile(join(SITE, path)); res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
}).listen(0, '127.0.0.1');
await new Promise((r) => server.once('listening', r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
const TT = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 musical_ly_42.1.0 BytedanceWebview/d8a21c6 TikTok/42.1.0';
const IG = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 410.0.0.30.115 (iPhone16,1; iOS 18_5; en_US; en; scale=3.00; 1179x2556)';
const AND = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36';
let bad = 0, n = 0;
const check = (what, ok, more = '') => { n++; if (!ok) { bad++; console.log(`FAIL ${what} ${more}`); } };
const engines = { webkit: await webkit.launch(), chromium: await chromium.launch() };
async function open(engine, ua, w, h, path, extra = {}) {
  const c = await engines[engine].newContext({ userAgent: ua, viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: w < 1000, isMobile: engine === 'chromium' && w < 1000, ...extra });
  const seen = { store: [], errors: [], missing: [], out: [] };
  await c.route('**/*', async (r) => {
    const u = r.request().url();
    if (u.startsWith(BASE) || u.startsWith('data:') || u.startsWith('blob:')) return r.continue();
    if (/apps\.apple\.com/.test(u)) { seen.store.push(u); return r.fulfill({ status: 200, contentType: 'text/html', body: 'store' }); }
    seen.out.push(u); return r.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
  });
  const p = await c.newPage();
  // A tap on an App Store link must never be let through: WebKit on a Mac hands it to the system and the real App Store
  // opens, before the route above can answer (it did, 12-27). The page's own code runs first; what it lets by is noted and stopped.
  await c.exposeBinding('__store', (_, u) => { seen.store.push(u); });
  await c.addInitScript(() => addEventListener('click', (e) => { const a = e.target.closest?.('a[href*="apps.apple.com"]'); if (a && !e.defaultPrevented) { e.preventDefault(); window.__store(a.href); } }));
  p.on('pageerror', (e) => seen.errors.push(String(e)));
  p.on('response', (r) => { if (r.url().startsWith(BASE) && r.status() >= 400) seen.missing.push(r.url()); });
  await p.goto(BASE + path, { waitUntil: 'load' });
  return { c, p, seen };
}
const shot = async (p, name) => SHOTS && p.screenshot({ path: join(SHOTS, `${name}.png`) });
const sideways = (p) => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const rows = JSON.parse(readFileSync(join(SITE, 'scripts/go/creators.json'), 'utf8'));
for (const r of rows) {
  const at = `/go/${r.slug}/`, ct = r.ct || `c-${r.code}`;
  for (const [w, h] of [[320, 568], [390, 664], [390, 844], [430, 932]]) {
    const { c, p, seen } = await open('webkit', IOS, w, h, at); const on = `${r.slug} iPhone ${w}x${h}`;
    await p.waitForTimeout(500);
    check(`${on}: no script error`, !seen.errors.length, seen.errors.join(' | '));
    check(`${on}: every file is there`, !seen.missing.length, seen.missing.join(' '));
    check(`${on}: never goes sideways`, (await sideways(p)) <= 0, String(await sideways(p)));
    const bar = await p.locator('#by').boundingBox(), get = await p.locator('#by a.get').boundingBox();
    check(`${on}: the bar stands at the foot of the first screen`, bar && Math.abs(bar.y + bar.height - h) < 2, JSON.stringify(bar));
    check(`${on}: Get the app is a full target`, get && get.height >= 44 && get.x >= 0 && get.x + get.width <= w, JSON.stringify(get));
    if (r.code) {
      const b = await p.locator('#code b').evaluate((e) => { const q = e.getBoundingClientRect(); return { t: e.textContent, r: q.right }; });
      check(`${on}: the whole code can be read`, b.t === r.code && b.r <= w, JSON.stringify(b));
    } else check(`${on}: no code is promised`, (await p.locator('#code').count()) === 0);
    const cts = await p.evaluate(() => [...document.querySelectorAll('a[href*="apps.apple.com"]')].map((a) => new URL(a.href).searchParams.get('ct')));
    check(`${on}: every store link is this creator's`, cts.length > 0 && cts.every((x) => x === ct), cts.join());
    check(`${on}: it never leaves by itself`, !seen.store.length && p.url() === BASE + at);
    if (w === 390 || w === 320) await shot(p, `${r.slug}-${w}x${h}`);
    await p.evaluate(() => scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(250);
    const end = await p.evaluate(() => { const f = document.querySelector('.foot p').getBoundingClientRect(), b = document.querySelector('#by').getBoundingClientRect(); return f.bottom - b.top; });
    check(`${on}: the last words are not under the bar`, end <= 1, String(end));
    await c.close();
  }
  { // a plain tap in Safari and in Instagram goes to the store
    for (const [name, ua] of [['Safari', IOS], ['Instagram', IG]]) {
      const { c, p, seen } = await open('webkit', ua, 390, 664, at); await p.waitForTimeout(400);
      await p.locator('#by a.get').tap(); await p.waitForTimeout(900);
      check(`${r.slug} ${name}: a tap goes to the App Store once, with ct`, seen.store.length === 1 && new URL(seen.store[0]).searchParams.get('ct') === ct, seen.store.join(' '));
      await c.close();
    }
  }
  { // TikTok: the hold sheet, with the code, and a tap goes nowhere
    const { c, p, seen } = await open('webkit', TT, 390, 660, at); await p.waitForTimeout(500);
    await p.locator('#by a.get').tap();
    const up = await p.waitForSelector('.tt-hold.on', { timeout: 3000 }).then(() => true, () => false); await p.waitForTimeout(600);
    check(`${r.slug} TikTok: a tap brings up the hold sheet`, up);
    if (up) {
      if (r.code) check(`${r.slug} TikTok: the sheet says the code`, (await p.textContent('.tt-hold .tt-code b')).trim() === r.code);
      check(`${r.slug} TikTok: the button to hold is this creator's`, (await p.evaluate(() => new URL(document.querySelector('.tt-go').href).searchParams.get('ct'))) === ct);
      const go = await p.locator('.tt-go').boundingBox();
      check(`${r.slug} TikTok: that button is on the screen, over the bar`, go && go.y + go.height <= 660 && await p.evaluate(() => { const g = document.querySelector('.tt-go'), q = g.getBoundingClientRect(); return g.contains(document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2)); }), JSON.stringify(go));
      check(`${r.slug} TikTok: the sheet stays inside the screen`, (await sideways(p)) <= 0);
      await shot(p, `${r.slug}-tiktok`);
      await p.locator('.tt-go').tap(); await p.waitForTimeout(400);
      check(`${r.slug} TikTok: a tap on it goes nowhere`, !seen.store.length && p.url() === BASE + at, seen.store.join(' '));
      await p.locator('.tt-x').tap(); await p.waitForTimeout(500);
      check(`${r.slug} TikTok: it closes`, (await p.locator('.tt-hold.on').count()) === 0);
    }
    check(`${r.slug} TikTok: no script error`, !seen.errors.length, seen.errors.join(' | '));
    await c.close();
  }
  { // Android: the waitlist, no code, no store
    const { c, p, seen } = await open('chromium', AND, 412, 800, at); await p.waitForTimeout(500);
    check(`${r.slug} Android: says iPhone only`, /iPhone only for now/.test(await p.textContent('#by')) && (await p.locator('#code').count()) === 0);
    await p.locator('#by a.get').tap();
    check(`${r.slug} Android: a tap brings up the waitlist`, await p.waitForSelector('.aw-sheet', { timeout: 3000 }).then(() => true, () => false));
    await p.waitForTimeout(500); await shot(p, `${r.slug}-android`);
    check(`${r.slug} Android: no store`, !seen.store.length); check(`${r.slug} Android: no script error`, !seen.errors.length, seen.errors.join(' | '));
    await c.close();
  }
  if (r.code) { // the code goes to the clipboard, and says so, and goes back
    const { c, p, seen } = await open('chromium', IOS, 390, 844, at, { permissions: ['clipboard-read', 'clipboard-write'] }); await p.waitForTimeout(400);
    await p.locator('#code').tap(); await p.waitForTimeout(250);
    check(`${r.slug}: a tap copies the code and says so`, (await p.evaluate(() => navigator.clipboard.readText())) === r.code && /copied/.test(await p.textContent('#code')));
    await p.waitForTimeout(2000); check(`${r.slug}: then it is the code again`, /at sign up/.test(await p.textContent('#code')));
    check(`${r.slug}: copying breaks nothing`, !seen.errors.length); await c.close();
  }
  { // a computer
    const { c, p, seen } = await open('chromium', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36', 1440, 900, at); await p.waitForTimeout(500);
    const get = await p.locator('#by a.get').boundingBox();
    check(`${r.slug} computer: the creator and the button at the head`, get && get.y < 80, JSON.stringify(get)); check(`${r.slug} computer: not sideways`, (await sideways(p)) <= 0);
    check(`${r.slug} computer: no script error`, !seen.errors.length, seen.errors.join(' | ')); await shot(p, `${r.slug}-1440`); await c.close();
  }
  { // no script at all, and Reduce Motion
    const a = await open('webkit', IOS, 390, 664, at, { javaScriptEnabled: false });
    check(`${r.slug} no script: the button and the code are there`, await a.p.locator('#by a.get').isVisible() && (!r.code || await a.p.locator('#code b').isVisible())); await a.c.close();
    const b = await open('webkit', IOS, 390, 664, at, { reducedMotion: 'reduce' }); await b.p.waitForTimeout(400);
    const one = await b.p.screenshot(); await b.p.waitForTimeout(2500); const two = await b.p.screenshot();
    check(`${r.slug} Reduce Motion: nothing moves by itself`, one.equals(two)); check(`${r.slug} Reduce Motion: no script error`, !b.seen.errors.length); await b.c.close();
  }
}
console.log(`${n - bad} of ${n} checks pass, ${rows.length} pages`);
await Promise.all(Object.values(engines).map((b) => b.close())); server.close(); process.exit(bad ? 1 : 0);
