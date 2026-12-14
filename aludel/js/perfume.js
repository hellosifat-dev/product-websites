// One perfume, close enough to turn in your hand.
import { $, $$, phone, box, mix, drag, retone } from './core.js';
import { SCENTS, SIZES, scent } from './data.js';
import { show, open, act, play, touch } from './show.js';
import { initLast, initHours } from './spray.js';

const s = scent(new URLSearchParams(location.search).get('id')) || SCENTS[0], i = SCENTS.indexOf(s), tone = s.dark ? 'dark' : 'light', solo = $('.solo');
document.title = `${s.name}, ${s.short.replace(/\.$/, '').toLowerCase()} | Aludel`; $('#solo-h').textContent = s.name; $('.s-long').textContent = s.long; $$('.sname').forEach(e => { e.textContent = s.name; }); $$('.solo .still, .hoursact .still').forEach(e => { e.src = `img/still-${i}.jpg`; });
retone(solo, tone); retone($('.hoursact .pin'), tone); document.documentElement.style.setProperty('--liq', `rgb(${s.lite.map((v, k) => Math.round((v * 0.7 + s.deep[k] * 0.3) * 255)).join()})`);
const facts = [['Behaviour', s.does], ['First', s.notes[0].join(', ')], ['Then', s.notes[1].join(', ')], ['Last', s.notes[2].join(', ')], ['Lasts', `${s.hours} hours on skin, longer on wool`], ['Carries', s.reach], ['Wear it', s.season], ['Made by', `${s.by}, ${s.year}`], ['Inside', 'Organic wheat alcohol, perfume oil at 18%, water. No colour added. It only looks that way.']];
$('.s-facts').replaceChildren(...facts.map(([a, b]) => { const d = document.createElement('div'), t = document.createElement('dt'), e = document.createElement('dd'); t.textContent = a; e.textContent = b; d.append(t, e); return d; }));
const n = SCENTS[(i + 1) % 4], nx = $('.s-next-link'); nx.textContent = n.name; nx.href = `perfume.html?id=${n.id}`;
const add = $('.s-add'), paint = () => { const on = box.has(s.id); add.textContent = on ? 'In your sample box' : 'Put a vial in my box'; add.setAttribute('aria-pressed', on); }; paint(); add.addEventListener('click', () => { box.toggle(s.id); paint(); });
let z = SIZES[1], f = null; $$('input[name=size]').forEach(r => r.addEventListener('change', () => { z = SIZES[r.value]; $('.size-say').textContent = z.say; if (f) { f.small = `Évora, ${z.ml} ml`; f.push(3); } touch(); }));
if (await open(s.env)) {
  f = new show.Flask(s); f.lines = s.lines; let ry = -0.5, vr = 1.6, sc = 0.84, held = false;
  drag(solo, { start: e => { if (e.target.closest('a,button,label,input')) return false; held = true; }, move: dx => { ry += dx * 0.009; vr = dx * 0.3; f.push(dx * 0.05); touch(); }, end: () => { held = false; } });
  act(solo, (r, dt) => {
    const ph = phone(), w = r.width, h = r.height, vh = ph ? innerHeight : h; if (!held) { ry += vr * dt; vr *= Math.exp(-dt * 2.2); const home = Math.round(ry / 6.2832) * 6.2832 - (ph ? 0 : 0.12); ry += (home - ry) * Math.min(1, dt * 1.3); } sc += (z.scale - sc) * Math.min(1, dt * 6); f.step(dt);
    const y = ph ? vh * 0.54 + 46 : h * 0.9, bh = (ph ? vh * 0.5 : h * 0.84) * sc; return { env: [s.env, s.env, 0], pan: Math.sin(ry) * 0.015, sill: ph ? 1 - (y - 14) / h : 0.17, flasks: [{ x: ph ? w / 2 : w * 0.72, y, h: bh, ry, st: f }] };
  });
  initHours($('.hoursact'), s); initLast($('.last')); play();
} else { initHours($('.hoursact'), s); initLast($('.last')); }
