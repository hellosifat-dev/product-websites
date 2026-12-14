// The home page. One can, five places to put it, and a sign that says please do not shake it.
import { $, $$, root, reduced, phone, REEL, clamp, smooth, wait, store, wear, worn, drag, psst, tink } from './core.js';
import { FLAVOURS, CAST } from './data.js';
import { st, wake, openStage, run, glance, travel, myName } from './stage.js';
import { froth } from './froth.js';
import { Pit } from './pit.js';

const hero = $('.hero'), say = $('.h-say'), arc = $('.dial .fill'), needle = $('.dial .needle'), openBtn = $('.h-open'), shakeBtn = $('.h-shake'), foam = froth();
let i = worn(), p = 0, can = null, busy = false, spin = 0, turn = 0, held = false, shown = -1, line = -1, spotEl = null;
const LINES = [[0, 'Calm. Let us keep it that way.'], [0.12, 'Put it down, please.'], [0.34, 'It is looking at you.'], [0.6, 'We did ask nicely.'], [0.86, 'Now you have to open it.']];
function words() { const f = FLAVOURS[i]; $$('.f-name').forEach(e => { e.textContent = f.name; }); $$('.f-says').forEach(e => { e.textContent = f.says; }); $$('.f-what').forEach(e => { e.textContent = f.what; }); $$('.f-sugar').forEach(e => { e.textContent = f.sugar + ' g'; }); $$('.f-kcal').forEach(e => { e.textContent = f.kcal; }); $$('.pick button').forEach((b, k) => b.setAttribute('aria-pressed', k === i)); $$('.spot .still').forEach(e => { e.src = `img/can-${i}.webp`; }); }
function flavourTo(n) { i = (n + 4) % 4; wear(i); words(); can?.set(i, myName()); wake(); }
function gauge() {
  const v = Math.round(p * 200) / 200; if (v === shown) return; shown = v; arc.style.strokeDashoffset = 100 - v * 100; needle.style.transform = `rotate(${-128 + v * 256}deg)`; hero.style.setProperty('--p', v); openBtn.classList.toggle('now', v > 0.86);
  let k = 0; LINES.forEach((l, n) => { if (v >= l[0]) k = n; }); if (k !== line) { line = k; say.textContent = LINES[k][1]; }
}
const shake = (d, vx = 0, vy = 0) => { if (busy) return; p = clamp(p + d); if (can) { can.knock(vx, vy); can.vr += vx * 0.0022; } gauge(); wake(); };
async function openUp() {
  if (busy) return; if (p < 0.3) { if (can) { can.open = 1; can.knock(0, -160); const m = can.mouth(); foam.spit(m, FLAVOURS[i], 7, 0.5); } psst(0.22, 0.08); say.textContent = 'A very polite psst. Shake it first if you want trouble.'; line = -1; p = 0; gauge(); await wait(1500); if (can) can.open = 0; return; }
  busy = true; const big = p; psst(1.7, 0.2); say.textContent = 'Oh.'; line = -1; if (can) { can.open = 1; can.force = 3; can.knock(0, 900 * big, 2); }
  const next = (i + 1) % 4, o = () => can ? can.mouth() : [innerWidth * 0.66, innerHeight * 0.4]; let off = false;
  const fall = setInterval(() => { p = Math.max(0, p - 0.05); gauge(); if (can && !off) can.knock((Math.random() - 0.5) * 500, 140); }, 60);
  await foam.burst(o, FLAVOURS[i], () => { off = true; clearInterval(fall); p = 0; gauge(); flavourTo(next); if (can) { can.open = 0; can.force = null; turn += Math.PI * 2; can.oy = -60; can.thud(4); } });
  clearInterval(fall); say.textContent = `What a mess. Meet ${FLAVOURS[i].name}.`; line = -1; busy = false;
}
drag(hero, {
  start: e => !e.target.closest('a,button,input') && (held = true, root.classList.add('holding'), true),
  move: (dx, dy) => { const d = Math.hypot(dx, dy); shake(d / (phone() ? 2600 : 4200), dx * 26, dy * 20); if (can) can.ox = clamp(can.ox + dx * 0.5, -130, 130); root.classList.add('dragged'); },
  end: () => { held = false; root.classList.remove('holding'); if (p > 0.97) openUp(); }
});
shakeBtn.addEventListener('click', async () => { if (busy) return; for (let n = 0; n < 9; n++) { shake(0.062, (n % 2 ? 1 : -1) * 1500, 260); tink(240 + n * 22, 0.03, 0.08); await wait(75); } });
openBtn.addEventListener('click', openUp); $$('.pick button').forEach((b, k) => b.addEventListener('click', () => { if (busy || k === i) return; flavourTo(k); if (can) { turn += Math.PI * 2; can.thud(4); } tink(600 + k * 90, 0.06); }));
setInterval(() => { if (!held && !busy && p > 0 && !document.hidden) { p = Math.max(0, p - 0.012); gauge(); } }, 200);

