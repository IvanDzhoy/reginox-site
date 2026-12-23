/* Первый экран: стартовая надпись, раскрытие в клетку, сборка средств из частиц, фото.
   Режимы: pin - десктоп, сцена идет за прокруткой; flow - телефон и планшет, сцена идет сама после касания; still - без движения. */
const SCENE = /*SCENE*/; // размеры кадра и точки силуэтов (упакованы в base64)
const PTS = SCENE.pts.map(b64 => { const b = atob(b64), n = b.length / 4, a = []; for (let i = 0; i < n; i++) { const o = i * 4; a.push([(b.charCodeAt(o) | b.charCodeAt(o + 1) << 8) / 10000, (b.charCodeAt(o + 2) | b.charCodeAt(o + 3) << 8) / 10000]); } return a; });
const GRP = SCENE.grp, IW = SCENE.iw, IH = SCENE.ih, CELL_K = 1.34, OCK = 2.9, CELL_PH = .245, CELL_PY = .45;
const mqPhone = matchMedia('(max-width:760px)');
let phoneM = false, RVB = null;
const TINTW = [.34, .26, .2, .12, .08];
const FLOW_MS = 6200, TAU = Math.PI * 2;
const smooth = (a, b, v) => { const x = clamp((v - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const easeIO = x => x < .5 ? 4 * x * x * x : 1 - ((-2 * x + 2) ** 3) / 2;
const easeO = x => 1 - (1 - x) ** 3;
const bez = (a, b, c, d, t) => { const m = 1 - t; return m * m * m * a + 3 * m * m * t * b + 3 * m * t * t * c + t * t * t * d; };
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const heroBox = $('.hero'), stage = $('#stage'), scene = $('.scene'), cv = $('#fx'), ctx = cv.getContext('2d'), plate = $('#plate'), fin = $('#fin'), world = $('#world'), rv = document.createElement('canvas'), rctx = rv.getContext('2d');
let dprM = 1, mode = '', W = 1, H = 1, map = { s: 1, ox: 0, oy: 0 }, cell = { x: 0, y: 0, R: 100 }, parts = [], q = 0, qRaw = 0, flowStart = 0, lastT = 0, lenis = null, goalSent = false, rafId = 0, settled = false, warmed = false;
const dbg = { instant: false, flowT: null, te: null, qi: null }; // ручное управление кадром для проверок
const ves = new Image(); ves.src = 'ves.webp';
const cellImg = new Image(), cellImg2 = new Image(); let cellOK = false, cell2OK = false;
cellImg.onload = () => { cellOK = true; }; cellImg.src = mqPhone.matches ? 'cell_s.webp' : 'cell.webp';
cellImg2.onload = () => { cell2OK = true; }; cellImg2.src = mqPhone.matches ? 'cell2_s.webp' : 'cell2.webp';
const oc = document.createElement('canvas'), octx = oc.getContext('2d');

function tint(R) { const x = R(); let a = 0; for (let i = 0; i < TINTW.length; i++) { a += TINTW[i]; if (x < a) return i; } return 0; }
function mk(R, k, pt) {
  const z = R(), near = z > .86, far = z < .25;
  return { k, pt, z, th: R() * TAU, rr: .9 + R() * .1, te: .03 + R() * .17, de: .1 + R() * .06, dd: .12 + R() * .5, tf: .17 + R() * .12 + (k >= 0 ? k * .02 : 0), df: .12 + R() * .05, jx: R() * 2 - 1, jy: R() * 2 - 1, ph: R() * TAU, ti: tint(R), bl: near ? (R() < .5 ? 2 : 3) : (far ? 1 : 0), sz: near ? 5 + R() * 5 : (far ? 1.6 + R() * .9 : 2.3 + R() * 1.9), ra: 2.4 + z * 1.3, tx: 0, ty: 0 };
}
function build() {
  const R = rng(20261201), lite = mode !== 'pin';
  parts = [];
  PTS.forEach((pts, k) => { for (let j = 0; j < pts.length; j += lite ? 2 : 1) parts.push(mk(R, k, pts[j])); });
  for (let j = 0, n = lite ? 70 : 160; j < n; j++) parts.push(mk(R, -1, null));
  // телефон: частиц столько же, но сцена проявляется по всем точкам, без просветов до прихода фото
  if (lite && mqPhone.matches) { const R3 = rng(31); PTS.forEach((pts, k) => { for (let j = 1; j < pts.length; j += 2) { const p = mk(R3, k, pts[j]); p.sil = true; parts.push(p); } }); }
  const yr = PTS.map(pts => { let a = 1, b = 0; for (const pt of pts) { if (pt[1] < a) a = pt[1]; if (pt[1] > b) b = pt[1]; } return [a, b - a || 1]; });
  const R2 = rng(77);
  for (const p of parts) {
    if (p.k >= 0) { const fy = (p.pt[1] - yr[p.k][0]) / yr[p.k][1]; p.tf = .2 + p.k * .035 + (1 - fy) * .2 + R2() * .05; p.df = .17 + R2() * .07; p.te = Math.max(.04, p.tf - .16 - R2() * .05); p.de = .14 + R2() * .06; }
    p.ta = p.tf + p.df;
  }
}
function measure() {
  const r = stage.getBoundingClientRect();
  W = Math.max(1, r.width); H = Math.max(1, r.height);
  const phone = phoneM = mqPhone.matches, dpr = Math.min(devicePixelRatio || 1, phone ? 3 : 2);
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); dprM = dpr; rv.width = cv.width; rv.height = cv.height;
  const portrait = W / H < 1;
  root.classList.toggle('portrait', portrait);
  const cover = Math.max(W / IW, H / IH); let s, ox, oy;
  // текст сверху, линейка под ним по центру, как можно крупнее
  // телефон: заголовок сверху, подзаголовок внизу над кнопкой, линейка между ними
  const hEl = heroBox.querySelector('h1'), sEl = heroBox.querySelector('.sub');
  const tb = phone ? heroBox.offsetTop + hEl.offsetTop + hEl.offsetHeight : heroBox.getBoundingClientRect().bottom - r.top;
  const bot = phone ? heroBox.offsetTop + sEl.offsetTop - 18 : H - (portrait ? 104 : Math.max(44, H * .065));
  const ptop = tb + (phone ? 22 : Math.max(22, H * .03)), avH = Math.max(80, bot - ptop), avW = W * (phone ? .97 : .86);
  s = Math.max(cover * .35, Math.min(avW / GRP.w, avH / GRP.h));
  const ph = GRP.h * s, yTop = ptop + Math.max(0, (avH - ph) * (phone ? .42 : .55));
  ox = W / 2 - GRP.cx * s; oy = yTop - GRP.t * s;
  root.classList.toggle('inset', ox > .5 || oy > .5 || ox + IW * s < W - .5 || oy + IH * s < H - .5);
  map = { s, ox, oy };
  for (const im of [plate, fin]) { im.style.width = IW * s + 'px'; im.style.height = IH * s + 'px'; im.style.transform = 'translate(' + ox.toFixed(1) + 'px,' + oy.toFixed(1) + 'px)'; }
  const hh = topEl.offsetHeight || 72;
  // клетка: по центру экрана по горизонтали, по вертикали между серединой экрана и линейкой
  const pcy = map.oy + (GRP.t + GRP.h * .5) * s;
  let cx = W / 2, cy = portrait ? Math.min(pcy, H * .56) : (H * .5 + pcy) / 2, R = portrait ? W * .3 : Math.min(W * .15, H * .25);
  // телефон: клетка меньше и парит над стеклом, как на десктопе: низ клетки между задним краем плиты и линией, где стоят средства
  if (phone) { R = Math.min(W * .26, GRP.w * s * CELL_PH); const bk = map.oy + GRP.back * s, bs = map.oy + GRP.base * s; cy = bk + (bs - bk) * CELL_PY - R * .915; }
  const top = hh + 24;
  if (cy - R < top) { R = Math.max(R * .82, Math.min(R, (cy + R - top) / 2)); cy = Math.max(cy, top + R); }
  cell = { x: cx, y: cy, R };
  world.style.transformOrigin = cx.toFixed(1) + 'px ' + cy.toFixed(1) + 'px';
  for (const p of parts) if (p.k >= 0) { p.tx = map.ox + p.pt[0] * IW * s; p.ty = map.oy + p.pt[1] * IH * s; }
  RVB = null;
  if (phone) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const p of parts) if (p.k >= 0) { x0 = Math.min(x0, p.tx); x1 = Math.max(x1, p.tx); y0 = Math.min(y0, p.ty); y1 = Math.max(y1, p.ty); }
    const mg = 11 * 1.45 * (s / .9375) * 1.3 + 3;
    x0 = Math.max(0, Math.floor(x0 - mg), Math.ceil(map.ox)); y0 = Math.max(0, Math.floor(y0 - mg), Math.ceil(map.oy));
    x1 = Math.min(W, Math.ceil(x1 + mg), Math.floor(map.ox + IW * s)); y1 = Math.min(H, Math.ceil(y1 + mg), Math.floor(map.oy + IH * s));
    if (x1 - x0 > 8 && y1 - y0 > 8) { const dw = Math.min(cv.width - x0 * dpr, (x1 - x0) * dpr), dh = Math.min(cv.height - y0 * dpr, (y1 - y0) * dpr); RVB = { x: x0, y: y0, w: x1 - x0, h: y1 - y0, sx: (x0 - map.ox) / s, sy: (y0 - map.oy) / s, sw: (x1 - x0) / s, sh: (y1 - y0) / s, dx: x0 * dpr, dy: y0 * dpr, dw, dh }; }
  }
  const d = Math.ceil(R * OCK); oc.width = oc.height = Math.ceil(d * dpr);
}
function drawShadow(a) {
  const sy = map.oy + GRP.base * map.s, cx = cell.x + cell.R * .32, w = cell.R * 1.05;
  const g = ctx.createRadialGradient(cx, sy, 0, cx, sy, w);
  g.addColorStop(0, 'rgba(58,50,56,' + (.13 * a).toFixed(3) + ')'); g.addColorStop(1, 'rgba(58,50,56,0)');
  ctx.save(); ctx.translate(cx, sy); ctx.scale(1, .16); ctx.translate(-cx, -sy);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, sy, w, 0, TAU); ctx.fill(); ctx.restore();
}
function placeholderCell(c, R, cx, cy) {
  let g = c.createRadialGradient(cx - R * .36, cy - R * .42, R * .04, cx, cy, R);
  g.addColorStop(0, 'rgba(255,255,255,.97)'); g.addColorStop(.5, 'rgba(246,241,238,.8)'); g.addColorStop(.86, 'rgba(229,218,226,.74)'); g.addColorStop(1, 'rgba(207,190,210,.6)');
  c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fill();
  g = c.createRadialGradient(cx + R * .1, cy + R * .08, R * .02, cx + R * .1, cy + R * .08, R * .42);
  g.addColorStop(0, 'rgba(118,78,138,.34)'); g.addColorStop(.7, 'rgba(118,78,138,.16)'); g.addColorStop(1, 'rgba(118,78,138,0)');
  c.fillStyle = g; c.beginPath(); c.arc(cx + R * .1, cy + R * .08, R * .42, 0, TAU); c.fill();
  g = c.createRadialGradient(cx, cy, R * .82, cx, cy, R * 1.02);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.8, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R * 1.02, 0, TAU); c.fill();
}
function drawCell(t, a, sc) {
  const R = cell.R * sc * (1 + .012 * Math.sin(t * .8)), cx = cell.x, cy = cell.y + Math.sin(t * .6) * cell.R * .015;
  const dpr = oc.width / Math.ceil(cell.R * OCK), half = oc.width / 2;
  octx.setTransform(1, 0, 0, 1, 0, 0); octx.clearRect(0, 0, oc.width, oc.height);
  octx.setTransform(dpr, 0, 0, dpr, half, half); octx.rotate(.03 * Math.sin(t * .23));
  if (cellOK) { const h = 2 * R * CELL_K, rel = smooth(.03, .16, q); octx.drawImage(cellImg, -h / 2, -h / 2, h, h); if (cell2OK && rel > .01) { octx.globalAlpha = rel; octx.drawImage(cellImg2, -h / 2, -h / 2, h, h); octx.globalAlpha = 1; } }
  else placeholderCell(octx, R, 0, 0);
  octx.globalCompositeOperation = 'source-atop';
  const lx = -R * .42, ly = -R * .4;
  const g = octx.createRadialGradient(lx, ly, 0, lx, ly, R * .9);
  g.addColorStop(0, 'rgba(255,250,240,.16)'); g.addColorStop(1, 'rgba(255,250,240,0)');
  octx.fillStyle = g; octx.fillRect(-R * 1.45, -R * 1.45, R * 2.9, R * 2.9);
  octx.globalCompositeOperation = 'source-over';
  ctx.save(); ctx.globalAlpha = a; ctx.drawImage(oc, cx - half / dpr, cy - half / dpr, oc.width / dpr, oc.height / dpr); ctx.restore();
}
const BLOB = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.55, 'rgba(255,255,255,.92)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return c; })();
const TM = { rel0: 0, rel1: .09, cA0: .3, cA1: .62, amb0: .2, amb1: .46, grow: .14, fin0: .68, fin1: .88, end: .9 };
function glow(a) {
  const R = cell.R * 1.55, g = ctx.createRadialGradient(cell.x, cell.y, cell.R * .45, cell.x, cell.y, R);
  g.addColorStop(0, 'rgba(255,250,236,' + (.42 * a).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,250,236,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cell.x, cell.y, R, 0, TAU); ctx.fill();
}
function drawReveal() {
  const RB = 11 * (mode === 'pin' ? 1 : 1.45) * (map.s / .9375);
  rctx.setTransform(dprM, 0, 0, dprM, 0, 0); rctx.globalCompositeOperation = 'source-over'; if (RVB) rctx.clearRect(RVB.x, RVB.y, RVB.w, RVB.h); else rctx.clearRect(0, 0, W, H);
  let any = false;
  for (const p of parts) {
    if (p.k < 0) continue;
    const g = clamp((q - p.ta) / TM.grow, 0, 1);
    if (g <= 0) continue;
    any = true;
    const rb = RB * (.75 + .5 * p.z) * easeO(g);
    rctx.drawImage(BLOB, p.tx - rb, p.ty - rb, rb * 2, rb * 2);
  }
  if (!any) return;
  rctx.globalCompositeOperation = 'source-in';
  if (RVB) rctx.drawImage(fin, RVB.sx, RVB.sy, RVB.sw, RVB.sh, RVB.x, RVB.y, RVB.w, RVB.h); else rctx.drawImage(fin, map.ox, map.oy, IW * map.s, IH * map.s);
  rctx.globalCompositeOperation = 'source-over';
  if (RVB) ctx.drawImage(rv, RVB.dx, RVB.dy, RVB.dw, RVB.dh, RVB.x, RVB.y, RVB.dw / dprM, RVB.dh / dprM); else ctx.drawImage(rv, 0, 0, W, H);
}
function drawBeads(t, finA) {
  const br = 1 + .012 * Math.sin(t * .8), blur = mode === 'pin';
  for (const p of parts) {
    if (p.sil) continue;
    let x, y, al, r = p.sz, bl = p.bl;
    if (p.k < 0) {
      const rr = (1.06 + p.dd * 1.2 + .05 * Math.sin(t * .5 + p.ph)) * cell.R * .9, an = p.th + t * .035 * p.jx;
      x = cell.x + Math.cos(an) * rr; y = cell.y + Math.sin(an) * rr * .9;
      al = (.3 + .55 * p.z) * (1 - smooth(TM.amb0, TM.amb1, q));
    } else {
      const ue = clamp((q - p.te) / p.de, 0, 1);
      if (ue <= 0) { p.px = undefined; continue; }
      const dx = Math.cos(p.th), dy = Math.sin(p.th);
      const mx = cell.x + dx * cell.R * .86 * p.rr * br, my = cell.y + dy * cell.R * .86 * p.rr * br;
      const de = easeO(ue) * p.dd * cell.R, wob = Math.sin(t * 1.1 + p.ph) * 4 * ue;
      const sx = mx + dx * de - dy * wob, sy = my + dy * de + dx * wob;
      const uf = clamp((q - p.tf) / p.df, 0, 1);
      if (uf <= 0) { x = sx; y = sy; }
      else {
        const e = easeIO(uf);
        x = bez(sx, sx + dx * cell.R * .35, p.tx + p.jx * cell.R * .2, p.tx, e);
        y = bez(sy, sy + dy * cell.R * .35, p.ty - cell.R * (.4 + .25 * p.jy), p.ty, e);
        r = p.sz + (p.ra - p.sz) * e; if (e > .55) bl = e > .8 ? 4 : 5;
        if (uf >= 1) { x += Math.sin(t * 2 + p.ph) * .4; y += Math.cos(t * 1.7 + p.ph) * .4; }
      }
      al = smooth(0, .25, ue) * (1 - clamp((q - p.ta) / TM.grow, 0, 1)) * (1 - finA);
    }
    if (al <= .01) { p.px = undefined; continue; }
    const hs = 32 * r / 22;
    let stf = 1, an = 0;
    if (blur && p.px !== undefined) { const ddx = x - p.px, ddy = y - p.py, d = Math.hypot(ddx, ddy); if (d > 1.5 && d < 70) { stf = 1 + Math.min(3, d / (2.2 * r)); an = Math.atan2(ddy, ddx); } }
    p.px = x; p.py = y;
    ctx.globalAlpha = al > 1 ? 1 : al;
    if (stf > 1.05) { const c = Math.cos(an), sn = Math.sin(an); ctx.setTransform(dprM * c * stf, dprM * sn * stf, -dprM * sn, dprM * c, dprM * x, dprM * y); ctx.drawImage(ves, p.ti * 64, bl * 64, 64, 64, -hs, -hs, hs * 2, hs * 2); ctx.setTransform(dprM, 0, 0, dprM, 0, 0); }
    else ctx.drawImage(ves, p.ti * 64, bl * 64, 64, 64, x - hs, y - hs, hs * 2, hs * 2);
  }
  ctx.globalAlpha = 1;
}
function draw(t) {
  ctx.setTransform(dprM, 0, 0, dprM, 0, 0); ctx.clearRect(0, 0, W, H);
  const still = mode === 'still';
  introGeom();
  const cA = still ? 0 : 1 - smooth(TM.cA0, TM.cA1, q), cS = 1 - .1 * smooth(.26, .62, q), finA = still ? 1 : smooth(TM.fin0, TM.fin1, q);
  fin.style.opacity = finA.toFixed(3);
  world.style.transform = still ? '' : 'scale(' + (IG.fz * (1 + .03 * smooth(0, phoneM ? .6 : TM.end, q))).toFixed(4) + ')';
  const bl = still ? 0 : 16 * (1 - smooth(.12, .55, qi));
  world.style.filter = bl > .25 ? 'blur(' + bl.toFixed(1) + 'px)' : '';
  // во время перехода клетка растет из точки и следует за раскрытием
  const C0 = cell;
  if (!still && (IG.k < .999 || Math.abs(IG.dx) > .1 || Math.abs(IG.dy) > .1)) cell = { x: C0.x + IG.dx, y: C0.y + IG.dy, R: C0.R * IG.k };
  if (cA > .01) { drawShadow(cA * (still ? 1 : smooth(.3, .7, qi))); const gl = Math.sin(Math.PI * smooth(.02, .3, q)); if (gl > .01) glow(gl * cA); drawCell(t, cA, cS); }
  if (!still && q > .3 && finA < .999 && fin.complete && fin.naturalWidth) drawReveal();
  if (!still && ves.complete && ves.naturalWidth) drawBeads(t, finA);
  cell = C0;
}
/* прокрутка заблокирована, пока на телефоне идет сцена; непассивные слушатели висят только это время */
let scrollLocked = false;
const stopEv = e => { if (e.cancelable) e.preventDefault(); };
function setLock(on) {
  if (on === scrollLocked) return;
  scrollLocked = on; root.classList.toggle('lock', on);
  const f = on ? addEventListener : removeEventListener;
  f('touchmove', stopEv, { passive: false }); f('wheel', stopEv, { passive: false });
}
function readQ() { const r = scene.getBoundingClientRect(), span = r.height - innerHeight, g = clamp(-r.top / Math.max(1, span), 0, 1), Ln = SCENE_L, tot = INTRO + Ln; qiRaw = clamp(g * tot / INTRO, 0, 1); qRaw = clamp((g * tot - INTRO * .78) / (Ln * (1 - HOLD) + INTRO * .22), 0, 1); }
function heroVis() { const r = scene.getBoundingClientRect(); return r.bottom > -40 && r.top < innerHeight + 40; }
/* кадр рисуется, только пока на первом экране что-то меняется; дальше цикл засыпает до прокрутки, касания или смены размера */
function wake() { if (!rafId && !document.hidden && !(settled && mode !== 'pin')) { lastT = performance.now(); rafId = requestAnimationFrame(frame); } }
function frame(now) {
  rafId = 0;
  const dt = Math.min(.05, (now - lastT) / 1000 || .016), vis = heroVis(); lastT = now;
  if (mode === 'pin') {
    readQ();
    const kq = 1 - Math.pow(.91, dt * 60), ki = 1 - Math.pow(.9, dt * 60), snap = dbg.instant || !vis;
    q = snap || Math.abs(qRaw - q) < 2e-4 ? qRaw : q + (qRaw - q) * kq;
    qi = dbg.qi != null ? dbg.qi : (snap || Math.abs(qiRaw - qi) < 2e-4 ? qiRaw : qi + (qiRaw - qi) * ki);
  } else if (mode === 'flow') {
    qi = dbg.qi != null ? dbg.qi : (introGo ? clamp((now - introGo) / INTRO_MS, 0, 1) : 0);
    if (qi >= .7 && !flowStart && dbg.flowT == null) flowStart = now;
    q = dbg.flowT != null ? clamp(dbg.flowT / FLOW_MS, 0, 1) : (flowStart ? clamp(.05 + (now - flowStart) / FLOW_MS, 0, 1) : 0);
  } else { q = 1; qi = 1; }
  setLock(mode === 'flow' && q < .92);
  if (!goalSent && mode !== 'still' && (mode === 'pin' ? qRaw : q) > .97) { goalSent = true; goal('hero_complete'); }
  const done = mode === 'still' || (q >= 1 && qi >= 1 && (mode === 'flow' || qRaw >= 1));
  if (!vis) root.classList.toggle('intro-on', mode !== 'still' && qi < .9);
  else if (!(done && settled)) {
    // под непрозрачной заставкой сцену не рисуем: достаточно одного прогревочного кадра
    if (qi > 0 || !warmed) { draw(now / 1000); warmed = cellOK && cell2OK; } else introGeom();
    drawIntro(now);
  }
  settled = done && vis;
  if (vis && !done) rafId = requestAnimationFrame(frame);
}
function decide() { return mq.matches ? 'still' : (innerWidth >= 1100 && innerHeight >= 600 ? 'pin' : 'flow'); }
function setMode() {
  const m = decide(), changed = m !== mode; settled = false; warmed = false;
  root.classList.remove('pin', 'flow', 'still'); root.classList.add(m); mode = m;
  if (changed) build();
  measure();
  if (mode === 'pin' && !lenis && window.Lenis) { lenis = new Lenis({ lerp: .09 }); const raf = tm => { if (!lenis) return; lenis.raf(tm); requestAnimationFrame(raf); }; requestAnimationFrame(raf); }
  if (mode !== 'pin' && lenis) { lenis.destroy(); lenis = null; }
  measureIntro();
  wake();
}
function restart() { settled = false; flowStart = 0; introGo = 0; goalSent = false; revealed = false; heroBox.classList.remove('rv'); qi = 0; q = 0; introT0 = performance.now(); if (mode === 'pin') { if (lenis) lenis.scrollTo(scene.offsetTop, { immediate: true }); scrollTo(0, scene.offsetTop); } wake(); }
function goStart(e) { if (e) e.preventDefault(); restart(); if (mode !== 'pin') scrollTo(0, 0); }
$('.logo').addEventListener('click', goStart);
let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(setMode, 120); });
mq.addEventListener('change', setMode);
addEventListener('scroll', wake, { passive: true });
document.addEventListener('visibilitychange', wake);
new IntersectionObserver(wake).observe(scene);
/* ===== Стартовый экран: надпись, тихая точка в букве O, переход сразу в клетку ===== */
const WM = /*WM*/;
const INTRO = 1, INTRO_MS = 3400, FW = .56, HOLD = .24, SCENE_L = 2;
const icv = $('#icv'), ictx = icv.getContext('2d'), introEl = $('#intro'), isub = $('#isub'), icue = $('#icue'), hcue = $('#hcue');
let qi = 0, qiRaw = 0, introT0 = 0, introGo = 0, revealed = false, iW = 1, iH = 1, idpr = 1, G = null, bok = [], grain = null, SPR = null, bgC = null;
let IG = { Cx: 0, Cy: 0, rOpen: 1e5, core: 1e5, z: 1, fz: 1, dx: 0, dy: 0, k: 1 };
const lerp = (a, b, t) => a + (b - a) * t;
const wmP = WM.letters.map(l => ({ p: new Path2D(l.d), ch: l.ch }));
function makeGrain() {
  const t = document.createElement('canvas'); t.width = t.height = 160; const g = t.getContext('2d'), d = g.createImageData(160, 160), R = rng(99);
  for (let i = 0; i < d.data.length; i += 4) { const v = R() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0); grain = ictx.createPattern(t, 'repeat');
}
function measureIntro() {
  const r = stage.getBoundingClientRect(); iW = Math.max(1, r.width); iH = Math.max(1, r.height); idpr = Math.min(devicePixelRatio || 1, 2);
  icv.width = Math.round(iW * idpr); icv.height = Math.round(iH * idpr);
  const m = WM, narrow = iW < 760;
  const wPx = Math.min(iW * (narrow ? .8 : .54), 940), s0 = wPx / m.w, hPx = m.cap * s0;
  const left = (iW - wPx) / 2, top = iH * (narrow ? .42 : .45) - hPx / 2;
  G = { m, s0, left, top, wPx, hPx, narrow, ocx: left + m.counter.cx * s0, ocy: top + m.counter.cy * s0, crx: m.counter.rx * s0, cry: m.counter.ry * s0 };
  isub.style.left = (iW / 2) + 'px'; isub.style.top = (top + hPx + (narrow ? Math.max(36, hPx * 1.05) : Math.max(22, hPx * .42))) + 'px';
  const R = rng(4242); bok = [];
  for (let i = 0, n = narrow ? 24 : 46; i < n; i++) {
    const L = R() < .62 ? 0 : 1, sc = narrow ? .75 : 1;
    bok.push({ x: R() * iW, y: R() * iH, L, r: sc * (L === 0 ? 5 + R() * 7 : 12 + R() * 16), a: L === 0 ? .09 + R() * .1 : .045 + R() * .06, c: R() < .12 ? 2 : (R() < .5 ? 0 : 1), ph: R() * TAU, sp: .6 + R() * .8, tw: .3 + R() * .8 });
  }
  if (!grain) makeGrain();
  if (!SPR) SPR = ['236,226,246', '196,162,232', '176,214,112'].map(softDot);
  bgC = introBg();
}
// геометрия перехода на текущий кадр: центр и радиус раскрытия, зум надписи, клетка растет из точки
function introGeom() {
  if (!G || mode === 'still') { IG = { Cx: cell.x, Cy: cell.y, rOpen: 1e5, core: 1e5, z: 1, fz: 1, dx: 0, dy: 0, k: 1 }; return IG; }
  const cm = easeIO(clamp(qi / .58, 0, 1)), Cx = lerp(G.ocx, cell.x, cm), Cy = lerp(G.ocy, cell.y, cm);
  const far = Math.max(Math.hypot(cell.x, cell.y), Math.hypot(iW - cell.x, cell.y), Math.hypot(cell.x, iH - cell.y), Math.hypot(iW - cell.x, iH - cell.y));
  const r0 = G.narrow ? 2.4 : 3, rEnd = far / (1 - FW) * 1.05, E = clamp(qi / .78, 0, 1), Eo = 1 - (1 - E) * (1 - E);
  const rOpen = qi > .001 ? Math.exp(Math.log(r0) + (Math.log(rEnd) - Math.log(r0)) * Eo) : 0, core = rOpen * (1 - FW);
  const zu = clamp(qi / .5, 0, 1), z = Math.exp(Math.log(3.6) * zu * zu);
  const fz = 1 + .1 * (1 - easeO(smooth(.05, .85, qi))), k = clamp(core * .82 / Math.max(cell.R, 1), .14, 1);
  IG = { Cx, Cy, rOpen, core, z, fz, dx: (Cx - cell.x) / fz, dy: (Cy - cell.y) / fz, k };
  return IG;
}
// фон заставки: градиент и свечение неподвижны, рисуются один раз
function introBg() {
  const b = document.createElement('canvas'); b.width = icv.width; b.height = icv.height;
  const c = b.getContext('2d'); c.setTransform(idpr, 0, 0, idpr, 0, 0); introBase(c, 1); return b;
}
function introBase(c, glA) {
  let g = c.createRadialGradient(iW * .5, iH * .44, 0, iW * .5, iH * .44, Math.hypot(iW, iH) * .62);
  g.addColorStop(0, '#2A1733'); g.addColorStop(.55, '#190E1F'); g.addColorStop(1, '#0C060F');
  c.fillStyle = g; c.fillRect(0, 0, iW, iH);
  if (glA <= .01) return;
  g = c.createRadialGradient(iW * .5, iH * .44, 0, iW * .5, iH * .44, .6 * Math.max(iW, iH));
  g.addColorStop(0, 'rgba(104,52,140,' + (.22 * glA).toFixed(3) + ')'); g.addColorStop(1, 'rgba(104,52,140,0)');
  c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(0, 0, iW, iH); c.globalCompositeOperation = 'source-over';
}
function drawIntro(now) {
  const still = mode === 'still';
  root.classList.toggle('intro-on', !still && qi < .9);
  if (still || !G) { heroBox.classList.add('rv'); setTheme(false); return; }
  const te = dbg.te != null ? dbg.te : (introT0 ? (now - introT0) / 1000 : 0), tB = now / 1000;
  const c = ictx, m = G.m, { Cx, Cy, rOpen, z } = IG;
  // текст появляется после средств: клетка, затем линейка, затем заголовок
  if (!revealed && qi > .9 && q > .86) revealed = true;
  if (revealed && (qi < .3 || q < .7)) revealed = false;
  hcue.style.opacity = mode === 'pin' ? (smooth(.66, .76, qi) * (1 - smooth(0, .05, q))).toFixed(3) : '0';
  heroBox.classList.toggle('rv', revealed);
  setTheme(qi < .3);
  isub.style.opacity = (smooth(.35, 1.2, te) * (1 - smooth(0, .07, qi))).toFixed(3);
  isub.style.transform = 'translate(-50%,' + ((1 - easeO(clamp((te - .35) / 1.1, 0, 1))) * 12 - smooth(0, .07, qi) * 8).toFixed(1) + 'px)';
  icue.style.opacity = (smooth(1.2, 1.9, te) * (1 - smooth(0, .05, qi))).toFixed(3);
  if (qi >= .999) { if (introEl.style.visibility !== 'hidden') { introEl.style.visibility = 'hidden'; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, icv.width, icv.height); } return; }
  introEl.style.visibility = '';
  c.setTransform(idpr, 0, 0, idpr, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.shadowBlur = 0; c.clearRect(0, 0, iW, iH);
  const glA = 1 - smooth(.2, .6, qi);
  if (glA >= 1 && bgC) { c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(bgC, 0, 0); c.setTransform(idpr, 0, 0, idpr, 0, 0); } else introBase(c, glA);
  // мягкие размытые частицы в два слоя, при переходе разлетаются от точки
  const bokA = smooth(0, .8, te) * (1 - smooth(.3, .62, qi));
  if (bokA > .01) {
    const DEP = [.5, 1], SPD = [11, 20], SW = [18, 34];
    for (const b of bok) {
      const L = b.L, bx = b.x + Math.sin(tB * .25 * b.sp + b.ph) * SW[L];
      const by = ((b.y - tB * SPD[L] * b.sp) % (iH + 80) + iH + 80) % (iH + 80) - 40;
      const ex = 1 + (z - 1) * DEP[L] * .6, px = Cx + (bx - Cx) * ex, py = Cy + (by - Cy) * ex, rr = b.r * (1 + (z - 1) * DEP[L] * .35);
      const al = b.a * bokA * (.75 + .25 * Math.sin(tB * b.tw + b.ph));
      if (al < .004) continue;
      c.globalAlpha = al; c.drawImage(SPR[b.c], px - rr, py - rr, rr * 2, rr * 2);
    }
    c.globalAlpha = 1;
  }
  if (grain) { c.globalAlpha = .05; c.fillStyle = grain; c.fillRect(0, 0, iW, iH); c.globalAlpha = 1; }
  // буквы: проявляются из-под линии, при переходе мягко растворяются
  const lettersA = 1 - smooth(0, .26, qi), OA = 1 - smooth(.03, .32, qi);
  if (lettersA > .005 || OA > .005) {
    c.save(); c.translate(Cx, Cy); c.scale(z, z); c.translate(-G.ocx, -G.ocy);
    const fillG = c.createLinearGradient(0, 0, 0, m.cap);
    fillG.addColorStop(0, '#FCF8FA'); fillG.addColorStop(.55, '#EAE0EB'); fillG.addColorStop(1, '#C9B9CC');
    const dis = smooth(0, .22, qi);
    if (dis > .01) { c.shadowColor = 'rgba(236,224,246,' + (.75 * dis).toFixed(3) + ')'; c.shadowBlur = 24 * dis * idpr; }
    c.translate(G.left, G.top); c.scale(G.s0, G.s0); c.fillStyle = fillG;
    for (const L of wmP) { const a = L.ch === 'O' ? OA : lettersA; if (a < .004) continue; c.globalAlpha = a; c.fill(L.p); }
    c.restore(); c.shadowBlur = 0;
  }
  // раскрытие: мягкий свет из точки, за ним сцена и клетка
  if (rOpen > .5) {
    c.globalCompositeOperation = 'destination-out';
    const g4 = c.createRadialGradient(Cx, Cy, 0, Cx, Cy, rOpen), u0 = 1 - FW;
    g4.addColorStop(0, '#000'); g4.addColorStop(u0, '#000');
    for (let k = 1; k <= 8; k++) { const s2 = k / 8, a = 1 - s2 * s2 * (3 - 2 * s2); g4.addColorStop(u0 + FW * s2, 'rgba(0,0,0,' + a.toFixed(3) + ')'); }
    c.fillStyle = g4; c.beginPath(); c.arc(Cx, Cy, rOpen, 0, TAU); c.fill();
    c.globalCompositeOperation = 'source-over';
    const bA = smooth(0, .1, qi) * (1 - smooth(.3, .62, qi));
    if (bA > .004) {
      const rb = Math.max(36, rOpen * 1.12), g5 = c.createRadialGradient(Cx, Cy, 0, Cx, Cy, rb);
      g5.addColorStop(0, 'rgba(252,246,255,' + (.36 * bA).toFixed(3) + ')'); g5.addColorStop(.3, 'rgba(240,226,255,' + (.24 * bA).toFixed(3) + ')');
      g5.addColorStop(.62, 'rgba(214,188,242,' + (.14 * bA).toFixed(3) + ')'); g5.addColorStop(1, 'rgba(214,188,242,0)');
      c.fillStyle = g5; c.beginPath(); c.arc(Cx, Cy, rb, 0, TAU); c.fill();
    }
  }
  // темный слой сначала светлеет, затем растворяется: свет заливает экран без серой середины
  const tA = smooth(.18, .46, qi) * .72;
  if (tA > .002) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(238,226,244,' + tA.toFixed(3) + ')'; c.fillRect(0, 0, iW, iH); c.globalCompositeOperation = 'source-over'; }
  const gA = smooth(.28, .7, qi);
  if (gA > .001) { c.globalCompositeOperation = 'destination-out'; c.fillStyle = 'rgba(0,0,0,' + gA.toFixed(3) + ')'; c.fillRect(0, 0, iW, iH); c.globalCompositeOperation = 'source-over'; }
  // точка в букве O: в покое едва заметна, появляется вместе с буквой и оживает только с началом прокрутки
  const wk = smooth(0, .07, qi), dotA = 1 - smooth(.22, .52, qi);
  if (dotA > .003) {
    const zk = 1 + Math.min(z - 1, 3), dr = clamp(G.crx * .07, 1.1, 1.8) * (1 + wk * .45) * (1 + (zk - 1) * .3), hr = Math.min(dr * 6, G.crx * .7) * (1 + (zk - 1) * .4);
    const ca = (.34 + .56 * wk) * dotA, ha = (.03 + .13 * wk) * dotA;
    let g = c.createRadialGradient(Cx, Cy, 0, Cx, Cy, hr);
    g.addColorStop(0, 'rgba(226,206,255,' + ha.toFixed(3) + ')'); g.addColorStop(1, 'rgba(226,206,255,0)');
    c.fillStyle = g; c.beginPath(); c.arc(Cx, Cy, hr, 0, TAU); c.fill();
    g = c.createRadialGradient(Cx, Cy, 0, Cx, Cy, dr * 2.2);
    g.addColorStop(0, 'rgba(255,255,255,' + ca.toFixed(3) + ')');
    g.addColorStop(.5, 'rgba(244,234,255,' + (ca * .5).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(244,234,255,0)');
    c.fillStyle = g; c.beginPath(); c.arc(Cx, Cy, dr * 2.2, 0, TAU); c.fill();
  }
}
function introKick() { if (mode === 'flow' && !introGo && introT0) { const now = performance.now(); introGo = Math.max(now, introT0 + 250); wake(); } }
['wheel', 'touchmove', 'touchstart', 'pointerdown', 'keydown'].forEach(ev => addEventListener(ev, introKick, { passive: true }));

/* ===== Карточки линейки: появление и легкое движение товара ===== */
(function () {
  const cards = $$('.card'), fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  cards.forEach((cd, i) => {
    cd.style.setProperty('--i', i);
    if (!fine) return;
    const ci = $('.ci', cd);
    cd.addEventListener('pointermove', e => { const r = ci.getBoundingClientRect(); ci.style.setProperty('--px', ((e.clientX - r.left) / r.width * 2 - 1).toFixed(3)); ci.style.setProperty('--py', ((e.clientY - r.top) / r.height * 2 - 1).toFixed(3)); });
    cd.addEventListener('pointerenter', () => ci.classList.add('hov'));
    cd.addEventListener('pointerleave', () => { ci.classList.remove('hov'); ci.style.setProperty('--px', '0'); ci.style.setProperty('--py', '0'); });
  });
  const io = new IntersectionObserver(es => es.forEach(en => { if (!en.isIntersecting) return; en.target.classList.add('inview'); io.unobserve(en.target); }), { threshold: .2 });
  cards.forEach(cd => io.observe(cd));
})();

(function () { const h = $('.hero h1'), ws = h.textContent.split(' '); h.innerHTML = ws.map((w, i) => '<span class="w"><span style="--i:' + i + '"' + (i === 0 ? ' class="acc"' : '') + '>' + w + '</span></span>').join(' '); })();

