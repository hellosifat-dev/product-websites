// Shared by every page: helpers, the header, the chest of drawers, the dovetail between pages, forms and the order list.
import { item, price, gbp } from './data.js';
import { WOODS, CLOTHS } from './world.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const params = new URLSearchParams(location.search);
export const REEL = params.has('reel');
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const store = { get(k, f) { try { const v = localStorage.getItem('db:' + k); return v ? JSON.parse(v) : f; } catch { return f; } }, set(k, v) { try { localStorage.setItem('db:' + k, JSON.stringify(v)); } catch { /* private window */ } } };
const root = document.documentElement;

/* ---------- what it is made of: kept from page to page ---------- */
export const look = { wood: WOODS[store.get('wood')] ? store.get('wood') : 'ash', cloth: CLOTHS[store.get('cloth')] ? store.get('cloth') : 'moss' };
const heard = []; export const onLook = (f) => heard.push(f);
export function setLook(o) { Object.assign(look, o); store.set('wood', look.wood); store.set('cloth', look.cloth); mark(); heard.forEach((f) => f(look)); }
const mark = () => { $$('[data-wood]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.wood === look.wood)); $$('[data-cloth]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.cloth === look.cloth)); $$('.wood-name').forEach((e) => { e.textContent = WOODS[look.wood].name; }); $$('.wood-note').forEach((e) => { e.textContent = WOODS[look.wood].note; }); $$('.cloth-name').forEach((e) => { e.textContent = CLOTHS[look.cloth].name; }); };
$$('.woods').forEach((e) => { e.innerHTML = Object.entries(WOODS).map(([k, w]) => `<button type="button" data-wood="${k}" aria-label="${w.name}" style="background-image:url(img/w-${k}.webp)"></button>`).join(''); });
$$('.cloths').forEach((e) => { e.innerHTML = Object.entries(CLOTHS).map(([k, w]) => `<button type="button" data-cloth="${k}" aria-label="${w.name} wool" style="background-image:url(img/c-${k}.webp)"></button>`).join(''); });
document.addEventListener('click', (e) => { const b = e.target.closest('[data-wood],[data-cloth]'); if (b) setLook(b.dataset.wood ? { wood: b.dataset.wood } : { cloth: b.dataset.cloth }); }); mark();

/* ---------- the order list ---------- */
export const order = { get list() { return store.get('order', []).filter((r) => item(r.id)); }, put(l) { store.set('order', l); count(); }, add(r) { const l = this.list, k = (q) => [q.id, q.wood, q.cloth, q.size].join(); const f = l.find((q) => k(q) === k(r)); if (f) f.n = Math.min(12, f.n + 1); else l.push({ ...r, n: 1 }); this.put(l); }, total() { return this.list.reduce((s, r) => s + price(r.id, r) * r.n, 0); } };
export const describe = (r) => { const i = item(r.id); return `${WOODS[r.wood].name}${i.cloth ? `, ${CLOTHS[r.cloth].name.toLowerCase()} wool` : ''}${i.size ? `, ${r.size.toFixed(2).replace(/0$/, '')} m` : ''}`; };
function count() { const n = order.list.reduce((s, r) => s + r.n, 0); $$('.n-order').forEach((e) => { e.textContent = n ? ` (${n})` : ''; }); }
count(); export { gbp, price };

/* ---------- header and the chest of drawers ---------- */
{
  const bar = $('#bar'), burger = $('#burger'), chest = $('#chest'); let last = scrollY;
  addEventListener('scroll', () => { const y = scrollY; if (!root.classList.contains('chest-open')) bar.classList.toggle('up', y > 160 && (REEL || y > last)); bar.classList.toggle('on', y > 60); last = y; }, { passive: true }); bar.addEventListener('focusin', () => bar.classList.remove('up'));
  const set = (o) => { root.classList.toggle('chest-open', o); burger.setAttribute('aria-expanded', o); burger.setAttribute('aria-label', o ? 'Close menu' : 'Open menu'); chest.toggleAttribute('inert', !o); if (o) bar.classList.remove('up'); };
  burger.addEventListener('click', () => set(!root.classList.contains('chest-open'))); addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.classList.contains('chest-open')) { set(false); burger.focus(); } }); matchMedia('(min-width: 901px)').addEventListener('change', (e) => e.matches && set(false));
}

