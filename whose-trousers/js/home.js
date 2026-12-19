// The home page: the turntable, the mix-up, the wash, the walk, and lights out.
import { $, $$, reduced, isReel, small, wait, setWho, who, person, piece, PEOPLE, SLOTS, money, addToBag, lookLink, toast, drag, store, esc } from './core.js';
import { outfitPrice } from './data.js';
import { THREE, view, lights, canGL, go, disc, phone, send, allReady } from './stage.js';
import { makePerson, stride, loose } from './person.js';
import { mix, clamp } from './cut.js';
import { pavement, asphalt, texReady } from './street.js';
import { close } from './scenery.js';

const TAU = Math.PI * 2, damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt)), pointer = { x: 0, y: 0 };
addEventListener('pointermove', (e) => { pointer.x = e.clientX; pointer.y = e.clientY; }, { passive: true });
const lookFrom = (cv, fx, fy) => { const r = cv.getBoundingClientRect(); return [((pointer.x - r.left) / r.width - fx) * 1.8, -((pointer.y - r.top) / r.height - fy) * 1.8]; };
const near = (el, fn) => { const o = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { o.disconnect(); fn(); } }, { rootMargin: '70% 0%' }); o.observe(el); };
const live = canGL(); document.documentElement.classList.toggle('nogl', !live);

/* ---------- 1. the turntable ---------- */
let front = who(), turnTo = () => {}; const walkers = [];
function tell(id, quick) {
  front = id; const p = setWho(id), box = $('#t-who'); const fill = () => { $('#t-name').textContent = p.name; $('#t-line').textContent = p.line; $('#t-price').textContent = money(outfitPrice(p.wears)); $('#t-mix').href = lookLink(p.id, p.wears); $$('#t-tabs button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === id))); };
  if (quick) fill(); else { box.classList.add('swap'); setTimeout(() => { fill(); box.classList.remove('swap'); }, reduced ? 0 : 170); } walkers.forEach((f) => f(id));
}
$('#t-tabs').innerHTML = PEOPLE.map((p) => `<button type="button" data-id="${p.id}" style="--c:${p.pal.bg}" aria-pressed="false">${p.first}</button>`).join('');
tell(front, true);
$('#t-tabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) turnTo(b.dataset.id); });
$('#t-buy').addEventListener('click', () => addToBag(SLOTS.map((s) => ({ id: person(front).wears[s] })), `Everything ${person(front).first} has on is in your bag`));
$('#t-tags').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) addToBag([{ id: b.dataset.id }]); });

