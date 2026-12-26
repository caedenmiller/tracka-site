// Shoots one <k-binder> as a still with a clear ground, for the first paint and for browsers with no script.
//   node scripts/kit-still.mjs kit/index.html '#first' kit/stills/moon.webp 296 2.5
// page, selector, output, --w in px, pixels per px. The still covers -.02 to 1.40 of --w across and -.13 to 1.536 down
// (kit.css .k-still). Needs Playwright (PLAYWRIGHT=its folder) and cwebp.
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';
const { chromium } = await import(pathToFileURL(resolve(process.env.PLAYWRIGHT || `${process.env.HOME}/.npm/_npx/f0a362733743bae2/node_modules/playwright`, 'index.mjs')));
const [, , page, sel, out, w = '296', dpr = '2.5', quality = '76'] = process.argv;
const browser = await chromium.launch();
const tab = await (await browser.newContext({ viewport: { width: 1000, height: 1300 }, deviceScaleFactor: +dpr, reducedMotion: 'reduce' })).newPage();
await tab.goto(pathToFileURL(resolve(page)).href);
await tab.evaluate(({ sel, w }) => {
  const old = document.querySelector(sel), b = old.cloneNode(false), html = old.dataset.pages;
  b.innerHTML = html; b.style.cssText = `--w:${w}px;--near:0 0 #0000;position:absolute;left:100px;top:100px`;
  document.documentElement.style.background = document.body.style.background = 'transparent';
  document.body.replaceChildren(b);
}, { sel, w });
await tab.waitForTimeout(1200);
const W = +w, png = out + '.png';
await tab.screenshot({ path: png, omitBackground: true, clip: { x: 100 - W * 0.02, y: 100 - W * 0.13, width: W * 1.42, height: W * 1.66575 } });
await browser.close();
execFileSync('cwebp', ['-quiet', '-q', quality, '-alpha_q', '80', '-m', '6', png, '-o', out]);
rmSync(png);
