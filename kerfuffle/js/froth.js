// What comes out of the can. A flat drawing of foam that climbs the window, then drains off the next flavour.
import { $, clamp, reduced, wait } from './core.js';
const TAU = Math.PI * 2, ease = t => t * t * (3 - 2 * t);
export class Froth {
  constructor(cv) { this.cv = cv; this.x = cv.getContext('2d'); this.busy = false; }
  size() { const w = innerWidth, h = this.cv.clientHeight || innerHeight; if (this.w !== w || this.h !== h) { this.w = w; this.h = h; this.cv.width = w; this.cv.height = h; } this.seed = Array.from({ length: 40 }, (_, i) => [Math.random(), Math.random(), Math.random()]); }
  // a little sneeze: blobs only
  spit(at, f, n = 16, power = 1) { this.size(); this.blobs ||= []; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.3, v = (420 + Math.random() * 620) * power; this.blobs.push({ x: at[0] + (Math.random() - 0.5) * 20, y: at[1], vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 6 + Math.random() * 15 * power, l: 1 }); } this.f = f; this.go(); }
  async burst(origin, f, full) {
    if (this.busy) return; this.busy = true; if (reduced) { full(); this.busy = false; return; }
    this.size(); this.blobs = []; this.f = f; this.level = 0; this.t = 0; this.origin = origin; this.jet = 1; this.go(); const t0 = performance.now(); await new Promise(res => { const up = () => { const t = (performance.now() - t0) / 1250; this.level = ease(clamp(t * 1.12 - 0.12)) * 1.16; this.jet = t < 0.85 ? 1 : 0; t < 1 ? requestAnimationFrame(up) : res(); }; up(); });
    this.jet = 0; this.blobs = []; full(); await wait(160); const t1 = performance.now(); await new Promise(res => { const dn = () => { const t = (performance.now() - t1) / 950; this.level = 1.16 - ease(clamp(t)) * 1.36; t < 1 ? requestAnimationFrame(dn) : res(); }; dn(); }); this.level = 0; this.busy = false;
  }
  go() {
    if (this.alive) return; this.alive = true; this.cv.style.display = 'block'; let last = performance.now();
    const f = now => { const dt = Math.min(0.04, (now - last) / 1000); last = now; this.t = (this.t || 0) + dt; this.draw(dt); if (this.busy || this.blobs.length) requestAnimationFrame(f); else { this.alive = false; this.x.clearRect(0, 0, this.w, this.h); this.cv.style.display = 'none'; } }; requestAnimationFrame(f);
  }
  draw(dt) {
    const { x, w, h, f } = this; x.clearRect(0, 0, w, h); if (this.jet && this.busy) { const [ox, oy] = this.origin(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 0.9, v = h * (0.9 + Math.random() * 0.9); this.blobs.push({ x: ox + (Math.random() - 0.5) * 26, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: h * (0.014 + Math.random() * 0.034), l: 1 }); } }
    for (const b of this.blobs) { b.vy += h * 2.1 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r *= 1 + dt * 0.35; } this.blobs = this.blobs.filter(b => b.y < h + b.r);
    const ball = (c, dx, dy, k) => { x.fillStyle = c; x.beginPath(); for (const b of this.blobs) { x.moveTo(b.x + dx * b.r + b.r * k, b.y + dy * b.r); x.arc(b.x + dx * b.r, b.y + dy * b.r, Math.max(0, b.r * k), 0, TAU); } x.fill(); }; ball(f.d, 0, 0, 1.14); ball(f.f, 0, 0, 1); ball('#fff', -0.28, -0.3, 0.32);
    if (!(this.level > -0.2) || !this.busy) return; const R = Math.max(34, w / 22), n = Math.ceil(w / (R * 1.15)) + 2, top = i => h - this.level * (h + R * 2) + R * 0.6 + Math.sin(this.t * 3 + i * 1.7) * R * 0.32 + Math.sin(i * 12.9) * R * 0.5, rr = i => R * (0.82 + 0.4 * Math.abs(Math.sin(i * 7.3)));
    for (const [c, g, d] of [[f.d, 5, 0], [f.f, 0, 0], ['#fff', -R * 0.62, -R * 0.3]]) { x.fillStyle = c; x.beginPath(); for (let i = 0; i < n; i++) { const cx = i * R * 1.15, cy = top(i), r = Math.max(2, rr(i) + g); x.moveTo(cx + r, cy); x.arc(cx + d, cy + d, r, 0, TAU); } x.fill(); if (d) continue; x.beginPath(); x.moveTo(0, h); for (let i = 0; i < n; i++) x.lineTo(i * R * 1.15, top(i) - (g ? 2 : 0)); x.lineTo(w, h); x.fill(); }
    x.strokeStyle = f.g; x.lineWidth = 4; const base = h - this.level * (h + R * 2); for (const [a, b, c] of this.seed) { const y = base + R * 2.6 + b * h * 0.95, r = R * (0.16 + c * 0.5); if (y > h + r) continue; x.beginPath(); x.arc(a * w + Math.sin(this.t * 2 + b * 9) * 8, y - this.t * 20 * c, r, 0.2, TAU * 0.62); x.stroke(); }
  }
}
export const froth = () => new Froth($('#froth'));
