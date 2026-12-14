// The opening page: a sill with four bottles, the spray, the window, the organ, the strips and the last word.
import { $, $$, reduced, phone, REEL, clamp, mix, smooth, hiss, drag, retone, box } from './core.js';
import { SCENTS } from './data.js';
import { show, open, act, play, touch, tilt } from './show.js';
import { initFog } from './fog.js';
import { initOrgan } from './organ.js';
import { initLast, inks, words, nozzle, layout, readout } from './spray.js';

const J = $('.journey'), pin = $('.pin', J), look = $('.look', J), sprayUI = $('.spray', J), slider = $('#hours'), read = $('.read', J), root = document.documentElement;
const mod = (n, k) => ((n % k) + k) % k, travel = () => J.offsetHeight - pin.offsetHeight, prog = () => clamp(-J.getBoundingClientRect().top / Math.max(1, travel()));
const A0 = 0.46, A1 = 0.94, hoursAt = s => clamp((s - A0) / (A1 - A0)) * 2, toProg = (p, smoothly = true) => scrollTo({ top: J.offsetTop + travel() * p, behavior: smoothly && !reduced ? 'smooth' : 'auto' });
let pos = 0, goal = 0, vel = 0, held = false, cur = -1, age = 0, sprayed = false, flasks = [];

function choose(i, from) {
  i = mod(i, 4); if (i === cur) return; cur = i; const s = SCENTS[i];
  $('.p-name', look).textContent = s.name; $('.p-does', look).textContent = s.does; $('.p-short', look).textContent = s.short; $('.p-link', look).href = `perfume.html?id=${s.id}`; $$('.sname').forEach(e => { e.textContent = s.name; });
  $$('.tabs button').forEach((b, k) => b.setAttribute('aria-pressed', k === i)); root.style.setProperty('--liq', `rgb(${s.lite.map((v, k) => Math.round((v * 0.6 + s.deep[k] * 0.4) * 255)).join()})`);
  retone(pin, s.dark ? 'dark' : 'light'); inBox(); if (root.classList.contains('no-gl')) $('.still', pin).src = `img/still-${i}.jpg`; if (sprayed && from) { age = 0.001; if (flasks[i]) flasks[i].press = 1; } readout(read, s, hoursAt(prog()));
}
const addBtn = $('.p-add', look), inBox = () => { const on = box.has(SCENTS[cur].id); addBtn.textContent = on ? 'In your sample box' : 'Put a vial in my box'; addBtn.setAttribute('aria-pressed', on); };
addBtn.addEventListener('click', () => { box.toggle(SCENTS[cur].id); inBox(); });
const go = i => { let d = mod(i - goal, 4); if (d > 2) d -= 4; goal = Math.round(goal) + Math.round(d); if (!show.stage || reduced) pos = goal; choose(goal, true); touch(); };
$$('.tabs button').forEach((b, i) => b.addEventListener('click', () => go(i)));
pin.addEventListener('keydown', e => { if (e.target.matches('input')) return; if (e.key === 'ArrowRight') go(goal + 1); else if (e.key === 'ArrowLeft') go(goal - 1); });
drag(pin, {
  start: e => { if (e.target.closest('a,button,input,label')) return false; held = true; vel = 0; root.classList.add('holding'); },
  move: dx => { const p = phone() ? innerWidth * 0.8 : innerWidth * 0.52; pos -= dx / p; vel = mix(vel, -dx / p * 60, 0.4); for (const f of flasks) f.push(-dx * 0.055); root.classList.add('dragged'); touch(); },
  end: () => { held = false; root.classList.remove('holding'); goal = Math.round(pos + clamp(vel * 0.22, -0.9, 0.9)); choose(goal, true); if (reduced) pos = goal; touch(); }
});
$('.p-spray', look).addEventListener('click', () => { if (flasks[cur]) flasks[cur].press = 1; hiss(); toProg(A0 + 0.02); });
$('.again', sprayUI).addEventListener('click', () => { hiss(); age = 0.001; if (flasks[cur]) { flasks[cur].press = 1; flasks[cur].push(2); } touch(); });
slider.addEventListener('input', () => toProg(A0 + (A1 - A0) * slider.value / 100, false));

let shown = -1;
function ui() {
  const s = prog(), k = smooth(0.16, 0.34, s), st = k < 0.5 ? 0 : 1; look.style.opacity = clamp(1 - k * 2.4); sprayUI.style.opacity = clamp(k * 2.4 - 1.4); look.style.transform = `translateY(${-k * 60}px)`;
  if (st !== shown) { shown = st; look.inert = !!st; sprayUI.inert = !st; look.style.visibility = st ? 'hidden' : ''; sprayUI.style.visibility = st ? '' : 'hidden'; }
  if (document.activeElement !== slider) slider.value = hoursAt(s) * 50; readout(read, SCENTS[Math.max(0, cur)], hoursAt(s)); return s;
}
addEventListener('scroll', ui, { passive: true }); choose(0); ui();

