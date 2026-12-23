/* Общее для главной и страниц средств: меню, появление блоков, фон из мягких частиц, подвал, cookie, цели. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const root = document.documentElement, topEl = $('#top');
const mq = matchMedia('(prefers-reduced-motion: reduce)');
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const sess = { get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }, del(k) { try { sessionStorage.removeItem(k); } catch (e) {} } };
root.classList.add('rvx');

/* Яндекс Метрика: номер счетчика вписать при переносе на рабочий сайт. Загружается только после согласия в плашке cookie. */
const YM_ID = 0, CK = 'rgx13-ck';
function loadYm() {
  if (!YM_ID || window.ym || store.get(CK, null) !== 'all') return;
  window.ym = function () { (window.ym.a = window.ym.a || []).push(arguments); }; window.ym.l = Date.now();
  const s = document.createElement('script'); s.async = true; s.src = 'https://mc.yandex.ru/metrika/tag.js'; document.head.appendChild(s);
  window.ym(YM_ID, 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true });
}
const goal = n => { if (YM_ID && window.ym) window.ym(YM_ID, 'reachGoal', n); };

/* цвет панели браузера на телефоне: темный на заставке, светлый дальше */
const themeM = $('meta[name=theme-color]'); let themeD = null;
function setTheme(dark) { if (dark === themeD || !themeM) return; themeD = dark; themeM.content = dark ? '#190E1F' : '#F1EEEA'; }

const toastEl = $('#toast'); let toastT = 0;
function toast(m) { toastEl.textContent = m; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 2600); }

/* меню на телефоне: пока открыто, остальная страница недоступна для фокуса */
const menuB = $('#menuB'), mnav = $('#mnav'), behind = () => $$('main, footer, .buybar, .skip');
mnav.inert = true;
function openMenu() { root.classList.add('menu-open'); menuB.setAttribute('aria-expanded', 'true'); menuB.textContent = 'Закрыть'; mnav.inert = false; behind().forEach(e => { e.inert = true; }); }
function closeMenu() { if (!root.classList.contains('menu-open')) return; root.classList.remove('menu-open'); menuB.setAttribute('aria-expanded', 'false'); menuB.textContent = 'Меню'; mnav.inert = true; behind().forEach(e => { e.inert = false; }); }
menuB.addEventListener('click', () => root.classList.contains('menu-open') ? closeMenu() : openMenu());
addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('menu-open')) { closeMenu(); menuB.focus(); } });
matchMedia('(min-width:1260px)').addEventListener('change', closeMenu);
$$('a', mnav).forEach(a => a.addEventListener('click', closeMenu));

/* заголовки по словам и появление блоков при прокрутке */
const splitWords = (h, acc) => { h.innerHTML = h.textContent.trim().split(' ').map((w, i) => '<span class="w"><span style="--i:' + i + '"' + (acc && !i ? ' class="acc"' : '') + '>' + w + '</span></span>').join(' '); };
$$('.split').forEach(h => splitWords(h));
const rio = new IntersectionObserver(es => es.forEach(en => { if (!en.isIntersecting) return; en.target.classList.add('in'); rio.unobserve(en.target); }), { threshold: .13, rootMargin: '0px 0px -5% 0px' });
$$('[data-rv], .split').forEach(el => rio.observe(el));

/* мягкое пятно света для частиц фона */
function softDot(col) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32), s = 'rgba(' + col + ',';
  gr.addColorStop(0, s + '1)'); gr.addColorStop(.25, s + '.82)'); gr.addColorStop(.5, s + '.42)'); gr.addColorStop(.75, s + '.13)'); gr.addColorStop(1, s + '0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return c;
}
/* мягкие размытые частицы, как на стартовом экране: раздел "Как это работает" и подвал.
   Холст в обычном разрешении (частицы и так размыты), рисуется только пока блок на экране. */
function bokehBg(sec, cv) {
  if (!sec || !cv) return;
  const ctx = cv.getContext('2d'), TAU = Math.PI * 2, SPR = [softDot('236,226,246'), softDot('196,162,232')], SPD = [11, 20], SW = [18, 34];
  let W = 0, H = 0, bok = [], on = false, raf = 0;
  const size = () => {
    const w = sec.clientWidth, h = sec.clientHeight; if (w === W && h === H) return;
    const kx = W ? w / W : 1, ky = H ? h / H : 1, n = Math.round(clamp(46 * (w * h) / (1440 * 900), w < 760 ? 22 : 36, 80)), sc = w < 760 ? .75 : 1;
    W = w; H = h; cv.width = W; cv.height = H;
    bok.forEach(b => { b.x *= kx; b.y *= ky; }); bok.length = Math.min(bok.length, n);
    while (bok.length < n) {
      const L = Math.random() < .62 ? 0 : 1;
      bok.push({ x: Math.random() * W, y: Math.random() * H, L, r: sc * (L ? 12 + Math.random() * 16 : 5 + Math.random() * 7), a: L ? .045 + Math.random() * .06 : .09 + Math.random() * .1, c: Math.random() < .5 ? 0 : 1, ph: Math.random() * TAU, sp: .6 + Math.random() * .8, tw: .3 + Math.random() * .8 });
    }
    draw(performance.now());
  };
  const draw = now => {
    const t = now / 1000; ctx.clearRect(0, 0, W, H);
    for (const b of bok) {
      const x = b.x + Math.sin(t * .25 * b.sp + b.ph) * SW[b.L], y = ((b.y - t * SPD[b.L] * b.sp) % (H + 80) + H + 80) % (H + 80) - 40;
      ctx.globalAlpha = b.a * (.75 + .25 * Math.sin(t * b.tw + b.ph)); ctx.drawImage(SPR[b.c], x - b.r, y - b.r, b.r * 2, b.r * 2);
    }
    ctx.globalAlpha = 1;
  };
  const step = t => { raf = 0; if (!on || mq.matches) return; draw(t); raf = requestAnimationFrame(step); };
  size(); new ResizeObserver(size).observe(sec);
  new IntersectionObserver(es => { on = es[es.length - 1].isIntersecting; if (on && !raf) raf = requestAnimationFrame(step); }).observe(sec);
}
bokehBg($('.hw'), $('.hw-bgc'));
bokehBg($('.ft'), $('.ft-bgc'));

