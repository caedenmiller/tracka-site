// The kit page: a buyer's files, and the ways back to them. The address says which screen shows:
//   #k=<their link>       the files (or: this link doesn't work)
//   #waiting=<order>      the payment is still being confirmed: it looks again by itself, then stops and says the link comes by email
//   nothing               find my link by email
// The link is only ever sent to the shop's own /kit. This page loads no counting script, sends no referrer, and the part after # never leaves the browser.
{
  const $ = s => document.querySelector(s), main = $('#shop'), base = $('meta[name=shop]').content.replace(/\/+$/, '');
  const product = main.dataset.product, name = main.dataset.name, KEY = 'shop-link-' + product;
  // A phone or a tablet: not where a kit for a computer can be opened.
  const ua = navigator.userAgent, handheld = /Android|iPhone|iPad|iPod|Mobi/i.test(ua) || /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
  const there = !!$('#there') && handheld;
  const kept = { get() { try { return localStorage.getItem(KEY); } catch { return null; } }, set(v) { try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); } catch {} } };
  const post = async (path, data) => {
    const stop = new AbortController(), late = setTimeout(() => stop.abort(), 20000);
    try { const r = await fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data), signal: stop.signal }); return { ok: r.ok, status: r.status, data: await r.json().catch(() => ({})) || {} }; }
    catch { return { ok: false, status: 0, data: {} }; } finally { clearTimeout(late); }
  };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const web = u => { try { return /^https?:$/.test(new URL(u, location.href).protocol); } catch { return false; } };
  const sleep = ms => new Promise(r => setTimeout(r, ms)), told = t => typeof t === 'string' && t && t.length < 140 ? t : '';
  const say = t => { $('#live').textContent = t; };

  const VIEWS = ['files', 'wait', 'find', 'found', 'down']; let view = '';
  function go(v, asked) { // asked: the buyer pressed something, so the new heading takes the focus
    view = v; VIEWS.forEach(x => $('#v-' + x).hidden = x !== v);
    if (asked) { scrollTo({ top: 0, behavior: 'instant' }); $(`#v-${v} h1`).focus({ preventScroll: true }); }
  }

  // ---- The files ----
  // 878611 -> "879 KB", 102 -> "102 bytes". Thousands, as a Mac's Finder and most download bars count.
  const size = n => { if (!(n > 0)) return ''; if (n < 1000) return n === 1 ? '1 byte' : Math.round(n) + ' bytes'; let v = n / 1000, i = 0; while (v >= 999.5 && i < 2) { v /= 1000; i++; } return (i && v < 10 ? String(Math.round(v * 10) / 10) : String(Math.max(1, Math.round(v)))) + ' ' + ['KB', 'MB', 'GB'][i]; };
  const ARROW = 'M12 5v10m0 0 4-4m-4 4-4-4M6 19h12', TICK = 'm7 12.5 3.4 3.4L17 9';
  const pic = d => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', d); s.append(p); return s; };
  const list = $('#list'), blank = list.innerHTML; let token = '', files = [], email = '', stamp = 0;
  function draw(next) {
    next = next.filter(f => f && web(f.url));
    const same = !list.querySelector('.empty') && next.length === files.length && next.every((f, i) => f.id === files[i].id); files = next;
    if (same) return [...list.querySelectorAll('a')].forEach((a, i) => a.href = next[i].url); // fresh links into the same rows: nothing moves, the focus stays
    list.replaceChildren(...next.map(f => {
      const li = el('li'), a = el('a', 'nub file'), words = el('span'), big = size(f.bytes);
      words.append(el('strong', '', f.title), el('small', '', f.note)); a.append(words, el('em', '', big), pic(ARROW));
      a.href = f.url; a.setAttribute('aria-label', ['Download ' + f.title, big].filter(Boolean).join(', ')); li.append(a); return li;
    }));
    list.removeAttribute('aria-busy');
  }
  // Answers true (shown), false (the link is dead, or a quiet try failed) or 'down' (the shop couldn't be reached, or broke: never "this link doesn't work").
  async function load(quiet) {
    const mine = token, r = await post('/kit', { token: mine }); if (mine !== token) return false;
    if (r.ok && Array.isArray(r.data.files)) {
      const theirs = r.data.product; if (theirs && theirs !== product && main.dataset[theirs]) { location.replace(main.dataset[theirs] + '#k=' + mine); return false; } // the other site's link: over to its page
      stamp = Date.now(); email = r.data.email || ''; kept.set(mine); draw(r.data.files);
      if (there) { $('#where').textContent = `We sent an email to ${email || 'the address you paid with'}. Open it on ${main.dataset.on}.`; $('#mail button')?.removeAttribute('aria-disabled'); if (wanted) mail(); } else $('#sent').textContent = email ? `The link to this page was sent to ${email}.` : '';
      if (!quiet) { go('files'); say('Your files are ready.'); } return true;
    }
    if (r.status === 403) { stamp = 0; if (kept.get() === mine) kept.set(''); $('#find-h').textContent = "This link doesn't work"; $('#find-p').textContent = 'Send a new one to the email you paid with. A refunded order has none.'; go('find'); return false; }
    return quiet && stamp ? false : 'down';
  }
  async function open() { // three tries before it says so: a phone coming back from Stripe is often between networks
    const mine = token; stamp = 0; files = []; list.innerHTML = blank; list.setAttribute('aria-busy', 'true'); $('#sent').textContent = ''; go('files');
    for (const ms of [0, 1500, 3000]) { if (ms) await sleep(ms); if (mine !== token) return; if (await load() !== 'down') return; }
    if (mine === token) go('down');
  }
  $('#retry').onclick = () => { go('files', true); open(); };

  // The file links last 15 minutes. A page that is looked at again gets fresh ones, without a flicker; a press on a stale one waits for its fresh one.
  let renewing = null; const renew = () => renewing ||= load(true).finally(() => renewing = null);
  const looked = () => { if (view === 'files' && stamp && !document.hidden && Date.now() - stamp > 10 * 60e3) renew(); };
  setInterval(looked, 60e3); ['focus', 'pageshow'].forEach(n => addEventListener(n, looked)); document.addEventListener('visibilitychange', looked);
  list.addEventListener('click', async e => {
    const a = e.target.closest('a'); if (!a || !stamp || Date.now() - stamp < 14 * 60e3) return;
    e.preventDefault(); const i = [...list.children].indexOf(a.parentNode); await renew(); if (view === 'files') location.assign(files[i]?.url || a.href);
  });

  // On a phone, for a kit that needs a computer. The email went out by itself when they paid: the page says so, and sends it again only if asked.
  if (there) { $('#there').hidden = false; $('#sent').hidden = $('#here').hidden = true; $('#files-h').textContent = `Open this on ${main.dataset.on}`; } // and no download there: it is no use on a phone
  let mailing = false, wanted = false;
  async function mail() {
    const b = $('#mail button'), err = $('#mail .err'); if (mailing || !b) return; b.classList.add('on'); b.setAttribute('aria-busy', 'true'); err.textContent = '';
    if (!email) return wanted = true; // pressed before the files came: it goes as soon as the address is known
    mailing = true; wanted = false; const r = await post('/find', { email, product }); mailing = false; b.classList.remove('on'); b.removeAttribute('aria-busy');
    if (!r.ok) return err.textContent = told(r.data.error) || "That didn't send. Try again.";
    const done = el('p', 'join joined'); done.setAttribute('role', 'status'); done.append(pic(TICK), `Sent to ${email}`); $('#mail').replaceWith(done); $('#junk').hidden = false;
  }
  if ($('#mail')) $('#mail button').onclick = mail;
  // And without any email: the phone's own share sheet (AirDrop, Messages), or the link to paste.
  const carry = $('#carry');
  if (there && carry) {
    const shares = typeof navigator.share === 'function', idle = shares ? main.dataset.share : 'Copy my link'; carry.textContent = idle; carry.hidden = $('#or').hidden = false;
    carry.onclick = async () => {
      const url = location.href.split('#')[0] + '#k=' + token; if (!token) return;
      if (shares) try { return await navigator.share({ title: name, url }); } catch (e) { if (e.name === 'AbortError') return; }
      try { await navigator.clipboard.writeText(url); carry.textContent = 'Copied'; } catch { carry.textContent = "That didn't copy"; } setTimeout(() => carry.textContent = idle, 2500);
    };
  }

  // ---- Paid, not confirmed yet ----
  let timer = 0;
  function waiting(order) {
    go('wait'); const check = () => location.replace(`${base}/return?s=${encodeURIComponent(order)}`); // the shop looks again and sends them back here, or on to their files
    const rest = () => { $('#wait-p').textContent = 'Your payment is still going through. Your link comes by email.'; $('#again').hidden = !order; };
    $('#again').onclick = check; if (!order) return rest();
    let n; try { n = +sessionStorage.getItem('shop-wait-' + order) || 0; sessionStorage.setItem('shop-wait-' + order, n + 1); } catch { return rest(); }
    const gap = [3000, 5000, 8000, 12000][n]; gap ? timer = setTimeout(check, gap) : rest();
  }

  // ---- Find my link ----
  let finding = false; const field = $('#find-email'), bad = t => { $('#find-err').textContent = t; t ? field.setAttribute('aria-invalid', 'true') : field.removeAttribute('aria-invalid'); };
  field.oninput = () => bad('');
  $('#find-form').onsubmit = async e => {
    e.preventDefault(); if (finding) return; const v = field.value.trim(), b = $('#find-form button');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) { bad(v ? "That email doesn't look right." : 'Enter your email.'); return field.focus(); }
    finding = true; bad(''); b.classList.add('on'); b.setAttribute('aria-busy', 'true');
    const r = await post('/find', { email: v, product }); finding = false; b.classList.remove('on'); b.removeAttribute('aria-busy');
    if (!r.ok) return bad(told(r.data.error) || "That didn't send. Try again.");
    $('#found-p').textContent = `If ${v} bought ${name}, the link is on its way.`; go('found', true); // the same words whether or not it did
  };
  $('#other').onclick = () => { go('find', true); field.focus(); field.select(); };

  // ---- Which screen ----
  function route() {
    clearTimeout(timer); const h = location.hash, w = /^#waiting(?:=([\w-]{1,200}))?$/.exec(h);
    if (w) { token = ''; let order = w[1] || ''; if (!order) try { order = /^cs_(?:test|live)_\w+$/.exec(sessionStorage.getItem('shop-order') || '')?.[0] || ''; } catch {} return waiting(order); } // no order in the address: the one this tab just went to Stripe with
    if (h.startsWith('#k=') && h.length > 3) { token = h.slice(3); return open(); }
    // No link in the address, but this browser has opened one before: straight to the files.
    const mine = h ? '' : kept.get(); if (mine) { token = mine; history.replaceState(null, '', '#k=' + mine); return open(); }
    token = ''; $('#find-h').textContent = 'Find my files'; $('#find-p').textContent = 'Enter the email you paid with.'; go('find');
  }
  addEventListener('hashchange', route); route();
}
