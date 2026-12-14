// Four windows, four bottles, one clock.
import { $, $$, phone, clamp, mix, box } from './core.js';
import { SCENTS } from './data.js';
import { show, open, act, play, touch } from './show.js';
import { initLast } from './spray.js';

const hour = $('#hour'), out = $('#hour-n'), wins = $$('.win'); let h = 0;
const left = (s, t) => t < 0.75 ? 0 : t < 3.5 ? 1 : t <= s.hours ? 2 : 3;
function paint() {
  h = +hour.value; out.textContent = h === 1 ? '1 hour' : `${h} hours`;
  wins.forEach((w, i) => { const s = SCENTS[i], k = left(s, h), n = $('.w-now', w); n.innerHTML = ''; const lead = document.createElement('span'); lead.textContent = k === 0 ? 'First you get' : k === 1 ? 'Now it is' : k === 2 ? 'Still there:' : ''; n.append(lead, k === 3 ? `Gone. It lasts ${s.hours} hours.` : ' ' + s.notes[k].join(' and ')); }); touch();
}
hour.addEventListener('input', paint); paint();
wins.forEach((w, i) => { const b = $('.w-add', w), f = () => { const on = box.has(SCENTS[i].id); b.textContent = on ? 'In your box' : 'Add a vial'; b.setAttribute('aria-pressed', on); }; f(); b.addEventListener('click', () => { box.toggle(SCENTS[i].id); wins.forEach((q, j) => { const c = $('.w-add', q), on = box.has(SCENTS[j].id); c.textContent = on ? 'In your box' : 'Add a vial'; c.setAttribute('aria-pressed', on); }); }); });
if (await open(0)) {
  wins.forEach((w, i) => {
    const s = SCENTS[i], f = new show.Flask(s); f.lines = s.lines; let hov = 0, over = false, px = 0; w.addEventListener('pointerenter', () => { over = true; f.push(i % 2 ? 2.4 : -2.4); }); w.addEventListener('pointerleave', () => { over = false; }); w.addEventListener('pointermove', e => { f.push((e.clientX - px) * 0.012 * (px ? 1 : 0)); px = e.clientX; });
    act(w, (r, dt, t) => {
      const ph = phone(), k = clamp(1 - h / s.hours); f.goal.level = h > s.hours ? -0.05 : mix(0.14, s.level, k); f.step(dt); hov += ((over ? 1 : 0) - hov) * Math.min(1, dt * 6);
      const bh = ph ? r.height * 0.5 : Math.min(r.height * 0.51, innerWidth * 0.33) * (1 + hov * 0.1), y = r.height * (ph ? 0.63 : 0.575); return { env: [i, i, 0], sill: ph ? 0.41 : 0.455, flasks: [{ x: r.width / 2, y, h: bh, ry: Math.sin(t * 0.3 + i) * 0.14 + hov * 0.3, st: f }] };
    });
  });
  initLast($('.last')); play();
} else initLast($('.last'));