function turntable() {
  const cv = $('#turn canvas'), host = $('#turn'), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(22, 1, 0.1, 40), R = 1.62, rig = new THREE.Group(); lights(scene, { size: 2.7, at: [0, 0.9, 0.4] });
  const plate = disc(2.12, '#ffffff', '#ffffff', 0.13); rig.add(plate); scene.add(rig); const tone = new THREE.Color(), side = new THREE.Color();
  const cast = PEOPLE.map((p, i) => { const a = makePerson(p.id); a.home = (i / 6) * TAU; a.group.position.set(Math.sin(a.home) * R, 0, Math.cos(a.home) * R); a.group.rotation.y = a.home; a.face0 = a.home; rig.add(a.group); a.strike('quiet').snap(); return a; });
  const at = (id) => PEOPLE.findIndex((p) => p.id === id); let ang = -cast[at(front)].home, to = ang, vel = 0, held = false, apart = false, zoom = 0, cur = front, spin = document.documentElement.classList.contains('opening') ? -3.6 : 0; ang += spin;
  const idxOf = (a) => ((Math.round(-a / (TAU / 6)) % 6) + 6) % 6, nearest = (i) => { const base = -(i / 6) * TAU; return base + Math.round((ang - base) / TAU) * TAU; };
  const settle = (i) => { to = nearest(i); const id = PEOPLE[i].id; if (id !== cur) { const o = cast[at(cur)]; if (apart) undo(); o.strike('quiet', 5).smile(); cur = id; tell(id); } const a = cast[i]; a.strike(a.p.pose, 6).smile(); if (!reduced) setTimeout(() => { if (cur === id) a.blink(); }, 380); };
  turnTo = (id) => settle(at(id)); $('#t-prev').onclick = () => settle((at(cur) + 5) % 6); $('#t-next').onclick = () => settle((at(cur) + 1) % 6);
  cast[at(front)].strike(cast[at(front)].p.pose).snap();
  drag(host.querySelector('.grab'), (d) => { if (apart) return; held = true; ang += (d / innerWidth) * (small ? 2.6 : 2.2); vel = d; to = ang; }, (v, tot, tap, e) => { held = false; if (tap) { const x = (e.clientX / innerWidth) * 2 - 1; if (Math.abs(x) < (small ? 0.5 : 0.22)) { toggle(); } else settle((at(cur) + (x > 0 ? 1 : 5)) % 6); return; } if (apart) return; settle(idxOf(ang + v * 0.42)); });
  cv.parentElement.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') settle((at(cur) + 5) % 6); if (e.key === 'ArrowRight') settle((at(cur) + 1) % 6); });

  // the outfit comes off and hangs in the air
  const tags = $('#t-tags'), btn = $('#t-apart'), P = small ? { hat: [-0.5, 0.13, 0.2, 0.2], top: [0.56, -0.1, 0.25, -0.15], coat: [-0.57, 0, 0.2, 0.3], bottom: [0.58, 0, 0.2, -0.3], shoes: [-0.5, 0, 0.3, 0.4] } : { hat: [-0.72, 0.1, 0.1, 0.25], coat: [-1.32, 0, 0, 0.35], top: [0.78, -0.02, 0.1, -0.2], bottom: [1.36, 0, 0, -0.3], shoes: [-0.64, 0, 0.35, 0.5] };
  const spot = (a, s) => { const [x, dy, z, r] = P[s], c = a.worn[s].part.u.uPiv.value, H = a.b.H, y = small ? { hat: H * 1.06, top: H * 0.9, coat: H * 0.62, bottom: H * 0.42, shoes: H * 0.17 }[s] : { hat: H * 0.97 + dy, coat: H * 0.5, top: H * 0.78, bottom: H * 0.5, shoes: 0.2 }[s]; return [new THREE.Vector3(x - c.x, y - c.y, z - c.z), r]; };
  function undo() { apart = false; host.classList.remove('apart'); btn.textContent = 'Take it apart'; const a = cast[at(cur)]; [...SLOTS].reverse().forEach((s, i) => setTimeout(() => { a.lift(s, null); }, reduced ? 0 : i * 70)); cast.forEach((c) => { c.back = 0; }); tags.innerHTML = ''; }
  async function toggle() {
    const a = cast[at(cur)]; if (apart) { undo(); a.strike(a.p.pose, 6).smile(); return; }
    apart = true; host.classList.add('apart'); btn.textContent = 'Put it back on'; settle(at(cur)); a.small = small ? 0.56 : 0.86; cast.forEach((c) => { c.back = c === a ? 0 : Math.PI; });
    a.strike('bare', 8).smile('oh'); setTimeout(() => { if (apart) a.smile(a.p.face.mouth); }, 1500);
    tags.innerHTML = SLOTS.map((s) => { const d = piece(a.p.wears[s]); return `<li data-s="${s}"><a href="piece.html?id=${d.id}&who=${a.p.id}">${esc(d.name)}</a><button type="button" data-id="${d.id}" aria-label="Add ${esc(d.name)}, ${money(d.price)}">${money(d.price)} <i aria-hidden="true">+</i></button></li>`; }).join('');
    for (const s of ['hat', 'coat', 'shoes', 'top', 'bottom']) { if (!apart || PEOPLE[at(cur)].id !== a.p.id) return; const [o, r] = spot(a, s); a.lift(s, o, r); $(`[data-s="${s}"]`, tags)?.classList.add('on'); if (!reduced) await wait(110); }
  }
  btn.onclick = toggle; const q = new THREE.Vector3(), q2 = new THREE.Vector3();
  const v = view(cv, { scene, camera: cam, live: true, tick(t, dt) {
    if (!held) { const k = reduced ? 1 : 1 - Math.exp(-dt * 5.2); ang += (to - ang) * k; } const i = idxOf(ang); if (held && PEOPLE[i].id !== cur) { const o = cast[at(cur)]; o.strike('quiet', 5); cur = PEOPLE[i].id; cast[i].strike(cast[i].p.pose, 6); tell(cur); }
    rig.rotation.y = ang; zoom = damp(zoom, apart ? 1 : 0, 4.5, dt); const asp = v.w / v.h, H = cast[at(cur)].b.H; v.eye = damp(v.eye ?? H, H, 4, dt); const WH = (v.eye + 0.1) * (small ? mix(1.7, 1.78, zoom) : mix(1.26, 1.36, zoom) * Math.max(1, 1.35 / asp)), D = WH / 2 / Math.tan((11 * Math.PI) / 180);
    const cy = WH * (small ? mix(0.222, 0.25, zoom) : 0.385); cam.position.set(0, cy + 0.34, R + D); cam.lookAt(0, cy, R);
    tone.set(person(cur).pal.pale); side.set(person(cur).pal.deep); for (const [m, c] of [[plate.top.material[1], tone], [plate.top.material[0], side], [plate.top.material[2], side]]) m.color.lerp(c, 1 - Math.exp(-dt * 6));
    const [lx, ly] = lookFrom(cv, 0.5, small ? 0.3 : 0.26); cast.forEach((a, n) => { a.turn = damp(a.turn || 0, a.back || 0, 5, dt); a.group.rotation.y = a.home + a.turn; a.look(...(n === i ? [lx, ly] : [Math.sin(a.home + ang) * -0.9, 0])); const far = n === i ? 1 : 1 + zoom * 1.9; a.group.position.set(Math.sin(a.home) * R * far, 0, Math.cos(a.home) * R * far); a.group.visible = n === i || zoom < 0.72; a.update(t, dt); });
    if (apart) { const a = cast[at(cur)]; for (const li of tags.children) { const w = a.worn[li.dataset.s]; if (!w) continue; q.copy(w.part.u.uPiv.value).add(w.off); q2.copy(w.part.size).multiplyScalar(a.small * 0.5); q.y -= q2.y; q.applyMatrix4(a.group.matrixWorld).project(cam); li.style.transform = `translate(${(q.x * 0.5 + 0.5) * v.cw}px,${(0.5 - q.y * 0.5) * v.ch}px) translate(-50%,8px)`; } }
  } });
  window.__turn = { settle, toggle, cast, get apart() { return apart; } };
  document.documentElement.classList.add('ready'); void vel;
}

