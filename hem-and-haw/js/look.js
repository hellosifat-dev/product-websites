// One look: laid flat, worn, or thrown on the bed. Every piece can be pushed around by hand.
import { $, $$, REDUCE } from './core.js';
import { look, piece, fit } from './pieces.js';
import { bag } from './bag.js';
const doll = $('.doll'), bits = $$('.bit', doll), dress = $('.dress'); let z = 20, worn = false;
const clear = () => bits.forEach(b => { b.style.removeProperty('--mx'); b.style.removeProperty('--my'); b.style.removeProperty('--mr'); b.style.zIndex = ''; });
const wear = on => { worn = on; clear(); doll.classList.toggle('is-flat', !on); dress.setAttribute('aria-pressed', on); dress.textContent = on ? 'Lay it flat' : 'Wear it'; };
dress.onclick = () => wear(!worn);
$('.toss').onclick = () => { if (worn) wear(false); bits.forEach(b => { b.style.setProperty('--mx', (Math.random() - .5) * .34); b.style.setProperty('--my', (Math.random() - .5) * .26); b.style.setProperty('--mr', (Math.random() - .5) * 130 + 'deg'); }); };
bits.forEach(b => {
  let g = null; const v = n => parseFloat(b.style.getPropertyValue(n)) || 0;
  b.addEventListener('pointerdown', e => { if (e.button) return; g = { x: e.clientX, y: e.clientY, mx: v('--mx'), my: v('--my'), on: false, id: e.pointerId }; });
  b.addEventListener('pointermove', e => { if (!g || g.id !== e.pointerId) return; const dx = e.clientX - g.x, dy = e.clientY - g.y; if (!g.on && Math.hypot(dx, dy) < 6) return; if (!g.on) { g.on = true; b.setPointerCapture(e.pointerId); b.classList.add('held'); b.style.zIndex = ++z; } const r = doll.getBoundingClientRect(); b.style.setProperty('--mx', g.mx + dx / r.width); b.style.setProperty('--my', g.my + dy / r.height); });
  const up = () => { if (g?.on) b.dataset.moved = 1; g = null; b.classList.remove('held'); }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
  b.onclick = () => { if (b.dataset.moved) { delete b.dataset.moved; return; } location.href = 'piece.html?id=' + b.dataset.id; };
});
$$('.bill li').forEach(li => { const b = bits.find(x => x.dataset.id === li.dataset.id), s = $('select', li), p = piece(li.dataset.id); s.value = fit(p); for (const [t, on] of [['pointerenter', 1], ['focusin', 1], ['pointerleave', 0], ['focusout', 0]]) li.addEventListener(t, () => b.classList.toggle('point', !!on)); });
$('.buy-all').onclick = e => bag.add(look(e.currentTarget.dataset.look).pieces.map(p => p.id), null, doll);
setTimeout(() => wear(true), REDUCE ? 0 : 900);
