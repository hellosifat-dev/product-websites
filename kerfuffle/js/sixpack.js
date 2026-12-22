// Six cans in a carton. Choose one, change it, write on it, turn the lot, send it off.
import * as THREE from '../vendor/three.min.js';
import { $, $$, reduced, phone, clamp, mix, store, esc, initForm, drag, tink, wear, worn } from './core.js';
import { FLAVOURS, PACK } from './data.js';
import { st, wake, openStage, run, glance } from './stage.js';

const want = FLAVOURS.findIndex(f => f.id === new URLSearchParams(location.search).get('f')), mine = store.get('name', ''); let pack = store.get('pack', null); if (!Array.isArray(pack) || pack.length !== 6) pack = [0, 1, 2, 3, 0, 1].map(f => ({ f, n: '' })); pack = pack.map(p => ({ f: clamp(p.f | 0, 0, 3), n: String(p.n || '').slice(0, 12) })); if (want >= 0) pack.forEach(p => { p.f = want; }); if (mine && pack.every(p => !p.n)) pack.forEach(p => { p.n = mine; });
const slots = $$('.slots button'), picks = $$('.pick button'), inp = $('#kn'), hint = $('.k-hint'), cans = []; let cur = 0, qty = 1, yaw = -0.5, vy = 0.5, stir = 0, carton = null;
const gbp = v => '£' + v.toFixed(2);
function paint() {
  slots.forEach((b, i) => { const f = FLAVOURS[pack[i].f]; b.style.setProperty('--c', f.g); b.style.setProperty('--k', f.d); $('span', b).textContent = pack[i].n || f.lines[0]; b.setAttribute('aria-pressed', i === cur); b.setAttribute('aria-label', `Can ${i + 1}, ${f.name}${pack[i].n ? ', for ' + pack[i].n : ''}`); }); picks.forEach((b, k) => b.setAttribute('aria-pressed', k === pack[cur].f)); $$('.box .still').forEach((e, i) => { e.src = `img/can-${pack[i].f}.webp`; }); $('.kn-n').textContent = cur + 1; if (document.activeElement !== inp) inp.value = pack[cur].n;
  const n = FLAVOURS.map((f, k) => pack.filter(p => p.f === k).length); $('.o-list').replaceChildren(...FLAVOURS.map((f, k) => [f, n[k]]).filter(v => v[1]).map(([f, k]) => { const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('span'); a.textContent = f.name; b.textContent = k * qty; li.append(a, b); return li; }));
  const post = qty >= PACK.free ? 0 : PACK.post, names = [...new Set(pack.map(p => p.n).filter(Boolean))]; $('.o-sum').innerHTML = `${gbp(qty * PACK.six + post)}<small>${post ? `With ${gbp(post)} postage. Two packs go free.` : 'Postage is on us.'}${names.length ? ` Written on: ${esc(names.join(', '))}.` : ''}</small>`; $('.q-n').textContent = qty; store.set('pack', pack);
}
const dress = i => { const c = cans[i]; if (c) { c.set(pack[i].f, pack[i].n); c.thud(3); wake(); } }, choose = i => { cur = i; inp.value = pack[i].n; paint(); tink(500 + i * 80, 0.06); wake(); };
slots.forEach((b, i) => b.addEventListener('click', () => choose(i))); picks.forEach((b, k) => b.addEventListener('click', () => { pack[cur].f = k; wear(k); dress(cur); paint(); tink(640 + k * 80, 0.06); if (carton) carton.paint(); }));
let tm; inp.addEventListener('input', () => { pack[cur].n = inp.value.trim().slice(0, 12); paint(); clearTimeout(tm); tm = setTimeout(() => dress(cur), 60); });
$('.k-mix').addEventListener('click', () => { [0, 1, 2, 3, 0, 2].forEach((f, i) => { pack[i].f = f; setTimeout(() => dress(i), i * 60); }); paint(); }); $('.k-all').addEventListener('click', () => { const p = pack[cur]; pack.forEach((q, i) => { q.f = p.f; q.n = p.n; setTimeout(() => dress(i), i * 60); }); paint(); });
$('.q-less').addEventListener('click', () => { qty = Math.max(1, qty - 1); paint(); }); $('.q-more').addEventListener('click', () => { qty = Math.min(12, qty + 1); paint(); });
const form = $('#order'); initForm(form, d => { form.innerHTML = `<h2 tabindex="-1">Packed. Nobody ran.</h2><p>${qty === 1 ? 'One pack' : qty + ' packs'} for ${esc(d.get('name'))}, to ${esc(d.get('street'))}, ${esc(d.get('post').toUpperCase())}. We would write to ${esc(d.get('email'))} when it leaves the harbour.</p><p>${stir > 1 ? 'You shook the pack quite a lot, so we would let it settle for a day first. ' : ''}Leave it standing for an hour before you open one.</p><p>This is a demonstration site, so nothing was ordered or charged.</p>`; $('h2', form).focus(); });
paint(); wear(pack[0].f);
drag($('.k-stage'), { move: dx => { yaw += dx * 0.009; vy = dx * 0.28; stir = Math.min(3, stir + Math.abs(dx) / 2600); cans.forEach((c, i) => { c.p = clamp(stir / 2); if (Math.abs(dx) > 12) c.knock(dx * 2 * (i % 2 ? 1 : 0.6), 0); }); if (stir > 1) hint.textContent = 'Easy. Those have to travel.'; wake(); } });