function stage() {
  flasks = SCENTS.map(s => { const f = new show.Flask(s); f.lines = s.lines; return f; }); const geos = SCENTS.map(() => null); let turn = 0;
  act(pin, (r, dt, t) => {
    const w = r.width, h = r.height, ph = phone(), s = ui(), k = smooth(0.14, 0.40, s), hrs = hoursAt(s);
    if (!held) { const d = goal - pos; pos += d * Math.min(1, dt * 5.5); if (Math.abs(d) > 0.002) { for (const f of flasks) f.push(-d * dt * 14); touch(); } else pos = goal; }
    const n = mod(Math.round(pos), 4); if (held && n !== cur) choose(n, false);
    if (k > 0.62 && !sprayed) { sprayed = true; age = 0.001; flasks[cur].press = 1; flasks[cur].push(2.4); } if (k < 0.3) { sprayed = false; age = 0; } if (age) age += dt * (reduced ? 9 : 1);
    const H0 = ph ? { x: w * 0.5, y: h * 0.665, h: h * 0.405, sill: 0.375 } : { x: w * 0.635, y: h * 0.885, h: h * 0.79, sill: 0.17 }, L = layout(w, h, ph), P = Object.fromEntries(['x', 'y', 'h', 'sill'].map(q => [q, mix(H0[q], L[q], k)]));
    const gap = (ph ? 0.8 : 0.52) * w, base = Math.floor(pos), fr = pos - base, list = []; turn += ((ph ? 0 : mix(-0.12, -0.6, k)) + Math.sin(t * 0.35) * 0.06 - turn) * Math.min(1, dt * 4);
    for (const i of [base, base + 1]) { const d = i - pos; if (Math.abs(d) > 0.999 && d !== 0) continue; const f = flasks[mod(i, 4)]; if (mod(i, 4) === cur) f.goal.level = mix(SCENTS[cur].level, 0.2, hrs / 2 * k); f.step(dt); list.push({ x: P.x + d * gap * (1 + k), y: P.y, h: P.h, ry: turn + d * 1.6, st: f }); }
    const v = { env: [mod(base, 4), mod(base + 1, 4), smooth(0.15, 0.85, fr)], pan: (pos - Math.round(pos)) * 0.06 + (hrs - 1) * 0.02 * k, pad: 50, sill: P.sill, flasks: list };
    if (age) { const q = SCENTS[cur], g = geos[cur] ||= words(q), [ca, cb] = inks(q); v.mist = { geo: g, age, m: hrs, box: L.box, noz: nozzle(P.x, P.y, P.h, turn), ca, cb, loose: hrs * 0.22, fade: clamp(1 - Math.abs(pos - goal) * 3) * clamp(k * 3 - 1.2) }; }
    return v;
  });
}

/* strips of scent paper, held like a hand of cards */
function strips() {
  const el = $('.strips'), hand = $('.hand', el), cs = $$('.strip', hand), n = cs.length; let at = 2; const lay = () => { cs.forEach((c, i) => { const d = i - at; c.style.setProperty('--a', d * (phone() ? 13 : 11)); c.style.setProperty('--up', d ? 0 : 1); c.style.zIndex = 10 - Math.abs(d); c.setAttribute('aria-pressed', !d); }); };
  const set = i => { at = clamp(i, 0, n - 1); lay(); }; lay(); let acc = 0;
  cs.forEach((c, i) => { c.addEventListener('click', () => set(i)); c.addEventListener('focus', () => { if (c.matches(':focus-visible')) set(i); }); });
  drag(hand, { move: dx => { acc -= dx; if (Math.abs(acc) > 70) { set(at + Math.sign(acc)); acc = 0; } }, end: () => { acc = 0; } }); $('.s-prev', el).addEventListener('click', () => set(at - 1)); $('.s-next', el).addEventListener('click', () => set(at + 1)); return set;
}

const pane = initFog($('.pane')), hand = strips(), ok = await open(0); if (ok) stage(); const organ = initOrgan($('.organ')); initLast($('.last')); if (ok) { tilt($('.p-tilt'), flasks); play(); SCENTS.forEach((s, i) => setTimeout(() => show.stage && words(s), 2700 + i * 400)); } else $('.p-tilt').hidden = true;

if (REEL) {
  root.classList.add('reel'); const wait = ms => new Promise(r => setTimeout(r, ms)), ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, to = (y, ms) => new Promise(r => { const a = scrollY, t0 = performance.now(); const f = n => { const t = clamp((n - t0) / ms); scrollTo(0, a + (y - a) * ease(t)); t < 1 ? requestAnimationFrame(f) : r(); }; requestAnimationFrame(f); }), top = e => e.getBoundingClientRect().top + scrollY;
  await wait(700); for (let i = 1; i < 4; i++) { go(i); await wait(780); } go(0); await wait(600); await to(J.offsetTop + travel() * A0, 900); await wait(800); await to(J.offsetTop + travel() * A1, 1900); await to(top($('.pane')), 800); await pane.all(); await wait(100);
  await to(top($('.organ')), 900); for (const id of ['orange', 'flint', 'orange', 'flint', 'pepper', 'orange', 'flint']) { organ.fall(id); await wait(130); } await wait(700); await to(top($('.strips')), 800); for (const i of [3, 4, 1]) { hand(i); await wait(300); } await to(top($('.last')), 900); root.dataset.reel = 'done';
}
if (location.hostname === 'site.test') Object.assign(window, { __go: go, __prog: p => toProg(p, false), __organ: organ, __pane: pane, __show: show });
