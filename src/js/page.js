/* Страницы средств, документы и раздел для врачей. */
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
  let ours = false, fromIndex = false;
  try { const r = new URL(document.referrer); ours = r.origin === location.origin; fromIndex = ours && /(\/|index\.html)$/.test(r.pathname); } catch (err) {}
  if (fromIndex && history.length > 1) { sess.set('rgx-skip', 'back'); e.preventDefault(); history.back(); return; }
  if (a.dataset.back === 'any') {  // документы: на любую страницу сайта, откуда пришли
    if (ours && history.length > 1) { e.preventDefault(); history.back(); } else sess.set('rgx-skip', '1');
    return;
  }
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
  if (!kup) return;
  const b = kup.getBoundingClientRect();
  root.classList.toggle('buy-hide', (b.top < innerHeight && b.bottom > 0) || ft.getBoundingClientRect().top < innerHeight);
}
let pT = false, pR = 0;
addEventListener('scroll', () => { if (pT) return; pT = true; requestAnimationFrame(() => { pT = false; upPage(); }); }, { passive: true });
addEventListener('resize', () => { clearTimeout(pR); pR = setTimeout(place, 120); });
place(); upPage(); document.fonts.ready.then(place);
if (!store.get(CK, null)) setTimeout(() => ck.classList.add('on'), 1500);

/* раздел для врачей: открывается после подтверждения, выбор запоминается в браузере */
(function () {
  const gate = $('#vgate'), body = $('#vbody'); if (!gate) return;
  const open = jump => {
    body.hidden = false; gate.hidden = true; $('#vsum').hidden = false;
    if (jump) { const h = $('h2', body); h.tabIndex = -1; h.focus({ preventScroll: true }); scrollTo({ top: body.getBoundingClientRect().top + scrollY - topEl.offsetHeight, behavior: mq.matches ? 'auto' : 'smooth' }); }
  };
  if (store.get('rgx-vet', null) === '1') open(false);
  $('#vyes').addEventListener('click', () => { store.set('rgx-vet', '1'); open(true); goal('vet_open'); });
})();
/* документ: подсветка раздела в содержании */
(function () {
  const ls = $$('.lgn a'); if (!ls.length) return;
  const ss = ls.map(a => document.getElementById(a.getAttribute('href').slice(1)));
  const up = () => { let cur = 0; ss.forEach((s, i) => { if (s.getBoundingClientRect().top < topEl.offsetHeight + innerHeight * .3) cur = i; }); ls.forEach((a, i) => a.classList.toggle('cur', i === cur)); };
  addEventListener('scroll', up, { passive: true }); up();
  const el = document.getElementById(location.hash.slice(1)); if (el) requestAnimationFrame(() => scrollTo(0, el.getBoundingClientRect().top + scrollY - topEl.offsetHeight - 24));
})();
