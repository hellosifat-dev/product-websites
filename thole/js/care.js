// Care: is it keeping time, and what to do if it is not.
import { $, root, esc, phone, store, clamp, initForm, reduced } from './core.js';
import { Stage, BASE } from './stage.js';
import { DIALS, by } from './data.js';
const d = by(DIALS, store.get('dial', 'marmalade')); root.style.setProperty('--ground', d.ground); const off = $('#off'), days = $('#days'), way = $('#way');
function show() {
  const v = parseFloat(off.value), n = parseFloat(days.value), ok = v >= 0 && n > 0, r = ok ? v / n * (way.value === 'slow' ? -1 : 1) : 0, a = Math.abs(r); $('#needle').style.transform = `rotate(${clamp(r, -30, 30) / 30 * 70}deg)`;
  $('#rate').textContent = !ok ? 'Put in both numbers' : a < 0.05 ? 'Spot on' : `${a < 10 ? a.toFixed(1) : Math.round(a)} seconds a day ${r > 0 ? 'fast' : 'slow'}`;
  $('#say').textContent = !ok ? 'Set your watch by your phone, wait a day or more, then see how far apart they are.' : a <= 8 ? 'That is what we promise when it leaves us. Leave it alone.' : a <= 20 ? 'A bit out. It may have been near a magnet, or it may only need its lever nudged. We do that for nothing.' : 'That is too much. The oil has probably dried and it needs a service.';
}
for (const e of [off, days, way]) e.addEventListener('input', show); show();
initForm($('#service'), f => { const n = $('#service'); n.outerHTML = `<div class="done" id="done" tabindex="-1" role="status"><h2>The box is on its way</h2><p>We will post a padded box to ${esc(String(f.get('post')).toUpperCase())} tomorrow, ${esc(String(f.get('name')).trim().split(/\s+/)[0])}. Put the watch in and hand it in at any post office. The postage is paid.</p></div>`; $('#done').focus({ preventScroll: true }); });
const stage = await Stage.open($('#bench')); if (stage) { stage.floor(d.ground); const B = stage.w.d.at.balance, set = () => { const b = { ...BASE, ry: -Math.PI, strap: 0, env: 1.55, px: B[0] + 1, py: B[1], pz: -4, rx: -0.36 }; stage.want = phone() ? { ...b, y: 0.21, s: 1.5 } : { ...b, x: 0.24, y: -0.03, s: 1.9, ry: -Math.PI - 0.2 }; }; set(); stage.at = { ...stage.want }; addEventListener('resize', set); window.stage = stage; if (reduced) setInterval(() => { stage.dirty = true; }, 1000); stage.run(); }
