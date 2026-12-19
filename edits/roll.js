// The little note roll in the boxes: the song under the film, its tune and one quiet line below, sliding to a mark and lighting up as they are heard.
// It has its own steady clock that leans towards the film's and never steps back: a film just started jumps about for a moment before its sound settles.
window.ROLL = (canvas, film, SPAN = canvas.dataset.song === 'game' ? 2 : 2.6, HEAD = .4, LEAD = .02) => {
  const song = window.SONGS?.[canvas.dataset.song], ctx = song && canvas.getContext('2d'); if (!ctx) return;
  const N = song.notes.map(([t, d, p, tune]) => ({ t: t / 1000, d: d / 1000, p, tune })), fit = v => { const s = N.filter(n => n.tune === v).map(n => n.p).sort((a, b) => a - b), q = f => s[Math.floor((s.length - 1) * f)]; return [q(.02), q(.98)]; }, range = [fit(0), fit(1)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, me = canvas.roll = { t: 0, film: false, off: 0 };
  let w = 0, h = 0, dpr = 1, seen = false, was = 0, raf = 0, told = -1, at = 0, show = 0, wait = 0;
  const part = (v, [a, b]) => Math.min(1, Math.max(0, (v - a) / Math.max(1, b - a)));
  function draw(t) {
    if (!w) return; const u = w / 200, X = s => (HEAD + (s - t) / SPAN) * w, gap = 1.8 * u, fat = SPAN > 2.2 ? 8 : 6.5; // the faster song gets a closer look and slimmer notes
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h); ctx.globalAlpha = show;
    for (const n of N) {
      const x = X(n.t), bw = Math.max(n.d / SPAN * w - gap, (n.tune ? fat : 4) * u); if (x > w || x + bw < 0) continue;
      const y = h * (n.tune ? .6 - .42 * part(n.p, range[1]) : .84 - .1 * part(n.p, range[0])), into = t - n.t, on = into >= 0 && into < n.d, pop = !n.tune || into < 0 ? 0 : on ? Math.min(1, into / .05) : Math.max(0, 1 - (into - n.d) / .25);
      const bh = (n.tune ? fat + 3 * pop : 4) * u; ctx.fillStyle = n.tune ? on ? '#e6465a' : into >= 0 ? '#f3a0af' : '#a9b3ae' : into >= 0 ? '#f0c3cb' : '#c6cec9';
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y - bh / 2, bw, bh, Math.min(bh, bw) / 2) : ctx.rect(x, y - bh / 2, bw, bh); ctx.fill();
    }
    ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(230,70,90,.55)'; ctx.fillRect(HEAD * w - .5 * u, h * .1, u, h * .8);
  }
  function tick(now) {
    raf = 0; if (!seen || !w) return; const step = Math.min(.1, (now - was) / 1000); was = now; let t = me.t; me.film = !film.paused;
    if (me.film) {
      const f = film.currentTime; if (f !== told) { told = f; at = now; }
      const stuck = now - at > 180, real = f + Math.min(.06, (now - at) / 1000) + LEAD, off = real - t; // the film's time goes in steps, so add what has passed since the last one
      if (wait && !f) t = 0; // chosen, not started yet
      else if (Math.abs(off) > .5) { t = real; show = 0; } // skipped to another place: fade in there
      else if (!stuck) t += step * (1 + Math.max(-.6, Math.min(.5, off * 4)));
      if (f) wait = 0; me.off = Math.abs(real - t);
    } else if (wait && now - wait < 1500) t = 0; else { wait = 0; t = (t + step) % song.len; }
    show = Math.min(1, show + step * 4); draw(me.t = t); raf = requestAnimationFrame(tick);
  }
  const go = () => { if (still) { show = 1; return draw(me.t = 6.2); } if (!raf && seen && w) { was = performance.now(); raf = requestAnimationFrame(tick); } };
  film.addEventListener('emptied', () => { if (!still) { me.t = show = 0; told = -1; wait = performance.now(); } }); // another film: start clean
  new ResizeObserver(() => { w = canvas.clientWidth; h = canvas.clientHeight; dpr = Math.min(devicePixelRatio || 1, 3); canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); if (w) draw(me.t); go(); }).observe(canvas);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; go(); }).observe(canvas);
};