/* ---------- 2. everybody has the wrong trousers on ---------- */
// six people at once is a long stop on a phone, so a crowd is built one person per task
// The first time the browser paints a new kind of gradient or soft shadow it builds a small program for the graphics card, and on the way down
// the page that can stop everything for half a second. So once, while the page is idle at the top, a copy of everything below is painted
// where nobody can see it (almost fully transparent, no pictures, nothing to click or read), and taken away a second later.
function prime() {
  const box = document.createElement('div'); box.setAttribute('aria-hidden', 'true'); box.inert = true;
  box.style.cssText = 'position:fixed;inset:0;overflow:hidden;opacity:.004;pointer-events:none;z-index:2147483646;contain:strict';
  for (const s of $$('main > section:not(#turn), main > footer')) { const c = s.cloneNode(true); c.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id')); c.querySelectorAll('canvas, img').forEach((e) => e.remove()); c.style.position = 'absolute'; c.style.inset = '0 0 auto'; box.append(c); }
  document.body.append(box); return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => { box.remove(); r(); }, 1000))));
}
const idleTick = () => new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(() => r(), { timeout: 300 }) : setTimeout(r, 20)));
const crowd = async (list, f) => { const out = []; for (const [i, x] of list.entries()) { out.push(f(x, i)); await new Promise((r) => setTimeout(r, 0)); } return out; };
async function mixup() {
  close($('#mixup'));
  const host = $('#mixup'), cv = $('canvas', host), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(13, 1, 1, 60), cols = small ? 3 : 6, rows = small ? 2 : 1; lights(scene, { size: small ? 2.6 : 4.4, at: [0, small ? 0 : 0.9, 0], crowd: true });
  const cast = await crowd(PEOPLE, (p) => { const a = makePerson(p.id); scene.add(a.group); a.strike('look').snap(); return a; }), has = PEOPLE.map((p) => p.id); let pick = -1, moves = 0, won = false; const grid = $('#m-grid'), say = $('#m-say');
  grid.innerHTML = PEOPLE.map((p, i) => `<button type="button" data-i="${i}" aria-pressed="false"><b>${p.first}</b><span></span></button>`).join(''); const btns = [...grid.children];
  const label = () => btns.forEach((b, i) => { const own = has[i] === PEOPLE[i].id; b.classList.toggle('ok', own); b.setAttribute('aria-pressed', String(pick === i)); $('span', b).textContent = own ? 'in the right trousers' : `in ${piece(person(has[i]).wears.bottom).name.toLowerCase()}`; });
  const mood = (i, hop) => { const a = cast[i], own = has[i] === PEOPLE[i].id; a.wear('bottom', person(has[i]).wears.bottom); a.strike(won ? 'cheer' : own ? a.p.pose : 'look', 8).smile(own ? (won ? 'laugh' : 'smile') : 'worry'); if (hop && !reduced) a.jump(1.7); };
  function shuffle(first) { won = false; host.classList.remove('won'); moves = 0; pick = -1; const ids = PEOPLE.map((p) => p.id); do { for (let i = 5; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [ids[i], ids[j]] = [ids[j], ids[i]]; } } while (ids.some((id, i) => id === PEOPLE[i].id)); ids.forEach((id, i) => { has[i] = id; }); cast.forEach((a, i) => (first ? mood(i) : setTimeout(() => mood(i, true), i * 60))); label(); say.textContent = 'Tap two people and they swap.'; }
  grid.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || won) return; v.dirty = 90; const i = +b.dataset.i; if (pick < 0) { pick = i; cast[i].strike('wave', 8); if (!reduced) cast[i].jump(1.1); label(); say.textContent = `${PEOPLE[i].first}, and who else?`; return; } if (pick === i) { pick = -1; mood(i); label(); say.textContent = 'Tap two people and they swap.'; return; }
    const j = pick; pick = -1; [has[i], has[j]] = [has[j], has[i]]; moves++; const left = has.filter((h, n) => h !== PEOPLE[n].id).length; won = !left; mood(i, true); mood(j, true); label(); if (won) { cast.forEach((a, n) => setTimeout(() => { mood(n, true); }, 240 + n * 80)); host.classList.add('won'); say.innerHTML = `${moves} swaps. Kenna says thank you. Use <b>TURNUPS</b> for 10% off.`; store.set('code', 'TURNUPS'); } else say.textContent = left === 1 ? 'One to go.' : `${left} people are still in the wrong trousers.`; });
  $('#m-again').onclick = () => shuffle(); shuffle(true);
  const v = view(cv, { scene, camera: cam, live: true, half: true, resize(v) { const H = small ? 5.211 : Math.max(2.75, 5.9 / (v.w / v.h)), W = H * (v.w / v.h), D = H / 2 / Math.tan((13 * Math.PI) / 360); v.base = small ? 0 : H / 2 - 0.32; cam.position.set(0, v.base + (small ? 0.2 : 0.35), D); cam.lookAt(0, v.base, 0); cast.forEach((a, i) => { const c = i % cols, r = (i / cols) | 0; a.group.position.set(((c + 0.5) / cols - 0.5) * W, small ? (r ? -H / 2 + 0.62 : -H / 2 + 2.995) : 0, 0); a.group.rotation.y = small ? 0 : -(a.group.position.x) * 0.05; }); }, tick(t, dt) { cast.forEach((a, i) => { const c = (i % cols) + 0.5, r = ((i / cols) | 0) + 0.5; if (has[i] === PEOPLE[i].id || pick === i) a.look(...lookFrom(cv, c / cols, (r - 0.25) / rows)); else a.look(0, -0.36); a.update(t, dt); }); } });
  window.__mix = { solve() { has.forEach((h, i) => { has[i] = PEOPLE[i].id; }); } }; void v;
}

