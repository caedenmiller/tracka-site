// One frame of the snake film, built from nothing: points, lines, shape, light, colour, brush, then it moves, and comes apart into the points again. films/build.mp4 is made from the film's own source; its last frame meets its first.
// It plays by itself, silently; a finger or a mouse pulls it back and forth, and seven thin bars under it fill as it goes, each one a way to its part. One word and one line at a time say what happens.
// Where a page can't play a video in place (TikTok's browser, an iPhone saving power, reduced motion) the same seven moments are pictures, each wiped in over the last.
{
  const box = document.querySelector('#steps'), scr = box.querySelector('.screen'), film = scr.querySelector('.build'), imgs = [...scr.querySelectorAll('img')], seg = box.querySelector('.marks'), tells = [...box.querySelectorAll('.tell p')], btns = [...seg.querySelectorAll('button')], END = imgs.length - 1;
  const AT = [0, .9, 2.8, 4.4, 6.1, 7.6, 9.7], LEN = 14.2, still = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, m) => Math.min(m, Math.max(0, v)), ease = v => v < .5 ? 4 * v ** 3 : 1 - (-2 * v + 2) ** 3 / 2;
  let mode = '', seen = true, grab = null, raf = 0;
  const light = k => { if (+seg.dataset.k === k) return; seg.dataset.k = k; tells.forEach((e, i) => e.classList.toggle('on', i === k)); btns.forEach((b, i) => { b.setAttribute('aria-checked', i === k); b.tabIndex = i === k ? 0 : -1; }); };

  // ---- The film ----
  let want = null, paused = false;
  const part = v => btns.forEach((b, i) => b.style.setProperty('--f', clamp(v - i, 1).toFixed(3))), fill = t => { const k = at(t), z = AT[k + 1] ?? LEN; light(k); part(k + (t - AT[k]) / (z - AT[k])); };
  const go = () => film.play().catch(() => {}), at = t => { let k = 0; while (k < END && AT[k + 1] <= t + .02) k++; return k; };
  const seek = t => { want = clamp(t, LEN - .04); if (!film.seeking) { film.currentTime = want; want = null; } fill(want ?? film.currentTime); }; // one jump at a time: the next waits for this one
  film.addEventListener('seeked', () => { if (want !== null) { film.currentTime = want; want = null; } });
  const watch = () => { raf = 0; if (mode !== 'film' || !seen) return; if (!grab) fill(film.currentTime); raf = requestAnimationFrame(watch); }, look = () => { if (!raf) raf = requestAnimationFrame(watch); };
  film.loop = true;

  // ---- The pictures ----
  let p = 0, from = 0, to = null, t0 = 0, mine = false, clock = 0, was = 0;
  function put(v) { p = clamp(v, END); const f = p % 1; imgs.forEach((im, i) => { im.style.clipPath = i ? `inset(0 ${(1 - clamp(p - i + 1, 1)) * 100}% 0 0)` : ''; }); scr.style.setProperty('--x', f * 100 + '%'); scr.style.setProperty('--o', f > .004 && f < .996 ? 1 : 0); light(Math.round(p)); part(p + 1); }
  const HOLD = .8, WIPE = 1.1;
  function tick(n) {
    raf = 0; if (!seen || mode !== 'pictures') return; const d = Math.min(.1, (n - was) / 1000); was = n;
    if (to !== null) { const u = Math.min(1, (n - t0) / 520); put(from + (to - from) * ease(u)); if (u === 1) to = null; } else if (!mine) { clock = (clock + d) % (END * (HOLD + WIPE) + 3); const i = Math.floor(clock / (HOLD + WIPE)); put(i >= END ? END : i + ease(clamp((clock - i * (HOLD + WIPE) - HOLD) / WIPE, 1))); }
    if (to !== null || !mine) run();
  }
  const run = () => { if (!raf) { was = performance.now(); raf = requestAnimationFrame(tick); } };
  function pictures() { if (mode === 'pictures') return; mode = 'pictures'; scr.classList.add('pictures'); film.removeAttribute('src'); imgs.forEach(im => { im.src = im.dataset.src; }); if (still) return put(END); put(0); Promise.all(imgs.map(im => im.decode?.().catch(() => {}))).then(run); }

  // ---- Both ----
  const jump = i => { if (mode === 'pictures') { mine = true; if (still) return put(i); from = p; to = i; t0 = performance.now(); run(); } else { paused = false; seek(AT[i]); go(); } };
  btns.forEach((b, i) => b.onclick = () => jump(i));
  seg.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const i = clamp(+seg.dataset.k + d, END); jump(i); btns[i].focus(); });
  scr.addEventListener('pointerdown', e => { if (e.button) return; grab = { x: e.clientX, v: mode === 'film' ? film.currentTime : p, on: false }; scr.setPointerCapture(e.pointerId); });
  scr.addEventListener('pointermove', e => {
    if (!grab) return; const dx = e.clientX - grab.x; if (!grab.on) { if (Math.abs(dx) < 6) return; grab.on = mine = true; to = null; grab.x = e.clientX; if (mode === 'film') { film.pause(); grab.v = film.currentTime; } else grab.v = p; return; }
    mode === 'film' ? seek(grab.v + dx / scr.clientWidth * 9) : put(grab.v + dx / scr.clientWidth * 4);
  });
  scr.addEventListener('pointerup', () => { const g = grab; grab = null; if (!g) return; if (mode === 'film') { if (g.on) { paused = false; go(); } else if (film.paused) { paused = false; go(); } else { paused = true; film.pause(); } } else if (!g.on) jump(p >= END ? 0 : Math.round(p) + 1); }); // let go and it goes on from there; a tap stops it, and starts it
  scr.addEventListener('pointercancel', () => { const g = grab; grab = null; if (g?.on && mode === 'film' && !paused) go(); });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (mode === 'film') { if (!seen) film.pause(); else { look(); if (!paused) go(); } } else if (mode && seen && !still) run(); }).observe(scr);
  document.addEventListener('visibilitychange', () => { if (mode === 'film') document.hidden ? film.pause() : seen && !paused && go(); });
  light(0);
  if (still || window.INLINE) pictures(); else {
    film.src = film.dataset.src; film.addEventListener('playing', () => { if (!mode) { mode = 'film'; look(); } }); film.addEventListener('error', () => { if (mode !== 'film') pictures(); });
    film.play().catch(x => { if (x.name === 'NotAllowedError' || x.name === 'NotSupportedError') pictures(); }); setTimeout(() => { if (!mode) pictures(); }, 9000); // nothing came: the pictures are far smaller
  }
}