class Carton {
  constructor(scene) {
    this.g = new THREE.Group(); this.c = Object.assign(document.createElement('canvas'), { width: 1024, height: 300 }); this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; const face = new THREE.MeshStandardMaterial({ map: this.t, roughness: 0.75 }); this.m = new THREE.MeshStandardMaterial({ roughness: 0.8 }); const add = (w, h, d, x, y, z, mat) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); q.position.set(x, y, z); this.g.add(q); };
    const X = 6.5, Z = 4.36, T = 0.06, h = 1.25; add(X, T, Z, 0, -0.03, 0, this.m); const f = [this.m, this.m, this.m, this.m, face, face]; add(X, h, T, 0, h / 2, Z / 2, f); add(X, h, T, 0, h / 2, -Z / 2, f); const s = [face, face, this.m, this.m, this.m, this.m]; add(T, h, Z, X / 2, h / 2, 0, s); add(T, h, Z, -X / 2, h / 2, 0, s);
    const p = new THREE.Shape(); p.moveTo(-X / 2, 0); p.lineTo(X / 2, 0); p.lineTo(X / 2, 1.25); p.lineTo(1.7, 4.3); p.quadraticCurveTo(1.5, 4.75, 1.1, 4.75); p.lineTo(-1.1, 4.75); p.quadraticCurveTo(-1.5, 4.75, -1.7, 4.3); p.lineTo(-X / 2, 1.25); const o = new THREE.Path(); o.absellipse(0, 4.28, 0.95, 0.24, 0, Math.PI * 2, true); p.holes.push(o); const H = new THREE.Mesh(new THREE.ExtrudeGeometry(p, { depth: 0.07, bevelEnabled: false, curveSegments: 20 }), this.m); H.position.z = -0.035; this.g.add(H); scene.add(this.g); this.paint();
  }
  paint() { const f = FLAVOURS[worn()], x = this.c.getContext('2d'); x.fillStyle = f.s; x.fillRect(0, 0, 1024, 300); x.fillStyle = f.f; for (let i = 0; i < 13; i++) { x.beginPath(); x.arc(i * 86, 306, 52, 0, 7); x.fill(); } x.font = '136px Chango, sans-serif'; x.textAlign = 'center'; x.fillText('Kerfuffle', 512, 172); this.t.needsUpdate = true; this.m.color.set(f.s); }
}
const bar = await openStage();
if (bar) {
  pack.forEach((p, i) => cans.push(Object.assign(bar.add(p.f, { small: true, name: p.n }), { shadow: 0, up: 0 }))); carton = new Carton(bar.scene); const sh = new THREE.Mesh(bar.disc, new THREE.MeshBasicMaterial({ map: bar.blob, transparent: true, depthWrite: false, color: 0, opacity: 0.5 })); sh.renderOrder = -2; bar.scene.add(sh); const box = $('.k-stage .box'); let last = -1;
  st.on.push((dt, t) => {
    yaw += vy * dt; vy *= Math.exp(-dt * 1.8); if (cur !== last) { last = cur; const back = cur < 3; const to = back ? Math.PI : 0, off = (cur % 3 - 1) * (back ? -0.22 : 0.22), g = to - off; yaw = yaw - Math.round((yaw - g) / 6.2832) * 6.2832; cans.goal = g; vy = 0; cans.ease = 1; }
    if (cans.ease > 0 && Math.abs(vy) < 0.6) { yaw += (cans.goal + 0.0 - yaw) * Math.min(1, dt * 3.4); cans.ease -= dt * 0.6; } else if (Math.abs(vy) >= 0.6) cans.ease = 0; stir = Math.max(0, stir - dt * 0.04);
    const r = box.getBoundingClientRect(), tilt = 0.34, h = Math.min(r.height * 0.82, r.width * 0.56), R = h / 3.608, cx = r.left + r.width / 2, cy = r.top + r.height / 2, c = Math.cos(yaw), s = Math.sin(yaw), ct = Math.cos(tilt), sn = Math.sin(tilt); const put = (lx, ly, lz) => { const x = lx * c + lz * s, z = -lx * s + lz * c; return [x * R, (ly * ct - z * sn) * R, (ly * sn + z * ct) * R]; };
    cans.forEach((q, i) => { q.up += ((i === cur ? 1 : 0) - q.up) * Math.min(1, dt * 8); const [x, y, z] = put((i % 3 - 1) * 2.08, q.up * 0.95, i < 3 ? -1.08 : 1.08); q.x = cx + x; q.y = cy - y; q.z = z; q.h = h; q.rx = tilt; q.ry = yaw + (i < 3 ? Math.PI : 0); q.p = clamp(stir / 2); glance(q, dt); });
    const [x, y, z] = put(0, -1.804, 0); carton.g.position.set(cx + x - bar.W / 2, bar.H / 2 - cy + y, z); carton.g.scale.setScalar(R); carton.g.rotation.set(tilt, yaw, 0); carton.g.visible = sh.visible = r.bottom > -200 && r.top < innerHeight + 200; sh.position.set(cx - bar.W / 2, bar.H / 2 - cy - h * 0.62, -h); sh.scale.set(h * 1.5, h * 0.5, 1);
  });
  await run();
}
if (location.hostname === 'site.test') Object.assign(window, { __cans: cans, __pack: () => pack });
