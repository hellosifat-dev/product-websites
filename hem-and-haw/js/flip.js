// The cut page: three flaps on one spine, each turned by hand. 9 x 4 x 6 outfits.
import { $, $$, REDUCE, clamp, easeIO, onScreen } from './core.js';
import { PIECES, piece, eur } from './data.js';
import { bag } from './bag.js';
const book = $('.cut-book');
if (book) {
  const sets = { top: PIECES.filter(p => p.cut === 'top' && p.id !== 'slip'), bottom: PIECES.filter(p => p.cut === 'bottom' && p.id !== 'dungarees'), feet: PIECES.filter(p => p.cut === 'feet') }, rows = [];
  const pic = p => `<img src="img/${innerWidth < 800 ? 'm/' : ''}${p.id}.webp" alt="${p.name}" draggable="false">`, words = p => `<b>${p.name}</b><span>${eur(p.price)}</span>`, tint = p => p.look.paper;
  const sum = () => { const ps = rows.map(r => r.list[r.i]); $('.mix-sum').textContent = eur(ps.reduce((n, p) => n + p.price, 0)); $('.mix-names').textContent = ps.map(p => p.name).join(', '); };
  for (const [k, list] of Object.entries(sets)) {
    const el = $('.cut-' + k, book), L = $('.cut-l', el), R = $('.cut-r', el), leaf = $('.leaf', el), F = $('.leaf-f', el), B = $('.leaf-b', el), r = { el, list, i: k === 'top' ? 4 : 1, busy: false }; rows.push(r); const N = list.length, at = i => list[(i + N) % N];
    const set = (e, p, html) => { e.innerHTML = html(p); e.style.background = tint(p); e.style.color = p.look.ink; };
    const rest = () => { set(L, at(r.i), words); set(R, at(r.i), pic); leaf.hidden = true; L.hidden = false; sum(); };
    // dir 1: the right flap goes left. dir -1: it comes back.
    const arm = dir => { r.dir = dir; const n = at(r.i + dir); if (dir > 0) { set(F, at(r.i), pic); set(B, n, words); set(R, n, pic); } else { set(F, n, pic); set(B, at(r.i), words); set(L, n, words); } leaf.hidden = false; };
    const pose = t => { r.t = t; const a = r.dir > 0 ? t : 1 - t; leaf.style.transform = `rotateY(${-180 * a}deg) skewY(${Math.sin(a * Math.PI) * -3}deg)`; leaf.style.setProperty('--sh', Math.sin(a * Math.PI)); F.style.visibility = a < .5 ? 'visible' : 'hidden'; B.style.visibility = a < .5 ? 'hidden' : 'visible'; };
    const finish = (ok, ms = 420) => new Promise(res => { const a = r.t, b = ok ? 1 : 0, t0 = performance.now(), step = now => { const q = clamp((now - t0) / ms); pose(a + (b - a) * easeIO(q)); if (q < 1) requestAnimationFrame(step); else { if (ok) r.i = (r.i + r.dir + N) % N; rest(); r.busy = false; res(); } }; if (REDUCE) ms = 1; requestAnimationFrame(step); });
    r.turn = (dir, ms) => { if (r.busy) return Promise.resolve(); r.busy = true; arm(dir); pose(0); return finish(true, ms); }; rest();
    let g = null;
    el.addEventListener('pointerdown', e => { if (r.busy || e.button || e.target.closest('button')) return; g = { x: e.clientX, y: e.clientY, id: e.pointerId, on: false, left: e.clientX < el.getBoundingClientRect().left + el.offsetWidth * (innerWidth < 800 ? .3 : .5) }; });
    el.addEventListener('pointermove', e => { if (!g || g.id !== e.pointerId) return; const dx = e.clientX - g.x; if (!g.on) { if (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(e.clientY - g.y)) return; g.on = true; r.busy = true; el.setPointerCapture(e.pointerId); arm(dx < 0 ? 1 : -1); } pose(clamp(-dx * r.dir / (el.offsetWidth * .7))); });
    const up = e => { if (!g || g.id !== e.pointerId) return; const k = g; g = null; if (k.on) finish(r.t > .25 && e.type === 'pointerup', 300); else if (e.type === 'pointerup' && Math.hypot(e.clientX - k.x, e.clientY - k.y) < 8) r.turn(k.left ? -1 : 1); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    $('.cut-prev', el).onclick = () => r.turn(-1); $('.cut-next', el).onclick = () => r.turn(1);
  }
  $('.mix-shuffle').onclick = async () => { await Promise.all(rows.map(async (r, j) => { const n = 2 + j + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) await r.turn(1, 170 + i * 45); })); };
  $('.mix-buy').onclick = () => bag.add(rows.map(r => r.list[r.i].id), null, $('.cut-r', rows[0].el));
  // arrives already riffling, once
  let ran = REDUCE; onScreen(book, v => { if (v && !ran) { ran = true; rows.forEach((r, j) => setTimeout(() => r.turn(1, 620), 160 + j * 190)); } }, '-25% 0px');
}
