// Some apps' browsers (TikTok on iPhone is the big one) won't let a web page play a video in place: every <video> opens full screen,
// and none may start by itself. There, and only there, the films are decoded here and drawn on a canvas that acts like a <video>,
// with the sound from its own small file in sound/. Everywhere else this file does nothing.
(() => {
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua);
  const stuck = ios && (/TikTok|musical_ly|BytedanceWebview|trill_/i.test(ua) || !matchMedia('(-webkit-video-playable-inline)').matches);
  if (!stuck || !window.VideoDecoder || !window.ReadableStream) return;

  // Reads the list of pictures out of the front of an mp4: where each one's bytes are, when it shows, and which ones stand alone.
  function read(buf, len) {
    const d = new DataView(buf.buffer, 0, len), name = p => String.fromCharCode(buf[p], buf[p + 1], buf[p + 2], buf[p + 3]);
    const kids = (a, b) => { const o = {}; for (let p = a; p + 8 <= b;) { const n = d.getUint32(p); if (n < 8) break; (o[name(p + 4)] ||= []).push([p + 8, p + n]); p += n; } return o; };
    let moov; for (let p = 0; p + 8 <= len;) { const n = d.getUint32(p); if (name(p + 4) === 'moov') { if (p + n > len) return null; moov = kids(p + 8, p + n); break; } if (n < 8) return null; p += n; }
    if (!moov) return null;
    for (const t of moov.trak) {
      const trak = kids(...t), mdia = kids(...trak.mdia[0]), minf = kids(...mdia.minf[0]); if (!minf.vmhd) continue;
      const st = kids(...minf.stbl[0]), u = p => d.getUint32(p), md = mdia.mdhd[0][0], scale = u(md + (buf[md] ? 20 : 12));
      const e = st.stsd[0][0] + 8, size = [d.getUint16(e + 8 + 24), d.getUint16(e + 8 + 26)], avcC = kids(e + 8 + 78, e + u(e)).avcC[0], conf = buf.slice(...avcC);
      const runs = (b, each) => { const p = b[0][0] + 4; for (let i = 0; i < u(p); i++) each(p + 4 + i * 8); };
      const z = st.stsz[0][0] + 4, n = u(z + 4), S = Array.from({ length: n }, (_, i) => ({ size: u(z) || u(z + 8 + i * 4) }));
      let i = 0, at = 0; runs(st.stts, p => { for (let k = u(p); k--;) { S[i++].at = at; at += u(p + 4); } });
      i = 0; if (st.ctts) runs(st.ctts, p => { for (let k = u(p); k--;) S[i++].at += d.getInt32(p + 4); });
      const wide = !!st.co64, co = (st.co64 || st.stco)[0][0] + 4, sc = st.stsc[0][0] + 4, rows = u(sc); i = 0;
      for (let c = 0, r = 0; c < u(co); c++) { while (r + 1 < rows && u(sc + 4 + (r + 1) * 12) <= c + 1) r++; let o = wide ? Number(d.getBigUint64(co + 4 + c * 8)) : u(co + 4 + c * 4); for (let k = u(sc + 8 + r * 12); k-- && i < n; i++) { S[i].off = o; o += S[i].size; } }
      if (st.stss) { const p = st.stss[0][0] + 4; for (let k = 0; k < u(p); k++) S[u(p + 4 + k * 4) - 1].key = true; } else S.forEach(s => s.key = true);
      const first = Math.min(...S.map(s => s.at)); S.forEach(s => { s.t = (s.at - first) / scale; s.us = Math.round(s.t * 1e6); });
      return { S, order: S.map(s => s.us).sort((x, y) => x - y), size, dur: at / scale, conf: { codec: 'avc1.' + [...conf.slice(1, 4)].map(x => x.toString(16).padStart(2, '0')).join(''), description: conf, codedWidth: size[0], codedHeight: size[1] } };
    }
    return null;
  }

  // INLINE(video) swaps a <video> for the canvas; INLINE() makes a new one.
  window.INLINE = el => {
    const c = document.createElement('canvas'), ctx = c.getContext('2d'), a = new Audio(); c.className = 'inline'; a.preload = 'none';
    c.width = c.height = el ? 800 : 2; c.setAttribute('role', 'img'); if (el) { c.id = el.id; el.replaceWith(c); }
    let src = '', poster = '', run = 0, load = 0, buf = null, have = 0, m = null, dec = null, gen = 0, next = 0, fed = 0, out = 0, flushed = false, frames = [], o = 0, starting = 0;
    let t = 0, from = 0, on = false, muted = el ? el.muted || el.defaultMuted : false, heard = false, aT = -1, aAt = 0, seeking = false, shown = false, told = false, raf = 0;
    const say = n => setTimeout(() => c.dispatchEvent(new Event(n))), end = () => m ? m.dur : Infinity;
    // The time: the sound's own clock while it can be heard, filled in between its steps; a plain clock when silent.
    function clock() {
      if (!on) return t; if (starting) { from = performance.now(); return t; } // the picture waits for the sound to start
      if (heard) { const x = a.currentTime, now = performance.now(); if (a.ended) return t = end(); if (x !== aT) { aT = x; aAt = now; } return t = x + (a.paused ? 0 : Math.min(.25, (now - aAt) / 1000)); }
      const now = performance.now(); if (shown && !seeking) t += (now - from) / 1000; from = now; return t;
    }
    const hear = () => { const me = starting = performance.now(); setTimeout(() => { if (starting === me) { from = performance.now(); starting = 0; } }, 4000); aT = -1; heard = false; try { a.currentTime = t; } catch {} return a.play().then(() => { starting = 0; from = performance.now(); if (!on || muted) { a.pause(); return; } if (Math.abs(a.currentTime - t) > .3) a.currentTime = t; heard = true; wake(); }, x => { starting = 0; from = performance.now(); throw x; }); };
    const hush = () => { if (heard) clock(); heard = false; starting = 0; a.pause(); from = performance.now(); };
    function clear() { gen++; frames.forEach(f => f.close()); frames = []; fed = out = 0; flushed = false; if (dec && dec.state !== 'closed') dec.close(); dec = null; }
    function open() {
      const g = gen; dec = new VideoDecoder({ output: f => { if (g !== gen) return f.close(); out++; if (f.timestamp < m.order[o]) return f.close(); let i = frames.length; while (i && frames[i - 1].timestamp > f.timestamp) i--; frames.splice(i, 0, f); wake(); /* Safari hands them over out of order */ }, error: () => { if (g === gen) { clear(); } } }); dec.configure(m.conf);
    }
    function jump(to) { // start again from the last picture that stands alone before this moment
      let k = 0; for (let i = 0; i < m.S.length; i++) if (m.S[i].key && m.S[i].t <= to + .001) k = i;
      clear(); open(); next = k; o = m.order.indexOf(m.S[k].us); seeking = true; wake();
    }
    function feed() {
      if (!m) return; if (!dec) jump(t);
      while (next < m.S.length && frames.length < 8 && fed - out < (frames.length ? 8 : 24)) {
        const s = m.S[next]; if (s.off + s.size > have) return;
        dec.decode(new EncodedVideoChunk({ type: s.key ? 'key' : 'delta', timestamp: s.us, data: buf.subarray(s.off, s.off + s.size) })); next++; fed++;
      }
      if (next >= m.S.length && !flushed) { flushed = true; dec.flush().catch(() => {}); }
    }
    function draw(f) { if (c.width !== m.size[0]) { c.width = m.size[0]; c.height = m.size[1]; } ctx.drawImage(f, 0, 0, c.width, c.height); shown = true; }
    function step() {
      raf = 0; const now = clock(); if (!m) return;
      if (on && now >= end() - .02) { if (c.loop) { t = 0; from = performance.now(); if (heard) { a.currentTime = 0; aT = -1; a.play().catch(() => {}); } jump(0); } else { hush(); on = false; t = end(); say('pause'); say('ended'); return; } }
      feed(); const at = t * 1e6 + 2000; let f = null;
      while (frames.length && frames[0].timestamp <= m.order[o] && m.order[o] <= at) { f?.close(); f = frames.shift(); o++; }
      if (f) {
        const late = t - f.timestamp / 1e6;
        if (seeking && m.order[o] <= at) f.close(); // still on its way to the moment asked for
        else { draw(f); f.close(); if (seeking) { seeking = false; from = performance.now(); say('seeked'); } if (on && !told) { told = true; say('playing'); }
          if (late > 1.2) { const k = m.S.findIndex((s, i) => i >= next && s.key && s.t <= t && s.t > t - 2.5 && s.off + s.size <= have); if (k > 0) jump(t); } }
      }
      feed(); if (on || seeking) wake();
    }
    const wake = () => { raf ||= requestAnimationFrame(step); };
    async function fetchFilm() {
      if (load === run && load) return; const me = load = run, r = await fetch(src); if (!r.ok) throw Error(r.status);
      let room = new Uint8Array(+r.headers.get('content-length') || 8e6), n = 0; const rd = r.body.getReader();
      for (;;) {
        const { done, value } = await rd.read(); if (me !== run) { rd.cancel().catch(() => {}); return; } if (done) break;
        if (n + value.length > room.length) { const big = new Uint8Array(Math.max(room.length * 2, n + value.length)); big.set(room); room = big; }
        room.set(value, n); n += value.length; buf = room; have = n; say('progress');
        if (!m && (m = read(room, n))) { if (t > m.dur) t = 0; say('loadedmetadata'); from = performance.now(); } if (m) wake();
      }
    }
    const get = () => fetchFilm().catch(() => { if (load === run) load = 0; });
    const prop = (n, g, s) => Object.defineProperty(c, n, { get: g, set: s });
    prop('src', () => src, v => {
      src = v; run++; load = 0; clear(); hush(); on = false; m = buf = null; have = next = t = 0; seeking = shown = told = false;
      const id = v.split('?')[0].split('/'), me = run; a.src = `sound/${id[1] === 'film.mp4' ? id[0] : id[1].replace('.mp4', '')}.mp4`;
      if (poster) { const p = new Image(); p.onload = () => { if (me === run && !shown) ctx.drawImage(p, 0, 0, c.width, c.height); }; p.src = poster; }
      say('emptied');
    });
    prop('currentSrc', () => src && new URL(src, document.baseURI).href); prop('poster', () => poster, v => { poster = v; });
    prop('duration', () => m ? m.dur : NaN); prop('paused', () => !on); prop('seeking', () => seeking); prop('readyState', () => shown ? 4 : m ? 1 : 0);
    prop('currentTime', () => Math.min(clock(), end()), v => { t = Math.max(0, v); from = performance.now(); if (on && heard) { a.currentTime = t; aT = -1; } if (!src) return; get(); if (m) jump(t); else seeking = true; });
    prop('muted', () => muted, v => { v = !!v; if (v === muted) return; clock(); muted = v; if (on) v ? hush() : hear().catch(() => {}); say('volumechange'); });
    c.loop = !!el?.loop; c.play = () => {
      const was = on; on = true; from = performance.now(); if (!was) { told = false; say('play'); } get(); wake();
      if (muted || heard) return Promise.resolve(); return hear().catch(x => { if (x.name === 'NotAllowedError') { on = false; say('pause'); } throw x; });
    };
    c.pause = () => { if (!on) return; clock(); hush(); on = false; say('pause'); };
    return c;
  };
})();
