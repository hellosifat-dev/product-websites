// Build yours: the form on the right dresses the bicycle on the left. Price, weight and the link follow.
import { $, $$, reduced, phone, clamp, lerp, form, REEL } from './core.js';
import { PAINTS, SADDLES, STARTS, SIZES, OPTIONS, sum, pounds, toLink, fromLink, saved, clean } from './data.js';

const f = $('#order-form'); let cfg = fromLink(location.search) || saved.get() || { ...STARTS[0].cfg }, stage = null;
const CHECK = { guards: (c) => c.guards, lamp: (c) => c.lamp, wall: (c) => c.wall === 'tan' };

function show() {
  for (const i of $$('input[type=radio]', f)) i.checked = cfg[i.name] === i.value; for (const [k, v] of Object.entries(CHECK)) $(`input[name=${k}]`, f).checked = v(cfg); const n = $('#b-label'); if (n !== document.activeElement) n.value = cfg.name;
  $('#n-paint').textContent = PAINTS[cfg.paint].name; $('#n-lug').textContent = PAINTS[cfg.lug].name; $('#n-saddle').textContent = SADDLES[cfg.saddle].name; document.documentElement.style.setProperty('--room', PAINTS[cfg.paint].wall);
  const t = sum(cfg); count(t.price); $('#spec').textContent = `${t.kg.toFixed(1)} kg, ${t.weeks} weeks`; const b = $('#sum tbody'); b.replaceChildren(...[...t.rows, ['Altogether', t.price]].map(([a, p]) => { const r = document.createElement('tr'); for (const x of [a, pounds(p)]) { const d = document.createElement('td'); d.textContent = x; r.append(d); } return r; }));
}
let shown = sum(cfg).price, rafP = 0; function count(to) { cancelAnimationFrame(rafP); if (reduced) { shown = to; $('#price').textContent = pounds(to); return; } const a = shown, t0 = performance.now(), go = (t) => { const k = clamp((t - t0) / 420); shown = lerp(a, to, 1 - (1 - k) ** 3); $('#price').textContent = pounds(shown); if (k < 1) rafP = requestAnimationFrame(go); }; rafP = requestAnimationFrame(go); }
function change(next, look) { cfg = { ...cfg, ...next }; saved.set(cfg); history.replaceState(null, '', toLink(cfg)); show(); stage?.wear(cfg, look); $('#copy-say').textContent = ''; }

f.addEventListener('change', (e) => { const i = e.target; if (i.type === 'radio') change({ [i.name]: i.value }, i.name); else if (i.name === 'wall') change({ wall: i.checked ? 'tan' : 'black' }, 'tyre'); else if (i.type === 'checkbox') change({ [i.name]: i.checked }, i.name); });
$('#b-label').addEventListener('input', (e) => { const v = clean(e.target.value); if (v !== e.target.value) e.target.value = v; change({ name: v.trim() }, 'name'); });
for (const b of $$('[data-start]')) b.addEventListener('click', () => { const s = STARTS.find((x) => x.id === b.dataset.start); change({ ...s.cfg, size: cfg.size, name: cfg.name }, 'all'); });
$('#copy').addEventListener('click', async () => { const url = new URL(toLink(cfg), location.href).href; try { await navigator.clipboard.writeText(url); $('#copy-say').textContent = 'Copied. Open it anywhere and this bicycle comes back.'; } catch { $('#copy-say').textContent = url; } });
form(f, (d) => `Thank you, ${d.name}. A ${SIZES[cfg.size].name.toLowerCase()} ${OPTIONS.frame.items[cfg.frame].name.toLowerCase()} frame in ${PAINTS[cfg.paint].name.toLowerCase()} is pencilled in at ${pounds(sum(cfg).price)}. This is a demo, so nothing was sent.`);
show();

