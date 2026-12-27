// The Buy button, wherever it is on the page. One press makes one order and opens Stripe's own page in this tab:
// Instagram's and TikTok's browsers have no second tab to open, so nothing here opens one.
{
  const base = document.querySelector('meta[name=shop]').content.replace(/\/+$/, ''), buys = [...document.querySelectorAll('[data-buy]')];
  const FAIL = "Checkout didn't open. Try again.", SHUT = 'Opening soon';
  const word = b => b.querySelector('span'), price = b => b.querySelector('b'), line = b => b.closest('.buy')?.querySelector('.err');
  buys.forEach(b => b.dataset.say = word(b).textContent);
  const money = (cents, cur) => { const whole = cents % 100 === 0; try { return new Intl.NumberFormat('en-US', { style: 'currency', currency: String(cur || 'usd').toUpperCase(), minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2 }).format(cents / 100); } catch { return ''; } };
  const here = /^(localhost|127\.0\.0\.1)$/; // on this Mac the pretend Stripe is a plain http address
  const ok = u => { try { const a = new URL(u, location.href); return a.protocol === 'https:' || a.origin === location.origin || a.protocol === 'http:' && here.test(a.hostname) && here.test(location.hostname); } catch { return false; } }; // Stripe's own page and nothing else

  // going: which button is on its way, if any. run: goes up whenever the page starts over, so an answer that comes late is dropped.
  // shut: the products that can't be bought now. The shop says so, for all of it or for one of them.
  let going = null, failed = null, why = '', run = 0, giveUp = 0; const shut = new Set();
  function show() {
    buys.forEach(b => {
      const on = b === going, no = shut.has(b.dataset.buy), err = line(b);
      b.classList.toggle('on', on); b.classList.toggle('shut', no); on ? b.setAttribute('aria-busy', 'true') : b.removeAttribute('aria-busy'); b.disabled = no;
      word(b).textContent = no ? SHUT : b === failed && !err ? 'Try again' : b.dataset.say; // the floating button has no line of its own: it says so itself
      if (err) err.textContent = b === failed && !no ? why : '';
      if (b.closest('.stick')) b.closest('.stick').hidden = no;
    });
  }
  const again = () => { run++; going = failed = null; clearTimeout(giveUp); show(); };

  async function buy(b) {
    if (going || shut.has(b.dataset.buy)) return; going = b; failed = null; const mine = ++run; show(); window.tvTrack?.('web_buy_tap', { product: b.dataset.buy });
    let r = null, j = {}; const stop = new AbortController(), late = setTimeout(() => stop.abort(), 20000);
    try { r = await fetch(base + '/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ product: b.dataset.buy }), signal: stop.signal }); j = await r.json().catch(() => null) || {}; } catch { r = null; }
    clearTimeout(late); if (mine !== run) return;
    if (r?.ok && ok(j.url)) {
      // Stripe's address carries the order's name. The kit page uses it to look again by itself, should the payment still be being confirmed on the way back.
      try { const order = /\bcs_(?:test|live)_\w+/.exec(j.url)?.[0]; order ? sessionStorage.setItem('shop-order', order) : sessionStorage.removeItem('shop-order'); } catch {}
      giveUp = setTimeout(again, 15000); return location.assign(j.url); // still here after 15 seconds: the button works again
    }
    going = null; if (r?.status === 503) { shut.add(b.dataset.buy); return show(); }
    window.tvTrack?.('web_buy_error', { product: b.dataset.buy, status: r?.status || 0 });
    failed = b; why = typeof j.error === 'string' && j.error && j.error.length < 140 ? j.error : FAIL; show(); // the shop's own sentence when it sent one (too many tries, say)
  }
  buys.forEach(b => b.addEventListener('click', () => buy(b)));
  buys.forEach(b => b.closest('.stick')?.addEventListener('click', e => { if (!b.contains(e.target)) buy(b); })); // the floating button's rim counts as the button: a thumb gets all 52 px of it
  // Back from Stripe: the page may come back exactly as it was left, mid-press. It starts over.
  addEventListener('pageshow', e => { if (e.persisted) again(); });

  fetch(base + '/shop').then(r => r.ok ? r.json() : null).then(j => {
    if (!j) return;
    buys.forEach(b => { const p = j.products?.[b.dataset.buy]; if (j.open === false || p?.open === false) shut.add(b.dataset.buy); if (p && Number.isFinite(p.cents)) price(b).textContent = money(p.cents, p.currency); });
    if (shut.size) { run++; going = null; } show();
  }).catch(() => {});
}
