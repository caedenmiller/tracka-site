// The edit's own timeline, drawn under the film: every drawing and every clip where it sits in time, sliding past a line that stays put.
// All of it is read from work/work.js. The two pictures are asked for after the page is usable, and the timeline is whole without them.
// A piece's exact length is the short line under it. Its picture is held at the pink line for as long as the piece is on screen,
// so a drawing that lasts one frame is still seen: whole for that frame, then as an edge in the stack it leaves behind.
window.TIMELINE = canvas => {
  const W = window.WORK, ctx = W && canvas.getContext && canvas.getContext('2d'); if (!ctx) return null;
  const GREY = '#a3ada8', SOFT = '#c2c9c5', DARK = '#6c7672', PINK = '#e6465a', ROSE = '#f08296', CUT = 'rgba(29,36,34,.17)';
  const HEAD = .34, EDGE = 18, TOP = 5, PULSE = 15; // where the line sits across the width; the strip above the rows
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const bar = (x, y, bw, bh, r) => { if (bw <= 0) return; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, bw, bh, Math.min(r, bw / 2)) : ctx.rect(x, y, bw, bh); ctx.fill(); };
  const kits = {};
  // Five pastels from top to bottom (his call 12-18): the tune pink, the quiet notes lavender, then a blue of its own for each of the three rows of shots. Each: still to come, gone by, now.
  const TUNE = ['#eec9cf', '#f2b3bf', '#f08fa2'], MIX = ['#d9cdda', '#d0bdd6', '#b79fd0'], SHOT = [['#c5cce8', '#b1bce6', '#8a9add'], ['#c0d8ea', '#a6cbe8', '#76b2e0'], ['#bfe0e2', '#a2d6da', '#6cc3ca']];
  // With the songs' notes on the page (songs.js), the strip above the rows is the song itself: its tune, and one quiet line under it, on the same clock as the shots.
  let strip = PULSE, lanes = TOP + PULSE + 5;
  function song(key) {
    const s = window.SONGS?.[key]; if (!s) return null;
    const N = s.notes.map(([t, d, p, tune]) => ({ t: t / 1000, d: d / 1000, p, tune })), longest = Math.max(...N.map(n => n.d));
    const span = v => { const l = N.filter(n => n.tune === v).map(n => n.p).sort((a, b) => a - b); return [l[Math.floor(l.length * .02)], l[Math.floor((l.length - 1) * .98)]]; }, R = [span(0), span(1)];
    return (t, t0, t1, X, pps) => { for (const n of N) {
      if (n.t > t1) break; if (n.t < t0 - longest) continue;
      const into = t - n.t, on = into >= 0 && into < n.d, pop = !n.tune || into < 0 ? 0 : on ? Math.min(1, into / .05) : Math.max(0, 1 - (into - n.d) / .25), at = Math.min(1, Math.max(0, (n.p - R[n.tune][0]) / Math.max(1, R[n.tune][1] - R[n.tune][0])));
      const bh = n.tune ? 4.5 + 2 * pop : 2.5, y = TOP + (n.tune ? 3 + (strip * .66 - 3) * (1 - at) : strip - 1 - 3 * at);
      ctx.fillStyle = (n.tune ? TUNE : MIX)[on ? 2 : into >= 0 ? 1 : 0]; bar(X(n.t), y - bh / 2, Math.max(n.d * pps - 1.5, n.tune ? 4.5 : 2), bh, bh / 2);
    } };
  }

  { // Story: the layers of the drawn film. On a phone the places are left out, and Piplup shares a row with whoever is off screen.
    const s = W.story, f = 1 / s.fps, T = s.tracks;
    const row = list => list.map(([a, b, id]) => ({ a: a * f, b: b * f, id, c: s.drawings[id] })).filter(p => p.c);
    const dawn = row(T.dawn), pip = row(T.piplup), free = p => !dawn.some(d => d.a < p.b && d.b > p.a), join = (x, y) => [...x, ...y].sort((p, q) => p.a - q.a);
    const three = [join(dawn, pip.filter(free)), join(row(T.others), pip.filter(p => !free(p))), row(T.boxes)], four = [row(T.place), ...three];
    kits.story = {
      src: 'work/drawings.webp', len: s.frames * f, cuts: s.shots.map(n => n * f),
      rows: n => n > 3 ? four : three, pps: th => Math.round(th * .22) * s.fps, // a whole number of pixels to a frame
      // Above the rows: how much of the picture changed on each frame, and a dot for each sound effect.
      pulse(t, t0, t1, X, pps) {
        const fw = pps * f, base = TOP + PULSE;
        for (let i = Math.max(0, Math.floor(t0 / f)); i < s.frames && i * f < t1; i++) {
          const m = s.move[i], bh = m ? 2 + (PULSE - 8) * Math.sqrt(m / 99) : 1.5;
          ctx.fillStyle = (i + 1) * f <= t ? ROSE : i * f <= t ? PINK : SOFT; bar(X(i * f) + 1, base - bh, fw - 2, bh, 1);
        }
        for (const [at] of s.sounds) if (at > t0 && at < t1) { ctx.fillStyle = at <= t ? PINK : GREY; ctx.beginPath(); ctx.arc(X(at), TOP + 2.5, 2.5, 0, 7); ctx.fill(); }
      },
    };
  }
  { // Game: the clips, dealt across the rows in order so each picture has room, under every note measured in the song.
    const g = W.game;
    // The part of each small picture that holds the shot (the rest is the black around it), found by looking at them.
    const crop = i => i > 0 && i < 4 ? [9, 18, 102] : i === 4 ? [12, 24, 96] : i === 9 || i === 11 ? [26, 18, 67] : i > 11 && i < 31 ? [72, 37, 44] : i > 30 && i < 36 ? [62, 38, 56] : i > 35 && i < 48 ? [32, 15, 88] : [0, 0, 120];
    const clips = g.clips.map(([a, b], i) => { const [x, y, z] = crop(i); return { a, b, id: String(i), c: [i % g.cols * g.cell + x, Math.floor(i / g.cols) * g.cell + y, z, z] }; });
    const cut = g.notes.map(n => clips.some(c => n >= c.a && n - c.a < .06)); // the notes a cut lands on
    const quick = clips.map(c => c.b - c.a).sort((p, q) => p - q)[clips.length >> 2]; // how long a clip lasts in the fast runs
    kits.game = {
      src: 'work/clips.jpg', len: clips[clips.length - 1].b, cuts: clips.map(c => c.a),
      rows: n => Array.from({ length: n }, (_, r) => clips.filter((_, i) => i % n === r)),
      pps: (th, n) => (th + 1.5) / (n * quick), // wide enough that the fast runs lay their pictures side by side
      pulse(t, t0, t1, X) {
        g.notes.forEach((n, i) => { if (n < t0 || n > t1) return; const bh = cut[i] ? PULSE : PULSE * .5; ctx.fillStyle = n <= t ? (cut[i] ? PINK : ROSE) : cut[i] ? GREY : SOFT; bar(X(n) - 1.25, TOP + PULSE - bh, 2.5, bh, 1.25); });
      },
    };
  }

  let kit, w = 0, h = 0, dpr = 1, rows = [], pitch = 0, th = 0, pps = 1, P = -1, held = false, dirty = true, ready = false, now = '';
  function lay() { // how many rows fit, and how fast the film runs across them
    if (!kit || !w) return; const n = !kit.song && w >= 400 && h >= 165 ? 4 : 3;
    const tiny = h < 110; strip = kit.song ? h >= 180 ? 36 : tiny ? Math.round(h * .207) : 28 : PULSE; lanes = TOP + strip + (tiny ? 3 : 5); // tiny: the first screen of a phone, where the pictures need the room
    rows = kit.rows(n); pitch = (h - lanes - (tiny ? 1 : 3)) / n; th = pitch - (tiny ? 4.5 : 6); pps = kit.pps(th, n); dirty = true;
  }
  function size() {
    w = canvas.clientWidth; h = canvas.clientHeight; dpr = Math.min(devicePixelRatio || 1, 3);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); P = -1; lay();
  }
  function fetchPic(k) { // decoded off the main thread, then faded in
    if (k.img || !ready) return; const im = k.img = new Image(); im.decoding = 'async'; im.src = k.src;
    (im.decode ? im.decode() : new Promise((yes, no) => { im.onload = yes; im.onerror = no; })).then(() => { k.at = performance.now(); dirty = true; }, () => {});
  }

  function draw(t) {
    dirty = false; if (!w || !kit) return;
    // The line starts at the left edge with the film and walks to its place, so the first second is not half empty.
    // While a finger has the timeline the line stays where it was, then glides to where it belongs.
    const home = Math.min(Math.round(w * HEAD), EDGE + t * pps);
    if (P < 0 || still && !held || !held && Math.abs(home - P) < 2.5) P = home; else if (!held) { P += (home - P) * .25; dirty = true; }
    const k = kit, X = s => P + (s - t) * pps, t0 = t - P / pps, t1 = t + (w - P) / pps;
    const fade = k.at ? still ? 1 : Math.min(1, (performance.now() - k.at) / 450) : 0; if (k.at && fade < 1) dirty = true;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = CUT; for (const c of k.cuts) if (c >= t0 && c <= t1) ctx.fillRect(X(c) - .5, 0, 1, h);
    (k.song || k.pulse)(t, t0, t1, X, pps);
    const line = k.song ? 'notes' : 'pulse'; if (canvas.dataset.line !== line) canvas.dataset.line = line; // which strip is above the rows, for the checks

    const live = [], ids = [];
    const pic = (l, a) => { ctx.save(); ctx.globalAlpha = a; if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(l[4], l[5], l[6], l[7], 4); ctx.clip(); } ctx.drawImage(k.img, ...l); ctx.restore(); };
    rows.forEach((list, r) => {
      const y = lanes + r * pitch, reach = th * 3 / pps; let c = list.length, i0 = -1, i1 = -1;
      for (let i = 0; i < list.length; i++) { const p = list[i]; if (p.b > t && c > i) c = i; if (p.b > t0 - reach && p.a < t1) { if (i0 < 0) i0 = i; i1 = i; } }
      if (i0 < 0) return;
      for (let i = i0; i <= i1; i++) { const p = list[i], on = p.a <= t && t < p.b, x = X(p.a) + 1; ctx.fillStyle = k.song ? SHOT[r][on ? 2 : p.b <= t ? 1 : 0] : on ? DARK : GREY; bar(x, y + th + 2, Math.max(2, X(p.b) - 1 - x), 2.5, 1.25); if (on) ids.push(p.id); }
      if (!fade) return;
      const put = i => { // held at the line while it is on screen; before and after, at rest against its own ends
        const p = list[i], [sx, sy, sw, sh] = p.c, z = th / Math.max(sh, sw / 3), dw = sw * z, dh = sh * z, a = X(p.a), b = X(p.b);
        const x = Math.min(Math.max(P - dw / 2, a), Math.max(a, b - dw));
        if (x + dw < 0 || x > w) return;
        const l = [sx, sy, sw, sh, x, y + (th - dh) / 2, dw, dh]; p.a <= t && t < p.b ? live.push(l) : pic(l, fade * .72);
      };
      // Nearest the line goes on top, on both sides, like a pack being riffled.
      for (let i = i0; i < Math.min(c, i1 + 1); i++) put(i);
      for (let i = i1; i >= Math.max(c, i0); i--) put(i);
    });

    ctx.fillStyle = PINK; ctx.fillRect(P - 1, 0, 2, h); bar(P - 4, -4, 8, 8, 4);
    for (const l of live) pic(l, fade);
    const s = ids.join(' '); if (s !== now) canvas.dataset.now = now = s; // what is under the line, for anything watching from outside
  }

  new ResizeObserver(size).observe(canvas);
  return {
    show(which) { kit = kits[which]; if (kit.song === undefined) kit.song = song(which); P = -1; lay(); fetchPic(kit); dirty = true; },
    start() { if (ready) return; ready = true; if (kit) fetchPic(kit); }, // the pictures may load from now on
    draw,
    get dirty() { return dirty; }, set dirty(v) { dirty = v; },
    get pps() { return pps; }, // screen pixels per second of film
    set held(v) { held = v; dirty = true; },
  };
};
