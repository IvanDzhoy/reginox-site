/* Страница средства. */
if (mq.matches) root.classList.add('still');
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return;
  const h = a.getAttribute('href').slice(1); e.preventDefault();
  const el = h && document.getElementById(h); if (!el) return;
  scrollTo({ top: el.getBoundingClientRect().top + scrollY - topEl.offsetHeight - 16, behavior: mq.matches ? 'auto' : 'smooth' });
  if (a.classList.contains('skip')) { el.tabIndex = -1; el.focus({ preventScroll: true }); }
});
/* на главную без повторной заставки */
$$('a[href^="index.html"]:not([data-back])').forEach(a => a.addEventListener('click', () => sess.set('rgx-skip', '1')));
/* "Назад" и логотип: на то место главной, откуда пришли */
$$('[data-back]').forEach(a => a.addEventListener('click', e => {
  let fromIndex = false;
  try { const r = new URL(document.referrer); fromIndex = r.origin === location.origin && /(\/|index\.html)$/.test(r.pathname); } catch (err) {}
  if (fromIndex && history.length > 1) { sess.set('rgx-skip', 'back'); e.preventDefault(); history.back(); return; }
  if (sess.get('rgx-y') !== null) { sess.set('rgx-skip', 'back'); e.preventDefault(); location.href = 'index.html'; return; }
  sess.set('rgx-skip', '1');
}));
/* "Назад" при прокрутке едет вместе со страницей: место в строке держит обертка, поэтому крошки не сдвигаются */
const pbs = $('.pbslot'), pb = $('.pback'), kup = $('#kupit'), ft = $('#kontakty');
function place() {
  pb.classList.remove('fx'); pbs.style.width = pbs.style.height = pb.style.left = pb.style.top = '';
  const r = pb.getBoundingClientRect(), s = pbs.getBoundingClientRect();
  pbs.style.width = s.width + 'px'; pbs.style.height = s.height + 'px';
  pb.style.left = r.left + 'px'; pb.style.top = (r.top + scrollY) + 'px'; pb.classList.add('fx');
}
// кнопка внизу на телефоне прячется, когда видны магазины или подвал
function upPage() {
  pb.classList.toggle('stuck', scrollY > 8);
  const b = kup.getBoundingClientRect();
  root.classList.toggle('buy-hide', (b.top < innerHeight && b.bottom > 0) || ft.getBoundingClientRect().top < innerHeight);
}
let pT = false, pR = 0;
addEventListener('scroll', () => { if (pT) return; pT = true; requestAnimationFrame(() => { pT = false; upPage(); }); }, { passive: true });
addEventListener('resize', () => { clearTimeout(pR); pR = setTimeout(place, 120); });
place(); upPage(); document.fonts.ready.then(place);
if (!store.get(CK, null)) setTimeout(() => ck.classList.add('on'), 1500);