/* ---------- 3. the wash ---------- */
function wash() {
  const host = $('#wash'), cv = $('canvas', host), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, 1, 0.1, 30); lights(scene, { size: 1.6, at: [0, 0, 0], from: [-2, 3, 5] }); cam.position.set(0, 0, 6.25);
  const ids = ['terminus-trousers', 'lane-jumper', 'four-am-jacket', 'hive-dungarees', 'moquette-shirt', 'proving-beanie', 'key-jacket', 'deep-ends', 'tea-break-rugby', ...(small ? [] : ['croissant-vest', 'sandwich-cargos'])], items = ids.map((id, i) => { const d = piece(id), g = loose(id, 0, d.who), s = (d.slot === 'hat' ? 1.7 : 0.72) * (small ? 0.94 : 1), r = d.slot === 'hat' ? 0.15 : 0.25; scene.add(g); g.scale.setScalar(s); return { id, g, s, r, x: Math.cos(i * 2.4) * 0.5, y: Math.sin(i * 2.4) * 0.5, vx: 0, vy: 0, a: i, va: 0, b: i * 1.7, vb: 0, z: -0.3 + (i % 4) * 0.2, out: 0 }; });
  const ring = $('#w-drum'), R = 1; let w = 0, ang = 0, held = false, lastA = 0, pulled = null, auto = 2.5;
  const angle = (e) => { const r = ring.getBoundingClientRect(); return Math.atan2(-(e.clientY - r.top - r.height / 2), e.clientX - r.left - r.width / 2); }; let moved = 0, id = null;
  ring.addEventListener('pointerdown', (e) => { if (id !== null) return; id = e.pointerId; held = true; moved = 0; lastA = angle(e); }); addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; let d = angle(e) - lastA; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; lastA = angle(e); moved += Math.abs(d); w = mix(w, clamp(d * 60, -9, 9), 0.35); });
  const up = (e) => { if (e.pointerId !== id) return; id = null; held = false; if (moved < 0.06 && e.type === 'pointerup') { const r = ring.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width - 0.5) * 2.1, y = (0.5 - (e.clientY - r.top) / r.height) * 2.1; const hit = items.filter((o) => o !== pulled).sort((a, b) => Math.hypot(a.x - x, a.y - y) - a.z * 0.2 - Math.hypot(b.x - x, b.y - y) + b.z * 0.2)[0]; pull(hit); } }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
  function pull(o) { pulled = o; const d = piece(o.id); $('#w-card').innerHTML = `<h3><a href="piece.html?id=${d.id}">${esc(d.name)}</a></h3><p>${esc(d.note)}</p><button type="button" class="btn" data-id="${d.id}">Keep it, ${money(d.price)}</button>`; host.classList.add('got'); }
  $('#w-card').addEventListener('click', (e) => { const b = e.target.closest('button[data-id]'); if (b) { addToBag([{ id: b.dataset.id }]); } });
  $('#w-spin').onclick = () => { auto = 3; w = -7; pulled = null; host.classList.remove('got'); $('#w-card').innerHTML = '<h3>Something will fall out</h3><p>Tap the glass to catch it.</p>'; }; $('#w-grab').onclick = () => pull(items.filter((o) => o !== pulled)[(Math.random() * (items.length - 1)) | 0]);
  let pAng = 0; const drum = $('#w-fins');
  view(cv, { scene, camera: cam, live: true, resize(v) { const H = 2.1; void v; cam.fov = (Math.atan(H / 2 / 6.25) * 360) / Math.PI; cam.updateProjectionMatrix(); }, tick(t, dt) {
    if (!held) { auto -= dt; w = damp(w, auto > 0 && !reduced ? -2.6 : reduced ? 0 : -0.9, 0.9, dt); } ang += w * dt; pAng = ang; drum.style.transform = `rotate(${(-pAng * 180) / Math.PI}deg)`;
    const n = 3, h = dt / n; for (let k = 0; k < n; k++) { for (const o of items) { if (o === pulled) continue; o.vy -= 5.2 * h; o.vx *= 1 - 0.5 * h; o.vy *= 1 - 0.5 * h; o.x += o.vx * h; o.y += o.vy * h; o.a += o.va * h; o.b += o.vb * h; const d = Math.hypot(o.x, o.y), lim = R - o.r; if (d > lim) { const nx = o.x / d, ny = o.y / d, vn = o.vx * nx + o.vy * ny; o.x = nx * lim; o.y = ny * lim; if (vn > 0) { o.vx -= vn * nx * 1.15; o.vy -= vn * ny * 1.15; } const tx = -ny, ty = nx, vt = o.vx * tx + o.vy * ty, f = (w * lim - vt) * Math.min(1, 7 * h); o.vx += tx * f; o.vy += ty * f; o.va = mix(o.va, w * 0.9, 4 * h); o.vb = mix(o.vb, w * 0.35, 2 * h); } }
      for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) { const a = items[i], b = items[j]; if (a === pulled || b === pulled) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01, m = (a.r + b.r) * 0.8 - Math.abs(a.z - b.z) * 0.4; if (d < m) { const p = ((m - d) / d) * 0.08; a.x -= dx * p; a.y -= dy * p; b.x += dx * p; b.y += dy * p; } } }
    for (const o of items) { o.out = damp(o.out, o === pulled ? 1 : 0, 7, dt); const e = o.out; if (o === pulled) { o.x = damp(o.x, 0, 6, dt); o.y = damp(o.y, 0, 6, dt); o.vx = o.vy = 0; } o.g.position.set(o.x, o.y, mix(o.z, 1.5, e)); o.g.rotation.set(mix(Math.sin(o.b) * 0.7, 0, e), mix(Math.sin(o.b * 0.7) * 0.9, Math.sin(t * 0.9) * 0.4, e), mix(o.a, Math.round(o.a / TAU) * TAU, e)); o.g.scale.setScalar(o.s * mix(1, 1.25, e)); o.g.u.uSwing.value.set(-o.vx * 0.05, 0, 0); }
  } }); window.__wash = { pull: (i) => pull(items[i]) };
}

