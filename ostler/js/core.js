// Shared by every page: the shutter menu, the bell, forms, and the road along the top of the footer.
import { PAINTS, STARTS, saved } from './data.js';

export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, phone = matchMedia('(max-width: 900px)').matches, REEL = new URLSearchParams(location.search).has('reel');
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = (t) => { const k = clamp(t); return k * k * (3 - 2 * k); };

/* ---- menu: a shutter that comes down one slat at a time ---- */
const menu = $('.menu'), btn = $('.menu-btn'), main = $('main'), foot = $('.foot');
function open(v) { menu.classList.toggle('open', v); btn.setAttribute('aria-expanded', v); btn.querySelector('span').textContent = v ? 'Close' : 'Menu'; document.documentElement.classList.toggle('locked', v); main.inert = foot.inert = v; menu.inert = !v; if (v) menu.querySelector('a').focus({ preventScroll: true }); }
menu.inert = true; btn.addEventListener('click', () => open(!menu.classList.contains('open'))); addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('open')) { open(false); btn.focus(); } });
addEventListener('pageshow', () => open(false)); matchMedia('(min-width: 901px)').addEventListener('change', () => open(false));

/* ---- the bell: two struck partials and a spring ---- */
let ac; export function ring() {
  for (const b of $$('.bell')) { b.classList.remove('rung'); void b.offsetWidth; b.classList.add('rung'); }
  try { ac ??= new AudioContext(); ac.resume(); const t = ac.currentTime, out = ac.createGain(); out.gain.value = 0.16; out.connect(ac.destination); for (const d of [0, 0.13]) for (const [f, g, l] of [[2093, 1, 1.5], [4186 * 1.02, 0.45, 0.8], [5588, 0.25, 0.4]]) { const o = ac.createOscillator(), e = ac.createGain(); o.frequency.value = f; e.gain.setValueAtTime(0, t + d); e.gain.linearRampToValueAtTime(g * 0.5, t + d + 0.004); e.gain.exponentialRampToValueAtTime(0.0001, t + d + l); o.connect(e).connect(out); o.start(t + d); o.stop(t + d + l); } } catch { /* silent is fine */ }
}
export function note(freq, len = 2.2, gain = 0.14) { try { ac ??= new AudioContext(); ac.resume(); const t = ac.currentTime; for (const [m, g, l] of [[1, 1, 1], [2.756, 0.5, 0.6], [5.404, 0.22, 0.3]]) { const o = ac.createOscillator(), e = ac.createGain(); o.frequency.value = freq * m; e.gain.setValueAtTime(g * gain, t); e.gain.exponentialRampToValueAtTime(0.0001, t + len * l); o.connect(e).connect(ac.destination); o.start(t); o.stop(t + len * l); } } catch { /* silent */ } }
document.addEventListener('click', (e) => { if (e.target.closest('.bell')) { ring(); askMotion(); } });

/* ---- phones: shake to ring. iPhones ask first, so we only ask after a tap on a bell ---- */
const shakers = []; export const onShake = (f) => shakers.push(f); let listening = false, calm = 0;
function listen() { if (listening) return; listening = true; addEventListener('devicemotion', (e) => { const a = e.acceleration; if (!a || a.x == null) return; const g = Math.hypot(a.x, a.y, a.z), n = performance.now(); if (g > 13 && n > calm) { calm = n + 900; if (shakers.length) shakers.forEach((f) => f()); else ring(); } }); }
function askMotion() { const D = window.DeviceMotionEvent; if (!D) return; if (D.requestPermission) D.requestPermission().then((r) => r === 'granted' && listen()).catch(() => {}); else listen(); }
if (phone && window.DeviceMotionEvent && !DeviceMotionEvent.requestPermission) listen();