/* where the camera goes when something changes: target, distance, yaw */
const LOOK = { bars: [[0.34, 0.86], 1.5, -0.7], lamp: [[0.46, 0.70], 1.2, -0.7], gears: [[-0.24, 0.32], 1.6, 0.12], tyre: [[0.50, 0.36], 1.8, -0.6], saddle: [[-0.15, 0.88], 1.5, -0.45], bags: [[0.02, 0.62], 3.2, -0.75], guards: [[0.1, 0.55], 2.9, -0.5], name: [[-0.10, 0.60], 0.85, 0], lug: [[0.30, 0.74], 1.4, -0.35] };
async function live() {
  const [{ THREE, studio, shutter, floor, loop }, { createBike }] = await Promise.all([import('./room.js'), import('./bike.js')]); await Promise.race([document.fonts.load('700 60px "Grenze Gotisch"'), new Promise((r) => setTimeout(r, 1200))]);
  const c = $('#stage'), { renderer, scene, hemi } = studio(c, { phone }), door = shutter({ w: 16, h: 4.2 }), ground = floor(), cam = new THREE.PerspectiveCamera(30, 1, 0.05, 40), bike = createBike(cfg), B = bike.st; hemi.intensity = 1; ground.material.color.set('#cf8d7c'); scene.add(door, ground, bike.root); bike.still(); const wall = door.userData.u.uCol.value.set(PAINTS[cfg.paint].wall), goal = wall.clone();
  const s = { yaw: -0.55, v: 0, pitch: 0, drag: null, far: 4, tx: 0.06, ty: 0.56, d: 6, close: false, look: null, until: 0, part: 0, hold: 0 };
  const step = (dt, t) => {
    const now = performance.now(), L = s.look && now < s.until ? LOOK[s.look] : null, k = 1 - Math.exp(-dt * (reduced ? 99 : 4.2)), tx = L ? L[0][0] : 0.06, ty = L ? L[0][1] : phone ? 0.64 : 0.55, d = (L ? L[1] * (phone ? 1.15 : 1) : s.close ? s.far * 0.56 : s.far) * (1 + s.part * 0.5);
    s.tx += (tx - s.tx) * k; s.ty += (ty - s.ty) * k; s.d += (d - s.d) * k; if (!s.drag) { s.yaw += s.v * dt; s.v *= Math.exp(-dt * 2.4); if (L && Math.abs(s.v) < 0.3) { const a = L[2] - s.yaw; s.yaw += Math.atan2(Math.sin(a), Math.cos(a)) * k; } } bike.root.rotation.y = s.yaw; const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw);
    cam.position.set(s.tx * cy, s.ty + 0.16 * s.d / 4 + s.pitch, s.d - s.tx * sy); cam.lookAt(s.tx * cy, s.ty, -s.tx * sy); wall.lerp(goal, 1 - Math.exp(-dt * 5)); s.part += ((s.apart ? 1 : 0) - s.part) * (1 - Math.exp(-dt * 6)); if (reduced) { s.part = s.apart ? 1 : 0; wall.copy(goal); } B.apart = s.part; B.tubes = clamp(s.part * 2 - 1);
    const spin = !reduced && s.look === 'gears' && L ? 5 : 0; if (spin) { B.pedal += spin * dt; B.roll += spin * dt * bike.ratio(); } bike.tick(dt); renderer.render(scene, cam); void t;
  };
  const run = loop(renderer, c, (w, h) => { cam.aspect = w / h; cam.updateProjectionMatrix(); s.far = Math.max(3.3, 2.02 / (0.536 * cam.aspect)) + (phone ? 0.2 : 0); if (!s.seen) { s.d = s.far; s.seen = 1; } }, step, { phone });
  c.addEventListener('pointerdown', (e) => { s.drag = { x: e.clientX, y: e.clientY, t: e.timeStamp }; s.look = null; c.setPointerCapture(e.pointerId); }); c.addEventListener('pointermove', (e) => { if (!s.drag) return; const dx = (e.clientX - s.drag.x) / c.clientWidth * 4.4; s.yaw += dx; s.v = lerp(s.v, dx / Math.max(0.008, (e.timeStamp - s.drag.t) / 1000), 0.5); if (e.pointerType === 'mouse') s.pitch = clamp(s.pitch + (e.clientY - s.drag.y) * 0.003, -0.25, 1.1); s.drag = { x: e.clientX, y: e.clientY, t: e.timeStamp }; }); for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, () => { s.drag = null; if (reduced) s.v = 0; });
  c.tabIndex = 0; c.addEventListener('keydown', (e) => { const d = { ArrowLeft: -0.25, ArrowRight: 0.25 }[e.key]; if (d) { s.yaw += d; s.look = null; e.preventDefault(); } });
  const toggle = (id, key, on, off) => $(id).addEventListener('click', (e) => { s[key] = !s[key]; s.look = null; e.currentTarget.setAttribute('aria-pressed', s[key]); e.currentTarget.firstChild.textContent = s[key] ? on : off; }); toggle('#apart', 'apart', 'Put it together', 'Take it apart'); toggle('#closer', 'close', 'Further', 'Closer');
  step(0, 0); run.start(); stage = { s, bike, wear(next, look) { const same = bike.st.cfg.name === next.name; bike.set(next, { instant: reduced }); void same; goal.set(PAINTS[next.paint].wall); if (look === 'all') { s.v = reduced ? 0 : 6; s.look = null; } else if (LOOK[look] && !s.apart) { s.look = look; s.until = performance.now() + (look === 'name' ? 3200 : 1900); } else s.look = null; } }; window.__stage = stage; stage.wear(cfg, '');
  if (REEL) { const w = (ms) => new Promise((r) => setTimeout(r, ms)), pick = async (n, v, ms = 1500) => { $(`input[name=${n}][value=${v}]`).click(); await w(ms); }; await w(900); stage.s.v = 4; await w(1500); for (const [n, v] of [['paint', 'oxide'], ['lug', 'custard'], ['bars', 'swept'], ['frame', 'step'], ['tyre', 'balloon'], ['bags', 'crate'], ['saddle', 'cream'], ['paint', 'plum'], ['lug', 'brass']]) await pick(n, v); $('#apart').click(); await w(2400); $('#apart').click(); await w(700); s.look = 'bags'; s.until = performance.now() + 4000; }
}
live().catch((e) => { $('.stand').classList.add('still'); for (const b of $$('.stand-bar button')) b.hidden = true; if (!/WebGL/i.test(String(e))) console.error(e); });
