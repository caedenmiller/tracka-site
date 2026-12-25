// The button that stays in reach on a phone.
{
  // Once the box at the top is gone it stays, also when the page stands still; only a move back up hides it, for as long as it lasts (his phone, 12-25: "it should just make it stay pretty much the whole time").
  const stick = document.querySelector('#stick'), boxes = new Set(), under = [...document.querySelectorAll('.play .keys, .arc')]; let rising = false, last = scrollY, climb = 0, rest = 0;
  const up = () => stick.classList.toggle('up', !boxes.size && !rising && !document.body.classList.contains('in'));
  const io = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? boxes.add(e.target) : boxes.delete(e.target)); up(); }); document.querySelectorAll('.join').forEach(e => io.observe(e));
  new MutationObserver(up).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  // Where it would come to rest on Play, Sound or the sun, it sits just above them.
  const settle = () => { const low = innerHeight - parseFloat(getComputedStyle(stick).bottom), top = low - stick.offsetHeight; let lift = 0; for (const e of under) { const r = e.getBoundingClientRect(); if (r.height && r.top < low + 6 && r.bottom > top - 6) lift = low - r.top + 10; } stick.style.setProperty('--lift', Math.max(0, Math.round(lift)) + 'px'); };
  addEventListener('scroll', () => {
    const y = Math.min(Math.max(0, scrollY), document.documentElement.scrollHeight - innerHeight), d = y - last; last = y; climb = d < 0 ? climb - d : 0; // the bounce at either end is no move
    if (climb > 14) rising = true; else if (d > 1) rising = false; up();
    clearTimeout(rest); rest = setTimeout(() => { settle(); rest = setTimeout(() => { rising = false; climb = 0; up(); }, 650); }, 200);
  }, { passive: true });
  // To the box at the top: there it sits high enough that the keyboard can't cover it (at the end of the page it did, his phone 12-25). The jump comes first, then the focus, both inside the tap, or an iPhone won't bring the keyboard.
  stick.querySelector('a').onclick = e => { e.preventDefault(); const form = document.querySelector('.hero .join'); scrollTo({ top: Math.max(0, form.getBoundingClientRect().top + scrollY - 110), behavior: 'instant' }); form.querySelector('input').focus({ preventScroll: true }); };
}
