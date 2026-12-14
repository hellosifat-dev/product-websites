// The fixed canvas in front of the page, and the rule that moves the can from section to section.
import { $, $$, root, reduced, phone, hasGL, clamp, smooth, mix, store } from './core.js';
export const st = { bar: null, t: 0, on: [], dirty: true };
export const wake = () => { st.dirty = true; };
export async function openStage() {
  const cv = $('#tin'); if (!cv || !hasGL()) { root.classList.add('no-gl'); return null; }
  try { await Promise.race([Promise.all([document.fonts.load('100px Chango'), document.fonts.load('700 40px "Rethink Sans"')]), new Promise(r => setTimeout(r, 1800))]); } catch (e) { /* fallback font */ }
  try { const { Bar } = await import('./can.js'); st.bar = new Bar(cv, { mobile: phone() }); } catch (e) { console.warn('3D is off:', e.message); root.classList.add('no-gl'); return null; }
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
// every section keeps an empty .spot; the can sits on the nearest and travels to the next as you scroll
export function travel(can, onspot) {
  const spots = $$('.spot'), n = k => +(k || 0); let at = -1;
  return dt => {
    const mid = innerHeight / 2, L = spots.map(e => { const r = e.getBoundingClientRect(), d = e.dataset; return { x: r.left + r.width / 2, y: r.top + r.height / 2, h: r.height, rx: n(d.rx || 0.16), ry: n(d.ry), rz: n(d.rz), sh: n(d.sh ?? 1), e }; });
    let i = 0; while (i < L.length - 1 && L[i + 1].y < mid) i++; const a = L[i], b = L[Math.min(i + 1, L.length - 1)]; const k = a === b ? 0 : smooth(0.22, 0.86, (mid - a.y) / Math.max(1, b.y - a.y)), m = q => mix(a[q], b[q], k);
    can.x = m('x'); can.y = m('y') - Math.sin(k * Math.PI) * innerHeight * 0.05; can.h = m('h'); can.rx = m('rx'); can.rz = m('rz') + Math.sin(k * Math.PI) * (i % 2 ? -0.5 : 0.5); can.base = m('ry') + smooth(0, 1, k) * 0 + (i + k) * Math.PI * 2; can.shadow = m('sh') * (1 - Math.sin(k * Math.PI) * 0.9); const now = k > 0.5 ? i + 1 : i; if (now !== at) { at = now; onspot?.(L[now].e, now); }
    return k;
  };
}
export const myName = () => store.get('name', '');
