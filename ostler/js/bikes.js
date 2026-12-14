// Four bicycles on hooks. Each is a pendulum: push it, or let the scroll push it.
import { $$, reduced, phone, clamp, lerp, onShake, REEL } from './core.js';
const all = $$('.hang').map((el, i) => ({ el, s: el.querySelector('.swing'), a: reduced ? 0 : (i % 2 ? 1 : -1) * 0.07, v: 0, drag: null, w: 4.6 - i * 0.16, on: false })), rail = document.querySelector('.hooks'); let raf = 0, last = 0, sx = rail.scrollLeft;
function tick(t) { const dt = Math.min(0.033, (t - last) / 1000); last = t; const push = rail.scrollLeft - sx; sx = rail.scrollLeft; let busy = false; for (const b of all) { if (!b.drag) { b.v += (-Math.sin(b.a) * b.w * b.w - b.v * 0.55) * dt + push * 0.0032; b.a = clamp(b.a + b.v * dt, -0.9, 0.9); } if (Math.abs(b.a) + Math.abs(b.v) > 0.0012 || b.drag) busy = true; else b.a = b.v = 0; b.s.style.transform = b.a ? `rotate(${(b.a * 57.296).toFixed(2)}deg)` : ''; } raf = busy && !document.hidden ? requestAnimationFrame(tick) : 0; }
const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
for (const b of all) {
  const ang = (e) => { const r = b.el.getBoundingClientRect(); return Math.atan2(-(e.clientX - r.left - r.width / 2), Math.max(60, e.clientY - r.top - 18)); };
  b.s.addEventListener('pointerdown', (e) => { if (phone && e.pointerType !== 'mouse') { b.v += (e.clientX > b.el.getBoundingClientRect().left + b.el.clientWidth / 2 ? 1 : -1) * 1.3; wake(); return; } b.drag = { o: ang(e) - b.a, t: e.timeStamp }; b.s.setPointerCapture(e.pointerId); wake(); });
  b.s.addEventListener('pointermove', (e) => { if (!b.drag) return; const a = clamp(ang(e) - b.drag.o, -0.9, 0.9); b.v = lerp(b.v, (a - b.a) / Math.max(0.008, (e.timeStamp - b.drag.t) / 1000), 0.5); b.a = a; b.drag.t = e.timeStamp; }); for (const n of ['pointerup', 'pointercancel']) b.s.addEventListener(n, () => { b.drag = null; b.v = reduced ? 0 : clamp(b.v, -5, 5); if (reduced) b.a = 0; });
  b.s.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && !b.drag && !reduced) { b.v += clamp(-e.movementX * 0.05, -0.9, 0.9); wake(); } });
}
rail.addEventListener('scroll', () => !reduced && wake(), { passive: true }); onShake(() => { for (const b of all) b.v += (Math.random() - 0.5) * 5; wake(); }); if (!reduced) wake(); document.addEventListener('visibilitychange', wake);
if (REEL) { let i = 0; setInterval(() => { all[i++ % 4].v += 2.4; wake(); }, 1100); }
