// Make yours: five choices, the watch turns to show the one you are on.
import { $, $$, root, esc, phone, store, initForm, reduced } from './core.js';
import { Stage, BASE } from './stage.js';
import { DIALS, STRAPS, CASES, HANDS, PRICE, by, money } from './data.js';
const q = new URLSearchParams(location.search), has = (l, id, d) => l.some(x => x.id === id) ? id : d, old = store.get('mine', {}), WORDS = 28;
const S = { dial: has(DIALS, q.get('dial'), has(DIALS, old.dial, store.get('dial', 'marmalade'))), hands: has(HANDS, q.get('hands') || old.hands, 'match'), case: has(CASES, q.get('case') || old.case, 'steel'), words: (q.get('words') ?? old.words ?? '').slice(0, WORDS) };
S.strap = has(STRAPS, q.get('strap') || (q.get('dial') ? '' : old.strap), by(DIALS, S.dial).strap);
const TABS = [['dial', 'Dial', DIALS], ['hands', 'Hands', HANDS], ['strap', 'Strap', STRAPS], ['case', 'Case', CASES], ['words', 'Back']]; let tab = 'dial', stage = null;
const T = Math.PI * 2, desk = { dial: { x: 0.24, s: 0.74, ry: -0.14, rx: -0.08 }, hands: { x: 0.24, s: 1.15, px: 0, py: -1, rx: -0.16, ry: -0.12 }, strap: { x: 0.24, y: 0.16, s: 0.5, rx: -0.24, ry: -0.42, rz: 0.12, env: 0.8 }, case: { x: 0.24, s: 0.82, rx: -0.3, ry: -0.78, rz: 0.08 }, words: { x: 0.265, s: 0.74, ry: -Math.PI, strap: 0 } };
const hand = { dial: { y: 0.215, s: 0.47, ry: -0.1 }, hands: { y: 0.215, s: 0.72, py: -1, rx: -0.12 }, strap: { y: 0.27, s: 0.33, rx: -0.22, ry: -0.36, rz: 0.12, env: 0.8 }, case: { y: 0.215, s: 0.48, rx: -0.3, ry: -0.75 }, words: { y: 0.215, s: 0.5, ry: -Math.PI, strap: 0 } };
const look = () => { if (stage) { stage.want = { ...BASE, ...(phone() ? hand : desk)[tab] }; stage.dirty = true; } };
const total = () => PRICE + by(STRAPS, S.strap).price + by(CASES, S.case).price + (S.words.trim() ? 35 : 0);
const params = () => { const u = new URLSearchParams({ dial: S.dial, hands: S.hands, strap: S.strap, case: S.case }); if (S.words.trim()) u.set('words', S.words.trim()); return u; };

function panel() {
  const box = $('#pick'), t = TABS.find(x => x[0] === tab); box.setAttribute('aria-labelledby', 'tab-' + tab);
  if (tab === 'words') { box.innerHTML = `<div class="field"><label for="words">Your words, cut round the back for £35</label><input id="words" maxlength="${WORDS}" autocomplete="off" value="${esc(S.words)}" placeholder="Wind me every morning"><p id="left"></p></div>`; const i = $('#words'), n = () => { $('#left').textContent = `${WORDS - i.value.length} letters left. Leave it empty and we cut "Wind me every morning" for nothing.`; }; n(); let w = 0; i.addEventListener('input', () => { S.words = i.value; n(); clearTimeout(w); w = setTimeout(() => stage?.engrave(S.words.trim()), 120); show(); }); return; }
  const now = by(t[2], S[tab]); box.innerHTML = `<div class="opts">${t[2].map(o => `<button class="opt" type="button" data-id="${o.id}" aria-pressed="${o.id === S[tab]}" ><img src="img/${tab}-${o.id === 'match' ? 'match-' + S.dial : o.id}.webp" alt="" width="108" height="108"><span>${o.name}</span></button>`).join('')}</div><p>${now.says ? now.says + '.'.repeat(/[.]$/.test(now.says) ? 0 : 1) : (now.price ? `Adds ${money(now.price)}.` : tab === 'strap' ? 'Vegetable-tanned leather, 20 mm wide. Included.' : 'Filled with lume, so they glow in the dark.')}${now.says && now.price ? ` Adds ${money(now.price)}.` : ''}</p>`;
}
function show() {
  const d = by(DIALS, S.dial), h = by(HANDS, S.hands), s = by(STRAPS, S.strap), c = by(CASES, S.case); root.style.setProperty('--ground', d.ground); $('#price').textContent = money(total());
  $('#sum').innerHTML = [['Dial', d.name], ['Hands', h.id === 'match' ? 'To suit the dial' : h.name], ['Strap', s.name + ' leather'], ['Case', c.name + ', 38 mm'], ['On the back', S.words.trim() || 'Wind me every morning']].map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('') + `<dt class="total">Total</dt><dd class="total">${money(total())}</dd>`;
  stage?.floor(d.ground); stage?.wear(d.id, s.id, h.color, c.color); store.set('mine', S); store.set('dial', S.dial); store.set('words', S.words.trim()); history.replaceState(null, '', '?' + params());
}
const tabs = $('#tabs'); tabs.innerHTML = TABS.map(([id, n]) => `<button type="button" role="tab" id="tab-${id}" data-id="${id}" aria-controls="pick">${n}</button>`).join('');
function go(id, focus) { tab = id; $$('button', tabs).forEach(b => { const on = b.dataset.id === id; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); }); panel(); look(); }
tabs.addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(b.dataset.id); }); tabs.addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); const i = TABS.findIndex(t => t[0] === tab); go(TABS[(i + k + TABS.length) % TABS.length][0], true); } });
$('#pick').addEventListener('click', e => { const b = e.target.closest('.opt'); if (!b) return; S[tab] = b.dataset.id; if (tab === 'dial') S.strap = by(DIALS, S.dial).strap; panel(); $(`.opt[data-id="${S[tab]}"]`).focus({ preventScroll: true }); show(); });
$('#copy').addEventListener('click', async e => { const b = e.currentTarget, u = new URL('build.html?' + params(), location.href).href; try { await navigator.clipboard.writeText(u); b.textContent = 'Link copied'; } catch (x) { b.textContent = 'Copy it from the address bar'; } setTimeout(() => { b.textContent = 'Copy a link to this watch'; }, 2600); });
$('#to-order').addEventListener('click', () => { $('#order').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); setTimeout(() => $('#o-name').focus({ preventScroll: true }), 700); });
initForm($('#order-form'), f => { const n = $('#order-form'), who = String(f.get('name')).trim().split(/\s+/)[0], no = 'T' + String(Date.now()).slice(-5); n.outerHTML = `<div class="done" id="done" tabindex="-1" role="status"><h2>Thank you, ${esc(who)}</h2><p>Your watch is job ${no}. We will write to ${esc(f.get('email'))} within two days with a date, and you pay nothing until you have said yes to it.</p></div>`; $('#done').focus({ preventScroll: true }); });
go('dial'); show();
stage = await Stage.open($('#bench'), { dial: S.dial, strap: S.strap }); if (stage) { stage.engrave(S.words.trim()); show(); look(); stage.at = { ...stage.want }; addEventListener('resize', look); stage.grab($('.maker')); window.stage = stage; if (reduced) setInterval(() => { stage.dirty = true; }, 1000); stage.run(); }
