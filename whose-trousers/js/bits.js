// Parts several pages use: the row of faces, and one person on their own stage.
import { PEOPLE, reduced, small, drag } from './core.js';
import { THREE, view, lights, canGL, go, disc } from './stage.js';
import { makePerson } from './person.js';
export const faces = (host, on, fn) => { host.innerHTML = PEOPLE.map((p) => `<button type="button" data-id="${p.id}" style="--c:${p.pal.bg}" aria-pressed="${p.id === on}"><img src="img/h-${p.id}.webp" width="200" height="200" alt="">${p.first}</button>`).join(''); host.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) fn(b.dataset.id, b); }); };
// a person, a small round stage, and a way to turn them. o: { who, wears, ways, fill, foot, grab, extra }
export function solo(canvas, o) {
  if (!canGL()) { const i = new Image(); i.src = `img/p-${o.who}.webp`; i.alt = ''; i.className = 'nogl-person'; canvas.replaceWith(i); return null; }
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(18, 1, 0.1, 40), S = { turn: 0, tv: 0, held: false, a: null, cast: {} }, pt = { x: 0, y: 0 }; lights(scene, { size: 1.5, at: [0, 0.9, 0] }); const d = disc(0.74, '#fff', '#fff', 0.09); scene.add(d);
  addEventListener('pointermove', (e) => { const r = canvas.getBoundingClientRect(); pt.x = ((e.clientX - r.left) / r.width - 0.5) * 1.8; pt.y = -((e.clientY - r.top) / r.height - 0.28) * 1.8; }, { passive: true });
  S.put = (id, w, ways) => {
    const old = S.a; if (old) scene.remove(old.group); const a = S.a = S.cast[id] || (S.cast[id] = makePerson(id)); a.outfit(w || a.p.wears, ways); a.strike(a.p.pose).smile(); if (!old) a.snap(); scene.add(a.group);
    const m = d.top.material; m[1].color.set(a.p.pal.pale); m[0].color.set(a.p.pal.deep); m[2].color.set(a.p.pal.deep); if (old && !reduced) a.jump(1.4); return a;
  };
  S.put(o.who, o.wears, o.ways); let eye = S.a.b.H;
  S.view = view(canvas, { scene, camera: cam, live: true, tick(t, dt, v) {
    eye += (S.a.b.H - eye) * (1 - Math.exp(-dt * 4)); const WH = Math.max((eye + 0.12) * (o.fill || 1.2) * (small ? 1.1 : 1), 1.5 / (v.w / v.h)), D = WH / 2 / Math.tan((9 * Math.PI) / 180), cy = WH * (0.5 - (o.foot || 0.12)); S.WH = WH; S.cy = cy; cam.position.set(0, cy + 0.28, D); cam.lookAt(0, cy, 0);
    if (!S.held) { S.turn += S.tv * dt; S.tv *= Math.exp(-dt * 2.2); if (Math.abs(S.tv) < 0.4) { const home = Math.round(S.turn / (Math.PI * 2)) * Math.PI * 2; S.turn += (home - S.turn) * (1 - Math.exp(-dt * 1.8)); } }
    S.a.group.rotation.y = S.turn; const f = Math.cos(S.turn); S.a.look(f > 0.2 ? pt.x - Math.sin(S.turn) * 1.4 : 0, f > 0.2 ? pt.y : 0); S.a.update(t, dt); o.extra?.(S, v);
  } });
  if (o.grab) drag(o.grab, (dx) => { S.held = true; S.turn += dx * 0.011; }, (v) => { S.held = false; S.tv = Math.max(-9, Math.min(9, v * 11)); }); go(); return S;
}