/* CELLAR: редкие морозные искры */
(function () {
  const b = $('.ft-made b'); if (!b || mq.matches) return;
  for (let i = 0; i < 3; i++) {
    const s = document.createElement('i'); s.className = 'spk';
    const place = () => { s.style.left = (4 + Math.random() * 92).toFixed(1) + '%'; s.style.top = (20 + Math.random() * 60).toFixed(1) + '%'; s.style.setProperty('--z', (.45 + Math.random() * .4).toFixed(2)); s.style.animationDuration = (9 + Math.random() * 9).toFixed(2) + 's'; };
    place(); s.style.animationDelay = (i * 4 + Math.random() * 4).toFixed(2) + 's'; s.addEventListener('animationiteration', place); b.appendChild(s);
  }
})();

/* раскрытие карточек: отзывы врачей, случаи из практики */
$$('.xpb').forEach(b => b.addEventListener('click', () => {
  const c = b.closest('.xp'), open = !c.classList.contains('open'), t = $('[data-o]', b);
  // соседи держат свою высоту, пока одна открыта
  if (open && c.matches('.vr')) $$('.vr', c.parentNode).forEach(o => { if (!o.style.minHeight && o.offsetHeight) o.style.minHeight = o.offsetHeight + 'px'; });
  c.classList.toggle('open', open); b.setAttribute('aria-expanded', String(open)); if (t) t.textContent = open ? t.dataset.o : t.dataset.c;
  // длинный текст свернули снизу: возвращаем к началу карточки
  const top = c.getBoundingClientRect().top - topEl.offsetHeight - 16; if (!open && top < 0) scrollTo({ top: scrollY + top, behavior: mq.matches ? 'auto' : 'smooth' });
  if (open) goal(c.classList.contains('vc') ? 'vet_case_open' : 'vet_review_open');
}));

// карточки отзывов в одном ряду: подписи одной высоты, чтобы имена и кнопки стояли на одной линии. Ширина окна изменилась - считаем заново
function freeCards() {
  const cs = $$('.vr:not(.vlead)').map(c => ({ c, cap: $('figcaption', c) })); if (!cs.length) return;
  $$('.vr').forEach(c => { c.style.minHeight = ''; }); cs.forEach(o => { o.cap.style.minHeight = ''; });
  const rows = {}; cs.forEach(o => { o.h = o.cap.offsetHeight; const y = o.c.offsetTop; if (o.c.offsetHeight) (rows[y] = rows[y] || []).push(o); });
  Object.values(rows).forEach(r => { if (r.length < 2) return; const h = Math.max(...r.map(o => o.h)); r.forEach(o => { o.cap.style.minHeight = h + 'px'; }); });
}
let cardW = innerWidth; addEventListener('resize', () => { if (innerWidth !== cardW) { cardW = innerWidth; freeCards(); } });
freeCards(); if (document.fonts) document.fonts.ready.then(freeCards);

// свернутая карточка отзыва открывается нажатием в любом месте
$$('.vr.xp').forEach(c => c.addEventListener('click', e => { const b = $('.xpb', c); if (b && !c.classList.contains('open') && !e.target.closest('.xpb') && !String(getSelection())) b.click(); }));

/* подвал: год, правовая информация по сноске, документы */
$$('[data-year]').forEach(e => { e.textContent = Math.max(2026, new Date().getFullYear()); });
$$('[data-goal]').forEach(a => a.addEventListener('click', () => goal(a.dataset.goal)));

/* плашка cookie */
const ck = $('#ck');
$$('[data-ck-v]').forEach(b => b.addEventListener('click', () => {
  const was = store.get(CK, null); store.set(CK, b.dataset.ckV); ck.classList.remove('on'); loadYm();
  // согласие отозвано: убираем cookie Метрики и открываем страницу заново, уже без нее
  if (was === 'all' && b.dataset.ckV !== 'all' && window.ym) {
    document.cookie.split(';').map(c => c.split('=')[0].trim()).filter(n => n.startsWith('_ym')).forEach(n => ['', location.hostname, '.' + location.hostname.split('.').slice(-2).join('.')].forEach(d => { document.cookie = n + '=;path=/;max-age=0' + (d ? ';domain=' + d : ''); }));
    location.reload();
  }
}));
$$('[data-ck]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); ck.classList.add('on'); }));
loadYm();
