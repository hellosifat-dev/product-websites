// A fogged window you can wipe. Behind it: the workshop at seven in the evening.
import { $, $$, reduced, clamp } from './core.js';
const TAU = Math.PI * 2; let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// the room was modelled and lit in code (copper, brick, glass, one cat) and kept as a picture; everything here measures it as a 1600 x 900 board
const view = () => new Promise(done => { const i = new Image(); i.onload = () => done(i); i.onerror = () => done(null); i.src = 'img/workshop.jpg'; });

export class FogPane {
  constructor(el, { finds = [], onfind } = {}) {
    const fog = $('.pane-fog', el); Object.assign(this, { el, clear: $('.pane-clear', el), fog, finds, onfind, drips: [], found: new Set(), alive: false, p: null });
    this.build(); view().then(i => { this.room = i; this.build(); this.onbuild?.(); }); let t; addEventListener('resize', () => { if (innerWidth === this.ww) return; clearTimeout(t); t = setTimeout(() => this.build(), 200); });
    let down = false; const at = e => { const r = fog.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * this.w, (e.clientY - r.top) / r.height * this.h]; };
    fog.addEventListener('pointerdown', e => { down = true; this.p = null; this.wipe(...at(e)); });
    fog.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' && !down) return; this.wipe(...at(e)); });
    for (const n of ['pointerup', 'pointercancel', 'pointerleave']) fog.addEventListener(n, () => { down = false; this.p = null; });
  }
  build() {
    const w = this.w = this.el.clientWidth, h = this.h = this.el.clientHeight; this.ww = innerWidth; if (!w || !h) return;
    const s = this.s = Math.max(w / 1600, h / 900); this.ox = (w - 1600 * s) * (w < h ? 0.12 : 0.5); this.oy = (h - 900 * s) * 0.6; if (!this.room) return; this.k = this.room.naturalWidth / 1600;
    for (const c of [this.clear, this.fog]) { c.width = w; c.height = h; }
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
    this.panes = at.map(([cx, cy], i) => { const y = top + i * (ph + g), sh = ph / u, sx = clamp(cx - 320, 0, 960), sy = clamp(cy - sh / 2, 0, 900 - sh); const k = this.k; x.drawImage(this.room, sx * k, sy * k, 640 * k, sh * k, m, y, pw, ph); return { x: m, y, w: pw, h: ph, sx, sy, u }; });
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
  intro() { this.seen = true; if (!this.room) return Promise.resolve(); const { w, h } = this, p = this.panes?.[0]; return this.sweep(p ? [[w * 0.62, p.y + p.h * 0.3], [w * 0.9, p.y + p.h * 0.34], [w * 0.7, p.y + p.h * 0.6]] : [[w * 0.52, h * 0.3], [w * 0.74, h * 0.34], [w * 0.54, h * 0.46], [w * 0.8, h * 0.52]], 1000); }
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
    if (!this.room) return Promise.resolve();
    const { w, h } = this, pts = [], n = 6; for (let i = 0; i < n; i++) pts.push([i % 2 ? w * 1.02 : -w * 0.02, h * (i + 0.4) / n], [i % 2 ? -w * 0.02 : w * 1.02, h * (i + 0.6) / n]);
    return this.sweep(pts, 1900, Math.max(w, h) * 0.14).then(() => this.finds.forEach((q, i) => this.find(i)));
  }
}

const FINDS = [{ x: 280, y: 520, dy: 140 }, { x: 1290, y: 380, dy: 16 }, { x: 1320, y: 600, dy: 66 }];
export function initFog(el) {
  const caps = $$('.find', el), say = $('.pane-say', el), btn = $('.pane-all', el);
  const pane = new FogPane(el, { finds: FINDS, onfind: i => { caps[i].classList.add('on'); say.textContent = `${caps.filter(c => c.classList.contains('on')).length} of 3 found`; } });
  const place = () => FINDS.forEach((f, i) => { const s = caps[i].style; if (pane.panes) { const p = pane.panes[i]; s.left = p.x + 8 + 'px'; s.top = p.y + p.h - 70 + 'px'; return; } s.left = clamp((pane.ox + (f.x - 120) * pane.s) / pane.w * 100, 3, 78) + '%'; s.top = clamp((pane.oy + (f.y + f.dy) * pane.s) / pane.h * 100, 10, 80) + '%'; });
  place(); pane.onbuild = place; addEventListener('resize', () => setTimeout(place, 260));
  btn.addEventListener('click', () => { const on = btn.dataset.on; if (on) pane.breathe(); else pane.all(); btn.dataset.on = on ? '' : '1'; btn.textContent = on ? 'Wipe it all' : 'Breathe on it'; });
  new IntersectionObserver((es, io) => { if (es.some(e => e.isIntersecting)) { io.disconnect(); pane.intro(); } }, { threshold: 0.45 }).observe(el);
  return pane;
}
