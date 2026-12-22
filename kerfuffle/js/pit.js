// They got out. Nine loose ingredients with their own ideas about gravity, and one open can.
import { $, reduced, phone, clamp, tink, psst } from './core.js';
import { CAST } from './data.js';
import { drawOne } from './cast.js';

export class Pit {
  constructor(el, { who = Object.keys(CAST), can, onin, onall, mouth, text }) {
    Object.assign(this, { el, who, can, onin, onall, mouth, text }); this.cv = $('canvas', el); this.x = this.cv.getContext('2d'); this.t = 0; this.wet = []; this.p = [-999, -999]; this.size(); this.reset(); let w = innerWidth;
    addEventListener('resize', () => { if (innerWidth === w) return; w = innerWidth; this.size(); for (const b of this.b) { b.x = clamp(b.x, b.r, this.w - b.r); b.y = clamp(b.y, b.r, this.h - b.r); } });
    const at = e => { const r = this.cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const near = p => this.b.filter(b => !b.in && !(b.out > 0)).map(b => [Math.hypot(b.x - p[0], b.y - (b.type === 'rhubarb' ? b.r * 0.4 : 0) - p[1]) - b.r, b]).sort((a, b) => a[0] - b[0])[0];
    // fingers: only take the touch when it starts on somebody, so the page still scrolls
    this.cv.addEventListener('touchstart', e => { const t = e.touches[0], n = near(at(t)); if (n && n[0] < 18) e.preventDefault(); }, { passive: false });
    this.cv.addEventListener('pointerdown', e => { if (e.button) return; const p = at(e), n = near(p); if (!n || n[0] > 18) return; this.hold = n[1]; this.id = e.pointerId; this.p = p; n[1].said = 1.6; tink(500 + Math.random() * 500, 0.05); try { this.cv.setPointerCapture(e.pointerId); } catch (er) { /* synthetic */ } });
    this.cv.addEventListener('pointermove', e => { const p = at(e); if (this.hold && e.pointerId !== this.id) return; this.p = p; if (!this.hold) { const n = near(p); this.cv.style.cursor = n && n[0] < 12 ? 'grab' : ''; } else this.cv.style.cursor = 'grabbing'; });
    const up = e => { if (e.pointerId !== this.id) return; const b = this.hold; this.hold = null; if (b) b.mine = 2.5; this.id = null; if (b?.type === 'ginger') b.cling = 0.5; if (e.pointerType !== 'mouse') this.p = [-999, -999]; }; this.cv.addEventListener('pointerup', up); this.cv.addEventListener('pointercancel', up); this.cv.addEventListener('pointerleave', () => { if (!this.hold) this.p = [-999, -999]; });
    new IntersectionObserver(es => { this.on = es[0].isIntersecting; if (this.on) this.run(); }, { rootMargin: '60px' }).observe(el);
  }
  size() { const r = this.cv.getBoundingClientRect(); this.w = r.width; this.h = r.height; this.q = Math.min(devicePixelRatio || 1, 1.5); this.cv.width = this.w * this.q; this.cv.height = this.h * this.q; this.floor = this.h - (phone() ? 26 : 40); this.words = null; }
  reset() { const k = phone() ? 0.9 : clamp(this.w / 1060, 1.1, 1.8), m = this.gap(); this.b = this.who.map((type, i) => { const r = CAST[type].r * k; return { type, r, x: m[0], y: m[1] + 30, out: 0.25 + i * 0.13, vx: (i % 2 ? 1 : -1) * (phone() ? 60 + i * 26 : 160 + i * 75), vy: phone() ? -330 - (i % 3) * 60 : (type === 'bubble' ? -300 : -900) - (i % 3) * 170, a: 0, va: 0, in: 0, said: 0, no: 0, blink: i, shock: 0 }; }); this.all = false; }
  get left() { return this.b.filter(b => !b.in).length; }
  toss() { const b = this.b.find(q => !q.in && !(q.toss > 0)); if (!b) return; b.toss = 1.2; b.out = b.free = 0; b.mine = 3; const m = this.gap(); b.no = 9; b.said = 1.2; b.x = m[0]; b.y = Math.max(m[1] - b.r * 3.4, b.r); b.vx = 0; b.vy = 60; b.va = 2; this.run(); }
  gap() { const r = this.can.getBoundingClientRect(), c = this.cv.getBoundingClientRect(); return [r.left + r.width / 2 - c.left, r.top - c.top + r.height * 0.07, r.height * 0.27, r.height]; }
  run() { if (this.alive) return; this.alive = true; let last = performance.now(); const f = now => { if (!this.on || document.hidden) { this.alive = false; return; } const dt = Math.min(0.034, (now - last) / 1000); last = now; this.t += dt; for (let i = 0; i < 2; i++) this.step(dt / 2); this.draw(); requestAnimationFrame(f); }; requestAnimationFrame(f); }
  step(dt) {
    const { w, floor } = this, [mx, my, mr, mh] = this.gap(), g = 1700;
    for (const b of this.b) {
      if (b.in) { b.in += dt * 2.6; continue; } if (b.out > 0) { b.out -= dt; if (b.out <= 0) { b.free = 0.9; b.shock = 0.8; tink(400 + Math.random() * 600, 0.03); } continue; } b.free = Math.max(0, (b.free || 0) - dt); b.said = Math.max(0, b.said - dt); b.mine = Math.max(0, (b.mine || 0) - dt); b.shock = Math.max(0, b.shock - dt); b.blink += dt;
      if (this.hold === b) { const k = 26; b.vx += ((this.p[0] - b.x) * k - b.vx) * Math.min(1, dt * 22); b.vy += ((this.p[1] - b.y) * k - b.vy) * Math.min(1, dt * 22); b.va += (-Math.sin(b.a) * 60 - b.va * 8 + b.vx * 0.02) * dt; }
      else {
        let G = g; b.toss = Math.max(0, (b.toss || 0) - dt); switch (b.toss ? '' : b.type) {
          case 'rhubarb': b.va += (-Math.sin(b.a) * 90 - b.va * 7) * dt; break;
          case 'flower': G = 110; b.vx += Math.sin(this.t * 1.3 + 1) * 130 * dt; b.vx *= 1 - dt * 1.4; b.vy *= 1 - dt * 1.6; b.va = Math.sin(this.t) * 0.7; break;
          case 'leaf': G = 260; b.vx += Math.cos(this.t * 2.4) * 620 * dt; b.vy *= 1 - dt * 3; b.vx *= 1 - dt * 1.6; b.va += (-Math.sin(b.a - Math.cos(this.t * 2.4) * 0.8) * 20 - b.va * 5) * dt; break;
          case 'bubble': G = -340; b.vy *= 1 - dt * 1.8; b.vx += (Math.sin(this.t * 2 + 2) * 60 + (!phone() && b.x < w * 0.46 ? 260 : 0)) * dt; b.vx *= 1 - dt; b.va *= 1 - dt * 3; b.a *= 1 - dt * 2; break;
          case 'cucumber': if (b.y > floor - b.r - 3) { b.dir ||= 1; b.vx += (b.dir * 190 - b.vx) * dt * 1.4; } break;
          case 'currant': { const dx = b.x - this.p[0], dy = b.y - this.p[1], d = Math.hypot(dx, dy); if (d < 190 && !this.hold) { b.vx += dx / d * 3200 * dt; if (b.y > floor - b.r - 4) b.vy = -430; b.shock = 0.4; } break; }
          case 'ginger': if (b.cling > 0) { b.cling -= dt; G = 0; b.vx += (this.p[0] - b.x) * 30 * dt; b.vy *= 1 - dt * 8; } break;
        }
        b.vy += G * dt;
      }
      b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; const E = b.type === 'gooseberry' ? 0.9 : b.type === 'lime' ? 0.6 : 0.34;
      if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * 0.6; b.dir = 1; } if (b.x > w - b.r) { b.x = w - b.r; b.vx = -Math.abs(b.vx) * 0.6; b.dir = -1; }
      const roof = b.type === 'bubble' ? this.h * (phone() ? 0.43 : 0.12) : -this.h * 0.2; if (b.y < roof + b.r) { b.y = roof + b.r; b.vy = Math.abs(b.vy) * 0.3; }
      const fl = floor - (b.type === 'rhubarb' ? 0 : 0); if (b.y > fl - b.r) { const v = b.vy; b.y = fl - b.r; b.vy = Math.abs(v) < 90 ? 0 : -Math.abs(v) * E; if (b.type === 'gooseberry' && Math.abs(v) < 260 && this.hold !== b) { b.vy = -620; } if (v > 500 && b.type === 'lime') this.squirt(b); b.vx *= 1 - dt * (b.type === 'cucumber' ? 0 : 3.2); if (!['rhubarb', 'leaf', 'bubble', 'flower'].includes(b.type)) b.va = b.vx / b.r; }
      // the can: rim, sides and the way in
      const top = my, dx = b.x - mx; if (b.free > 0) continue; if (b.y > top - b.r * 0.9 && b.y < top + mr && Math.abs(dx) < mr * 0.72 && (b.vy > 20 && b.mine > 0 || this.hold === b)) {
        if (b.type === 'rhubarb' && !b.no) { b.no = 1; b.vy = -1050; b.vx = (dx < 0 ? -1 : 1) * 420; b.said = 2; b.line = 'I said no.'; if (this.hold === b) this.hold = null; tink(330, 0.1); continue; }
        b.in = 0.001; b.x0 = b.x; b.y0 = b.y; b.mx = mx; b.my = top; if (this.hold === b) this.hold = null; tink(700 + this.left * 60, 0.09, 0.22); psst(0.25, 0.05); this.onin?.(this.left, b); if (!this.left && !this.all) { this.all = true; this.onall?.(); } continue;
      }
      const bx = clamp(b.x, mx - mr, mx + mr), by = clamp(b.y, top + 8, top + mh), ex = b.x - bx, ey = b.y - by, d = Math.hypot(ex, ey); if (d < b.r && this.hold !== b) { const nx = d ? ex / d : (dx < 0 ? -1 : 1), ny = d ? ey / d : 0, vn = b.vx * nx + b.vy * ny; b.x = bx + nx * b.r; b.y = by + ny * b.r; if (vn < 0) { b.vx -= (1 + E) * vn * nx; b.vy -= (1 + E) * vn * ny; } if (b.type === 'cucumber') b.dir = nx > 0 ? 1 : -1; }
    }
    // the words are solid too: nobody stands in front of them
    if (this.text) { const c = this.cv.getBoundingClientRect(), r = this.words; if (!r || r.w !== w) { const R = document.createRange(); let x1 = 0, y1 = 0; for (const e of this.text.querySelectorAll('h2, p, a, button')) { R.selectNodeContents(e); const q = R.getBoundingClientRect(), o = e.getBoundingClientRect(); if (!q.height) continue; x1 = Math.max(x1, Math.max(q.right, /^(A|BUTTON)$/.test(e.tagName) ? o.right : 0) - c.left); y1 = Math.max(y1, o.bottom - c.top); } this.words = { w, x: x1 + 8, y: y1 + 6 }; } const T = this.words;
      for (const b of this.b) { if (b.in || b.out > 0 || this.hold === b) continue; const ex = b.x - T.x, ey = b.y - (b.type === 'rhubarb' ? b.r * 2.3 : 0) - T.y; if (ex > b.r || ey > b.r) continue; if (ex > 0 && ey > 0 && Math.hypot(ex, ey) > b.r) continue; if (w - T.x > b.r * 2.4 && b.r - ex < b.r - ey) { b.x = T.x + b.r; b.vx = Math.max(Math.abs(b.vx) * 0.6, 60); } else { b.y += b.r - ey; b.vy = Math.max(Math.abs(b.vy) * 0.4, 40); } } }
    for (let i = 0; i < this.b.length; i++) for (let j = i + 1; j < this.b.length; j++) { const a = this.b[i], b = this.b[j]; if (a.in || b.in || a.out > 0 || b.out > 0 || a.toss || b.toss || a.free > 0.5 || b.free > 0.5) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, m = a.r + b.r; if (d >= m) continue; const nx = dx / d, ny = dy / d, o = (m - d) / 2, v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o; if (v < 0) { const k = v * 0.75; a.vx += k * nx; a.vy += k * ny; b.vx -= k * nx; b.vy -= k * ny; if (v < -420) a.shock = b.shock = 0.5; } }
    for (const s of this.wet) { s.vy += g * 0.7 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.l -= dt; } this.wet = this.wet.filter(s => s.l > 0);
  }
  squirt(b) { for (let i = 0; i < 9; i++) this.wet.push({ x: b.x, y: b.y, vx: (Math.random() - 0.5) * 700, vy: -300 - Math.random() * 500, r: 3 + Math.random() * 5, l: 1.1 }); }
  draw() {
    const { x, q, w, h } = this; x.setTransform(q, 0, 0, q, 0, 0); x.clearRect(0, 0, w, h); x.fillStyle = '#C8F27A'; for (const s of this.wet) { x.beginPath(); x.arc(s.x, s.y, s.r, 0, 7); x.fill(); }
    for (const b of this.b) {
      let { x: bx, y: by, r } = b; if (b.out > 0) continue; if (b.in) { if (b.in >= 1) continue; const k = b.in; bx = b.x0 + (b.mx - b.x0) * Math.min(1, k * 2); by = b.y0 + (b.my + b.r * 1.6 - b.y0) * k; r = b.r * (1 - k * 0.45); x.save(); x.beginPath(); x.rect(0, 0, w, b.my + 4); x.clip(); }
      else { x.fillStyle = 'rgba(0,0,0,.22)'; const d = clamp(1 - (this.floor - by - r) / 320); if (d > 0 && b.type !== 'bubble') { x.beginPath(); x.ellipse(bx, this.floor + 3, r * d, r * 0.16 * d, 0, 0, 7); x.fill(); } }
      const dx = this.p[0] - bx, dy = this.p[1] - by, D = Math.hypot(dx, dy) || 1, far = this.p[0] < -900, held = this.hold === b; drawOne(x, b.type, bx, by, r, b.a, { m: held || b.shock || b.in ? 2 : b.type === 'rhubarb' ? 1 : b.type === 'gooseberry' ? 3 : 0, ex: far ? Math.sin(this.t * 0.8 + b.r) * 0.6 : dx / D, ey: far ? 0.1 : dy / D, shut: !held && b.blink % 3.7 < 0.12 }); if (b.in) x.restore();
    }
    for (const b of this.b) if (b.said > 0 && !b.in) { const s = b.line || CAST[b.type].says; x.font = `700 ${phone() ? 16 : 18}px "Rethink Sans", sans-serif`; x.textAlign = 'center'; const tw = x.measureText(s).width + 30, cx = clamp(b.x, tw / 2 + 8, w - tw / 2 - 8), cy = Math.max(26, b.y - b.r * (b.type === 'rhubarb' ? 3.7 : 1.5) - 26); x.fillStyle = '#fff'; x.beginPath(); x.roundRect(cx - tw / 2, cy - 20, tw, 40, 18); x.moveTo(cx - 8, cy + 18); x.lineTo(cx, cy + 32); x.lineTo(cx + 10, cy + 18); x.fill(); x.fillStyle = '#1B1030'; x.fillText(s, cx, cy + 6); if (b.said < 0.05) b.line = null; }
  }
}
