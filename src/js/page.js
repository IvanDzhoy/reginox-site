/* Страницы средств, документы и мнения врачей. */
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

/* мнения врачей: выбор средства и "Показать еще". Средство есть в адресе (#dental), чтобы на него можно было дать ссылку */
(function () {
  const chips = $$('.vf button'), lists = $$('[data-list]').map(el => ({ el, items: [...el.children], more: $('[data-more="' + el.dataset.list + '"]') }));
  if (!lists.length) return;
  let f = '';
  lists.forEach(l => { l.first = l.more ? +l.more.dataset.first : 1e9; l.n = l.first; });
  function show(focusFrom) {
    let total = 0;
    lists.forEach(l => {
      const fit = l.items.filter(x => !f || x.dataset.p.split(' ').includes(f)); total += fit.length;
      l.items.forEach(x => { x.hidden = fit.indexOf(x) < 0 || fit.indexOf(x) >= l.n; if (!x.hidden) x.classList.add('in'); });
      const rest = fit.length - l.n; l.el.closest('section').hidden = !fit.length;
      if (l.more) { l.more.hidden = rest <= 0; l.more.textContent = 'Показать еще ' + Math.min(rest, 6); }
      if (focusFrom === l) { const b = $('.xpb', fit[l.n - 6 < 0 ? 0 : l.n - 6] || fit[0]); if (b) b.focus({ preventScroll: true }); }
    });
    chips.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.f === f))); freeCards();
    return total;
  }
  function pick(k, say) { f = k; lists.forEach(l => { l.n = l.first; }); const n = show(); if (say) $('#vstat').textContent = 'Показано: ' + n; }
  chips.forEach(b => b.addEventListener('click', () => { pick(b.dataset.f, true); history.replaceState(null, '', b.dataset.f ? '#' + b.dataset.f : location.pathname + location.search); goal('vet_filter_' + (b.dataset.f || 'all')); }));
  lists.forEach(l => { if (l.more) l.more.addEventListener('click', () => { l.n += 6; show(l); }); });
  const h = location.hash.slice(1); pick(chips.some(b => b.dataset.f && b.dataset.f === h) ? h : '', false);
})();
/* документ: подсветка раздела в содержании */
(function () {
  const ls = $$('.lgn a'); if (!ls.length) return;
  const ss = ls.map(a => document.getElementById(a.getAttribute('href').slice(1)));
  const up = () => { let cur = 0; ss.forEach((s, i) => { if (s.getBoundingClientRect().top < topEl.offsetHeight + innerHeight * .3) cur = i; }); ls.forEach((a, i) => a.classList.toggle('cur', i === cur)); };
  addEventListener('scroll', up, { passive: true }); up();
  const el = document.getElementById(location.hash.slice(1)); if (el) requestAnimationFrame(() => scrollTo(0, el.getBoundingClientRect().top + scrollY - topEl.offsetHeight - 24));
})();
