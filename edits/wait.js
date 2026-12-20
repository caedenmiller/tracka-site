// The waitlist page. The player and the row of posted edits are the shop's own code, put in by scripts/waitlist.mjs.
{
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const films = window.FILMS, order = ['story', 'game'], home = $('#home');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // The first screen is sized for the height the page opens with and then stays: Instagram's bar slides away on scroll, and the player used to grow with it.
  // Only turning the phone sizes it again, or losing height before any scrolling (the bar arriving late), never the keyboard.
  let wide, high; const fit = () => {
    const typing = document.activeElement?.matches('input'), p = document.createElement('i'); p.style.cssText = 'position:absolute;top:0;height:100vh;height:100svh;visibility:hidden'; document.body.append(p); const h = p.offsetHeight; p.remove();
    if (h && (innerWidth !== wide || h < high && scrollY < 5 && !typing)) { wide = innerWidth; high = h; document.documentElement.style.setProperty('--vh', h + 'px'); }
  }; fit(); addEventListener('resize', fit);

  let plan = location.hash === '#game' ? 'game' : 'story';
  function pick(p) {
    plan = p; $$('[data-for]').forEach(e => e.hidden = e.dataset.for !== p);
    $$('.seg').forEach(s => s.style.setProperty('--k', order.indexOf(p)));
    $$('.seg button').forEach(b => { const on = b.dataset.plan === p; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; });
    if (F !== films[p]) show(p);
  }
  // Every picker on the page is the same choice. Only the one on the player brings the film back into view.
  $$('.seg').forEach(s => s.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { pick(b.dataset.plan); if (s.closest('#pick')) back(); } }));
  // The picker rides along over the film as the page scrolls. Choosing the other kind from down there brings the film back into view.
  const stage = $('.stage'), rider = $('#pick');
  function back() { const r = $('.screen').getBoundingClientRect(); if (r.top + r.height * .45 < 0) stage.scrollIntoView({ block: 'start', behavior: still ? 'instant' : 'smooth' }); }
  const ride = () => rider.classList.toggle('riding', rider.offsetTop > 2); addEventListener('scroll', ride, { passive: true });
  $$('.seg').forEach(s => s.addEventListener('keydown', e => { if (!/^Arrow/.test(e.key)) return; e.preventDefault(); pick(order[1 - order.indexOf(plan)]); s.querySelector('[aria-checked=true]').focus(); }));

  // ---- The player: one of his films over its own timeline. Drag the timeline to pull the film along; the groove under it is the whole film ----
  const film = window.INLINE ? INLINE($('#film')) : $('#film'), bar = $('#bar'), map = $('#map'), tape = window.TIMELINE?.($('#tape'));
  if (!tape) bar.classList.add('bare'); // no timeline data: the groove alone is the bar
  let F, dur = 1, fresh = true, drag = false, grab = null, want = 0, asked = 0, playAfter = false, auto = false, seen = true, inView = true, lineNow = -1, secNow = -1, last = -1, tile = null;
  const clock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  // A film that fails to load, or stops getting an answer, stays dead until it is asked for again (his Instagram, 12-18: Play did nothing until he reopened the app).
  // So it is asked for again: by itself when it should be playing and nothing comes, and at once when someone taps Play.
  let wish = false, begun = false, sign = 0, moved = 0, eager = false, late = -1e9, tries = 0, again = 0, hopped = null; const now = () => performance.now(), dead = () => !!film.error;
  const hung = ms => now() - moved > ms && (film.readyState > 2 || now() - sign > ms); // it has all it needs and stands still, or nothing comes in any more
  // An iPhone decides by itself whether a page is playing media, and lets go of that between two films: the next one could then run without sound,
  // always with the phone on silent (his Safari, 12-19: the edits at the bottom). So it is told, at the tap, and told again when only a silent film is left.
  const loud = on => { try { if (navigator.audioSession) navigator.audioSession.type = on ? 'playback' : 'auto'; } catch {} };
  const play = () => { wish = true; if (!film.muted) loud(true); if (dead()) return revive(); if (film.paused) sign = moved = now(); return film.play(); };
  const start = () => play().catch(x => { if (x.name === 'NotAllowedError') wish = false; });
  const halt = () => { wish = false; film.pause(); };
  function revive() {
    const at = Math.max(0, last); tries++; sign = moved = now(); wish = true; begun = false; hopped = at > .1 ? at : null;
    film.src = `${F.src}?again=${++again}`; return film.play(); // a new address, or the browser may wait behind the one that hangs; and in the same breath as the tap, or a phone won't allow the sound
  }
  film.addEventListener('loadedmetadata', () => { if (hopped !== null) { film.currentTime = hopped; hopped = null; } });
  film.addEventListener('progress', () => sign = now()); film.addEventListener('playing', () => { if (eager) late = now(); eager = false; begun = true; sign = moved = now(); });
  film.addEventListener('error', () => { if (wish && tries < 5) setTimeout(() => { if (wish && dead() && !document.hidden) revive().catch(() => {}); }, 600 * 2 ** tries); });
  setInterval(() => {
    if (!wish || drag || document.hidden || film.paused && !dead()) { if (!dead()) sign = moved = now(); return; }
    if (hung(tries ? 8000 : 5000) && tries < 5) revive().catch(() => {});
  }, 1000);
  function show(p) {
    const go = F ? !film.paused || auto : !still;
    F = films[p]; dur = F.length; fresh = true; auto = false; wish = begun = eager = false; tries = 0; hopped = null; lineNow = secNow = last = -1;
    film.poster = F.poster; film.src = F.src; film.setAttribute('aria-label', F.label); if (go) tile ? auto = true : start();
    $('#views').textContent = F.views ? `${F.views} views on ${F.on}` : '';
    tape?.show(p); bar.setAttribute('aria-valuemax', Math.round(dur)); paint(0);
  }
  function paint(t) {
    bar.style.setProperty('--p', Math.min(1, Math.max(0, t / dur)).toFixed(4));
    if (tape && inView) tape.draw(t);
    let i = 0; while (i + 1 < F.shots.length && F.shots[i + 1][0] <= t + .02) i++;
    const s = Math.floor(t); if (s === secNow && i === lineNow) return;
    secNow = s; lineNow = i; $('#clock').textContent = clock(t) + ' / ' + clock(dur);
    bar.setAttribute('aria-valuenow', s); bar.setAttribute('aria-valuetext', `${clock(t)} of ${clock(dur)}, ${F.shots[i][1]}`);
  }
  // Nothing is drawn unless the film's time moved or the timeline asked to be (a picture arrived, it changed size), and never off screen.
  function frame() { requestAnimationFrame(frame); if (home.hidden || drag) return; const t = film.currentTime; if (hopped !== null) return; if (t !== last) { if (!film.paused && t > last) { moved = now(); if (begun) tries = 0; } paint(last = t); } else if (tape?.dirty && inView) tape.draw(t); }
  film.addEventListener('loadedmetadata', () => { if (isFinite(film.duration) && film.duration > 1) dur = film.duration; });
  // While a finger is dragging, the timeline follows it at once and the film catches up one seek at a time.
  const seek = t => { t = Math.min(dur - .05, Math.max(0, t)); fresh = false; want = t; if (!drag || !film.seeking) film.currentTime = asked = t; paint(last = t); };
  film.addEventListener('seeked', () => { if (drag && want !== asked) film.currentTime = asked = want; });
  const under = e => { const r = map.getBoundingClientRect(); return (e.clientX - r.left) / r.width * dur; };
  const hold = () => { if (drag) return; drag = true; bar.classList.add('held'); if (tape) tape.held = true; playAfter = !film.paused; halt(); };
  // A finger takes hold once it has gone 10px, more across than up or down. Until then nothing happens, and it is never locked out: a thumb moves in a curve
  // (he found the stricter rule of 12-18 "stuck"). A real scroll is taken over by the browser (touch-action), which ends the touch here, so the music plays on.
  // The timeline stays draggable so a sideways swipe here doesn't send the browser back a page.
  bar.addEventListener('pointerdown', e => {
    if (e.button) return; e.preventDefault(); bar.classList.add('quiet'); bar.focus({ preventScroll: true }); bar.setPointerCapture(e.pointerId); // focused for the arrow keys, without the ring
    grab = { x: e.clientX, y: e.clientY, t: 0, map: !tape || !!e.target.closest('.map') };
    if (grab.map && e.pointerType === 'mouse') { hold(); seek(under(e)); }
  });
  bar.addEventListener('pointermove', e => {
    if (!grab) return;
    if (!drag) {
      const dx = Math.abs(e.clientX - grab.x), dy = Math.abs(e.clientY - grab.y), mouse = e.pointerType === 'mouse';
      if (dx < (mouse ? 4 : 10) || !mouse && dx < dy * 1.2) return;
      hold(); grab.t = last < 0 ? film.currentTime : last; // measured from where the finger came down, so the strip sits under the thumb
    }
    seek(grab.map ? under(e) : grab.t - (e.clientX - grab.x) / tape.pps);
  });
  const drop = e => {
    const g = grab; if (!g) return; grab = null; const up = e.type === 'pointerup';
    if (drag) { drag = false; bar.classList.remove('held'); if (tape) tape.held = false; if (want !== asked) film.currentTime = asked = want; if (playAfter) start(); }
    else if (up && g.map && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 10) seek(under(e)); else return; // a tap skips on the groove; on the timeline it does nothing
    if (up && waiting) { waiting = false; film.muted = false; loud(true); }
  };
  bar.addEventListener('pointerup', drop); bar.addEventListener('pointercancel', drop); bar.addEventListener('lostpointercapture', drop);
  bar.addEventListener('blur', () => bar.classList.remove('quiet'));
  bar.addEventListener('keydown', e => {
    bar.classList.remove('quiet');
    const hop = dur > 60 ? 3 : 1, t = film.currentTime, to = { ArrowRight: t + hop, ArrowUp: t + hop, ArrowLeft: t - hop, ArrowDown: t - hop, PageUp: t + dur / 6, PageDown: t - dur / 6, Home: 0, End: dur }[e.key];
    if (to !== undefined) { e.preventDefault(); seek(to); }
  });
  if (tape) {
    new IntersectionObserver(([e]) => { inView = e.isIntersecting; if (inView) tape.dirty = true; }).observe(bar);
    // The timeline's pictures wait until the film has been playing a moment, or for the page to have finished loading if it never starts.
    const pics = () => tape.start(); film.addEventListener('playing', () => setTimeout(pics, 700), { once: true });
    document.readyState === 'complete' ? setTimeout(pics, 1500) : addEventListener('load', () => setTimeout(pics, 1500), { once: true });
  }

  const playBtn = $('#play'), soundBtn = $('#sound'), tap = $('#tap');
  function state() {
    if (drag) return; const on = !film.paused;
    playBtn.setAttribute('aria-label', on ? 'Pause' : 'Play'); $('#play-icon').innerHTML = on ? '<path d="M9 7v10M15 7v10"/>' : '<path d="M9 6.5v11l8.5-5.5z" fill="currentColor"/>';
    soundBtn.setAttribute('aria-checked', !film.muted); tap.hidden = !film.muted;
  }
  ['play', 'pause', 'volumechange', 'emptied'].forEach(n => film.addEventListener(n, state));
  const toggle = () => {
    auto = false; if (film.paused) { start(); fresh = false; return; }
    if (!begun || hung(1500)) { // it says it plays but nothing is there yet: a tap means get on with it, and with the sound, not pause
      eager = true; waiting = false; if (!off) { film.muted = false; loud(true); } let go; if (hung(1500)) { tries = 0; go = revive(); } else go = film.play();
      go.catch(x => { if (x.name === 'NotAllowedError') { film.muted = true; loud(false); start(); } });
    } else if (now() - late > 1200) halt(); // a film that has only just come after a wait isn't called off by the last of the taps
    fresh = false;
  };
  // Sound is on by default, but browsers hold it back until the first touch. So it comes on at that touch, wherever it lands,
  // and the edit starts over so the song is heard from its first note. Turning it off by hand, or pausing, ends the waiting.
  let waiting = true, off = false; // off: they turned the sound off by hand
  async function sound(on) {
    auto = false; waiting = false; if (!on) { film.muted = true; if (!tile) loud(false); return; }
    if (!begun) eager = true; film.muted = false; if (fresh) film.currentTime = last = 0; fresh = false;
    try { await play(); } catch (x) { if (x.name === 'NotAllowedError') { wish = false; film.muted = true; loud(false); waiting = true; if (!still) start(); } }
  }
  playBtn.onclick = () => { const ask = film.paused && film.muted && !off; waiting = false; tries = 0; ask ? sound(true) : toggle(); }; // Play means with sound
  film.onclick = () => { tries = 0; waiting ? sound(true) : toggle(); };
  soundBtn.onclick = () => { off = !film.muted; sound(film.muted); }; tap.onclick = () => sound(true);
  // Not while someone is giving their email (his call 12-20): a touch on that box, or the one that puts the keyboard away, leaves the film as it is.
  const atForm = () => !!document.activeElement?.closest?.('.join'); let wrote = -1e9; document.addEventListener('focusout', e => { if (e.target.closest?.('.join')) wrote = now(); });
  const touched = e => { if (waiting && seen && !tile && !home.hidden && !drag && !e.target.closest?.('.deck,.tile,.join') && !atForm() && now() - wrote > 600) sound(true); };
  addEventListener('click', touched); addEventListener('touchend', e => { if (navigator.userActivation?.isActive) touched(e); }, { passive: true }); // iPhones send no click for a touch on plain page
  // Leaving: a silent film stops and starts again by itself; one with sound stops and waits to be asked.
  const rest = () => { if (!film.paused) { auto = film.muted; halt(); } };
  const wake = () => { if (auto && seen && !tile && !home.hidden && !document.hidden) { auto = false; loud(!film.muted); start(); } };
  document.addEventListener('visibilitychange', () => document.hidden ? rest() : wake());
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); else if (film.muted) rest(); }).observe(film);

  // ---- More of his edits: a row of posted ones. Nothing but the covers loads until one is tapped, and only one thing plays at a time ----
  const TALL = 406, row = $('#posted'), glyph = on => `<svg viewBox="0 0 24 24" aria-hidden="true">${on ? '<path d="M9 7v10M15 7v10"/>' : '<path d="M9 6.5v11l8.5-5.5z" fill="currentColor"/>'}</svg>`;
  const mark = (t, on) => { t.b.setAttribute('aria-pressed', on); t.b.setAttribute('aria-label', `${on ? 'Pause' : 'Play'} the ${t.e.place} edit${on ? '' : ' with sound'}`); t.b.lastElementChild.innerHTML = glyph(on); };
  // What people wrote under it on TikTok: their words, where it's from, and the likes once there are ten.
  const TT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/></svg>', HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.500S3.500 15.500 3.500 9.300A4.800 4.800 0 0 1 12 6.300a4.800 4.800 0 0 1 8.500 3c0 6.200-8.500 11.200-8.500 11.200z"/></svg>';
  const talk = said => { const ul = document.createElement('ul'); ul.className = 'wrote'; said.forEach(([likes, words, gif, w, h]) => {
    const li = document.createElement('li'), p = document.createElement('p'), foot = document.createElement('div'), from = document.createElement('span'); p.textContent = words; p.lang = 'en'; from.innerHTML = TT; from.append('TikTok'); foot.append(from);
    if (likes >= 10) { const h = document.createElement('em'); h.innerHTML = HEART; h.append(likes.toLocaleString(document.documentElement.lang || 'en')); foot.append(h); } li.append(p);
    if (gif) { const g = new Image(w, h); g.loading = 'lazy'; g.alt = ''; g.src = `gifs/${gif}`; li.append(g); } li.append(foot); ul.append(li); }); return ul; };
  function hush(andWake) { if (!tile) return; const t = tile; tile = null; t.v.pause(); mark(t, false); if (andWake) wake(); }
  const away = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting && tile?.b === e.target) hush(true); }));
  (window.POSTED || []).forEach(e => {
    const li = document.createElement('li'), b = document.createElement('button'), img = new Image(), dot = document.createElement('i'), name = document.createElement('b'), n = document.createElement('small'), t = { e, b, v: null };
    b.type = 'button'; b.className = 'tile'; b.dataset.edit = e.id;
    img.src = `posted/${e.id}.jpg`; img.alt = ''; img.loading = 'lazy';
    name.textContent = e.place; n.textContent = e.views + ' views'; b.append(img, dot); li.append(b, name, n); if (e.said) li.append(talk(e.said)); row.append(li); mark(t, false); away.observe(b);
    b.onclick = () => {
      if (tile === t) return hush(true); // a second tap pauses it
      loud(true); hush(false); rest();
      if (!t.v) { // the film is asked for only now
        const v = t.v = window.INLINE ? INLINE() : document.createElement('video'); v.playsInline = true; v.preload = 'none'; v.src = `posted/${e.id}.mp4`;
        const z = Math.max(1, TALL / e.box[1]) * 100; // every tile is one shape: the film is sized so its picture, without the black bars, fills it
        v.style.cssText = `width:${z.toFixed(2)}%;left:${((100 - z) / 2).toFixed(2)}%;top:${(50 - (e.box[0] + e.box[1] / 2) / TALL * z).toFixed(2)}%`;
        v.addEventListener('playing', () => b.classList.add('live'));
        v.addEventListener('ended', () => { v.currentTime = 0; b.classList.remove('live'); if (tile === t) hush(true); });
        b.prepend(v);
      }
      if (t.v.error || t.asked && !t.v.readyState) t.v.src = `posted/${e.id}.mp4`; // it didn't come last time: ask again
      t.asked = true; tile = t; mark(t, true); t.v.play().catch(() => { if (tile === t) hush(true); });
    };
  });
  film.addEventListener('play', () => { if (!film.paused) hush(false); }); // the main film starting stops a tile
  document.addEventListener('visibilitychange', () => { if (document.hidden) hush(false); });
  const prev = $('#row-prev'), next = $('#row-next');
  const ends = () => { prev.disabled = row.scrollLeft < 4; next.disabled = row.scrollLeft > row.scrollWidth - row.clientWidth - 4; };
  const slide = d => row.scrollBy({ left: d * row.clientWidth * .8, behavior: still ? 'auto' : 'smooth' });
  prev.onclick = () => slide(-1); next.onclick = () => slide(1); row.addEventListener('scroll', ends, { passive: true }); addEventListener('resize', ends); ends();

  // ---- Joining the list ----
  const real = /(^|\.)gettracka\.com$/.test(location.hostname), ua = navigator.userAgent;
  const source = /TikTok|musical_ly|BytedanceWebview|trill_/i.test(ua) ? 'tiktok' : /Barcelona/i.test(ua) ? 'threads' : /Instagram/i.test(ua) ? 'instagram' : /FBAN|FBAV|FB_IAB/i.test(ua) ? 'facebook' : 'none';
  const joined = () => $$('.join').forEach(f => {
    const d = document.createElement('p'); d.className = 'join joined'; d.setAttribute('role', 'status');
    d.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 12.5 3.4 3.4L17 9"/></svg>${real ? "You're on the list." : 'This is a preview. Nothing was saved.'}`; f.replaceWith(d);
  });
  let busy = false;
  $$('.join').forEach(f => {
    const input = f.querySelector('[type=email]'), err = f.querySelector('.err'), go = f.querySelector('button');
    const say = t => { err.textContent = t; t ? input.setAttribute('aria-invalid', 'true') : input.removeAttribute('aria-invalid'); };
    const count = (what, more) => real && window.tvTrack?.(what, { kit: plan, lang: window.LANG || 'en', box: f.closest('.hero') ? 'top' : 'bottom', ...more }); // never the email
    input.addEventListener('focus', () => count('web_edits_email_tap'), { once: true });
    input.oninput = () => say('');
    f.onsubmit = async e => {
      e.preventDefault(); if (busy) return; const email = input.value.trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { count('web_edits_signup_error', { why: email ? 'format' : 'empty' }); say(email ? "That email doesn't look right." : 'Enter your email.'); return input.focus(); }
      if (!real) return joined();
      busy = go.disabled = true; say('');
      try {
        const r = await fetch('https://xnqpgtpgzpctuyretdwe.supabase.co/functions/v1/edit-waitlist', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, kit: plan, source, lang: window.LANG || 'en', box: f.closest('.hero') ? 'top' : 'bottom', seconds: Math.round(performance.now() / 1000), zone: Intl.DateTimeFormat().resolvedOptions().timeZone, tk_hp_9: f.querySelector('.trap input').value }) });
        const j = await r.json().catch(() => ({})); if (!r.ok) throw Error(j.error || '');
        window.tvTrack?.('web_edits_waitlist_joined', { kit: plan, lang: window.LANG || 'en' }); joined(); // never the email
      } catch (x) { count('web_edits_signup_error', { why: x.name === 'Error' ? 'server' : 'network' }); say(x.message && x.name === 'Error' ? x.message : "That didn't go through. Try again."); }
      busy = go.disabled = false;
    };
  });
  $$('.roll').forEach(c => window.ROLL?.(c, film)); // the note roll in the boxes keeps the film's time
  if (real) window.tvTrack?.('web_edits_lang', { lang: window.LANG || 'en', phone: String(navigator.language || '').slice(0, 2).toLowerCase() }); // which languages are worth having
  pick(plan); state(); frame(); // frame: the shop's loop that moves the timeline with the film
}
