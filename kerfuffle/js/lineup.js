// Nine suspects against a height chart. They cannot stand still, which does not help their case.
import { $, $$, reduced, phone, clamp, tink, root } from './core.js';
import { CAST, FLAVOURS } from './data.js';
import { drawOne } from './cast.js';

const row = $('.row'), cv = $('canvas', row), x = cv.getContext('2d'), btns = $$('.who button'), keys = btns.map(b => b.dataset.k), up = keys.map(() => 0), hop = keys.map(() => 0); let W, H, q, cur = -1, t = 0, on = true, px = -1e4, py = 0, last = 0;
const size = () => { const r = cv.getBoundingClientRect(); W = r.width; H = r.height; q = Math.min(devicePixelRatio || 1, 1.5); cv.width = W * q; cv.height = H * q; }; size(); addEventListener('resize', () => { size(); if (reduced) draw(0); });
function pick(i, quiet) {
  cur = i; const c = CAST[keys[i]], cans = FLAVOURS.filter(f => f.who.includes(keys[i])); btns.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); $('#sus-h').textContent = c.name; $('.says blockquote').textContent = c.plea; $('.x-does').textContent = c.does; $('.x-from').textContent = c.from; $('.x-role').textContent = c.role;
  const x = $('.x-in'); x.replaceChildren(); if (cans.length) cans.forEach(f => { const a = document.createElement('a'); a.href = 'flavours.html#' + f.id; a.textContent = f.name; x.append(a); }); else x.textContent = 'All of them'; hop[i] = 1; if (!quiet) { tink(420 + i * 70, 0.08, 0.2); if (phone()) btns[i].scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); } if (reduced) { up.forEach((_, k) => { up[k] = k === i ? 1 : 0; }); draw(0); }
}
btns.forEach((b, i) => b.addEventListener('click', () => pick(i))); row.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top; }); row.addEventListener('pointerleave', () => { px = -1e4; });
function draw(dt) {
  t += dt; const s = getComputedStyle(root), d = s.getPropertyValue('--d').trim(), g = s.getPropertyValue('--g').trim(), n = keys.length, cw = btns[0].offsetWidth, mid = btns.map(b => b.offsetLeft + cw / 2), floor = H - 72, R = Math.min(cw * 0.4, H * 0.085); x.setTransform(q, 0, 0, q, 0, 0); x.clearRect(0, 0, W, H);
  const step = R * 1.25; for (let i = 0; i < 6; i++) { const y = floor - 34 - i * step; x.fillStyle = i % 2 ? '#D3DBE4' : '#F7F9FB'; x.fillRect(0, y - step, W, step); x.strokeStyle = d; x.lineWidth = 3; x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); x.fillStyle = d; x.font = '800 17px "Rethink Sans", sans-serif'; x.textAlign = 'left'; for (let k = 0; k * 900 < W; k++) x.fillText(`${(i + 1) * 2} cm`, 14 + k * 900, y - 8); }
  x.fillStyle = g; x.fillRect(0, floor - 34, W, H); x.fillStyle = d; x.fillRect(0, floor - 36, W, 4);
  const ord = keys.map((_, i) => i).sort((a, b) => up[a] - up[b]); for (const i of ord) {
    up[i] += ((i === cur ? 1 : 0) - up[i]) * Math.min(1, dt * 9); hop[i] = Math.max(0, hop[i] - dt * 2.2); const k = keys[i], e = up[i], r = R * (CAST[k].r / 30) * (1 + e * 0.42); let cx = mid[i], cy = floor - r * 0.9 + e * 12 - Math.sin(hop[i] * Math.PI) * 46, a = 0;
    if (k === 'gooseberry') cy -= Math.abs(Math.sin(t * 3.6)) * r * 1.1; else if (k === 'bubble') { cy -= r * 2.5 + Math.sin(t * 1.4) * r * 0.5; } else if (k === 'flower') { cy -= r * 1.3 + Math.sin(t * 1.1) * r * 0.5; cx += Math.sin(t * 0.7) * r * 0.4; a = t * 0.3; } else if (k === 'currant') { cx += e > 0.5 ? Math.sin(t * 30) * 2 : Math.max(0, Math.sin(t * 0.9)) * cw * 0.3; } else if (k === 'leaf') { a = Math.sin(t * 1.5) * 0.3; cy -= r * 0.7; } else if (k === 'cucumber') { const s = Math.sin(t * 0.8); cx += s * cw * 0.22; a = s * cw * 0.22 / r; } else if (k === 'lime') a = Math.sin(t * 2.2) * 0.35; else if (k === 'ginger') cx -= r * 0.24; else if (k === 'rhubarb') a = Math.sin(t * 0.8) * 0.02;
    x.fillStyle = 'rgba(0,0,0,.2)'; x.beginPath(); x.ellipse(cx, floor + 3 + e * 12, r * 0.9, r * 0.17, 0, 0, 7); x.fill(); const tx = px > -9e3 ? px : cur >= 0 && cur !== i ? mid[cur] : cx, ty = px > -9e3 ? py : cy + (cur === i ? 0 : 10), D = Math.hypot(tx - cx, ty - cy) || 1; drawOne(x, k, cx, cy, r, a, { m: k === 'rhubarb' ? 1 : i === cur ? 2 : k === 'gooseberry' ? 3 : 0, ex: (tx - cx) / D, ey: (ty - cy) / D, shut: (t + i * 0.9) % 4.1 < 0.12 });
  }
}
const loop = n => { if (!on || document.hidden) { last = 0; if (on) requestAnimationFrame(loop); return; } const dt = last ? Math.min(0.04, (n - last) / 1000) : 0; last = n; draw(dt); requestAnimationFrame(loop); };
const want = keys.indexOf(new URLSearchParams(location.search).get('who')); pick(want < 0 ? 0 : want, true); if (reduced) { document.fonts.ready.then(() => draw(0)); } else { new IntersectionObserver(es => { const v = es[0].isIntersecting; if (v && !on) { on = true; last = 0; requestAnimationFrame(loop); } else on = v; }).observe(row); requestAnimationFrame(loop); }

/* the verdict */
const quiz = $('#quiz'), out = $('.verdict'); quiz.addEventListener('submit', e => e.preventDefault());
quiz.addEventListener('change', () => {
  const d = new FormData(quiz), like = d.getAll('like'), hate = d.getAll('hate'); if (!like.length && !hate.length) { out.textContent = 'Tick something.'; return; }
  const ok = FLAVOURS.filter(f => !f.who.some(w => hate.includes(w))).map(f => [like.reduce((a, k) => a + f[k], 0), f]).sort((a, b) => b[0] - a[0]); out.replaceChildren();
  if (!ok.length) { out.textContent = 'None of them, then. Have some water and come back when you like something.'; return; } const f = ok[0][1], a = document.createElement('a'); a.href = 'flavours.html#' + f.id; a.textContent = f.name; out.append('It was ', a, '. ' + f.says);
});
