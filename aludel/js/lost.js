// A bottle on its side.
import { $, phone, drag, leave } from './core.js';
import { SCENTS } from './data.js';
import { show, open, act, play, touch } from './show.js';
const el = $('.spill'); let up = false, rz = -1.78, f = null; $('.up').addEventListener('click', () => { if (up) return; up = true; if (f) f.push(8); touch(); setTimeout(() => leave('./'), show.stage ? 1300 : 0); });
if (await open(2)) {
  f = new show.Flask({ ...SCENTS[2], level: 0.36 }); f.lines = ['Not', 'Found']; f.small = 'Évora, 404 ml'; let roll = 0; drag(el, { start: e => !e.target.closest('a,button'), move: dx => { roll += dx * 0.004; f.push(dx * 0.04); touch(); } });
  act(el, (r, dt, t) => { const ph = phone(), w = r.width, h = r.height; rz += ((up ? 0 : -1.78 + Math.sin(t * 0.9) * 0.02) - rz) * Math.min(1, dt * 4); f.step(dt); const bh = ph ? Math.min(h * 0.42, w * 0.95) : h * 0.72, lie = Math.min(1, -rz / 1.78); return { env: [2, 2, 0], sill: ph ? 0.2 : 0.17, flasks: [{ x: ph ? w * (0.5 - 0.42 * lie) : w * (0.72 - 0.25 * lie), y: h * (ph ? 0.88 : 0.9) - bh * 0.28 * lie, h: bh, rz, ry: roll, st: f }] }; }); play();
}
