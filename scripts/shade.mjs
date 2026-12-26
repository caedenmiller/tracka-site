// Writes /b/shade.js: the app's own colour rules, for the shared binder page. A cover can be any colour
// ("#2a5bd7" in binders.cover_color), and every name on one is white, on a cover that carries it.
//   node scripts/shade.mjs "<the app's folder>"
// Run it again whenever lib/shade.ts or next/lib/white-name.ts changes there, and bump shade.js?v= in b/index.html.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const app = process.argv[2];
if (!app) throw new Error('Which app folder?');
const ts = createRequire(`${app}/package.json`)('typescript');
// The second file goes inside a function of its own: both keep a private list under one name.
const read = (f) => readFileSync(`${app}/${f}`, 'utf8').replace(/^import .*;$/gm, '').replace(/^export /gm, '');
const source = `${read('lib/shade.ts')}\nconst whiteName = (() => {\n${read('next/lib/white-name.ts')}\nreturn { nameGround, fall, COVER_FALL };\n})();`;
const out = ts.transpileModule(source, { compilerOptions: { target: 'ES5', lib: ['es2019'], removeComments: true, downlevelIteration: true } }).outputText;
const face = `
  var INK = '#1d2422', nameGround = whiteName.nameGround, fall = whiteName.fall, COVER_FALL = whiteName.COVER_FALL;
  function mix(a, b, t) {
    return '#' + [1, 3, 5].map(function (i) {
      var x = parseInt(a.slice(i, i + 2), 16), y = parseInt(b.slice(i, i + 2), 16);
      return ('0' + Math.round(x + (y - x) * t).toString(16)).slice(-2);
    }).join('');
  }
  // binder-art.tsx BinderCover: the board, its spine and its edge as they fall to their foot, and the name's shadow.
  window.trackaShade = {
    is: function (key) { return typeof key === 'string' && isShade(key); },
    of: shadeColor,
    face: function (cover, spine, deep) {
      var g = nameGround(cover), edge = mix(spine, INK, deep ? 0.4 : 0.16), f = g.foot;
      return {
        cover: f ? fall(cover, f.cover, COVER_FALL) : cover,
        spine: f ? fall(spine, f.spine, COVER_FALL) : spine,
        edge: f ? fall(edge, mix(f.spine, INK, 0.16), COVER_FALL) : edge,
        foot: f ? 0.05 : 0.1,
        glow: g.glow
      };
    }
  };`;
writeFileSync(new URL('../b/shade.js', import.meta.url), `// Made by scripts/shade.mjs from the app's lib/shade.ts and next/lib/white-name.ts. Don't edit it here.\n(function () {\n${out}${face}\n})();\n`);
