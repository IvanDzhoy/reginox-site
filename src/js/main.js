/* Главная: переходы, вкладки, вопросы, заявка, возврат со страниц средств. */
const HH = () => topEl.offsetHeight || 72;

/* пропустить заставку: переход по ссылке с якорем, клик по меню во время сцены на телефоне */
function skipIntro() {
  if (mode === 'flow') { introGo = -1e9; flowStart = -1e9; setLock(false); }
  revealed = true; heroBox.classList.add('rv'); root.classList.remove('intro-on'); wake();
}
function go(el, focus) {
  if (!el) return;
  if (mode === 'flow' && q < .92) skipIntro();
  closeMenu();
  const y = Math.max(0, el.getBoundingClientRect().top + scrollY - HH());
  if (lenis) lenis.scrollTo(y, { duration: Math.min(2.4, .9 + Math.abs(y - scrollY) / 5000), easing: t => 1 - Math.pow(1 - t, 4) });
  else scrollTo({ top: y, behavior: mode === 'still' ? 'auto' : 'smooth' });
  if (focus) { el.tabIndex = -1; el.focus({ preventScroll: true }); }
}
// мгновенный переход к месту на странице, повтор после загрузки картинок
function jumpTo(fn) {
  const j = () => { const y = fn(); if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); scrollTo(0, y); };
  requestAnimationFrame(() => requestAnimationFrame(j));
  addEventListener('load', () => setTimeout(j, 60), { once: true });
}

/* шапка и кнопка покупки */
const navA = $$('.nav a[href^="#"]:not(.btn)'), navS = navA.map(a => document.getElementById(a.getAttribute('href').slice(1)));
const buyS = $('#gde-kupit'), leadS = $('#zayavka'), footS = $('#kontakty');
function upTop() { topEl.classList.toggle('solid', scrollY > scene.offsetTop + scene.offsetHeight - HH() - 2); }
function upNav() {
  const y = HH() + innerHeight * .25; let cur = -1;
  navS.forEach((s, i) => { const r = s.getBoundingClientRect(); if (r.top <= y && r.bottom > y) cur = i; });
  navA.forEach((a, i) => a.classList.toggle('cur', i === cur));
}
// "Где купить" внизу на телефоне прячется у блока магазинов, у заявки и в подвале
function upBuy() {
  const b = buyS.getBoundingClientRect(), l = leadS.getBoundingClientRect(), f = footS.getBoundingClientRect(), vh = innerHeight;
  root.classList.toggle('buy-hide', (b.top < vh * .9 && b.bottom > 0) || (l.top < vh * .8 && l.bottom > 0) || f.top < vh);
}
let sTick = false;
function onScroll() { if (sTick) return; sTick = true; requestAnimationFrame(() => { sTick = false; upTop(); upNav(); upBuy(); }); }
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);

