// A tape measure you pull out of its case. The number at the mouth of the case is your size.
import { $, onFrame, kick, store, REDUCE, clamp } from './core.js';
const CHEST = [[86, 'XS'], [94, 'S'], [102, 'M'], [110, 'L'], [999, 'XL']], KIND = { chest: { min: 76, max: 124, start: 98, of: v => CHEST.find(c => v < c[0])[1], unit: 'around the chest', step: 10 }, foot: { min: 22, max: 29, start: 25, of: v => clamp(Math.round(v * 1.5 + 2), 36, 44), unit: 'heel to toe', step: 1 } };
export function tape(box) {
  const K = KIND[box.dataset.kind], strip = $('.strip', box), tab = $('.tab', box), range = $('input', box), out = $('.tape-cm', box), big = $('.tape-size', box), run = $('.tape-run', box), saved = store.get('size', {})[box.dataset.kind + 'Cm']; let to = saved || K.start, v = REDUCE ? to : 0, s = 0, px = 5, shown = '', drag = null, seen = false;
  const size = () => { px = run.clientWidth / (K.max + (K.step > 1 ? 4 : .6)); strip.style.setProperty('--cm', px + 'px'); strip.innerHTML = Array.from({ length: Math.floor((K.max + 2) / K.step) }, (_, i) => `<i style="right:${(i + 1) * K.step * px}px">${(i + 1) * K.step}</i>`).join(''); kick(); };
  const save = () => { const m = store.get('size', {}); m[box.dataset.kind + 'Cm'] = Math.round(to * 10) / 10; if (box.dataset.kind === 'chest') m.size = K.of(to); else m.shoe = K.of(to); store.set('size', m); dispatchEvent(new Event('size')); };
  const draw = () => { strip.style.width = Math.max(0, v * px) + 'px'; tab.style.transform = `translateX(${v * px}px)`; const c = clamp(v, 0, K.max); out.textContent = (K.step > 1 ? Math.round(c) : c.toFixed(1)) + ' cm'; const n = v < K.min - 1 ? '' : String(K.of(c)); if (n !== shown) { shown = n; big.textContent = n || '?'; if (!REDUCE) big.animate([{ transform: 'scale(1.16,.84)' }, { transform: 'scale(.96,1.05)' }, { transform: 'none' }], { duration: 320, easing: 'ease-out' }); } };
  new ResizeObserver(size).observe(run); size(); range.min = K.min; range.max = K.max; range.step = K.step > 1 ? 1 : .1; range.value = to; new IntersectionObserver(e => { if (e.at(-1).isIntersecting) { seen = true; kick(); } }, { rootMargin: '-15% 0px' }).observe(box);
  range.oninput = () => { to = +range.value; save(); kick(); };
  tab.addEventListener('pointerdown', e => { drag = { x: e.clientX, v }; tab.setPointerCapture(e.pointerId); box.classList.add('pulling'); });
  tab.addEventListener('pointermove', e => { if (!drag) return; const w = drag.v + (e.clientX - drag.x) / px, over = Math.max(0, w - K.max); v = Math.max(0, Math.min(w, K.max) + over * .2); to = clamp(v, K.min, K.max); s = 0; range.value = to; draw(); });
  const up = () => { if (!drag) return; drag = null; box.classList.remove('pulling'); save(); kick(); }; tab.addEventListener('pointerup', up); tab.addEventListener('pointercancel', up);
  $('.snap', box).onclick = () => { seen = true; s = 0; const keep = to; to = 0; kick(); setTimeout(() => { to = keep; kick(); }, 700); };
  onFrame(() => { if (drag || !seen) return false; if (REDUCE) { v = to; draw(); return false; } s += (to - v) * .09; s *= .78; v += s; if (v < 0) { v = 0; s *= -.45; } draw(); if (Math.abs(s) < .003 && Math.abs(to - v) < .01) { v = to; draw(); return false; } return true; });
  draw();
}
