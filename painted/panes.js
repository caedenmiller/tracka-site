// The two boxes that follow the film above: its words, lit as they are said, and its voice.
window.PANES = (film, now) => {
  if (!document.querySelector('.lines')) return; // the sales page has other boxes
  const lines = document.querySelector('.lines'), cv = document.querySelector('.voice'), ctx = cv.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let F, at = -1, own = 0, was = 0, raf = 0, seen = new Set(), w = 0, h = 0, dpr = 1, last = -1;
  const show = () => { F = now(); at = -1; own = 0; last = -1; lines.replaceChildren(...F.words.map(([, , s]) => { const p = document.createElement('p'); p.textContent = s; return p; })); paint(still ? F.words[0][0] : 0); };
  function paint(t) {
    let i = 0; while (i + 1 < F.words.length && F.words[i + 1][0] <= t + .05) i++;
    if (i !== at) { at = i; [...lines.children].forEach((p, n) => p.classList.toggle('on', n === i)); const p = lines.children[i]; lines.style.setProperty('--y', -(p.offsetTop + p.offsetHeight / 2) + 'px'); }
    if (!w || t === last) return; last = t; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    const n = 23, gap = w / n, k = Math.floor(t / .05), off = t / .05 - k;
    for (let j = -1; j <= n; j++) { const q = k + j - 11, l = F.loud[(q + F.loud.length) % F.loud.length] || 0, bh = Math.max(gap * .5, h * .62 * l / 99), x = (j - off + .5) * gap; ctx.fillStyle = q <= k ? '#5ea3f2' : '#c0cad6'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - gap * .25, (h - bh) / 2, gap * .5, bh, gap * .25) : ctx.rect(x - gap * .25, (h - bh) / 2, gap * .5, bh); ctx.fill(); }
  }
  function tick(n) { raf = 0; if (!seen.size) return; const d = Math.min(.1, (n - was) / 1000); was = n; if (!film.paused) own = film.currentTime; else own = (own + d) % F.length; paint(own); raf = requestAnimationFrame(tick); } // film stopped: they go on by themselves
  const io = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)); if (still) { last = -1; paint(1); } else if (!raf && seen.size) { was = performance.now(); raf = requestAnimationFrame(tick); } }); io.observe(lines); io.observe(cv);
  new ResizeObserver(() => { w = cv.clientWidth; h = cv.clientHeight; dpr = Math.min(devicePixelRatio || 1, 3); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); last = at = -1; paint(own); }).observe(cv);
  show(); return { show };
};
