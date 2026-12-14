// Shared by every page: who is in front, the menu, the bag, small helpers.
import { PEOPLE, PIECES, SIZES, SLOTS, money, person, piece } from './data.js';
export { PEOPLE, PIECES, SIZES, SLOTS, money, person, piece };
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, small = matchMedia('(max-width: 760px)').matches, isReel = new URLSearchParams(location.search).has('reel');
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const store = { get(k, d) { try { const v = JSON.parse(localStorage.getItem('wt-' + k)); return v ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('wt-' + k, JSON.stringify(v)); } catch (e) { /* private mode */ } } };
if (isReel) document.documentElement.classList.add('reel');

/* the whole site takes the colour of whoever is in front */
export const who = () => person(store.get('who', 'kenna')).id;
export function setWho(id, keep = true) { const p = person(id), s = document.documentElement.style; s.setProperty('--bg', p.pal.bg); s.setProperty('--deep', p.pal.deep); s.setProperty('--pale', p.pal.pale); $('meta[name="theme-color"]')?.setAttribute('content', p.pal.bg); if (keep) store.set('who', p.id); return p; }
export const size = () => store.get('size', '2');

/* a line that says what just happened */
let tEl, tT; export function toast(msg) { if (!tEl) { tEl = document.createElement('p'); tEl.className = 'toast'; tEl.setAttribute('role', 'status'); document.body.append(tEl); } tEl.textContent = msg; tEl.classList.add('on'); clearTimeout(tT); tT = setTimeout(() => tEl.classList.remove('on'), 2800); }

/* the menu is a pair of trousers */
const mb = $('.menu-btn'), menu = $('#menu');
function setMenu(open) { mb.setAttribute('aria-expanded', String(open)); $('.menu-word').textContent = open ? 'Close' : 'Menu'; document.body.classList.toggle('menu-open', open); if (open) { menu.hidden = false; void menu.offsetWidth; menu.classList.add('on'); } else { menu.classList.remove('on'); setTimeout(() => { if (!menu.classList.contains('on')) menu.hidden = true; }, reduced ? 0 : 420); } for (const e of [$('main'), $('.foot')]) if (e) e.inert = open; }
mb?.addEventListener('click', () => setMenu(mb.getAttribute('aria-expanded') !== 'true')); menu?.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('menu-open')) { setMenu(false); mb.focus(); } }); addEventListener('pageshow', (e) => { if (e.persisted && menu && !menu.hidden) setMenu(false); });

/* the bag */
export const readBag = () => { const b = store.get('bag', []); return Array.isArray(b) ? b.filter((i) => i && PIECES.some((p) => p.id === i.id) && i.qty > 0) : []; };
export function writeBag(b) { store.set('bag', b); count(); dispatchEvent(new Event('bag')); }
export const bagTotal = (b = readBag()) => b.reduce((s, i) => s + piece(i.id).price * i.qty, 0);
export function addToBag(items, say) { const b = readBag(); for (const { id, way = 0, sz = size() } of items) { const s = b.find((i) => i.id === id && i.way === way && i.sz === sz); if (s) s.qty = Math.min(20, s.qty + 1); else b.push({ id, way, sz, qty: 1 }); } writeBag(b); $$('.bag-btn').forEach((n) => { n.classList.remove('bump'); void n.offsetWidth; n.classList.add('bump'); }); toast(say || (items.length === 1 ? `${piece(items[0].id).name}, size ${items[0].sz || size()}, is in your bag` : `${items.length} pieces are in your bag`)); }
const count = () => { const n = readBag().reduce((s, i) => s + i.qty, 0); $$('[data-bag-count]').forEach((e) => { e.textContent = n; }); $$('.bag-btn').forEach((e) => e.setAttribute('aria-label', `Your bag, ${n} ${n === 1 ? 'piece' : 'pieces'}`)); };
count(); addEventListener('storage', count);

/* looks travel as links: person.piece-way.piece-way... */
export const lookLink = (p, w, ways = {}) => `mix.html?who=${p}&look=${SLOTS.map((s) => (w[s] ? PIECES.findIndex((x) => x.id === w[s]).toString(36) + (ways[s] || 0) : '-')).join('.')}`;
export function readLook(q) { const p = person(q.get('who') || who()), raw = q.get('look'); if (!raw) return { p, w: { ...p.wears }, ways: {} }; const w = {}, ways = {}; raw.split('.').forEach((c, i) => { const s = SLOTS[i]; if (!s) return; if (c === '-') { w[s] = null; return; } const x = PIECES[parseInt(c.slice(0, -1), 36)]; w[s] = x && x.slot === s ? x.id : p.wears[s]; ways[s] = Math.min(2, Math.max(0, +c.slice(-1) || 0)); }); for (const s of SLOTS) if (w[s] === undefined) w[s] = p.wears[s]; return { p, w, ways }; }

/* forms */
export const fail = (input, msg) => { const e = document.getElementById(input.id + '-e'); if (e) e.textContent = msg || ''; input.setAttribute('aria-invalid', msg ? 'true' : 'false'); return !msg; };
export const isMail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
$$('form').forEach((f) => f.addEventListener('submit', (e) => e.preventDefault()));
$$('form[data-form="post"]').forEach((f) => f.addEventListener('submit', () => { const i = $('input', f); if (!fail(i, isMail(i.value) ? '' : 'That address needs an @ and a dot')) { i.focus(); return; } f.innerHTML = '<p class="done" role="status">Thanks. One letter a month, through the door at the bottom.</p>'; }));

/* dragging sideways with a finger or a mouse. fn gets (dx, total) and end gets (velocity, total, wasTap, event) */
export function drag(el, fn, end, start) { let id = null, x = 0, x0 = 0, v = 0, t = 0, y0 = 0; el.addEventListener('pointerdown', (e) => { if (id !== null || (e.button && e.pointerType === 'mouse')) return; id = e.pointerId; x = x0 = e.clientX; y0 = e.clientY; v = 0; t = e.timeStamp; start?.(e); }); addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; const d = e.clientX - x, dt = Math.max(1, e.timeStamp - t); if (Math.abs(e.clientX - x0) > 6) el.classList.add('dragging'); v = v * 0.6 + (d / dt) * 0.4; x = e.clientX; t = e.timeStamp; fn(d, x - x0, e); }); const up = (e) => { if (e.pointerId !== id) return; id = null; el.classList.remove('dragging'); end?.(e.timeStamp - t > 90 ? 0 : v, e.clientX - x0, Math.abs(e.clientX - x0) < 7 && Math.abs(e.clientY - y0) < 10 && e.type === 'pointerup', e); }; addEventListener('pointerup', up); addEventListener('pointercancel', up); }
if (!document.body.classList.contains('home')) setWho(who(), false);
