// What goes on behind the film, drawn under it: one lane for each thing, all sliding past a line that stays put. Everything on it is read from the film's own
// source (behind/<film>.json): the camera, what moves, the light, live values, every sound, the voice, the words, the frames.
// Same handles as Tracka Edit's timeline.js, so the shared player drives it: show, start, draw, dirty, pps, held.
window.TIMELINE = canvas => {
  const ctx = canvas.getContext && canvas.getContext('2d'); if (!ctx) return null;
  const STEP = .05, CELL = 90, COLS = 10, still = matchMedia('(prefers-reduced-motion: reduce)').matches, font = 'Geist,Helvetica,Arial,sans-serif';
  const BLUE = '#2f7de0', GONE = '#8dbcf2', AHEAD = '#bcc7d4', INK = '#1b2430', PALE = '#66717f', BED = '#dde4ec';
  let F, w = 0, h = 0, dpr = 1, P = -1, held = false, dirty = true, ready = false, small = false, pps = 130, L = {}, side = 0, now = ''; const pics = {};
  // The lanes from top to bottom, and how tall each is next to the others.
  const LANES = [['pics', 'Frames', 2.5], ['camera', 'Camera', 1.25], ['movement', 'Movement', 1.25], ['light', 'Light', 1.1], ['v1', '', 1.15], ['v2', '', 1.15], ['sounds', 'Sounds', 1.15], ['voice', 'Voice', 1.15], ['words', 'Words', 1.1]];
  function lay() {
    small = w < 380; side = small ? 62 : 78; pps = small ? 130 : 160; const gap = small ? 3 : 4, all = LANES.reduce((s, l) => s + l[2], 0), unit = (h - 12 - gap * (LANES.length - 1)) / all; let y = 6; L = {};
    for (const [id, name, k] of LANES) { L[id] = { y, h: unit * k, name }; y += unit * k + gap; } dirty = true;
  }
  function size() { w = canvas.clientWidth; h = canvas.clientHeight; dpr = Math.min(devicePixelRatio || 1, 3); canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); P = -1; lay(); }
  function get(f) {
    if (!ready || pics[f.strip]) return; const k = pics[f.strip] = { im: new Image(), at: 0 }; k.im.decoding = 'async'; k.im.src = f.strip;
    (k.im.decode ? k.im.decode() : new Promise((y, n) => { k.im.onload = y; k.im.onerror = n; })).then(() => { k.at = performance.now(); dirty = true; }, () => {});
  }
  const round = (x, y, bw, bh, r) => { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, bw, bh, Math.min(r, bw / 2, bh / 2)) : ctx.rect(x, y, bw, bh); };
  const mix = (a, b, v) => a.map((q, i) => Math.round(q + (b[i] - q) * v));
  const write = (s, x, y, room, px, weight = 500) => { ctx.font = `${weight} ${px}px ${font}`; const wide = ctx.measureText(s).width; if (wide > room) { px = Math.max(8.5, px * room / wide); ctx.font = `${weight} ${px}px ${font}`; if (ctx.measureText(s).width > room + 1) return false; } ctx.fillText(s, x, y); return true; };
  function draw(t) {
    dirty = false; if (!w || !F) return; const B = F.behind, left = side, wide = w - left, home = left + Math.min(Math.round(wide * .34), 6 + t * pps); // the line walks in with the first second
    if (P < 0 || still && !held || !held && Math.abs(home - P) < 2.5) P = home; else if (!held) { P += (home - P) * .25; dirty = true; }
    const X = s => P + (s - t) * pps, t0 = Math.max(0, t - (P - left) / pps), t1 = Math.min(F.length, t + (w - P) / pps), txt = small ? 10.5 : 12.5, live = [];
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h); ctx.textBaseline = 'middle'; ctx.save(); ctx.beginPath(); ctx.rect(left, 0, wide, h); ctx.clip();
    // The frames
    { const l = L.pics, k = pics[F.strip], fade = k?.at ? still ? 1 : Math.min(1, (performance.now() - k.at) / 450) : 0; if (k?.at && fade < 1) dirty = true;
      ctx.save(); round(X(0), l.y, F.length * pps, l.h, 6); ctx.clip(); ctx.fillStyle = '#cfd8e2'; ctx.fillRect(left, l.y, wide, l.h);
      if (fade) { const step = l.h / pps; ctx.globalAlpha = fade; for (let i = Math.floor(t0 / step); i * step < t1; i++) { const n = Math.min(F.pics - 1, Math.round(i * step * 4)); ctx.drawImage(k.im, n % COLS * CELL + .5, Math.floor(n / COLS) * CELL + .5, CELL - 1, CELL - 1, X(i * step), l.y, l.h + .6, l.h); } ctx.globalAlpha = 1; }
      ctx.fillStyle = 'rgba(232,238,245,.5)'; ctx.fillRect(P, l.y, w - P, l.h); ctx.restore(); }
    // What happens, and when: a block as long as it lasts, its name staying in sight while it does.
    for (const id of ['camera', 'movement', 'light']) {
      const l = L[id], list = F.lanes[id], c = l.y + l.h / 2;
      if (id === 'light') { // the light itself, from night to noon
        const V = B.curves.light; for (let x = left; x < w; x += 3) { const s = t + (x - P) / pps; if (s < 0 || s > F.length) continue; const v = V[Math.min(V.length - 1, Math.round(s * 20))]; ctx.fillStyle = `rgb(${mix([58, 74, 118], [255, 236, 190], v)})`; ctx.globalAlpha = s <= t ? 1 : .55; ctx.fillRect(x, l.y, 3.2, l.h); } ctx.globalAlpha = 1;
      }
      list.forEach(([a, b, s], i) => {
        const next = list[i + 1]?.[0] ?? F.length, x = X(a), end = X(b); if (x > w || Math.max(end, X(next)) < left) return; const on = a <= t && t < b, past = b <= t; if (on) live.push(s);
        if (id !== 'light') { ctx.fillStyle = on ? BLUE : past ? '#bcd7f7' : '#cdd6e0'; round(x + .5, l.y, Math.max(3, end - x - 1.5), l.h, 5); ctx.fill(); }
        const at = Math.max(x + 6, Math.min(left + 6, end - 20)), room = X(next) - at - 6; if (room < 22) return; const day = id === 'light' && B.curves.light[Math.min(B.curves.light.length - 1, Math.round(Math.max(a, Math.min(t, b)) * 20))] > .45;
        // A name longer than its block runs on past it: the part on the block and the part off it each get the colour that reads there.
        const ink = id === 'light' ? day ? INK : '#fff' : past || !on ? '#33415a' : '#fff'; ctx.fillStyle = ink; if (id === 'light' || !on) { write(s, at, c + .5, room, txt); return; }
        ctx.save(); ctx.beginPath(); ctx.rect(left, l.y, Math.max(0, end - left), l.h); ctx.clip(); write(s, at, c + .5, room, txt, 600); ctx.restore(); ctx.save(); ctx.beginPath(); ctx.rect(end, l.y, w, l.h); ctx.clip(); ctx.fillStyle = INK; write(s, at, c + .5, room, txt, 600); ctx.restore();
      });
    }
    // Two of the film's live values, as they really run.
    F.values.forEach((id, k) => { const l = L['v' + (k + 1)], V = B.curves[id], y = s => l.y + l.h - 2 - (l.h - 5) * V[Math.min(V.length - 1, Math.max(0, Math.round(s * 20)))], run = (a, b, fill, line) => { if (b <= a) return; ctx.beginPath(); ctx.moveTo(X(a), l.y + l.h); for (let s = a; s < b; s += .05) ctx.lineTo(X(s), y(s)); ctx.lineTo(X(b), y(b)); ctx.lineTo(X(b), l.y + l.h); ctx.fillStyle = fill; ctx.fill(); ctx.beginPath(); for (let s = a; s < b; s += .05) s === a ? ctx.moveTo(X(s), y(s)) : ctx.lineTo(X(s), y(s)); ctx.lineTo(X(b), y(b)); ctx.strokeStyle = line; ctx.lineWidth = 1.75; ctx.lineJoin = 'round'; ctx.stroke(); };
      const cut = Math.min(Math.max(t, t0), t1); run(cut, t1, 'rgba(160,176,196,.22)', AHEAD); run(t0, cut, 'rgba(94,163,242,.28)', '#5ea3f2'); ctx.fillStyle = BLUE; ctx.beginPath(); ctx.arc(P, y(t), 3.6, 0, 7); ctx.fill(); });
    { const l = L.sounds, c = l.y + l.h / 2, list = B.sounds; let free = -1e9; // a dot where it is heard, its name where there is room
      list.forEach(([a, s], i) => { const x = X(a); if (x > w || x < left - 140) return; const since = t - a, hit = since >= 0 && since < .35 ? 1 - since / .35 : 0; if (since >= 0 && since < .5) live.push(s);
        const next = i + 1 < list.length ? X(list[i + 1][0]) : 1e9; ctx.fillStyle = hit ? BLUE : since >= 0 ? GONE : '#9dabbb'; ctx.beginPath(); ctx.arc(x + 3, c, 2.6 + 3.4 * hit, 0, 7); ctx.fill();
        if (hit && !still) { ctx.strokeStyle = `rgba(47,125,224,${hit * .5})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x + 3, c, 4 + 9 * (1 - hit), 0, 7); ctx.stroke(); }
        const from = x + 10; if (from >= free && next - from > 30) { ctx.fillStyle = hit ? INK : PALE; if (write(s, from, c + .5, next - from - 5, txt)) free = next; } }); }
    { const l = L.voice, pitch = STEP * pps, mid = l.y + l.h / 2; for (let i = Math.floor(t0 / STEP); i < F.loud.length && i * STEP <= t1; i++) { const s = i * STEP, bh = Math.max(2, l.h * F.loud[i] / 99); ctx.fillStyle = s <= t ? t - s < .12 ? BLUE : GONE : AHEAD; round(X(s), mid - bh / 2, Math.max(2, pitch * .5), bh, 2); ctx.fill(); } }
    { const l = L.words, c = l.y + l.h / 2; F.words.forEach(([a, b, s], i) => { const next = F.words[i + 1]?.[0] ?? F.length, x = X(a); if (x > w || X(next) < left) return; ctx.fillStyle = a <= t && t < b + .1 ? INK : PALE; write(s, x, c + .5, X(next) - x - 8, small ? 11.5 : 13.5); }); }
    ctx.restore();
    // The names of the lanes, on a strip the lanes slide under.
    const g = ctx.createLinearGradient(left - 6, 0, left + 10, 0); g.addColorStop(0, BED); g.addColorStop(1, 'rgba(221,228,236,0)'); ctx.fillStyle = BED; ctx.fillRect(0, 0, left - 6, h); ctx.fillStyle = g; ctx.fillRect(left - 6, 0, 16, h);
    ctx.fillStyle = PALE; const names = { v1: F.values[0], v2: F.values[1] }; for (const [id] of LANES) { const l = L[id], s = names[id] ? names[id][0].toUpperCase() + names[id].slice(1) : l.name; write(s, small ? 9 : 12, l.y + l.h / 2 + .5, left - (small ? 13 : 18), small ? 10.5 : 12.5); }
    ctx.fillStyle = BLUE; ctx.fillRect(P - 1, 0, 2, h); ctx.beginPath(); ctx.arc(P, 0, 4.5, 0, 7); ctx.fill();
    const s = live.join(', '); if (s !== now) canvas.dataset.now = now = s; // what is under the line, for the checks
  }
  new ResizeObserver(size).observe(canvas); document.fonts?.ready.then(() => { dirty = true; });
  return { show(p) { F = window.FILMS[p]; F.lanes ||= Object.fromEntries(['camera', 'movement', 'light'].map(k => [k, F.behind.events.filter(e => e[2] === k).map(e => [e[0], e[1], e[3]])])); P = -1; get(F); dirty = true; }, start() { if (ready) return; ready = true; if (F) get(F); }, draw,
    get dirty() { return dirty; }, set dirty(x) { dirty = x; }, get pps() { return pps; }, set held(x) { held = x; dirty = true; } };
};
