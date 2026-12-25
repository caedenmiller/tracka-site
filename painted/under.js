// Under the paint: the same film without its paint lies over the finished one, frame for frame, and a handle wipes between them while it plays.
// It shows itself once, the first time the film is on the screen, then waits at the edge. Not where a page can't play two videos in place (TikTok's browser).
window.UNDER = (film, screen, now) => {
  if (window.INLINE) return null; const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const v = document.createElement('video'), bar = document.createElement('div'), tag = document.createElement('span'); v.muted = v.playsInline = true; v.preload = 'none'; v.className = 'unpainted'; v.setAttribute('aria-hidden', 'true');
  bar.className = 'wipe'; bar.tabIndex = 0; bar.setAttribute('role', 'slider'); bar.setAttribute('aria-label', 'See the film without its paint'); bar.setAttribute('aria-valuemin', 0); bar.setAttribute('aria-valuemax', 100); bar.innerHTML = '<i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 7-5 5 5 5M15 7l5 5-5 5"/></svg></i>'; tag.className = 'bare'; tag.textContent = 'Before paint'; film.after(v); screen.append(tag, bar);
  let w = 0, grab = null, ready = false, hinted = false, hint = 0, seen = false, raf = 0;
  const put = x => { w = Math.min(1, Math.max(0, x)); screen.style.setProperty('--w', w); bar.setAttribute('aria-valuenow', Math.round(w * 100)); screen.classList.toggle('wiped', w > .3); keep(); };
  const load = () => { const s = now().under; if (!s || v.dataset.src === s) return; v.dataset.src = s; ready = false; v.src = s; v.preload = 'auto'; v.load(); };
  v.addEventListener('loadeddata', () => { ready = true; screen.classList.add('has-under'); keep(); }); v.addEventListener('emptied', () => { ready = false; });
  // The film leads. A small lag is made up by speed, a big one by a jump, and nothing runs while the handle is at the edge.
  function step() {
    raf = 0; if (!ready || w <= .001 || !seen) { v.pause(); return; } const d = v.currentTime - film.currentTime;
    if (film.paused || film.seeking) { if (!v.paused) v.pause(); if (Math.abs(d) > .02 && !v.seeking) v.currentTime = film.currentTime; }
    else { if (v.paused) v.play().catch(() => {}); if (Math.abs(d) > .3) { if (!v.seeking) v.currentTime = film.currentTime + .05; } else v.playbackRate = Math.min(1.25, Math.max(.8, 1 - d * 2)); }
    raf = requestAnimationFrame(step);
  }
  const keep = () => { if (!raf) raf = requestAnimationFrame(step); };
  const calm = () => { cancelAnimationFrame(hint); hint = 0; hinted = true; };
  function show() { // out to the middle and back, once
    if (hinted || still || !ready || film.paused) return; hinted = true; const t0 = performance.now(), go = n => { const u = (n - t0) / 3400; if (u >= 1) { hint = 0; return put(0); } put(.56 * Math.sin(Math.PI * u) ** .8); hint = requestAnimationFrame(go); }; hint = requestAnimationFrame(go);
  }
  bar.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); e.stopPropagation(); calm(); load(); bar.setPointerCapture(e.pointerId); grab = { x: e.clientX, w }; });
  bar.addEventListener('pointermove', e => { if (grab) put(grab.w + (e.clientX - grab.x) / screen.clientWidth); });
  bar.addEventListener('pointerup', e => { const g = grab; grab = null; if (g && Math.abs(e.clientX - g.x) < 5) put(w > .1 ? 0 : .5); }); bar.addEventListener('pointercancel', () => { grab = null; }); bar.addEventListener('click', e => e.stopPropagation());
  bar.addEventListener('keydown', e => { const d = { ArrowRight: .1, ArrowUp: .1, ArrowLeft: -.1, ArrowDown: -.1, Home: -1, End: 1 }[e.key]; if (!d) return; e.preventDefault(); calm(); load(); put(w + d); });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) keep(); else v.pause(); }).observe(screen);
  film.addEventListener('timeupdate', () => { if (seen && film.currentTime > .6) load(); if (seen && film.currentTime > 2.2 && !hint) show(); }); for (const n of ['play', 'pause', 'seeked']) film.addEventListener(n, keep);
  return { show() { calm(); hinted = w > 0; screen.classList.toggle('has-under', false); put(0); hinted = hinted || false; if (now().under) load(); } };
};