/* ---- forms: checked here, confirmed in place, never sent anywhere ---- */
export function form(el, done) {
  const err = (i) => { const m = $('#' + i.id + '-e'), v = i.value.trim(); let t = ''; if (i.required && !v) t = i.dataset.need || 'Please fill this in.'; else if (i.type === 'email' && v && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) t = 'That email looks unfinished. It needs an @ and a dot.'; else if (i.type === 'tel' && v && v.replace(/\D/g, '').length < 8) t = 'That number looks too short.'; if (m) m.textContent = t; i.setAttribute('aria-invalid', !!t); return t; };
  const fields = $$('input:not([type=radio]):not([type=checkbox]), select, textarea', el); for (const i of fields) i.addEventListener('blur', () => i.value && err(i)); for (const i of fields) i.addEventListener('input', () => i.getAttribute('aria-invalid') === 'true' && err(i));
  el.noValidate = true; el.addEventListener('submit', (e) => { e.preventDefault(); const bad = fields.filter((i) => err(i)); if (bad.length) { bad[0].focus(); return; } const o = $('.ok', el), msg = done(Object.fromEntries(new FormData(el))); o.textContent = msg; o.hidden = false; el.classList.add('sent'); o.focus({ preventScroll: true }); ring(); });
}

/* ---- the road: your bicycle rides along the top of the footer as you scroll, or when you push it ---- */
export function drawBike(x, s, c, pedal, roll) { // side view, origin under the bottom bracket, unit = metre
  const P = PAINTS[c.paint].hex, L = PAINTS[c.lug].hex, step = c.frame === 'step', w = { slim: 0.028, all: 0.038, balloon: 0.05 }[c.tyre]; x.save(); x.scale(s, -s); x.lineCap = x.lineJoin = 'round'; const line = (col, wd, ...p) => { x.strokeStyle = col; x.lineWidth = wd; x.beginPath(); p.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a, b)); x.stroke(); }, ra = [-0.425, 0.342], fa = [0.588, 0.342], bb = [0, 0.272];
  for (const [cx, cy] of [ra, fa]) { x.strokeStyle = 'rgba(255,240,220,.55)'; x.lineWidth = 0.004; x.beginPath(); for (let i = 0; i < 14; i++) { const a = -roll + i / 14 * 6.2832; x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * 0.31, cy + Math.sin(a) * 0.31); } x.stroke(); x.strokeStyle = c.wall === 'tan' ? '#cf9455' : '#1d1520'; x.lineWidth = w; x.beginPath(); x.arc(cx, cy, 0.342 - w / 2, 0, 7); x.stroke(); x.strokeStyle = '#1d1520'; x.lineWidth = w * 0.45; x.beginPath(); x.arc(cx, cy, 0.342 - w * 0.2, 0, 7); x.stroke(); if (c.guards) { x.strokeStyle = P; x.lineWidth = 0.018; x.beginPath(); x.arc(cx, cy, 0.366, cx > 0 ? 0.9 : 0.25, 3.35); x.stroke(); } }
  const a0 = -pedal + Math.PI, a1 = -pedal; line('#8d8790', 0.018, bb, [Math.cos(a0) * 0.165, bb[1] + Math.sin(a0) * 0.165]); line(P, 0.022, bb, ra, [-0.15, 0.775]); line(P, 0.030, [-0.158, 0.788], bb, [0.395, 0.735]); line(P, 0.028, step ? [-0.063, 0.478] : [-0.150, 0.762], step ? [0.372, 0.812] : [0.365, 0.83]); line(L, 0.036, [0.402, 0.712], [0.356, 0.862]); x.strokeStyle = P; x.lineWidth = 0.022; x.beginPath(); x.moveTo(0.408, 0.70); x.quadraticCurveTo(0.505, 0.42, fa[0], fa[1]); x.stroke(); for (const p of [[-0.152, 0.766], bb]) { x.fillStyle = L; x.beginPath(); x.arc(p[0], p[1], 0.024, 0, 7); x.fill(); }
  line('#cfcad0', 0.026, [-0.160, 0.79], [-0.205, 0.945]); const H = { tan: '#a9622f', black: '#241f26', oxblood: '#5e1a22', cream: '#e6d5b4' }[c.saddle]; line(H, 0.032, [-0.325, 0.985], [-0.22, 0.972], [-0.07, 0.982]); line('#cfcad0', 0.022, [0.352, 0.87], [0.34, 0.915], c.bars === 'swept' ? [0.39, 0.95] : [0.425, 0.93]); x.strokeStyle = H; x.lineWidth = 0.03; x.beginPath(); if (c.bars === 'drop') { x.moveTo(0.43, 0.93); x.lineTo(0.48, 0.925); x.quadraticCurveTo(0.56, 0.86, 0.50, 0.81); x.lineTo(0.42, 0.80); } else { x.moveTo(0.40, 0.945); x.lineTo(c.bars === 'flat' ? 0.375 : 0.23, 0.945); } x.stroke();
  if (c.bags === 'panniers') { x.fillStyle = '#93844f'; x.beginPath(); x.roundRect(-0.60, 0.385, 0.30, 0.32, 0.03); x.fill(); x.fillStyle = H; x.beginPath(); x.roundRect(-0.605, 0.60, 0.31, 0.12, 0.03); x.fill(); } if (c.bags === 'crate') for (let i = 0; i < 3; i++) line('#cf9f62', 0.044, [0.42, 0.765 + i * 0.062], [0.74, 0.765 + i * 0.062]); if (c.bags === 'bar') { x.fillStyle = '#93844f'; x.beginPath(); x.roundRect(0.47, 0.83, 0.135, 0.165, 0.03); x.fill(); }
  x.strokeStyle = '#b9b2a8'; x.lineWidth = 0.010; x.beginPath(); x.arc(bb[0], bb[1], 0.088, 0, 7); x.stroke(); line('#b9b2a8', 0.007, [0, 0.36], [-0.425, 0.385]); line('#b9b2a8', 0.007, [0, 0.185], [-0.425, 0.30]); line('#d9d5da', 0.020, bb, [Math.cos(a1) * 0.165, bb[1] + Math.sin(a1) * 0.165]); line('#d9d5da', 0.016, [Math.cos(a1) * 0.165 - 0.04, bb[1] + Math.sin(a1) * 0.165], [Math.cos(a1) * 0.165 + 0.04, bb[1] + Math.sin(a1) * 0.165]); x.restore();
}
const road = $('.road canvas');
if (road) {
  const x = road.getContext('2d'), cfg = saved.get() || STARTS[0].cfg, R = { pos: -0.2, v: 0, drag: null, raf: 0, seen: false, sy: scrollY, last: 0, push: 0 }; let w = 0, h = 0, dpr = 1;
  const size = () => { dpr = Math.min(devicePixelRatio || 1, 2); w = road.clientWidth; h = road.clientHeight; road.width = w * dpr; road.height = h * dpr; draw(); };
  const P = {}, off = document.createElement('canvas'), y2 = off.getContext('2d'); let asked = false;
  async function load() { // the same dale as on the front page, cut to the size it is shown at
    if (asked) return; asked = true; const need = { sky: 1.15 * w / 2048, far: h * 0.30 / 490, mid: h * 0.46 / 640, wall: h * 0.36 / 396 };
    for (const n in need) try { const b = await (await fetch(new URL(`../tex/${n}.webp`, import.meta.url))).blob(), full = { sky: 2048, far: 4096, mid: 4096, wall: 4096 }[n], k = Math.min(1, need[n] * dpr); P[n] = await createImageBitmap(b, { resizeWidth: Math.round(full * k), resizeQuality: 'high' }); draw(); } catch { /* the plain sky stays */ }
  }
  const strip = (n, base, tall, shift) => { const i = P[n]; if (!i) return; const tw = tall * i.width / i.height; let at = -(((shift % tw) + tw) % tw); for (; at < w; at += tw) x.drawImage(i, at, base - tall, tw + 0.6, tall); };
  function draw() {
    const g0 = h * 0.86, m = h * 0.50, d = R.pos * m; x.setTransform(dpr, 0, 0, dpr, 0, 0); x.globalAlpha = 1; let g = x.createLinearGradient(0, 0, 0, h * 0.6); g.addColorStop(0, '#b4b8d6'); g.addColorStop(1, '#ecd9c2'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    if (P.sky) { const sw = Math.max(w * 1.15, h * 1.5), sh = sw / 2; x.drawImage(P.sky, (w - sw) * 0.6, h * 0.20 - sh * 0.59, sw, sh); }
    strip('far', h * 0.66, h * 0.30, d * 0.04 + w * 0.2); strip('mid', h * 0.78, h * 0.46, d * 0.16 + w * 0.5);
    g = x.createLinearGradient(0, g0 - h * 0.03, 0, h); g.addColorStop(0, '#6d5d66'); g.addColorStop(0.35, '#574855'); g.addColorStop(1, '#2a1430'); x.fillStyle = g; x.fillRect(0, g0 - h * 0.03, w, h); strip('wall', g0, h * 0.36, d * 0.86);
    const at = w * 0.5 + (cxOf() - 0.5) * w * 0.7, gy = h * 0.925, W = Math.ceil(m * 1.8), H = Math.ceil(m * 1.25); x.save(); x.translate(at + m * 0.04, gy); x.scale(1, 0.07); g = x.createRadialGradient(0, 0, 0, 0, 0, m * 0.95); g.addColorStop(0, 'rgba(22,9,24,.62)'); g.addColorStop(0.7, 'rgba(22,9,24,.34)'); g.addColorStop(1, 'rgba(22,9,24,0)'); x.fillStyle = g; x.fillRect(-m, -m, m * 2, m * 2); x.restore();
    if (off.width !== W * dpr) { off.width = W * dpr; off.height = H * dpr; } y2.setTransform(dpr, 0, 0, dpr, 0, 0); y2.globalCompositeOperation = 'source-over'; y2.clearRect(0, 0, W, H); y2.save(); y2.translate(W / 2, H - 2); drawBike(y2, m, cfg, R.pos * 2.2, R.pos * 3); y2.restore();
    y2.globalCompositeOperation = 'source-atop'; g = y2.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(74,38,40,.14)'); g.addColorStop(1, 'rgba(34,14,32,.5)'); y2.fillStyle = g; y2.fillRect(0, 0, W, H); x.drawImage(off, at - W / 2, gy - H + 2, W, H); // the sun is behind it, so the near side is in shade
  }
  const cxOf = () => { const r = road.getBoundingClientRect(); return clamp(1 - (r.top - innerHeight * 0.1) / (innerHeight * 0.9)); };
  const tick = (t) => { const dt = Math.min(0.05, (t - R.last) / 1000); R.last = t; const ds = scrollY - R.sy; R.sy = scrollY; R.v += ds * 0.004; if (!R.drag) { R.v += (0 - R.v) * (1 - Math.exp(-dt * 1.1)); R.pos += R.v * dt; } draw(); R.raf = R.seen && !document.hidden ? requestAnimationFrame(tick) : 0; };
  const wake = () => { if (!R.raf && R.seen && !document.hidden && !reduced) { R.last = performance.now(); R.raf = requestAnimationFrame(tick); } };
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); load(); } }, { rootMargin: '900px' }).observe(road); new IntersectionObserver((e) => { R.seen = e[0].isIntersecting; wake(); }).observe(road); document.addEventListener('visibilitychange', wake); new ResizeObserver(size).observe(road); if (reduced) addEventListener('scroll', draw, { passive: true });
  road.addEventListener('pointerdown', (e) => { R.drag = { x: e.clientX, t: e.timeStamp }; road.setPointerCapture(e.pointerId); }); road.addEventListener('pointermove', (e) => { if (!R.drag) return; const d = (e.clientX - R.drag.x) / 160; R.pos += d; R.v = lerp(R.v, d / Math.max(0.008, (e.timeStamp - R.drag.t) / 1000), 0.4); R.drag = { x: e.clientX, t: e.timeStamp }; if (reduced) draw(); }); for (const n of ['pointerup', 'pointercancel']) road.addEventListener(n, () => { R.drag = null; R.v = clamp(R.v, -8, 8); });
}
/* ask for every weight at once: a face that arrives later, mid-scroll, would lay the whole page out again */
if (document.fonts) for (const f of ['400 1em "Alegreya Sans"', '500 1em "Alegreya Sans"', '700 1em "Alegreya Sans"', '800 1em "Alegreya Sans"', '600 1em "Grenze Gotisch"']) document.fonts.load(f).catch(() => {});
