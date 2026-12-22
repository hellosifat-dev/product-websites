// The fixed canvas in front of the page, and the rule that moves the can from section to section.
import { $, $$, root, reduced, phone, hasGL, clamp, store } from './core.js';
export const st = { bar: null, t: 0, on: [], dirty: true };
export const wake = () => { st.dirty = true; };
export async function openStage() {
  const cv = $('#tin'); if (!cv || !hasGL()) { root.classList.add('no-gl'); return null; }
  try { await Promise.race([Promise.all([document.fonts.load('100px Chango'), document.fonts.load('700 40px "Rethink Sans"')]), new Promise(r => setTimeout(r, 1800))]); } catch (e) { /* fallback font */ }
  try { const { Bar, loadCan } = await import('./can.js'); await loadCan(); st.bar = new Bar(cv, { mobile: phone() }); } catch (e) { console.warn('3D is off:', e.message); root.classList.add('no-gl'); return null; }
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); root.classList.add('no-gl'); root.classList.remove('gl-on'); st.bar = null; });
  let W = innerWidth, H = cv.clientHeight; st.bar.resize(W, H);
  addEventListener('resize', () => { const w = innerWidth, h = cv.clientHeight; if (w === W && Math.abs(h - H) < 2) return; W = w; H = h; st.bar?.resize(w, h); wake(); }); addEventListener('scroll', wake, { passive: true });
  addEventListener('pointermove', e => { st.px = e.clientX; st.py = e.clientY; }, { passive: true }); return st.bar;
}
export async function run() {
  const b = st.bar; if (!b) return; await b.ready(); let last = performance.now(), lit = false, blank = false;
  const f = now => {
    requestAnimationFrame(f); const ms = now - last; last = now; if (!st.bar || document.hidden || reduced && !st.dirty) return; st.dirty = false; const dt = Math.min(0.05, ms / 1000); st.t += reduced ? 0 : dt;
    for (const g of st.on) g(dt, st.t); let any = false; for (const c of b.cans) { c.step(reduced ? 0.5 : dt, st.t); any ||= c.g.visible; } if (any || !blank) b.render(); blank = !any;
    if (!lit) { lit = true; root.classList.add('gl-on'); } if (!reduced && ms < 100 && any) b.tune(ms);
  }; requestAnimationFrame(f);
}
// eyes on the pointer
export function glance(can, dt) { if (st.px === undefined) return; const k = Math.min(1, dt * 9); can.look[0] += (clamp((st.px - can.x) / (innerWidth * 0.4), -1, 1) - can.look[0]) * k; can.look[1] += (clamp((st.py - can.y) / (innerHeight * 0.5), -1, 1) - can.look[1]) * k; }
// every section keeps an empty .spot and its own can stands in it, so a can never crosses the words. Two cans take turns; scrolling turns them
const eased = d => Math.sign(d) * Math.pow(Math.abs(d), 1.35);
export function stand(cans, each) {
  const spots = $$('.spot'), n = k => +(k || 0);
  return dt => {
    const H = innerHeight, mid = H / 2, L = spots.map((e, i) => { const r = e.getBoundingClientRect(); return { e, i, r, d: (r.top + r.height / 2 - mid) / H }; });
    cans.forEach((c, k) => {
      let b = null; for (const s of L) if (s.i % cans.length === k && (!b || Math.abs(s.d) < Math.abs(b.d))) b = s; if (!b) { c.show = false; return; } const s = b.e.dataset, d = clamp(b.d, -1.2, 1.2), q = reduced ? 0 : eased(d); if (c.spot !== b.e) { c.spot = b.e; c.fresh = true; }
      Object.assign(c, { show: true, x: b.r.left + b.r.width / 2, y: b.r.top + b.r.height / 2, h: b.r.height, rx: n(s.rx || 0.16) + q * 0.10, rz: q * -0.10, shadow: n(s.sh ?? 1), base: n(s.ry) - q * 2.6 }); each(c, b.e, d, dt); c.fresh = false;
    });
  };
}
export const myName = () => store.get('name', '');
