#!/usr/bin/env node
// The creator pages, all of them, from one list (12-26).
//
//   node scripts/build-go.mjs            writes go/<slug>/index.html for every row of scripts/go/creators.json
//   node scripts/build-go.mjs pink logan only those
//   node scripts/build-go.mjs --check    writes nothing; fails if a page on disk is not what the list makes
//   node scripts/build-go.mjs --row '{"slug":"ash","code":"ASH","name":"ash","handle":"ash.cards","platform":"tiktok"}'
//                                        prints that one page and writes nothing (the app repo's add-creator --dry-run)
//
// A new creator: scripts/creators/add-creator.mjs in the app repo adds the row here, the code in the database and the page.
//
// A page is the front page cut down, with the creator in a bar at its foot. The first screen, the
// reviews, the shelves, the features and all that is in Pro are lifted out of index.html as they stand, so a change to the
// front page reaches these pages the next time this runs, and the scripts' versions come along with them.
// The page's own parts are scripts/go/page.html (the frame), go/go.css and go/go.js.
//
// A row: slug (the folder), code (what is typed at sign up, or null for a link with no code), ct (the
// App Store campaign; left out, it is c-<CODE>), name, handle, platform (tiktok, instagram, app),
// picture (an address on this site, or none), quote (true when their review is on the front page: it
// then comes first in the row), cover (the kit colour behind their initial when there is no picture).
// go/livetest, go/reddit, go/slides, go/tiktok and go/tt-test are not in the list and are never written.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const fail = (m) => { console.error(m); process.exit(1); };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const home = read('index.html');
const frame = read('scripts/go/page.html');
const creators = JSON.parse(read('scripts/go/creators.json'));
const KEEP = ['livetest', 'reddit', 'slides', 'tiktok', 'tt-test'];
const COVERS = ['sky', 'mint', 'lavender', 'butter', 'pistachio', 'peach'];

// One piece of the front page, whole. It must be there exactly once.
function cut(re, what) {
  const all = home.match(new RegExp(re.source, 'g'));
  if (!all || all.length !== 1) fail(`index.html: expected one ${what}, found ${all ? all.length : 0}. The front page changed; look at scripts/build-go.mjs.`);
  return all[0];
}
const section = (cls) => cut(new RegExp(`<section class="${cls}"[\\s\\S]*?</section>`), `<section class="${cls}">`);
const asset = (file) => cut(new RegExp(`/${file.replace(/[.]/g, '\\.').replace('/', '\\/')}\\?v=\\d+`), file);

const parts = {
  hero: section('hero'),
  reviews: section('reviews'),
  shelves: section('shelves'),
  features: section('features'),
  more: section('more'),
  mark: cut(/<svg viewBox="207 216 610 610"[\s\S]*?<\/svg>/, 'brand mark'),
  'track.js': asset('track.js'), 'kit.css': asset('kit/kit.css'), 'home.css': asset('home/front.css'), // the front page's own sheet; a page made before 1-1-2027 keeps home.css until it is made again
 
  'home.js': asset('home/home.js'), 'kit.js': asset('kit/kit.js'), 'escape.js': asset('escape.js'), 'android.js': asset('android.js'),
};
const question = (q) => cut(new RegExp(`<details><summary>${q.replace('?', '\\?')}[\\s\\S]*?</details>`), `question "${q}"`);
const plus = '<i class="k-i k-i-plus"></i>';

// Their own review first, when the front page has one.
function reviewsFor(c) {
  if (!c.quote) return parts.reviews;
  const list = parts.reviews.match(/<li>[\s\S]*?<\/li>/g) || [];
  const mine = list.filter((li) => li.includes(`@${c.handle}<`));
  if (mine.length !== 1) fail(`${c.slug}: quote is true, but the front page has ${mine.length} reviews by @${c.handle}.`);
  const order = [mine[0], ...list.filter((li) => li !== mine[0])];
  let i = 0;
  return parts.reviews.replace(/<li>[\s\S]*?<\/li>/g, () => order[i++]);
}

