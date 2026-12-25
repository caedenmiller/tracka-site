// The button that stays in reach on a phone.
{
  // On a phone the button stays in reach while no email box is on the screen.
  const stick = document.querySelector('#stick'), seen = new Set(), io = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)); up(); }), up = () => stick.classList.toggle('up', !seen.size && !document.body.classList.contains('in'));
  document.querySelectorAll('.join, .play .keys, .arc').forEach(e => io.observe(e)); // nor over the film's own buttons, or the sun
  new MutationObserver(up).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  // To the box at the top: there it sits high enough that the keyboard can't cover it (at the end of the page it did, his phone 12-25). The jump comes first, then the focus, both inside the tap, or an iPhone won't bring the keyboard.
  stick.querySelector('a').onclick = e => { e.preventDefault(); const form = document.querySelector('.hero .join'); scrollTo({ top: Math.max(0, form.getBoundingClientRect().top + scrollY - 110), behavior: 'instant' }); form.querySelector('input').focus({ preventScroll: true }); };
}
