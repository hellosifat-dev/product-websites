// The fogged door, forty-two days of waiting, and the bell.
import { $, $$, phone, clamp, smooth, initForm, esc, drag } from './core.js';
import { SCENTS, DAYS, VISITS } from './data.js';
import { show, open, act, play, touch } from './show.js';
import { initFog } from './fog.js';

initFog($('.pane')); const day = $('#day'), el = $('.days'); let v = 0, key = -1;
const paint = () => { v = day.value / 100; let k = 0; DAYS.forEach((d, i) => { if (v >= d[0] - 0.02) k = i; }); $('.d-day').textContent = 'Day ' + Math.round(1 + v * 41); if (k !== key) { key = k; $('.d-say').textContent = DAYS[k][2]; } touch(); }; day.addEventListener('input', paint); paint();
let ac; const bell = $('.bell'), bsay = $('.bell-say'); const ring = () => {
  bell.classList.remove('ring'); void bell.offsetWidth; bell.classList.add('ring'); const n = new Date(), d = n.getDay(), h = n.getHours(); bsay.textContent = d > 1 && h >= 10 && h < 18 ? 'Coming! Anselmo is on the stairs.' : 'Nobody is in. The cat looked up. We open Tuesday to Saturday, 10 to 18.';
  try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); for (let k = 0; k < 3; k++) for (const [f, g0] of [[880, 0.08], [1318, 0.05], [2217, 0.025]]) { const t = ac.currentTime + 0.12 + k * 0.28, o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.setValueAtTime(g0 / (k + 1), t); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 1.15); } } catch (e) { /* silent */ }
}; bell.addEventListener('click', ring);
const date = $('#vi-date'), iso = d => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10), t = new Date(); t.setDate(t.getDate() + 1); date.min = iso(t);
const form = $('#visit-form'); initForm(form, d => { const k = VISITS.find(q => q.id === d.get('kind')), n = +d.get('n'), when = new Date(d.get('date') + 'T12:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }); form.classList.add('sent'); form.innerHTML = `<h2 tabindex="-1">See you on ${esc(when)}</h2><p>${esc(k.name)} for ${n}, €${k.price * n} paid at the door. We would confirm the time by email to ${esc(d.get('email'))}.</p><p>Ring once. Twice frightens the cat.</p><p>This is a demonstration site, so nothing was booked.</p>`; $('h2', form).focus(); });
if (await open(1)) {
  const s = SCENTS[1], f = new show.Flask(s); f.lines = ['Slow', 'Gold']; f.print = 0; let ry = 0; f.goal.level = 0.72; drag(el, { start: e => !e.target.closest('label,input,a,button'), move: dx => { ry += dx * 0.006; f.push(dx * 0.05); touch(); } });
  act(el, (r, dt, t) => { const ph = phone(), w = r.width, h = r.height; f.cloud += ((1 - smooth(0.05, 0.85, v)) * 1.5 - f.cloud) * Math.min(1, dt * 5); f.print += (smooth(0.93, 1, v) - f.print) * Math.min(1, dt * 5); f.step(dt); const y = ph ? h * 0.655 : h * 0.9; return { env: [1, 1, 0], pan: v * 0.05 - 0.02, sill: ph ? 0.375 : 0.17, flasks: [{ x: ph ? w / 2 : w * 0.74, y, h: ph ? h * 0.42 : h * 0.8, ry: ry + Math.sin(t * 0.3) * 0.08, st: f, open: v < 0.93 }] }; }); play();
}
