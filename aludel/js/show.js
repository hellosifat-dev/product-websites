// The fixed canvas behind the page. Sections register as acts; only acts on screen are drawn.
import { $, reduced, phone, hasGL } from './core.js';
const root = document.documentElement;
export const show = { stage: null, acts: [], t: 0, dirty: true, Flask: null };

export async function open(first = 0) {
  const canvas = $('#glass'); if (!canvas || !hasGL()) { root.classList.add('no-gl'); return false; }
  try {
    const { Stage, Flask } = await import('./gl/stage.js'); show.Flask = Flask;
    const s = new Stage(canvas, { mobile: phone() }); await s.ready(first); show.stage = s;
  } catch (e) { console.warn('3D is off:', e.message); root.classList.add('no-gl'); return false; }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); root.classList.add('no-gl'); root.classList.remove('gl-on'); show.stage = null; });
  let W = innerWidth, H = canvas.clientHeight; show.stage.resize(W, H);
  addEventListener('resize', () => { const w = innerWidth, h = canvas.clientHeight; if (w === W && Math.abs(h - H) < 2) return; W = w; H = h; show.stage?.resize(w, h); show.dirty = true; });
  addEventListener('scroll', () => { show.dirty = true; }, { passive: true });
  return true;
}
// view(rect, dt, t) returns what to draw inside the section's rectangle
export function act(el, view) { show.acts.push({ el, view }); }
export const touch = () => { show.dirty = true; };
export function play() {
  let last = performance.now(), lit = false;
  const frame = now => {
    requestAnimationFrame(frame); const s = show.stage, ms = now - last; last = now; if (!s || document.hidden) return;
    if (reduced && !show.dirty) return; show.dirty = false;
    const dt = Math.min(0.05, ms / 1000), views = []; show.t += reduced ? 0 : dt;
    for (const a of show.acts) {
      const r = a.el.getBoundingClientRect(); if (r.bottom < -40 || r.top > s.H + 40 || !r.width) continue;
      const v = a.view(r, reduced ? 1 : dt, show.t); if (v) { v.rect = [r.left, r.top, r.width, r.height]; views.push(v); }
    }
    if (!views.length) return; s.render(views, show.t);
    if (!lit) { lit = true; root.classList.add('gl-on'); }
    if (!reduced && ms < 100) s.tune(ms);
  };
  requestAnimationFrame(frame);
  // once the first picture is up, paint the other landscapes one at a time
  if (show.stage) { let i = 0; const more = () => { if (i > 3 || !show.stage) return; show.stage.env(i++); show.dirty = true; setTimeout(more, 260); }; setTimeout(more, 1400); }
}

/* tilt: the bottles follow the phone (asked for, never assumed) */
export function tilt(btn, flasks) {
  if (!('DeviceOrientationEvent' in window) || !phone()) { btn.hidden = true; return; }
  btn.addEventListener('click', async () => {
    try { if (DeviceOrientationEvent.requestPermission && await DeviceOrientationEvent.requestPermission() !== 'granted') { btn.textContent = 'Your phone said no. Drag works too.'; return; } } catch (e) { return; }
    btn.textContent = 'Now tilt it'; for (const f of flasks) f.push(3); touch(); let g = null;
    addEventListener('deviceorientation', e => { if (e.gamma == null) return; const d = g === null ? 0 : e.gamma - g; g = e.gamma; for (const f of flasks) f.push(-d * 0.12); touch(); });
    addEventListener('devicemotion', e => { const a = e.acceleration?.x || 0; if (Math.abs(a) > 6) for (const f of flasks) f.push(a * 0.12); });
  });
}
