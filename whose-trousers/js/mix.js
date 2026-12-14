// The mixer: five rows, six people, one look you can send to somebody.
import { $, $$, PIECES, SLOTS, money, piece, esc, setWho, addToBag, lookLink, readLook, reduced } from './core.js';
import { faces, solo } from './bits.js';
let { p, w, ways } = readLook(new URLSearchParams(location.search)); const inSlot = (s) => PIECES.filter((x) => x.slot === s), NAMES = { hat: 'hat', coat: 'coat', top: 'top', bottom: 'trousers', shoes: 'shoes' }, say = (m) => { $('#x-say').textContent = m; };
const slots = $('#x-slots'), arrow = (d) => `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="${d}"/></svg>`;
slots.innerHTML = SLOTS.map((s) => `<div class="slot" data-s="${s}"><button type="button" data-d="-1" aria-label="Previous ${NAMES[s]}">${arrow('M20 6 9 16l11 10')}</button><button type="button" data-d="1" aria-label="Next ${NAMES[s]}">${arrow('m12 6 11 10-11 10')}</button></div>`).join('');
const at = { hat: 0.95, coat: 0.79, top: 0.6, bottom: 0.36, shoes: 0.07 };
const S = solo($('#x-slab canvas'), { who: p.id, wears: w, ways, fill: 1.2, foot: 0.07, extra(S, v) { for (const e of slots.children) e.style.top = (0.5 - (S.a.b.H * at[e.dataset.s] - S.cy) / S.WH) * v.ch + 'px'; } });
function draw(url = true) {
  $('#x-list').innerHTML = SLOTS.map((s) => { const d = w[s] && piece(w[s]); return d ? `<li><a href="piece.html?id=${d.id}&who=${p.id}&way=${ways[s] || 0}">${esc(d.name)}</a><b>${money(d.price)}</b><span class="sw">${d.ways.map((c, i) => `<button type="button" data-s="${s}" data-w="${i}" style="--c:${c.hex}" aria-pressed="${i === (ways[s] || 0)}" aria-label="${esc(d.name)} in ${esc(c.name)}"></button>`).join('')}</span></li>` : `<li><span>No ${NAMES[s]}</span><b>${money(0)}</b></li>`; }).join('');
  $('#x-sum').textContent = money(SLOTS.reduce((n, s) => n + (w[s] ? piece(w[s]).price : 0), 0)); $$('#x-who button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === p.id))); if (url) history.replaceState(null, '', lookLink(p.id, w, ways));
}
function change(s, d) { const L = [...(s === 'hat' || s === 'coat' ? [null] : []), ...inSlot(s).map((x) => x.id)], i = L.indexOf(w[s] || null); w[s] = L[(i + d + L.length) % L.length]; ways[s] = 0; if (S) { S.a.wear(s, w[s], 0); S.a.strike(S.a.p.pose); } say(''); draw(); }
slots.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) change(b.parentNode.dataset.s, +b.dataset.d); });
$('#x-list').addEventListener('click', (e) => { const b = e.target.closest('[data-w]'); if (!b) return; const s = b.dataset.s; ways[s] = +b.dataset.w; S?.a.wear(s, w[s], ways[s]); draw(); $(`[data-s="${s}"][data-w="${ways[s]}"]`, $('#x-list'))?.focus(); });
// swipe the part of the body you want to change
let id = null, x0 = 0, y0 = 0; const g = $('#x-slab .grab'); g.addEventListener('pointerdown', (e) => { id = e.pointerId; x0 = e.clientX; y0 = e.clientY; }); addEventListener('pointercancel', () => { id = null; });
addEventListener('pointerup', (e) => { if (e.pointerId !== id) return; id = null; const d = e.clientX - x0; if (Math.abs(d) < 24) return; const y = y0 - g.getBoundingClientRect().top, n = [...slots.children].map((c) => [Math.abs(parseFloat(c.style.top) - y), c.dataset.s]).sort((a, b) => a[0] - b[0])[0][1]; change(n, d < 0 ? 1 : -1); if (S) S.tv = Math.max(-3, Math.min(3, d * 0.02)); });
faces($('#x-who'), p.id, (i) => { p = setWho(i); S?.put(i, w, ways); draw(); });
const lines = ['It works. Don’t ask why.', 'Morag has left the house in worse.', 'Bold. Keep the shoes.', 'Suhani says it’s a minor sixth.', 'Nobody will sit next to you on the bus. Result.', 'Tomek is crying again. In a good way.'];
$('#x-rand').addEventListener('click', () => {
  SLOTS.forEach((s, i) => { const L = inSlot(s), a = w[s] = L[(Math.random() * L.length) | 0].id, b = ways[s] = (Math.random() * 3) | 0; setTimeout(() => { if (w[s] === a) S?.a.wear(s, a, b); }, reduced ? 0 : i * 80); });
  if (S) { const a = S.a; if (!reduced) { S.tv = 7; a.jump(2); } a.smile('oh'); setTimeout(() => a.smile(), 900); } say(lines[(Math.random() * lines.length) | 0]); draw();
});
$('#x-buy').addEventListener('click', () => addToBag(SLOTS.filter((s) => w[s]).map((s) => ({ id: w[s], way: ways[s] || 0 }))));
$('#x-link').addEventListener('click', async () => { const u = new URL(lookLink(p.id, w, ways), location.href).href; try { await navigator.clipboard.writeText(u); say('Copied. Send it to someone honest.'); } catch (e) { draw(); say('The link to this look is in the address bar. Copy it from there.'); } });
$('#x-save').addEventListener('click', () => {
  if (!S) { say('Your browser can’t draw the picture. The link still works.'); return; } const c = document.createElement('canvas'), v = S.view, k = v.h; c.width = Math.round(k * 0.8); c.height = k; const x = c.getContext('2d'); x.fillStyle = p.pal.bg; x.fillRect(0, 0, c.width, k); x.fillStyle = p.pal.deep; x.textAlign = 'center'; x.font = `900 ${k * 0.17}px "Londrina Solid"`; x.fillText('Whose', c.width / 2, k * 0.17); x.fillText('trousers?', c.width / 2, k * 0.31); x.drawImage(v.canvas, (v.w - c.width) / 2, 0, c.width, k, 0, 0, c.width, k);
  c.toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `whose-trousers-${p.id}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); say('Saved. Check your downloads.'); });
});
setWho(p.id, false); draw(false);