/* ---------- 4. the walk ---------- */
export const TRIPS = [
  { to: 'the corner shop, for milk', at: '8 in the morning', sky: '#ffd9a8', far: '#f5b58a', w: { hat: 'proving-beanie', coat: 'changing-robe', top: 'honeycomb-tee', bottom: 'check-bakers', shoes: 'poolside-clogs' }, say: 'Nobody needs to know what is under the robe.' },
  { to: 'an interview', at: '10 sharp', sky: '#bfe6f5', far: '#93c9df', w: { hat: null, coat: 'key-jacket', top: 'damper-roll-neck', bottom: 'terminus-trousers', shoes: 'request-loafers' }, say: 'You will not get the job because of the trousers, but they will remember them.' },
  { to: 'the ferry to Arran', at: 'noon, if it runs', sky: '#cfd9ee', far: '#a3b4d8', w: { hat: 'cab-cap', coat: 'high-wind-parka', top: 'tea-break-rugby', bottom: 'deep-ends', shoes: 'puddle-wellies' }, say: 'Stand on the top deck. It’s what you paid for.' },
  { to: 'a wedding where you know one person', at: '4 in the afternoon', sky: '#ffc1d0', far: '#f291ad', w: { hat: 'middle-c-beret', coat: 'night-coat', top: 'moquette-shirt', bottom: 'octave-skirt', shoes: 'pedal-boots' }, say: 'Enough to talk about until the speeches.' },
  { to: 'home, on the last bus', at: 'a quarter past midnight', sky: '#3a2f6e', far: '#2a2156', night: 1, w: { hat: 'roof-hat', coat: 'four-am-jacket', top: 'lane-jumper', bottom: 'hive-dungarees', shoes: 'floury-trainers' }, say: 'Half of this isn’t yours. Hold tight.' },
];
// the street takes a while to paint, so it starts soon after the page loads, not when you reach it
// the street row and the skyline never change, so they are baked files, decoded off the main thread
const bitmap = (u) => (window.createImageBitmap ? fetch(u).then((r) => r.blob()).then((b) => createImageBitmap(b, { imageOrientation: 'flipY' })) : new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = u; }));
let streetP = null; const paintStreet = () => streetP || (streetP = Promise.all([bitmap(phone ? 'img/street-s.webp' : 'img/street.webp'), bitmap('img/skyline.webp')]));
function walk() {
  const host = $('#walk'), cv = $('canvas', host), st = $('.stick', host), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(16, 1, 0.1, 40), L = lights(scene, { size: 1.7, at: [0, 0.9, 0] }); let a = null, n = -1, ph = 0, x = 0, vis = 0, pxm = 300;
  // the street in depth: the near pavement under the walker, the road, and the tenements across it about 80 m off, with the city behind in the haze
  const tx = (c, rx, ry, flip = true) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.flipY = flip; t.repeat.set(rx, ry); return t; }, DH = 80, HW = 75;
  const flat = (w, d, mat, z, y = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI / 2; m.position.set(0, y, z); m.receiveShadow = true; scene.add(m); return m; };
  const pv = tx(document.createElement('canvas'), 10, 1, false), as = tx(document.createElement('canvas'), 40, 26);
  texReady.then(() => { pv.image = pavement(); pv.needsUpdate = true; send(pv); as.image = asphalt(); as.needsUpdate = true; send(as); });
  flat(36, 4.8, new THREE.MeshStandardMaterial({ map: pv, roughness: 0.92 }), 0.6); flat(160, DH, new THREE.MeshStandardMaterial({ map: as, roughness: 0.85 }), -1.8 - DH / 2, -0.004);
  for (const z of [-1.97, -2.12]) flat(160, 0.08, new THREE.MeshStandardMaterial({ color: '#d7a522', roughness: 0.75 }), z, 0.001);
  const back = (w, h, z, y0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, depthWrite: false, fog: false })); m.position.set(0, y0 + h / 2, z); m.renderOrder = -1; scene.add(m); return m; };
  const houses = back(HW * 3, 16, -DH - 1.8, 0), city = back(2142, 150, -900, -2); houses.visible = city.visible = false;
  const put = (id) => { if (a) scene.remove(a.group); a = makePerson(id); a.group.rotation.y = 0.86; scene.add(a.group); n = -1; }; put(front); walkers.push(put);
  paintStreet().then(([h, f]) => { for (const [m, i, r] of [[houses, h, 3], [city, f, 3]]) { const t = new THREE.Texture(i); t.flipY = !(typeof ImageBitmap !== 'undefined' && i instanceof ImageBitmap); t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.set(r, 1); t.anisotropy = 4; send(t); m.material.map = t; m.material.needsUpdate = true; m.visible = true; } });
  const card = $('#k-card'), dots = $('#k-dots'); dots.innerHTML = TRIPS.map((t, i) => `<button type="button" data-i="${i}" aria-label="Go to ${esc(t.to)}"></button>`).join(''); const run = () => host.offsetHeight - innerHeight;
  dots.onclick = (e) => { const b = e.target.closest('button'); if (b) scrollTo({ top: host.offsetTop + run() * ((+b.dataset.i + 0.45) / 5), behavior: reduced ? 'auto' : 'smooth' }); };
  function trip(i) { const T = TRIPS[i], first = n < 0; n = i; host.style.setProperty('--sky', T.sky); host.classList.toggle('night', !!T.night); L.a.color.setRGB(...(T.night ? [0.42, 0.46, 0.7] : [0.95, 0.93, 0.92])); L.d.color.setRGB(...(T.night ? [1, 0.78, 0.52] : [1, 0.95, 0.89])); L.d.intensity = T.night ? 1.3 : 2.6; houses.material.color.setRGB(...(T.night ? [0.3, 0.32, 0.5] : [1, 1, 1])); city.material.color.setRGB(...(T.night ? [0.25, 0.25, 0.45] : [1, 1, 1])); SLOTS.forEach((s, k) => setTimeout(() => { if (n === i) a.wear(s, T.w[s]); }, first || reduced ? 0 : k * 90));
    const ids = SLOTS.map((s) => T.w[s]).filter(Boolean); card.classList.add('swap'); setTimeout(() => { card.innerHTML = `<h3>To ${esc(T.to)}</h3><p>${esc(T.say)}</p><ul>${ids.map((d) => `<li><a href="piece.html?id=${d}">${esc(piece(d).name)}</a> <b>${money(piece(d).price)}</b></li>`).join('')}</ul><div class="row"><button type="button" class="btn" data-all>Wear all of it, ${money(ids.reduce((q, d) => q + piece(d).price, 0))}</button><a class="btn line" href="${lookLink(a.p.id, T.w)}">Change something</a></div>`; $('#k-clock').textContent = T.at; card.classList.remove('swap'); }, first ? 0 : 160); [...dots.children].forEach((b, k) => b.setAttribute('aria-current', String(k === i))); }
  card.addEventListener('click', (e) => { if (e.target.closest('[data-all]')) addToBag(SLOTS.map((s) => TRIPS[n].w[s]).filter(Boolean).map((id) => ({ id }))); });
  const wv = view(cv, { scene, camera: cam, live: true, resize(v) { const H = small ? 2.5 : 2.55, D = H / 2 / Math.tan((16 * Math.PI) / 360); cam.position.set(0, 0.55, D); cam.lookAt(0, H / 2 - 0.24, 0); cam.far = 2000;
    // the walker keeps the frame they had in the old, shorter canvas; the canvas now reaches the top so the houses and sky fit above
    const F = v.ch, oh = Math.min(F, phone ? innerHeight * 0.64 : Math.min(innerHeight * 0.78, 800)), ob = phone ? 172 : 6; cam.aspect = v.cw / oh; cam.setViewOffset(v.cw, oh, 0, -(F - ob - oh), v.cw, F); cam.updateProjectionMatrix(); pxm = oh / H; }, tick(t, dt) {
    const p = clamp((scrollY - host.offsetTop) / Math.max(1, run())), i = Math.min(4, (p * 5) | 0); if (i !== n) trip(i); const want = p * 15, d = want - ph; ph = damp(ph, want, 9, dt); vis = damp(vis, clamp(Math.abs(d) * 14), 6, dt);
    stride(a.b, ph, a.goal, mix(0.25, 1, vis)); if (vis < 0.04) { a.strike('stand', 6); a.smile('smile'); } else { a.name = 'walk'; a.speed = 26; } a.look(0.35, 0.05); a.update(t, dt); x = ph * a.b.hip * 0.34 * 3.57 * pxm * 0.92; const m = x / pxm; pv.offset.x = m / 3.6; as.offset.x = m / 4; if (houses.material.map) houses.material.map.offset.x = (m * 2.2) / HW; if (city.material.map) city.material.map.offset.x = (m * 0.6) / 714; } });
  // the clothes for all five trips are cut and printed now, while nobody is looking, not one trip at a time on the way past
  (async () => { const me = a, was = {}; SLOTS.forEach((s) => { was[s] = a.worn[s]?.id || null; }); for (const T of TRIPS) for (const s of SLOTS) { if (n >= 0 || a !== me) return; if (T.w[s]) { a.wear(s, T.w[s]); await idleTick(); } } if (n < 0 && a === me) { a.outfit(was); await wv.warm(); } })(); void st;
}

