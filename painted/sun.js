// Move the sun: one frozen moment of the snake film, lit 48 times from dawn to night. Dragging picks the hour; between two pictures it fades, so it never jumps.
{
  const box = document.querySelector('#sun'), cv = box.querySelector('canvas'), ctx = cv.getContext('2d'), dial = box.querySelector('input'), N = 48, pics = [], still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let v = +dial.value, want = v, mine = still, seen = false, raf = 0, was = 0, way = 1, grab = null, asked = false, last = -1;
  // Twelve hours to a sheet, four across: sun/0.jpg to 3.jpg.
  const ok = i => { const s = pics[Math.floor(i / 12)]; return s?.complete && s.naturalWidth; }, put = i => { const k = i % 12; ctx.drawImage(pics[Math.floor(i / 12)], k % 4 * 600, Math.floor(k / 4) * 750, 600, 750, 0, 0, cv.width, cv.height); };
  function draw() {
    const f = v / 1000 * (N - 1), i = Math.floor(f), k = f - i; let a = i; while (a > 0 && !ok(a)) a--; if (!ok(a)) { a = i; while (a < N && !ok(a)) a++; } if (!ok(a)) return;
    ctx.globalAlpha = 1; put(a); if (a === i && k > .02 && ok(i + 1)) { ctx.globalAlpha = k; put(i + 1); } last = v; box.style.setProperty('--p', v / 1000);
  }
  function tick(n) {
    raf = 0; if (!seen) return; const d = Math.min(.1, (n - was) / 1000); was = n;
    if (!mine) { want += way * d * 120; if (want >= 1000 || want <= 0) { way = -way; want = Math.min(1000, Math.max(0, want)); } v = want; dial.value = v; } else v += (want - v) * Math.min(1, d * 14); // a little weight under the finger
    if (Math.abs(v - last) > .4 || last < 0) draw(); if (!mine || Math.abs(want - v) > .3) go(); else { v = want; draw(); }
  }
  const go = () => { if (!raf && seen) { was = performance.now(); raf = requestAnimationFrame(tick); } };
  const hours = ['Dawn', 'Morning', 'Noon', 'Afternoon', 'Sunset', 'Night'], set = x => { mine = true; want = Math.min(1000, Math.max(0, x)); dial.value = want; dial.setAttribute('aria-valuetext', hours[Math.min(5, Math.floor(want / 1000 * 6))]); if (still) { v = want; draw(); } else go(); };
  dial.addEventListener('input', () => set(+dial.value));
  cv.addEventListener('pointerdown', e => { if (e.button) return; grab = { x: e.clientX, v: want }; cv.setPointerCapture(e.pointerId); }); cv.addEventListener('pointermove', e => { if (grab && Math.abs(e.clientX - grab.x) > 5) set(grab.v + (e.clientX - grab.x) / cv.clientWidth * 1100); }); for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => { grab = null; });
  function load() {
    if (asked) return; asked = true; for (let i = 0; i < 4; i++) { const im = pics[i] = new Image(); im.onload = () => { last = -1; if (still || mine) draw(); else go(); }; im.src = `sun/${i}.jpg`; }
  }
  new IntersectionObserver(([e]) => { if (e.isIntersecting) load(); }, { rootMargin: '900px' }).observe(box); new IntersectionObserver(([e]) => { seen = e.isIntersecting; go(); }).observe(cv);
}
