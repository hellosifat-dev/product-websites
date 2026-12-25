// The front page: one watch, seven places it is looked at from.
import { $, $$, root, reduced, phone, clamp, mix, smooth, spring, hoursText, holdToWind, turn, winding, sound, store, FULL } from './core.js';
import { Stage, timeline } from './stage.js';
import { DIALS, by } from './data.js';
const T = Math.PI * 2, clock = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

/* ---------- words that follow the spring ---------- */
const state = $('#state'); let was = null, met = spring.everWound;
spring.on(() => {
  root.style.setProperty('--full', spring.full.toFixed(3)); const h = spring.hours, now = spring.stopped ? 0 : h > FULL - 0.5 ? 2 : 1;
  if (now !== was || now === 1) { was = now; state.textContent = now === 0 ? (met ? 'It ran out while you were away. The hands are where they stopped. Wind it and it will find the time again.' : 'A watch with no battery. This one has stopped, because nobody has wound it yet.') : now === 2 ? 'Fully wound. It will run for 52 hours, on this page and off it. Close the tab and it carries on.' : `Running, with ${Math.max(1, Math.round(h))} hours in the spring. Close the tab and it carries on.`; }
  const b = $('#end-time'); b.textContent = clock(); b.dateTime = clock(); $('#end-left').textContent = spring.stopped ? 'the spring is empty' : `${Math.max(1, Math.round(h))} hours left`;
}); setInterval(() => { $('#end-time').textContent = clock(); }, 5000);
const wind = $('#wind'); holdToWind(wind);

/* ---------- a reminder for tomorrow, as a calendar file ---------- */
$('#remind').addEventListener('click', () => {
  const d = new Date(Date.now() + 864e5), p = n => String(n).padStart(2, '0'), day = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`;
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Thole//Wind//EN', 'BEGIN:VEVENT', `UID:${Date.now()}@thole.sifat.codes`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${day}T080000`, `DTEND:${day}T080500`, 'RRULE:FREQ=DAILY;COUNT=7', 'SUMMARY:Wind the watch', 'DESCRIPTION:Forty turns. https://thole.sifat.codes/', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = 'wind-the-watch.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); $('#remind-ok').textContent = 'Saved. Open the file and your calendar will ask you at eight every morning for a week.';
});

/* ---------- dials ---------- */
let stage = null; const pots = $('#pots');
pots.innerHTML = DIALS.map(d => `<button type="button" data-id="${d.id}" aria-label="${d.name} dial"><img src="img/dial-${d.id}.webp" alt="" width="96" height="96"></button>`).join('');
function choose(id, save = true) { const d = by(DIALS, id); $('#dial-name').textContent = d.name; $('#dial-says').textContent = d.says; $('#dial-go').href = `build.html?dial=${d.id}`; root.style.setProperty('--ground', d.ground); $$('button', pots).forEach(b => b.setAttribute('aria-pressed', b.dataset.id === d.id)); stage?.floor(d.ground); stage?.wear(d.id); if (save) store.set('dial', d.id); }
pots.addEventListener('click', e => { const b = e.target.closest('button'); if (b) choose(b.dataset.id); }); choose(store.get('dial', 'marmalade'), false);

