// The five pieces: all of them on one floor, at one scale. Scrolling walks you along the row.
import { $, $$, look, onLook, gbp, price, reduced, spin } from './core.js';
import { World, THREE, hasGL, damp, clamp } from './world.js';
import { Piece, SIZE } from './pieces.js';
import { ITEMS } from './data.js';
import { Eye, where, phone } from './eye.js';

const secs = $$('.ln'), X = { chair: -2.95, stool: -2.15, table: -.6, shelves: 1.25, daybed: 3.15 }, V = (x, y, z) => new THREE.Vector3(x, y, z);
const prices = () => $$('[data-price]').forEach((e) => { const i = ITEMS.find((q) => q.id === e.dataset.price); e.textContent = (i.size ? 'From ' : '') + gbp(price(i.id, { wood: look.wood, cloth: look.cloth })); }); prices(); onLook(prices);
if (hasGL()) {
  const W = new World($('#c'), { shadow: 4.4 }); window.__w = W; W.setWood(look.wood, true); W.setCloth(look.cloth, true); onLook((l) => { W.setWood(l.wood); W.setCloth(l.cloth); });
  const P = ITEMS.map((i, n) => { const p = new Piece(i.id, W); p.root.position.x = X[i.id]; p.n = n; p.u2 = 0; p.yaw = 0; W.scene.add(p.root); return p; });
  // a chalked rule along the floor, one tick every ten centimetres
  const c = document.createElement('canvas'); c.width = 4096; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#2B45D4'; g.font = '600 46px "Albert Sans",sans-serif'; g.textAlign = 'center'; for (let i = 0; i <= 80; i++) { const x = 48 + i * 50; g.fillRect(x - 2, 0, i % 10 ? 4 : 7, i % 10 ? (i % 5 ? 22 : 38) : 60); if (i % 10 === 0) g.fillText(i ? `${i / 10} m` : '0', x, 112); } g.fillRect(46, 0, 4004, 6);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; const rule = new THREE.Mesh(new THREE.PlaneGeometry(8.19, .256), new THREE.MeshBasicMaterial({ map: tx, transparent: true, toneMapped: false, depthWrite: false })); rule.rotation.x = -Math.PI / 2; rule.position.set(.1, .002, .86); W.scene.add(rule);
  let drop = reduced ? 1 : 0; const want = () => { const [i, k] = where(secs), m = phone.matches; if (i === 0 || i === secs.length - 1) { const e = i > 0; return { t: V(.12, .7, 0), w: 8, h: 2, az: e ? -14 : 10, el: e ? 16 : 8, x: 0, y: m ? -.3 : -.42, pin: e ? $('.sum .spot') : null, fw: m ? 1.02 : .94, fh: .5, hour: e ? 16.6 : 10.5, tint: e ? '#D1C9E4' : '#C9D6E8', i: -1 }; } const q = ITEMS[i - 1], s = SIZE[q.id]; return { t: V(X[q.id], s[1] * .5, 0), w: s[0] * 1.15 + .2, h: s[1] * 1.15, az: 22 - k * 44, el: 11, x: m ? 0 : .34, y: m ? -.36 : 0, fw: m ? .86 : .56, fh: m ? .42 : .72, hour: 10.5 + i, tint: q.tint, i: i - 1 }; };
  const eye = new Eye(W, want()), sp = spin($('#stage'), W, { tap: (e) => { const h = W.ray(e.clientX, e.clientY).intersectObjects(P.map((p) => p.root), true)[0]; if (!h) return; let o = h.object; while (o.parent !== W.scene) o = o.parent; const p = P.find((q) => q.root === o); if (p.n === eye.i) { p.knock(2.4); W.wake(); } else secs[p.n + 1].scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); } }); eye.i = -1;
  W.onTick((dt) => { const w = want(); let b = eye.tick(dt, w, 4); if (w.i !== eye.i) { eye.i = w.i; sp.yaw = 0; } if (drop < 1) { drop = Math.min(1, drop + dt / 1.5); P.forEach((p, n) => { const k = clamp((drop - n * .1) / .5); p.arrive(k); }); b = true; } for (const p of P) { const ox = w.i >= 0 && p.n < w.i ? -.66 * w.w / w.fw : 0; p.ox = damp(p.ox || 0, ox, reduced ? 1e3 : 5, dt); if (Math.abs(p.ox - ox) > .003) b = true; p.root.position.x = X[p.id] + p.ox; const y = p.n === w.i ? sp.yaw : 0; p.yaw = damp(p.yaw, y, 9, dt); if (Math.abs(p.yaw - y) > .002) b = true; p.root.rotation.y = p.yaw; if (p.settle(dt)) b = true; } W.aimSun(w.t.x * .75, .3, 0); return b; });
  addEventListener('scroll', () => W.wake(), { passive: true }); addEventListener('resize', () => W.wake());
} else ITEMS.forEach((i, n) => { secs[n + 1].style.backgroundImage = `url(img/${i.id}.webp)`; });
