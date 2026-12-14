// Hold the two halves of the page together.
import { $, clamp, REDUCE } from './core.js';
const sec = $('.torn'), r = $('.torn-r'); let g = null, x = 0, y = 0; const set = () => { r.style.setProperty('--x', x + 'px'); r.style.setProperty('--y', y + 'px'); };
r.addEventListener('pointerdown', e => { g = { x: e.clientX - x, y: e.clientY - y }; r.setPointerCapture(e.pointerId); r.classList.add('held'); });
r.addEventListener('pointermove', e => { if (!g) return; x = e.clientX - g.x; y = e.clientY - g.y; set(); });
const up = () => { if (!g) return; g = null; r.classList.remove('held'); const gap = innerWidth * .06; if (Math.abs(x + gap) < gap * .9 && Math.abs(y + 26) < 60) { x = -gap; y = -26; set(); sec.classList.add('mended'); } else sec.classList.remove('mended'); };
r.addEventListener('pointerup', up); r.addEventListener('pointercancel', up);