/* как применять: вкладки, у каждой свой адрес (QR-коды на упаковке) */
const TABS = {
  dental: { n: 'Регинокс Дентал', m: 'Гель, 10 г', img: 'thumb_dental.webp', ph: 'howto_dental.webp', alt: 'Собака улыбается, видны зубы' },
  skin: { n: 'Регинокс Скин', m: 'Гель, 20 г', img: 'thumb_skin.webp', ph: 'howto_skin.webp', alt: 'Кошка породы сфинкс сидит дома у окна' },
  ophthal: { n: 'Регинокс Офтал', m: 'Капли, 5 мл', img: 'thumb_ophthal.webp', ph: 'howto_ophthal.webp', alt: 'Спаниель смотрит вверх' }
};
const tabBs = $$('.tabs [role=tab]'); let tabT = 0;
function selectTab(k, focus) {
  const btn = $('#tab-' + k), t = TABS[k], im = $('#apcImg'), ap = $('#apImg');
  tabBs.forEach(b => { const on = b === btn; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
  $$('.howp').forEach(p => { p.hidden = p.id !== 'pn-' + k; });
  $('#apcN').textContent = t.n; $('#apcM').textContent = t.m; $('#apcGo').href = k + '.html'; $('#apcGo').setAttribute('aria-label', t.n + ', подробнее');
  if (focus) btn.focus();
  if (ap.getAttribute('src') === t.ph && !tabT) return;
  // новое фото показываем, когда оно загружено, без пустой рамки
  clearTimeout(tabT); ap.classList.add('sw'); im.style.opacity = 0;
  const pre = new Image(), ready = new Promise(r => { pre.onload = pre.onerror = r; }); pre.src = t.ph;
  tabT = setTimeout(() => ready.then(() => { if (btn.getAttribute('aria-selected') !== 'true') return; tabT = 0; ap.src = t.ph; ap.alt = t.alt; im.src = t.img; ap.classList.remove('sw'); im.style.opacity = 1; }), 200);
}
tabBs.forEach(b => {
  b.addEventListener('click', () => { selectTab(b.dataset.k); goal('howto_' + b.dataset.k); });
  b.addEventListener('keydown', e => {
    const i = tabBs.indexOf(b), n = { ArrowRight: i + 1, ArrowLeft: i - 1 + tabBs.length, Home: 0, End: tabBs.length - 1 }[e.key];
    if (n === undefined) return;
    e.preventDefault(); selectTab(tabBs[n % tabBs.length].dataset.k, true);
  });
});

/* подсветка секретома при наведении на подпись */
(function () {
  const fig = $('.hw-cell');
  $$('.hw-tl li', fig).forEach(li => {
    const on = () => fig.setAttribute('data-hl', li.dataset.k), off = () => fig.removeAttribute('data-hl');
    li.addEventListener('mouseenter', on); li.addEventListener('mouseleave', off); li.addEventListener('focus', on); li.addEventListener('blur', off);
  });
})();

/* лента фото лаборатории: фокус с клавиатуры, только когда она прокручивается */
const labs = $('.labs'), upLabs = () => { if (labs.scrollWidth > labs.clientWidth + 2) labs.tabIndex = 0; else labs.removeAttribute('tabindex'); };
addEventListener('resize', upLabs); upLabs();

/* исследования: подпись кнопки по состоянию */
(function () { const d = $('.hw-sci'), b = $('summary b', d); d.addEventListener('toggle', () => { b.textContent = d.open ? 'Скрыть исследования' : 'Показать исследования'; if (d.open) goal('science_open'); }); })();

/* вопросы: открыт один ответ */
$$('.qa button').forEach(b => b.addEventListener('click', () => {
  const qa = b.closest('.qa'), open = !qa.classList.contains('open');
  $$('.qa.open').forEach(o => { if (o === qa) return; o.classList.remove('open'); $('button', o).setAttribute('aria-expanded', 'false'); });
  qa.classList.toggle('open', open); b.setAttribute('aria-expanded', String(open));
  if (open) goal('faq_' + b.id);
}));

/* заявка (макет: никуда не отправляется, на рабочем сайте штатная форма Tilda) */
const lf = $('#leadForm');
const showErr = (id, on) => { $(id).hidden = !on; };
function setRole(v) { const r = $('input[name=role][value=' + v + ']', lf); if (r) { r.checked = true; showErr('#e-role', false); } }
lf.addEventListener('change', e => {
  if (e.target.name === 'role') showErr('#e-role', false);
  if (e.target.name === 'consent' && e.target.checked) { showErr('#e-consent', false); $('#chk').classList.remove('bad'); }
});
lf.contact.addEventListener('input', () => { showErr('#e-contact', false); lf.contact.removeAttribute('aria-invalid'); });
lf.addEventListener('submit', e => {
  e.preventDefault();
  const role = $('input[name=role]:checked', lf), c = lf.contact.value.trim(), consent = lf.consent.checked;
  const okC = c.includes('@') ? /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c) : c.replace(/\D/g, '').length >= 10;
  showErr('#e-role', !role); showErr('#e-contact', !okC); showErr('#e-consent', !consent);
  if (okC) lf.contact.removeAttribute('aria-invalid'); else lf.contact.setAttribute('aria-invalid', 'true');
  $('#chk').classList.toggle('bad', !consent);
  if (!role) return $('input[name=role]', lf).focus();
  if (!okC) return lf.contact.focus();
  if (!consent) return lf.consent.focus();
  const ok = $('#leadOk'); lf.hidden = true; ok.hidden = false; ok.focus(); goal('lead_' + role.value);
});

/* адреса внутри страницы: вкладка "Уход дома" и роль в заявке */
const HTAB = { 'primenenie-dental': 'dental', 'primenenie-skin': 'skin', 'primenenie-ophthal': 'ophthal' };
const HROLE = { 'zayavka-clinic': 'clinic', 'zayavka-dist': 'dist', 'zayavka-farm': 'farm' };
function target(id) {
  if (HTAB[id]) { selectTab(HTAB[id]); return innerWidth < 1000 ? $('.apb') : $('#primenenie'); }
  if (HROLE[id]) { setRole(HROLE[id]); return leadS; }
  if (id === 'snoska') $('#pravo').open = true;
  return document.getElementById(id);
}
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a || a.classList.contains('logo')) return;
  const h = a.getAttribute('href').slice(1); e.preventDefault();
  if (a.hasAttribute('data-start')) return goStart();
  if (!h) return;
  go(target(h), a.classList.contains('skip'));
});

/* плашка cookie: после первого экрана, один раз */
const ckT = setInterval(() => {
  if (store.get(CK, null)) return clearInterval(ckT);
  if (revealed || mode === 'still' || scrollY > scene.offsetTop + scene.offsetHeight - innerHeight * .5) { clearInterval(ckT); setTimeout(() => ck.classList.add('on'), 2200); }
}, 400);

/* запуск */
splitWords($('.hero h1'), true);
setMode();
introT0 = performance.now() + 150;

/* возврат со страницы средства: без заставки, на то же место */
(function () {
  const k = sess.get('rgx-skip'), y = sess.get('rgx-y'); sess.del('rgx-skip');
  addEventListener('pagehide', () => sess.set('rgx-y', String(Math.round(scrollY))));
  addEventListener('pageshow', e => { if (e.persisted) { sess.del('rgx-skip'); wake(); } });
  const id = decodeURIComponent(location.hash.slice(1));
  if (k === 'back' && y !== null) { skipIntro(); return jumpTo(() => +y); }
  if (id) { const el = target(id); if (!el) return; skipIntro(); return jumpTo(() => Math.max(0, el.getBoundingClientRect().top + scrollY - HH())); }
  if (!k) return;
  skipIntro();
  jumpTo(() => Math.max(0, scene.offsetTop + scene.offsetHeight - innerHeight));
})();
onScroll();