/* ---------- the stage ---------- */
const TAGS = [['crystal', 0, 'Glass', 17], ['minute', 1, 'Hands', 13], ['dial', 0, 'Dial', 16.8], ['case', 1, 'Case', 19], ['barrel', 0, 'Barrel', 12], ['trainbridge', 1, 'Bridges', 14.7], ['cock', 0, 'Balance', 13], ['back', 1, 'Back', 17]];
const tags = $('#tags'); tags.innerHTML = TAGS.map(t => `<li><i></i><span><b>${t[2]}</b></span></li>`).join('');
stage = await Stage.open($('#bench'));
if (stage) {
  const S = stage, B = S.w.d.at.balance, back = { ry: -Math.PI, strap: 0 };
  S.floor(by(DIALS, store.get('dial', 'marmalade')).ground);
  const desk = () => { const a = innerWidth / innerHeight, wide = clamp(a / 1.6, 0.62, 1); return [
    ['.hero', 0, { x: 0.23, y: -0.01, s: 0.72 * wide, rx: -0.1, ry: -0.2, rz: 0.06 }],
    ['.apart', 0, { x: 0.12, y: -0.06, s: 0.5 * wide, rx: -0.12, ry: -0.55 }], ['.apart', 0.14, { x: 0, y: -0.15, s: 0.4 * wide, rx: -0.1, ry: -1.02, strap: 0, out: 0.02 }],
    ['.apart', 0.5, { x: 0.0, y: -0.15, s: 0.36 * wide, rx: -0.13, ry: -1.04, strap: 0, out: 1, e: 1 }], ['.apart', 0.72, { x: 0.0, y: -0.15, s: 0.36 * wide, rx: 0.1, ry: -1.2, strap: 0, out: 1, e: 1 }], ['.apart', 1, { x: 0, y: -0.02, s: 0.8 * wide, rx: 0.1, ry: -2.5, strap: 0, out: 0, e: 0 }],
    ['.beat', 0.12, { ...back, x: 0.24, y: -0.03, s: 1.8, px: B[0] + 2, py: B[1], pz: -4, rx: -0.42, ry: -Math.PI - 0.3, env: 1.35 }], ['.beat', 0.92, { ...back, x: 0.24, y: -0.03, s: 2.05, px: B[0] + 1, py: B[1], pz: -4, rx: -0.36, ry: -Math.PI + 0.24, env: 1.35 }],
    ['.finish', 0.1, { ...back, x: -0.23, y: -0.02, s: 0.86 * wide, lamp: 1, rx: -0.06 }], ['.finish', 0.92, { ...back, x: -0.23, y: -0.02, s: 0.88 * wide, lamp: 1, rx: 0.08, ry: -Math.PI - 0.12 }],
    ['.dark', 0.04, { x: 0.2, s: 0.94 * wide, ry: -T + 0.2, rx: -0.12 }], ['.dark', 0.3, { x: 0.2, s: 0.96 * wide, ry: -T, dark: 1 }], ['.dark', 0.86, { x: 0.2, s: 0.96 * wide, ry: -T - 0.1, dark: 1 }],
    ['.dials', 0.05, { x: 0.21, s: 0.7 * wide, ry: -T - 0.16, rx: -0.1, rz: -0.04 }], ['.dials', 1, { x: 0.21, s: 0.7 * wide, ry: -T - 0.1, rx: -0.1, rz: -0.02 }],
    ['.end', 0, { x: 0.24, y: 0.02, s: 0.56 * wide, ry: -T, rx: -0.5, rz: -0.32 }], ['.end', 1, { x: 0.24, y: 0.05, s: 0.56 * wide, ry: -T, rx: -0.6, rz: -0.36 }]]; };
  const hand = () => { const up = 0.2, z = { x: 0, y: up, s: 0.53 }; return [
    ['.hero', 0, { x: -0.02, y: 0.185, s: 0.52, rx: -0.1, ry: -0.12, rz: 0.03 }],
    ['.apart', 0, { ...z, rx: -0.3 }], ['.apart', 0.13, { x: -0.16, y: 0.12, s: 0.34, rx: -0.9, strap: 0, out: 0.02, env: 0.8 }], ['.apart', 0.5, { x: -0.18, y: 0.115, s: 0.245, rx: -1.02, strap: 0, out: 1, e: 1, env: 0.7 }], ['.apart', 0.72, { x: -0.18, y: 0.115, s: 0.245, rx: -1.1, ry: -0.5, strap: 0, out: 1, e: 1, env: 0.7 }], ['.apart', 1, { ...z, rx: -0.4, ry: -2.6, strap: 0 }],
    ['.beat', 0.12, { ...back, y: 0.21, s: 1.5, px: B[0] + 1, py: B[1], pz: -4, rx: -0.36, ry: -Math.PI - 0.2, env: 1.35 }], ['.beat', 0.92, { ...back, y: 0.21, s: 1.65, px: B[0] + 1, py: B[1], pz: -4, rx: -0.3, ry: -Math.PI + 0.2, env: 1.35 }],
    ['.finish', 0.1, { ...back, ...z, s: 0.57, lamp: 1, env: 0.56 }], ['.finish', 0.92, { ...back, ...z, s: 0.6, lamp: 1, env: 0.56 }], ['.dark', 0.04, { ...z, ry: -T, s: 0.56 }], ['.dark', 0.3, { ...z, ry: -T, s: 0.57, dark: 1 }], ['.dark', 0.86, { ...z, ry: -T, s: 0.57, dark: 1 }],
    ['.dials', 0.05, { ...z, s: 0.5, ry: -T - 0.1 }], ['.dials', 1, { ...z, s: 0.5, ry: -T - 0.1 }], ['.end', 0, { ...z, s: 0.46, ry: -T, rx: -0.45, rz: -0.3 }], ['.end', 1, { ...z, y: 0.24, s: 0.46, ry: -T, rx: -0.5, rz: -0.34 }]]; };
  timeline(S, () => phone() ? hand() : desk());

  /* hold to slow time */
  let slow = false; const sb = $('#slow'), set = on => { slow = on; sb.classList.toggle('held', on); sb.setAttribute('aria-pressed', on); sb.textContent = on ? 'A twelfth of its speed' : 'Hold to slow it down'; };
  for (const n of ['pointerdown']) sb.addEventListener(n, () => set(true)); for (const n of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) sb.addEventListener(n, () => slow && set(false)); sb.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); set(true); } }); sb.addEventListener('keyup', () => set(false)); sb.addEventListener('contextmenu', e => e.preventDefault());
  let rate = 1; S.on.push(dt => { rate += ((slow ? 1 / 12 : 1) - rate) * (1 - Math.exp(-dt * 7)); S.want.rate = S.at.rate = rate; });

  /* the crown itself can be turned */
  const hit = $('#crown'); let y = null; hit.addEventListener('pointerdown', e => { y = e.clientY; winding.on = false; hit.setPointerCapture(e.pointerId); e.preventDefault(); }); hit.addEventListener('pointermove', e => { if (y === null) return; const d = Math.abs(e.clientY - y); y = e.clientY; turn(d / 22); }); for (const n of ['pointerup', 'pointercancel']) hit.addEventListener(n, () => { y = null; spring.keep(); });
  S.grab($('.dials')); S.grab($('.end'));

  tags.style.visibility = 'hidden'; const li = $$('li', tags), hero = $('.hero'), fin = $('.finish'); let rot = 0;
  S.on.push((dt, now) => {
    if (scrollY < innerHeight) { const c = S.px(21, 0, -2); hit.style.transform = `translate(${c[0]}px,${c[1] + scrollY}px)`; }
    if (winding.on || Math.abs(winding.turns - rot) > 0.01) { rot += (winding.turns - rot) * 0.3; wind.style.setProperty('--turn', (rot * 80).toFixed(1) + 'deg'); }
    /* names stand by their parts while it is apart */
    const o = smooth(0.8, 0.98, S.at.out); if (o > 0 || li.shown) { li.shown = o > 0; tags.style.visibility = o > 0 ? 'visible' : 'hidden'; const ph = S.small; TAGS.forEach(([n, low, , r], i) => { const g = S.w.p[n].position, e = li[i], [bar, word] = e.children; e.style.setProperty('--o', o.toFixed(3));
      if (ph) { const a = S.px(r, 0, g.z); e.style.transform = `translate(${a[0].toFixed(1)}px,${a[1].toFixed(1)}px)`; const len = Math.max(12, S.W * 0.6 - a[0]); bar.style.setProperty('--len', len + 'px'); bar.style.left = '3px'; word.style.left = len + 10 + 'px'; }
      else { const a = S.px(0, low ? -r : r, g.z), L = 46; e.style.transform = `translate(${a[0].toFixed(1)}px,${a[1].toFixed(1)}px)`; bar.style.setProperty('--len', L + 'px'); bar.style.top = low ? '6px' : -L - 6 + 'px'; word.style.top = low ? L + 12 + 'px' : -L - 36 + 'px'; } }); }
    /* no pointer on a phone, so the lamp swings by itself */
    if (S.small && S.at.lamp > 0.3 && !reduced) S.ptr = [Math.sin(now / 1500) * 0.95, Math.cos(now / 2100) * 0.3]; else if (S.small && S.at.lamp < 0.05) S.ptr = [0, 0];
  });
  $('#sound').addEventListener('click', e => { sound.on = !sound.on; e.currentTarget.setAttribute('aria-pressed', sound.on); e.currentTarget.textContent = sound.on ? 'Stop the sound' : 'Hear it tick'; });
  if (reduced) setInterval(() => { S.dirty = true; }, 1000);
  window.stage = S; S.run();
}
