// Two scenes that use the spray: the one that writes the notes hour by hour, and the last one on the page.
import { $, reduced, phone, clamp, hiss, mix } from './core.js';
import { SCENTS } from './data.js';
import { show, act, touch } from './show.js';

const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
export const inks = s => s.mist.map(rgb);
export const words = s => show.stage.script('w-' + s.id, s.notes);
// where the nozzle is, for a bottle standing at x, y with height h, turned by ry
export const nozzle = (x, y, h, ry) => [x + Math.sin(ry) * h * 0.066, y - h * 0.947];
export const WHEN = [['For the first ten minutes', 'The loud part. These jump out and leave.'], ['For the next three hours', 'The reason you bought it.'], ['Until you take your shirt off', 'What stays on a scarf.']];
export function readout(el, s, m) {
  const i = m < 0.6 ? 0 : m < 1.5 ? 1 : 2, key = s.id + i; if (el._k === key) return; el._k = key;
  $('.when', el).textContent = i === 2 ? `After that, up to ${s.hours} hours` : WHEN[i][0]; $('.why', el).textContent = WHEN[i][1]; $('.which', el).textContent = s.notes[i].join(' and ');
}

/* the last scene: press the pump and it writes */
export function initLast(el) {
  if (!el) return; const btn = $('.pump', el), say = $('.last-say', el);
  const LINES = [['Come and', 'smell it'], ['This is only', 'a screen'], ['Mind the cat', 'on the stairs']]; let k = 0, age = 0, seen = false, f = null;
  const spray = loud => { age = 0.001; if (f) { f.press = 1; f.push(1.5); } if (loud) hiss(); say.textContent = LINES[k].join(' '); touch(); };
  btn.addEventListener('click', () => { k = (k + 1) % 3; spray(true); });
  if (!show.stage) return; const i = +(el.dataset.env || 3), s = SCENTS[i], ph0 = phone(), geo = show.stage.script('last' + ph0, LINES.map(l => ph0 ? l : [l.join(' ')])), [ca, cb] = inks(s); f = new show.Flask(s); f.lines = ['Aludel']; f.small = 'Évora'; let m = 0;
  act(el, (r, dt, t) => {
    const ph = phone(), w = r.width, h = r.height, on = r.top < innerHeight * 0.55; if (on && !seen) { seen = true; spray(false); } if (seen) age += dt * (reduced ? 9 : 1); f.step(dt); m += (k - m) * Math.min(1, dt * 20);
    const bh = ph ? h * 0.34 : Math.min(h * 0.54, w * 0.4), x = w * 0.5, y = h * (ph ? 0.63 : 0.8), bw = ph ? w * 0.94 : Math.min(w * 0.84, h * 1.9), ry = Math.sin(t * 0.4) * 0.25;
    return { env: [i, i, 0], pad: 50, sill: ph ? 0.40 : 0.235, flasks: [{ x, y, h: bh, ry, st: f }], mist: { geo, age, m: Math.round(m), box: [(w - bw) / 2, ph ? h * 0.085 : h * 0.175 - bw * 0.25, bw, bw * 0.5], noz: nozzle(x, y, bh, ry), ca, cb, size: ph ? 2 : 2.7, loose: 0.08 } };
  });
}

/* the hour slider with its own bottle, on a perfume's page */
export function initHours(wrap, s) {
  const pin = $('.pin', wrap), slider = $('input[type=range]', wrap), read = $('.read', wrap), travel = () => wrap.offsetHeight - pin.offsetHeight; let age = 0, f = null;
  const at = () => clamp(-wrap.getBoundingClientRect().top / Math.max(1, travel())); slider.addEventListener('input', () => scrollTo(0, wrap.offsetTop + travel() * (0.12 + 0.76 * slider.value / 100)));
  const m = () => clamp((at() - 0.12) / 0.76) * 2; const sync = () => { if (document.activeElement !== slider) slider.value = m() * 50; readout(read, s, m()); }; addEventListener('scroll', sync, { passive: true }); sync();
  if (!show.stage) return; f = new show.Flask(s); f.lines = s.lines; const geo = words(s), [ca, cb] = inks(s); let seen = false;
  act(pin, (r, dt, t) => {
    const ph = phone(), w = r.width, h = r.height, v = m(); if (r.top < h * 0.4 && !seen) { seen = true; age = 0.001; f.press = 1; f.push(2); } if (seen) age += dt * (reduced ? 9 : 1); f.goal.level = mix(s.level, 0.2, v / 2); f.step(dt);
    const L = layout(w, h, ph), ry = ph ? 0 : 0.55 - v * 0.2; return { env: [s.env, s.env, 0], pan: (v - 1) * 0.03, sill: L.sill, flasks: [{ x: ph ? w * 0.5 : w * 0.25, y: L.y, h: L.h, ry, st: f }], mist: { geo, age, m: v, box: ph ? L.box : [w * 0.47, h * 0.14, w * 0.46, w * 0.23], noz: nozzle(ph ? w * 0.5 : w * 0.25, L.y, L.h, ry), ca, cb, loose: v * 0.22 } };
  });
}
export const layout = (w, h, ph) => ph ? { x: w * 0.5, y: h * 0.735, h: h * 0.40, sill: 0.30, box: [w * 0.05, h * 0.125, w * 0.9, w * 0.45] } : { x: w * 0.75, y: h * 0.9, h: h * 0.76, sill: 0.17, box: [w * 0.05, h * 0.2, Math.min(w * 0.46, h * 0.82), Math.min(w * 0.23, h * 0.41)] };