/* ---------- between pages: two boards slide together, and apart on the other side ---------- */
{
  const cut = $('#cut'); cut.addEventListener('animationend', (e) => { if (e.animationName === 'leave-r') root.classList.remove('cut-open'); });
  try { sessionStorage.setItem('db:seen', '1'); } catch { /* blocked */ }
  addEventListener('pageshow', (e) => { if (e.persisted) root.classList.remove('cut-shut', 'cut-open', 'chest-open'); });
  if (!reduced) document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target) return; const u = new URL(a.href, location.href); if (u.origin !== location.origin || (u.pathname === location.pathname && u.search === location.search)) return;
    e.preventDefault(); try { sessionStorage.setItem('db:cut', '1'); } catch { /* blocked */ } root.classList.add('cut-shut'); setTimeout(() => { location.href = u.href; }, 400); setTimeout(() => root.classList.remove('cut-shut'), 2800);
  });
}

/* ---------- forms ---------- */
export function check(form) {
  const bad = []; $$('input,select,textarea', form).forEach((f) => {
    if (f.type === 'radio' || f.closest('[hidden]')) return; const v = f.type === 'checkbox' ? (f.checked ? 'y' : '') : f.value.trim(); let m = '';
    if (f.required && !v) m = f.dataset.miss || 'is missing'; else if (v && f.type === 'email' && !/^\S+@\S+\.\S{2,}$/.test(v)) m = 'does not look right'; else if (v && f.dataset.post && !/^[a-z]{1,2}\d[a-z\d]? ?\d[a-z]{2}$/i.test(v)) m = 'does not look like a UK postcode';
    f.setAttribute('aria-invalid', m ? 'true' : 'false'); if (m) bad.push([f, `${f.dataset.name || 'This'} ${m}.`]);
  });
  const err = $('.err', form); if (err) err.textContent = bad.map((b) => b[1]).slice(0, 3).join(' '); bad[0]?.[0].focus(); return !bad.length;
}
$$('form[data-mini]').forEach((f) => f.addEventListener('submit', (e) => { e.preventDefault(); if (check(f)) { const p = document.createElement('p'); p.className = 'done'; p.setAttribute('role', 'status'); p.textContent = f.dataset.mini; f.replaceWith(p); } }));

/** Drag a piece round with a finger or the mouse; it keeps a little of the push. */
export function spin(el, W, { on, tap } = {}) {
  const s = { yaw: 0, v: 0, id: null }; let x = 0, y = 0, x0 = 0, moved = false;
  el.addEventListener('pointerdown', (e) => { if (e.button) return; s.id = e.pointerId; x = x0 = e.clientX; y = e.clientY; moved = false; });
  addEventListener('pointermove', (e) => { if (e.pointerId !== s.id) return; const d = e.clientX - x; if (Math.abs(e.clientX - x0) > 5) { moved = true; root.classList.add('holding'); } x = e.clientX; if (on && !on(e, d)) return; s.yaw += d * .009; s.v = d * .5; W.wake(); });
  const end = (e) => { if (e.pointerId !== s.id) return; s.id = null; root.classList.remove('holding'); if (!moved && e.type === 'pointerup' && Math.abs(e.clientY - y) < 8) tap?.(e); s.up?.(e, e.clientX - x0); }; addEventListener('pointerup', end); addEventListener('pointercancel', end);
  W.onTick((dt) => { if (s.id !== null || !s.v) return false; s.yaw += s.v * dt * .55; s.v *= Math.exp(-dt * 4); if (Math.abs(s.v) < .01) s.v = 0; return true; }); return s;
}