function page(c) {
  if (!/^[a-z0-9-]+$/.test(c.slug) || KEEP.includes(c.slug)) fail(`${c.slug}: not a folder this writes.`);
  if (c.code && !/^[A-Z0-9]{2,20}$/.test(c.code)) fail(`${c.slug}: code ${c.code} is not capitals and digits.`);
  const ct = c.ct || (c.code ? `c-${c.code}` : fail(`${c.slug}: no code and no ct.`));
  if (!/^[A-Za-z0-9-]{1,40}$/.test(ct)) fail(`${c.slug}: ct ${ct} can't go in a link.`);
  if (c.picture && !existsSync(join(root, c.picture))) fail(`${c.slug}: no picture at ${c.picture}.`);
  const store = `https://apps.apple.com/app/apple-store/id6778956833?pt=129011221&amp;ct=${ct}&amp;mt=8`;
  // As their followers know them: the handle of the account that sent them, or the name they go by in the app.
  const shown = c.platform === 'app' ? c.name : `@${c.handle}`;
  const face = c.picture
    ? `<img class="face" src="${esc(c.picture)}" width="96" height="96" alt="">`
    : `<i class="face" data-cover="${esc(c.cover || COVERS[c.slug.length % COVERS.length])}" aria-hidden="true">${esc((c.name || c.handle).trim()[0].toUpperCase())}</i>`;
  const code = c.code
    ? `<button class="code" id="code" type="button">Type <b>${esc(c.code)}</b> at sign up<i class="k-i k-i-copy" aria-hidden="true"></i></button>`
    : '';
  // Everything in Pro as the front page has it, and what it is with this code: every code takes $5 off (creators.pro_offer).
  const price = '<p class="price">$29.99 once. No subscription.</p>';
  if (!parts.more.includes(price)) fail('index.html: the price under Everything in Tracka Pro changed; look at scripts/build-go.mjs.');
  const more = c.code ? parts.more.replace(price, () => `<p class="price">$29.99 once. $24.99 with ${esc(c.code)}.</p>`) : parts.more;
  const faq = [
    c.code ? `  <details><summary>What’s the code for?${plus}</summary><p>It takes $5 off Lifetime Pro. Type ${esc(c.code)} when you sign up, and we know ${esc(shown)} sent you.</p></details>` : '',
    '  ' + question('Is it free?'),
    '  ' + question('Is it on Android?'),
  ].filter(Boolean).join('\n');
  // Android has no app to type a code into: the bar says so, and its button is the waitlist (android.js takes the tap).
  const droid = `if(/Android/i.test(navigator.userAgent)||/[?&]preview_android=1(&|$)/.test(location.search)){(function(d){var c=d.getElementById('code'),n=d.createElement('span');n.className='only';n.textContent='iPhone only for now';if(c)c.parentNode.replaceChild(n,c);else d.querySelector('.who p').appendChild(n);d.querySelector('.get span').textContent='Get notified'})(document)}`;
  const fill = { ...parts, more, reviews: reviewsFor(c), store, shown: esc(shown), face, code, faq, droid, label: esc(c.code ? `${shown}’s code and the way to the App Store` : `From ${shown}`) };
  const html = frame.replace(/\{\{([a-z.]+)\}\}/g, (m, k) => (k in fill ? fill[k] : fail(`page.html asks for {{${k}}}, which nothing fills.`)));
  // Every store link on the page carries this creator's campaign and no other.
  const cts = [...html.matchAll(/apps\.apple\.com[^"]*?[?&](?:amp;)?ct=([^&"]+)/g)].map((m) => m[1]);
  if (!cts.length || cts.some((t) => t !== ct)) fail(`${c.slug}: store links carry ${[...new Set(cts)].join(', ') || 'nothing'}, expected only ${ct}.`);
  return html;
}

const args = process.argv.slice(2);
if (args[0] === '--row') { process.stdout.write(page(JSON.parse(args[1]))); process.exit(0); }
const check = args.includes('--check');
const only = args.filter((a) => !a.startsWith('--'));
const rows = only.length ? only.map((s) => creators.find((c) => c.slug === s) || fail(`No creator "${s}" in scripts/go/creators.json.`)) : creators;
if (new Set(creators.map((c) => c.slug)).size !== creators.length) fail('Two rows share a slug.');
let stale = 0;
for (const c of rows) {
  const out = join('go', c.slug, 'index.html'), html = page(c);
  if (check) {
    const same = existsSync(join(root, out)) && read(out) === html;
    if (!same) stale++;
    console.log(`${same ? 'same ' : 'STALE'} ${out}`);
  } else {
    mkdirSync(join(root, 'go', c.slug), { recursive: true });
    writeFileSync(join(root, out), html);
    console.log(`wrote ${out}  ${c.code || '(no code)'}  ct=${c.ct || 'c-' + c.code}`);
  }
}
if (stale) fail(`${stale} page(s) differ from what the list makes. Run: node scripts/build-go.mjs`);