/* phones can shake the real thing, once they have said yes */
const motion = $('.h-motion'); if (!('DeviceMotionEvent' in window) || !matchMedia('(pointer: coarse)').matches) motion.hidden = true;
motion.addEventListener('click', async () => {
  try { if (DeviceMotionEvent.requestPermission && await DeviceMotionEvent.requestPermission() !== 'granted') throw 0; } catch (e) { motion.textContent = 'Your phone said no. Drag the can instead.'; return; }
  motion.textContent = 'Now shake your phone'; let g = null; addEventListener('devicemotion', e => { const a = e.accelerationIncludingGravity; if (!a || scrollY > innerHeight * 0.6) return; if (g) { const d = Math.hypot(a.x - g[0], a.y - g[1], a.z - g[2]); if (d > 5) { shake(d * 0.0016, (a.x - g[0]) * 90, (a.y - g[1]) * 60); if (p >= 1) openUp(); } } g = [a.x, a.y, a.z]; });
});

/* they got out */
const pitEl = $('.pit'), left = $('.p-left'), talk = $('.p-say'), put = $('.p-put');
const pit = new Pit(pitEl, { can: $('.pit .spot'), onin: (n, b) => { left.textContent = n; talk.textContent = n ? `${CAST[b.type].name} is back in. ${n === 1 ? 'One' : n} to go.` : 'All in. Quick, before they notice.'; if (can) { can.knock(0, 260); can.thud(1.2); } }, onall: () => { put.textContent = 'Let them out again'; } });
put.addEventListener('click', () => { if (pit.left) pit.toss(); else { pit.reset(); pit.run(); left.textContent = pit.left; put.textContent = 'Put one back for me'; talk.textContent = 'And they are off.'; } });

/* the can is a printing drum: roll it and it leaves the facts behind */
const band = $('.band'), drum = $('.band .spot'), sheet = $('.sheet'), ink = $('#ink'); let rolled = 0, want = 0, touched = false;
const layRoll = () => { const w = band.clientWidth, d = drum.offsetWidth, x = rolled * (w - d * (phone() ? 0.1 : 1)); drum.style.transform = `translateX(${x}px)`; sheet.style.clipPath = `inset(-4% ${Math.max(0, w - x - d * 0.5)}px -4% 0)`; spin = x / (d * 0.5); };
const rollTo = v => { want = clamp(v); ink.value = Math.round(want * 100); rollRun(); }; let rolling = false;
function rollRun() { if (rolling) return; rolling = true; const f = () => { rolled += (want - rolled) * (reduced ? 1 : 0.16); if (Math.abs(want - rolled) < 0.0008) { rolled = want; rolling = false; } layRoll(); wake(); if (rolling) requestAnimationFrame(f); }; requestAnimationFrame(f); }
drag(band, { start: () => (touched = true), move: dx => rollTo(want + dx / Math.max(1, band.clientWidth - drum.offsetWidth)) }); ink.addEventListener('input', () => { touched = true; rollTo(ink.value / 100); });
new IntersectionObserver((es, io) => { if (!es[0].isIntersecting) return; io.disconnect(); if (!touched) rollTo(0.3); }, { threshold: 0.6 }).observe(band); addEventListener('resize', layRoll); layRoll();

