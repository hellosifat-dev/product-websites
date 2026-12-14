// A fogged window you can wipe. Behind it: the workshop at seven in the evening, drawn with code.
import { $, $$, reduced, clamp } from './core.js';
const TAU = Math.PI * 2; let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// the room is drawn on a 1600 x 900 board
export function room(W = 1600, H = 900) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.scale(W / 1600, H / 900); seed = 5;
  const g = (x0, y0, x1, y1, ...s) => { const q = x.createLinearGradient(x0, y0, x1, y1); s.forEach((v, i) => q.addColorStop(i / (s.length - 1), v)); return q; };
  const rg = (a, b, r, ...s) => { const q = x.createRadialGradient(a, b, 0, a, b, r); s.forEach((v, i) => q.addColorStop(i / (s.length - 1), v)); return q; };
  const R = (a, b, w, h, f) => { x.fillStyle = f; x.fillRect(a, b, w, h); };
  R(0, 0, 1600, 900, g(0, 0, 0, 900, '#5A2A2C', '#A8502F', '#7A3526')); R(0, 0, 1600, 900, rg(800, 180, 900, 'rgba(255,196,110,.75)', 'rgba(255,160,80,.28)', 'rgba(60,10,30,0)'));
  for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(70,20,20,${0.05 + rnd() * 0.07})`; const y = 40 + i * 24; for (let j = -1; j < 18; j++) x.fillRect(j * 96 + (i % 2) * 48 + 2, y, 92, 21); }
  // arch to the courtyard, evening outside
  x.save(); x.beginPath(); x.moveTo(640, 640); x.lineTo(640, 300); x.arc(800, 300, 160, Math.PI, 0); x.lineTo(960, 640); x.closePath(); x.fillStyle = g(0, 140, 0, 640, '#2B2F6B', '#7B5AA6', '#F0946B'); x.fill(); x.clip();
  for (let i = 0; i < 40; i++) R(640 + rnd() * 320, 150 + rnd() * 180, 2, 2, 'rgba(255,240,220,.8)');
  x.fillStyle = '#231B45'; x.beginPath(); x.moveTo(640, 560); for (let i = 0; i <= 16; i++) x.lineTo(640 + i * 20, 540 - 26 * Math.abs(Math.sin(i * 1.3)) - (i % 5 === 0 ? 30 : 0)); x.lineTo(960, 650); x.lineTo(640, 650); x.fill();
  for (let i = 0; i < 12; i++) R(650 + rnd() * 300, 556 + rnd() * 60, 7, 9, '#FFCB6B');
  x.restore(); x.lineWidth = 16; x.strokeStyle = '#E9C79A'; x.beginPath(); x.moveTo(640, 640); x.lineTo(640, 300); x.arc(800, 300, 160, Math.PI, 0); x.lineTo(960, 640); x.stroke();
  x.lineWidth = 6; x.beginPath(); x.moveTo(800, 140); x.lineTo(800, 640); x.moveTo(640, 320); x.lineTo(960, 320); x.moveTo(640, 480); x.lineTo(960, 480); x.stroke();
  // bottles of every kind
  const cols = [['#C9BDF2', '#4A3590'], ['#FFD36B', '#B45A08'], ['#A7F0E2', '#0F7A74'], ['#FF9F9F', '#A31F45'], ['#B7E07A', '#4B7A14'], ['#9CC4FF', '#2446A0'], ['#FFB070', '#C24A10']];
  const SH = [
    () => { x.moveTo(-9, -74); x.lineTo(-9, -58); x.bezierCurveTo(-34, -44, -30, 0, -20, 0); x.lineTo(20, 0); x.bezierCurveTo(30, 0, 34, -44, 9, -58); x.lineTo(9, -74); },
    () => { x.moveTo(-7, -84); x.lineTo(-7, -60); x.lineTo(-18, -52); x.lineTo(-18, 0); x.lineTo(18, 0); x.lineTo(18, -52); x.lineTo(7, -60); x.lineTo(7, -84); },
    () => { x.moveTo(-6, -88); x.lineTo(-6, -62); x.lineTo(-30, 0); x.lineTo(30, 0); x.lineTo(6, -62); x.lineTo(6, -88); },
    () => { x.moveTo(-7, -80); x.lineTo(-7, -70); x.bezierCurveTo(-22, -64, -20, -46, -10, -42); x.bezierCurveTo(-32, -34, -32, 0, -16, 0); x.lineTo(16, 0); x.bezierCurveTo(32, 0, 32, -34, 10, -42); x.bezierCurveTo(20, -46, 22, -64, 7, -70); x.lineTo(7, -80); }
  ];
  const bottle = (bx, by, s, k, f) => {
    const [l, d] = cols[k % cols.length]; x.save(); x.translate(bx, by); x.scale(s, s); x.beginPath(); SH[f % 4](); x.closePath(); x.fillStyle = 'rgba(255,240,225,.28)'; x.fill();
    x.save(); x.clip(); const h = 20 + (k * 13 + f * 7) % 34; R(-40, -h, 80, h, g(-30, 0, 30, 0, d, l, d)); x.restore();
    x.lineWidth = 1.6; x.strokeStyle = 'rgba(255,245,230,.6)'; x.stroke(); R(-12, -44, 4, 30, 'rgba(255,255,255,.7)'); R(-8, -94, 16, 12, '#6B3A1E'); x.restore();
  };
  const shelf = (a, b, w, n, s) => { R(a, b, w, 13, g(0, b, 0, b + 13, '#8B4B2A', '#4B2114')); R(a, b + 13, w, 10, 'rgba(40,8,16,.35)'); for (let i = 0; i < n; i++) { const r = rnd(); bottle(a + 24 + i * (w - 48) / (n - 1), b, s * (0.82 + r * 0.32), (i * 3 + b) % 7, (i + (b >> 4)) % 4); } };
  [[188, 11], [318, 12], [448, 11], [578, 12]].forEach(([y, n]) => shelf(1030, y, 520, n, 1.12)); [[150, 7], [262, 7]].forEach(([y, n]) => shelf(330, y, 270, n, 0.86));
  // herbs drying and three lamps
  x.lineWidth = 3; x.strokeStyle = '#3A1518'; x.beginPath(); x.moveTo(20, 60); x.quadraticCurveTo(170, 88, 320, 58); x.stroke();
  for (let i = 0; i < 7; i++) {
    const hx = 44 + i * 42, hy = 74 + Math.sin(i) * 4;
    for (let j = 0; j < 15; j++) { x.strokeStyle = ['#7C8F3A', '#B59CD6', '#E0B84A', '#5F7F4A'][(i + j % 2) % 4]; x.lineWidth = 2.4; x.beginPath(); x.moveTo(hx, hy); x.quadraticCurveTo(hx + (j - 7) * 1.2, hy + 40, hx + (j - 7) * 3.1, hy + 64 + rnd() * 24); x.stroke(); }
    R(hx - 7, hy + 4, 14, 6, '#F0DFC0');
  }
  for (const [lx, ly] of [[470, 360], [980, 110], [1290, 70]]) {
    x.fillStyle = rg(lx, ly, 250, 'rgba(255,220,140,.62)', 'rgba(255,180,90,0)'); x.fillRect(lx - 250, ly - 250, 500, 500); x.lineWidth = 2.5; x.strokeStyle = '#2B1018'; x.beginPath(); x.moveTo(lx, 0); x.lineTo(lx, ly - 20); x.stroke();
    x.fillStyle = '#2B1018'; x.beginPath(); x.moveTo(lx - 34, ly); x.quadraticCurveTo(lx, ly - 48, lx + 34, ly); x.fill(); x.fillStyle = '#FFF3CF'; x.beginPath(); x.arc(lx, ly + 4, 13, 0, TAU); x.fill();
  }
  // bench
  R(0, 640, 1600, 34, g(0, 640, 0, 674, '#C9803F', '#8A4724')); R(0, 674, 1600, 226, g(0, 674, 0, 900, '#54231C', '#2C0F18'));
  for (let i = 0; i < 9; i++) { R(40 + i * 178, 706, 150, 74, '#6B3122'); R(40 + i * 178, 706, 150, 4, 'rgba(255,190,120,.35)'); x.fillStyle = '#E9B25A'; x.beginPath(); x.arc(115 + i * 178, 743, 8, 0, TAU); x.fill(); }
  for (let i = 0; i < 26; i++) R(rnd() * 1600, 642 + rnd() * 26, 60 + rnd() * 160, 1.5, 'rgba(60,20,10,.25)');
  // the still: copper pot, swan neck, worm tub
  x.fillStyle = g(150, 0, 420, 0, '#7A2E16', '#F2A067', '#FFD9B0', '#C9602F', '#6B2512');
  x.beginPath(); x.moveTo(180, 640); x.bezierCurveTo(110, 560, 150, 440, 230, 424); x.lineTo(330, 424); x.bezierCurveTo(410, 440, 450, 560, 380, 640); x.fill();
  x.beginPath(); x.moveTo(226, 426); x.bezierCurveTo(226, 360, 250, 350, 262, 320); x.lineTo(298, 320); x.bezierCurveTo(310, 350, 334, 360, 334, 426); x.fill(); R(216, 416, 128, 16, g(216, 0, 344, 0, '#8A3A1A', '#FFD3A0', '#8A3A1A'));
  x.strokeStyle = g(280, 270, 600, 520, '#F2A067', '#FFD9B0', '#B04E22'); x.lineWidth = 24; x.lineCap = 'round'; x.beginPath(); x.moveTo(280, 326); x.bezierCurveTo(280, 238, 400, 260, 440, 350); x.bezierCurveTo(466, 410, 486, 440, 520, 470); x.stroke();
  x.strokeStyle = 'rgba(255,240,215,.7)'; x.lineWidth = 4; x.beginPath(); x.moveTo(274, 318); x.bezierCurveTo(280, 244, 384, 262, 428, 344); x.stroke();
  R(478, 462, 112, 178, g(478, 0, 590, 0, '#8A3A1A', '#FFC793', '#A34A20')); for (let i = 0; i < 3; i++) R(474, 480 + i * 60, 120, 8, '#6B2512');
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; x.fillStyle = '#5E210F'; x.beginPath(); x.arc(280 + Math.cos(a) * 118, 580 + Math.sin(a) * 30, 3.4, 0, TAU); x.fill(); }
  bottle(626, 640, 1, 1, 0); x.fillStyle = rg(280, 650, 120, 'rgba(255,170,60,.9)', 'rgba(255,90,20,0)'); x.fillRect(160, 560, 240, 120);
  // things on the bench, and the cat
  [[690, 2, 2, 1.1], [745, 0, 1, 0.9], [1046, 4, 2, 1.25], [1112, 3, 0, 1.05], [1172, 5, 1, 1.15], [1500, 6, 3, 1.4], [1560, 0, 0, 1.1]].forEach(([bx, k, f, s]) => bottle(bx, 642, s, k, f));
  x.fillStyle = '#FBF1DC'; x.save(); x.translate(840, 640); x.transform(1, 0, -0.5, 1, 0, 0); x.fillRect(0, -10, 120, 10); x.fillRect(14, -16, 110, 7); x.restore();
  const cat = '#2A1420'; x.fillStyle = cat; x.beginPath(); x.ellipse(1340, 606, 88, 38, 0, 0, TAU); x.fill(); x.beginPath(); x.ellipse(1262, 600, 36, 31, 0, 0, TAU); x.fill();
  x.beginPath(); x.moveTo(1234, 584); x.lineTo(1236, 552); x.lineTo(1258, 572); x.moveTo(1268, 571); x.lineTo(1288, 551); x.lineTo(1292, 584); x.fill();
  x.lineWidth = 17; x.strokeStyle = cat; x.beginPath(); x.moveTo(1424, 612); x.bezierCurveTo(1476, 640, 1440, 664, 1380, 660); x.stroke();
  x.lineWidth = 2.5; x.strokeStyle = '#F0B676'; x.beginPath(); x.arc(1249, 601, 6, 0.2, Math.PI - 0.2); x.moveTo(1280, 602); x.arc(1274, 601, 6, 0.2, Math.PI - 0.2); x.stroke();
  x.fillStyle = 'rgba(255,190,120,.22)'; x.beginPath(); x.ellipse(1340, 580, 70, 10, 0, 0, TAU); x.fill();
  const v = x.createRadialGradient(800, 420, 400, 800, 450, 1050); v.addColorStop(0, 'rgba(30,5,25,0)'); v.addColorStop(1, 'rgba(30,5,25,.62)'); R(0, 0, 1600, 900, v);
  return c;
}

export class FogPane {
  constructor(el, { finds = [], onfind } = {}) {
    const fog = $('.pane-fog', el); Object.assign(this, { el, clear: $('.pane-clear', el), fog, finds, onfind, drips: [], found: new Set(), alive: false, p: null });
    this.build(); let t; addEventListener('resize', () => { if (innerWidth === this.ww) return; clearTimeout(t); t = setTimeout(() => this.build(), 200); });
    let down = false; const at = e => { const r = fog.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * this.w, (e.clientY - r.top) / r.height * this.h]; };
    fog.addEventListener('pointerdown', e => { down = true; this.p = null; this.wipe(...at(e)); });
    fog.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' && !down) return; this.wipe(...at(e)); });
    for (const n of ['pointerup', 'pointercancel', 'pointerleave']) fog.addEventListener(n, () => { down = false; this.p = null; });
  }
  build() {
    const w = this.w = this.el.clientWidth, h = this.h = this.el.clientHeight; this.ww = innerWidth; if (!w || !h) return; this.room ||= room();
    for (const c of [this.clear, this.fog]) { c.width = w; c.height = h; }
    const s = this.s = Math.max(w / 1600, h / 900); this.ox = (w - 1600 * s) * (w < h ? 0.12 : 0.5); this.oy = (h - 900 * s) * 0.6;
    const x = this.clear.getContext('2d'); x.imageSmoothingQuality = 'high'; if (w < 760) this.lights(x, w, h); else { this.panes = null; x.drawImage(this.room, this.ox, this.oy, 1600 * s, 900 * s); }
    // fog = the same room, very out of focus, with breath on it
    const a = document.createElement('canvas'); a.width = Math.ceil(w / 26); a.height = Math.ceil(h / 26); const ax = a.getContext('2d'), mid = document.createElement('canvas'); mid.width = Math.ceil(w / 7); mid.height = Math.ceil(h / 7); const mx = mid.getContext('2d'); ax.imageSmoothingQuality = mx.imageSmoothingQuality = 'high'; ax.drawImage(this.clear, 0, 0, a.width, a.height);
    for (let i = 0; i < 24; i++) { const q = i * 2.4, d = Math.sqrt(i / 24) * 6.5; mx.globalAlpha = 1 / (i + 1); mx.drawImage(a, Math.cos(q) * d, Math.sin(q) * d, mid.width, mid.height); }
    const f = this.haze = document.createElement('canvas'); f.width = w; f.height = h; const fx = f.getContext('2d'); fx.imageSmoothingQuality = 'high'; fx.drawImage(mid, 0, 0, w, h); fx.fillStyle = 'rgba(244,224,232,.46)'; fx.fillRect(0, 0, w, h);
    const n = Math.round(w * h / 700);
    for (let i = 0; i < n; i++) { const r = rnd() * rnd() * 2.1 + 0.3, px = rnd() * w, py = rnd() * h; fx.fillStyle = 'rgba(255,250,255,.30)'; fx.beginPath(); fx.arc(px, py, r, 0, TAU); fx.fill(); if (r > 1.3) { fx.fillStyle = 'rgba(80,30,50,.20)'; fx.beginPath(); fx.arc(px, py + r * 0.5, r * 0.7, 0, TAU); fx.fill(); } }
    this.breathe(); if (this.seen) this.intro();
  }
  // on a phone the shop door has three small panes, and each one looks at something else
  lights(x, w, h) {
    const m = 14, g = 12, top = Math.ceil($('.pane-in', this.el).offsetTop + $('.pane-in', this.el).offsetHeight) + 16, ph = (h - top - m - g * 2) / 3, pw = w - m * 2, u = pw / 640, at = [[310, 480], [1290, 330], [1290, 700]];
    x.fillStyle = '#33245E'; x.fillRect(0, 0, w, h);
    this.panes = at.map(([cx, cy], i) => { const y = top + i * (ph + g), sh = ph / u, sx = clamp(cx - 320, 0, 960), sy = clamp(cy - sh / 2, 0, 900 - sh); x.drawImage(this.room, sx, sy, 640, sh, m, y, pw, ph); return { x: m, y, w: pw, h: ph, sx, sy, u }; });
  }
  // where a thing in the room ends up on the glass
  spot(i) { const q = this.finds[i], p = this.panes?.[i]; return p ? [p.x + (q.x - p.sx) * p.u, p.y + (q.y - p.sy) * p.u] : [this.ox + q.x * this.s, this.oy + q.y * this.s]; }
  breathe() { const x = this.fog.getContext('2d'); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, this.w, this.h); if (this.panes) for (const p of this.panes) x.drawImage(this.haze, p.x, p.y, p.w, p.h, p.x, p.y, p.w, p.h); else x.drawImage(this.haze, 0, 0); this.drips = []; }
  dab(x, y, r) {
    const c = this.fog.getContext('2d'), g = c.createRadialGradient(x, y, r * 0.35, x, y, r); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.75, 'rgba(0,0,0,.85)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.globalCompositeOperation = 'destination-out'; c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  }
  wipe(x, y, r = Math.max(44, Math.min(this.w, this.h) * 0.085)) {
    const p = this.p || [x, y], d = Math.hypot(x - p[0], y - p[1]), n = Math.max(1, Math.ceil(d / (r * 0.3)));
    for (let i = 1; i <= n; i++) this.dab(p[0] + (x - p[0]) * i / n, p[1] + (y - p[1]) * i / n, r); this.p = [x, y];
    if (!reduced && this.drips.length < 16 && Math.random() < d / 240) this.drips.push({ x: x + (Math.random() - 0.5) * r * 1.6, y: y + r * 0.7, v: 10 + Math.random() * 30, r: 2.4 + Math.random() * 3.6, l: 120 + Math.random() * 320 });
    this.run();
    this.finds.forEach((q, i) => { if (this.found.has(i)) return; const [a, b] = this.spot(i); if (Math.hypot(x - a, y - b) < r * 1.5) this.find(i); });
  }
  find(i) { if (this.found.has(i)) return; this.found.add(i); this.onfind?.(i); }
  run() {
    if (this.alive || !this.drips.length) return; this.alive = true; let last = performance.now();
    const f = now => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      for (const d of this.drips) { d.v = clamp(d.v + (Math.random() - 0.42) * 160 * dt, 14, 190); const y0 = d.y; d.y += d.v * dt; d.x += (Math.random() - 0.5) * 0.5; d.l -= d.y - y0; this.dab(d.x, d.y, d.r * 1.5); }
      this.drips = this.drips.filter(d => d.l > 0 && d.y < this.h); if (this.drips.length) requestAnimationFrame(f); else this.alive = false;
    }; requestAnimationFrame(f);
  }
  // somebody has already wiped a bit of it
  intro() { this.seen = true; const { w, h } = this, p = this.panes?.[0]; return this.sweep(p ? [[w * 0.62, p.y + p.h * 0.3], [w * 0.9, p.y + p.h * 0.34], [w * 0.7, p.y + p.h * 0.6]] : [[w * 0.52, h * 0.3], [w * 0.74, h * 0.34], [w * 0.54, h * 0.46], [w * 0.8, h * 0.52]], 1000); }
  sweep(pts, ms, r) {
    if (reduced) { this.p = null; pts.forEach(p => this.wipe(...p, r)); this.p = null; return Promise.resolve(); }
    return new Promise(res => {
      const t0 = performance.now(); this.p = null;
      const f = now => {
        const t = clamp((now - t0) / ms) * (pts.length - 1), i = Math.min(pts.length - 2, t | 0), k = t - i, e = k * k * (3 - 2 * k); this.wipe(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * e, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * e, r);
        if (now - t0 < ms) requestAnimationFrame(f); else { this.p = null; res(); }
      }; requestAnimationFrame(f);
    });
  }
  all() {
    const { w, h } = this, pts = [], n = 6; for (let i = 0; i < n; i++) pts.push([i % 2 ? w * 1.02 : -w * 0.02, h * (i + 0.4) / n], [i % 2 ? -w * 0.02 : w * 1.02, h * (i + 0.6) / n]);
    return this.sweep(pts, 1900, Math.max(w, h) * 0.14).then(() => this.finds.forEach((q, i) => this.find(i)));
  }
}

const FINDS = [{ x: 280, y: 520, dy: 140 }, { x: 1290, y: 380, dy: 16 }, { x: 1320, y: 600, dy: 66 }];
export function initFog(el) {
  const caps = $$('.find', el), say = $('.pane-say', el), btn = $('.pane-all', el);
  const pane = new FogPane(el, { finds: FINDS, onfind: i => { caps[i].classList.add('on'); say.textContent = `${caps.filter(c => c.classList.contains('on')).length} of 3 found`; } });
  const place = () => FINDS.forEach((f, i) => { const s = caps[i].style; if (pane.panes) { const p = pane.panes[i]; s.left = p.x + 8 + 'px'; s.top = p.y + p.h - 70 + 'px'; return; } s.left = clamp((pane.ox + (f.x - 120) * pane.s) / pane.w * 100, 3, 78) + '%'; s.top = clamp((pane.oy + (f.y + f.dy) * pane.s) / pane.h * 100, 10, 80) + '%'; });
  place(); addEventListener('resize', () => setTimeout(place, 260));
  btn.addEventListener('click', () => { const on = btn.dataset.on; if (on) pane.breathe(); else pane.all(); btn.dataset.on = on ? '' : '1'; btn.textContent = on ? 'Wipe it all' : 'Breathe on it'; });
  new IntersectionObserver((es, io) => { if (es.some(e => e.isIntersecting)) { io.disconnect(); pane.intro(); } }, { threshold: 0.45 }).observe(el);
  return pane;
}