/* ---------- 5. lights out ---------- */
async function night() {
  $('#night').style.setProperty('--wp', `url(${new URL('img/c-paper.webp', location.href).href})`);     // wallpaper() in scenery.js painted it
  const host = $('#night'), cv = $('canvas', host), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(13, 1, 1, 60), cord = $('#n-cord'); lights(scene, { size: 4, at: [0, 0.9, 0], crowd: true }); let lit = false, tm = 0;
  const cast = await crowd(PEOPLE, (p) => { const a = makePerson(p.id); a.outfit({}); scene.add(a.group); a.strike('quiet').snap(); a.dark(true); return a; });
  function set(on) { lit = on; host.classList.toggle('lit', on); cord.setAttribute('aria-pressed', String(on)); $('#n-say').textContent = on ? 'Do you mind?' : 'Somebody get the light'; clearTimeout(tm); cast.forEach((a, i) => { a.dark(!on); if (on) { a.strike('bare', 14).smile('oh'); if (!reduced) setTimeout(() => a.jump(1.5), i * 35); } else { a.strike('quiet', 6).smile(); } }); if (on) tm = setTimeout(() => { if (lit) cast.forEach((a, i) => setTimeout(() => a.strike(['wave', 'shrug', 'hips', 'proud', 'wave', 'hips'][i], 5).smile('laugh'), i * 90)); }, 1900); }
  let y0 = null, pulled = 0; cord.addEventListener('pointerdown', (e) => { y0 = e.clientY; pulled = 0; cord.setPointerCapture(e.pointerId); }); cord.addEventListener('pointermove', (e) => { if (y0 === null) return; pulled = clamp(e.clientY - y0, 0, 90); cord.style.setProperty('--p', pulled + 'px'); }); const let0 = () => { if (y0 === null) return; y0 = null; cord.style.setProperty('--p', '0px'); }; cord.addEventListener('pointerup', let0); cord.addEventListener('pointercancel', let0); cord.addEventListener('click', () => set(!lit));
  view(cv, { scene, camera: cam, live: true, half: true, resize(v) { const asp = v.w / v.h, two = small, H = two ? 3.9 : Math.max(2.5, 5.2 / asp), W = H * asp, D = H / 2 / Math.tan((13 * Math.PI) / 360); cam.position.set(0, H / 2 + 0.1, D); cam.lookAt(0, H / 2 - 0.06, 0); cast.forEach((a, i) => { if (two) { const r = i % 2, c = (i / 2) | 0; a.group.position.set((c - 1) * W * 0.31 + (r ? W * 0.1 : -W * 0.06), r ? 1.05 : 0, r ? -1.4 : 0); } else a.group.position.set((i - 2.5) * Math.min(1.06, W / 6.3), 0, 0); }); v.H = H; v.W = W; }, tick(t, dt, v) { const r = cv.getBoundingClientRect(), px = ((pointer.x - r.left) / r.width - 0.5) * v.W, py = (0.5 - (pointer.y - r.top) / r.height) * v.H + v.H / 2; cast.forEach((a) => { const d = a.group.position; a.look(clamp((px - d.x) * 0.9, -1, 1), clamp((py - d.y - a.b.headY) * 0.9, -1, 1)); a.update(t, dt); }); } });
  window.__night = set;
}