/* write on it */
const nm = $('#nm'); nm.value = myName(); let tm;
nm.addEventListener('input', () => { const v = nm.value.trim().slice(0, 12); store.set('name', v); if (can) { can.knock((Math.random() - 0.5) * 500, 120); can.vr += (Math.random() - 0.5) * 1.6; clearTimeout(tm); tm = setTimeout(() => { can.set(i, v); wake(); }, 40); } tink(700 + v.length * 45, 0.035, 0.07); });

/* step on it */
const stomp = $('.stomp'), end = $('.last'), eh = $('.l-say'); let flat = false;
stomp.addEventListener('click', async () => {
  if (flat) return; flat = true; tink(130, 0.22, 0.4); tink(90, 0.2, 0.5); end.classList.add('crunch'); if (can) { can.force = 4; const t0 = performance.now(); await new Promise(r => { const f = () => { const t = clamp((performance.now() - t0) / (reduced ? 1 : 170)); can.crush = t * t; wake(); t < 1 ? requestAnimationFrame(f) : r(); }; f(); }); }
  eh.textContent = 'Thank you. Flat cans stack better. It is off to be melted down.'; stomp.textContent = 'Sixty days later'; await wait(reduced ? 600 : 1900); const n = (i + 1) % 4; flavourTo(n); turn += Math.PI * 4;
  if (can) { can.force = null; tink(880, 0.08, 0.3); const t0 = performance.now(); await new Promise(r => { const f = () => { const t = clamp((performance.now() - t0) / (reduced ? 1 : 420)), e = 1 - Math.pow(1 - t, 3); can.crush = Math.max(0, (1 - e) - Math.sin(t * Math.PI) * 0.08); wake(); t < 1 ? requestAnimationFrame(f) : r(); }; f(); }); can.crush = 0; can.thud(5); }
  eh.textContent = `And it is back, as ${FLAVOURS[n].name}. A can does this for ever, if you let it.`; stomp.textContent = 'Step on it again'; end.classList.remove('crunch'); flat = false;
});

words(); gauge();
const bar = await openStage();
if (bar) {
  can = bar.add(i, { name: myName() }); can.ry = -0.2; let ry = -0.2; const move = travel(can, e => { spotEl = e; if (!busy) can.open = e.closest('.pit') ? 1 : 0; });
  const drop = root.classList.contains('first') && !reduced; if (drop) { can.oy = -innerHeight * 0.9; can.vy = 900; let hit = false; st.on.push(() => { if (!hit && can.oy > 0) { hit = true; can.thud(-7); can.vy *= 0.3; root.classList.add('landed'); } }); }
  st.on.push((dt, t) => { move(dt); const onRoll = spotEl?.closest('.band'); can.p = scrollY < innerHeight ? p : p * 0.4; const goal = can.base + turn + (onRoll ? spin : Math.sin(t * 0.6) * 0.22 + can.ox * 0.004); ry += (goal - ry) * Math.min(1, dt * (onRoll ? 14 : 6)); if (reduced) ry = goal; can.ry = ry; glance(can, dt); });
  await run();
}

if (REEL) {
  root.classList.add('reel'); const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, to = (e, ms) => new Promise(r => { const a = scrollY, b = a + $(e).getBoundingClientRect().top, t0 = performance.now(); const f = n => { const t = clamp((n - t0) / ms); scrollTo(0, a + (b - a) * ease(t)); t < 1 ? requestAnimationFrame(f) : r(); }; requestAnimationFrame(f); });
  await wait(700); for (let n = 0; n < 16; n++) { shake(0.066, (n % 2 ? 1 : -1) * 1700, 300); await wait(75); } await wait(150); await openUp(); await wait(350); await to('.pit', 900); for (let n = 0; n < 5; n++) { pit.toss(); await wait(260); } await wait(300);
  await to('.roll', 900); touched = true; rollTo(1); await wait(1300); await to('.name', 900); nm.value = ''; for (const c of 'Mum') { nm.value += c; nm.dispatchEvent(new Event('input')); await wait(190); } await wait(500); await to('.last', 900); await wait(250); stomp.click(); await wait(2900); root.dataset.reel = 'done';
}
if (location.hostname === 'site.test') Object.assign(window, { __can: can, __st: st, __shake: shake, __pit: pit, __roll: rollTo, __open: openUp });
