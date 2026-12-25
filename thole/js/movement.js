// The works: put them in one at a time, in the order a watchmaker would.
import { $, $$, root, phone, store, reduced, clamp, spring } from './core.js';
import { Stage, BASE } from './stage.js';
import { DIALS, PARTS, by } from './data.js';
const d = by(DIALS, store.get('dial', 'marmalade')); root.style.setProperty('--ground', d.ground);
let i = 0, stage = null; const N = PARTS.length, track = $('#track'); track.innerHTML = PARTS.map((p, k) => `<button type="button" data-k="${k}" aria-label="${p.name}"></button>`).join('');
const drop = {}; PARTS.forEach((p, k) => { drop[k] = k ? 1 : 0; });
function show(k) {
  i = clamp(k, 0, N - 1); const p = PARTS[i]; $('#p-name').textContent = p.name; $('#p-fact').textContent = p.fact; $('#p-what').textContent = p.what; $$('button', track).forEach((b, n) => { b.classList.toggle('in', n <= i); if (n === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
  $('#next').textContent = i === N - 1 ? 'Start again' : `Put in ${PARTS[i + 1].name.toLowerCase()}`; $('#prev').disabled = i === 0; if (stage) stage.dirty = true;
}
track.addEventListener('click', e => { const b = e.target.closest('button'); if (b) show(+b.dataset.k); }); $('#next').addEventListener('click', () => show(i === N - 1 ? 0 : i + 1)); $('#prev').addEventListener('click', () => show(i - 1));

/* ---------- how far each wheel goes in a stretch of time ---------- */
const SPANS = [['A minute', 60], ['An hour', 3600], ['A day', 86400], ['A year', 31557600], ['Ten years', 315576000]], WHEELS = PARTS.filter(p => p.turn), spans = $('#span'); spans.innerHTML = SPANS.map(([n, s]) => `<button type="button" data-s="${s}">${n}</button>`).join('');
const num = v => v >= 100 ? Math.round(v).toLocaleString('en-GB') : v >= 1 ? String(+v.toFixed(1)) : v >= 0.01 ? v.toFixed(2) : v.toFixed(4); let from = 0, to = 0, t0 = 0, run = 0;
const rows = [...WHEELS.map(p => [p.name, p.turn, 'turns']), ['The balance', 6, 'swings']]; $('#rows').innerHTML = rows.map(r => `<tr><th scope="row">${r[0]}</th><td></td></tr>`).join(''); const cells = $$('#rows td');
const paint = s => cells.forEach((c, n) => { c.textContent = num(rows[n][1] * s) + ' ' + (num(rows[n][1] * s) === '1' ? 'turn' : rows[n][2]); });
function span(s) { $$('button', spans).forEach(b => b.setAttribute('aria-pressed', +b.dataset.s === s)); from = to || s; to = s; if (reduced || from === to) return paint(s); t0 = performance.now(); cancelAnimationFrame(run); const f = n => { const k = clamp((n - t0) / 900), e = 1 - Math.pow(1 - k, 3); paint(Math.exp(Math.log(from) + (Math.log(to) - Math.log(from)) * e)); if (k < 1) run = requestAnimationFrame(f); else paint(to); }; run = requestAnimationFrame(f); }
spans.addEventListener('click', e => { const b = e.target.closest('button'); if (b) span(+b.dataset.s); }); span(3600); show(0);

stage = await Stage.open($('#bench'));
if (stage) {
  stage.floor(d.ground); const S = stage, set = () => { S.want = { ...BASE, strap: 0, bare: 1, ry: -Math.PI, ...(phone() ? { y: 0.236, s: 0.57, rx: -0.22, ry: -Math.PI + 0.16, env: 1.6 } : { x: 0.21, y: -0.02, s: 1.02, rx: -0.28, ry: -Math.PI + 0.22, env: 1.6 }) }; }; set(); S.at = { ...S.want }; addEventListener('resize', set); S.w.see = new Set();
  /* each piece comes down onto the plate and settles; taking it out lifts it off again */
  S.on.push(dt => { PARTS.forEach((p, k) => { const goal = k <= i ? 0 : 1; drop[k] += (goal - drop[k]) * (reduced ? 1 : 1 - Math.exp(-dt * (goal ? 9 : 5))); if (Math.abs(goal - drop[k]) < 0.0006) drop[k] = goal; for (const n of p.parts) { S.w.lift[n] = -34 * drop[k]; if (drop[k] < 0.97) S.w.see.add(n); else S.w.see.delete(n); } }); });
  S.grab($('.fit')); window.stage = S; if (reduced) setInterval(() => { S.dirty = true; }, 1000); S.run();
}