if (live) {
  // every scene further down is built while the page is idle, one at a time, so scrolling to it never waits for its people or its shaders;
  // if someone gets there first, it is built then
  const once = (f) => { let p = null; return () => p || (p = Promise.resolve().then(f)); }, B = [['#mixup', once(mixup)], ['#wash', once(wash)], ['#walk', once(walk)], ['#night', once(night)]];
  const idle = () => new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(() => r(), { timeout: 400 }) : setTimeout(r, 30)));
  turntable(); B.forEach(([s, f]) => near($(s), f)); go(); paintStreet();
  (async () => { await allReady(); for (const [, f] of B) { await idle(); await f(); await allReady(); } await idle(); await prime(); })();
  if (isReel) (async () => { const T = window.__turn, to = (s, o = 0) => scrollTo({ top: $(s).offsetTop + o * innerHeight, behavior: 'smooth' }); await wait(1800); for (const i of [2, 3]) { T.settle(i); await wait(1300); } T.toggle(); await wait(2600); T.toggle(); await wait(900); to('#mixup'); await wait(2600); const b = $$('#m-grid button'); b[0].click(); await wait(600); b[1].click(); await wait(1500); to('#wash'); await wait(1900); $('#w-spin').click(); await wait(1800); window.__wash.pull(0); await wait(1500); const top = $('#walk').offsetTop, h = $('#walk').offsetHeight - innerHeight; scrollTo({ top, behavior: 'smooth' }); await wait(900); const t0 = performance.now(); await new Promise((r) => { const f = (n) => { const k = Math.min(1, (n - t0) / 9000); scrollTo(0, top + h * k); if (k < 1) requestAnimationFrame(f); else r(); }; requestAnimationFrame(f); }); to('#night'); await wait(2200); window.__night(true); })();
} else {
  toast('Your browser can’t show the people moving, so here they are standing still.');
  // without 3D the street is the painted row, flat, with one neighbour standing in front of it
  Promise.resolve({ url: phone ? 'img/street-s.webp' : 'img/street.webp' }).then((h) => { const e = $('#walk .houses'); e.style.cssText = `display:block;height:78%;background-image:url(${h.url});background-size:auto 100%`; const i = new Image(); i.src = `img/p-${PEOPLE[3].id}.webp`; i.alt = ''; i.className = 'nogl-person'; i.style.cssText = 'height:46%;bottom:9%'; $('#walk .stick').append(i); });
}
