// Shared behaviour: menu, header, cart drawer (localStorage), toast, magnetic buttons, reveals, form helpers.
import { BLENDS, money, blendById } from './data.js';

export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const isReel = new URLSearchParams(location.search).has('reel');
const $ = (s, r = document) => r.querySelector(s);

/* ---------- menu ---------- */
export function initMenu() {
  const btn = $('.menu-btn'), nav = $('#nav');
  if (!btn || !nav) return;
  const set = open => {
    btn.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('open', open);
    document.body.classList.toggle('menu-open', open);
  };
  btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { set(false); btn.focus(); } });
}

export function initHeader(solidAfter) {
  const head = $('#head');
  if (!head) return;
  const upd = () => head.classList.toggle('solid', solidAfter());
  addEventListener('scroll', upd, { passive: true }); upd();
}

/* ---------- toast ---------- */
let toastEl, toastT;
export function toast(msg) {
  if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); toastEl.setAttribute('aria-live', 'polite'); document.body.appendChild(toastEl); }
  toastEl.textContent = msg; toastEl.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), 2600);
}

/* ---------- cart ---------- */
const KEY = 'shonali-cart-v1';
export const FREE_SHIP = 1500, SHIP = 80;
export function readCart() { try { const c = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(c) ? c.filter(i => i && i.key && i.qty > 0 && i.price > 0) : []; } catch (e) { return []; } }
function writeCart(c) { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) { /* private mode */ } renderCart(); }
export function clearCart() { writeCart([]); }
export function cartTotals(c = readCart()) {
  const sub = c.reduce((s, i) => s + i.price * i.qty, 0);
  const ship = sub === 0 || sub >= FREE_SHIP ? 0 : SHIP;
  return { sub, ship, total: sub + ship, count: c.reduce((s, i) => s + i.qty, 0) };
}
export function addToCart(item, qty = 1) {
  const c = readCart();
  const ex = c.find(i => i.key === item.key);
  if (ex) ex.qty = Math.min(20, ex.qty + qty); else c.push({ ...item, qty: Math.min(20, qty) });
  writeCart(c);
  const cnt = document.querySelectorAll('[data-cart-count]');
  cnt.forEach(el => { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); });
  toast(`${item.name} (${item.size}) added to your cart`);
}
export function blendItem(b, sizeId) {
  const s = b.sizes.find(x => x.id === sizeId) || b.sizes[0];
  return { key: `${b.id}-${s.id}`, id: b.id, name: b.name, size: s.label, price: s.price, color: b.colors.field, ink: b.colors.ink, letter: b.word[0] };
}

let drawer, lastFocus;
function buildDrawer() {
  const scrim = document.createElement('div'); scrim.className = 'cart-scrim';
  drawer = document.createElement('aside');
  drawer.className = 'cart'; drawer.id = 'cart';
  drawer.setAttribute('role', 'dialog'); drawer.setAttribute('aria-modal', 'true'); drawer.setAttribute('aria-labelledby', 'cart-title');
  drawer.innerHTML = `<div class="cart-head"><h2 id="cart-title">Your cart</h2><button class="cart-close" type="button" aria-label="Close cart">×</button></div>
  <ul class="cart-items" id="cart-items"></ul>
  <div class="cart-foot" id="cart-foot"></div>`;
  document.body.append(scrim, drawer);
  scrim.addEventListener('click', closeCart);
  drawer.querySelector('.cart-close').addEventListener('click', closeCart);
  drawer.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeCart();
    if (e.key === 'Tab') {
      const f = [...drawer.querySelectorAll('button, a[href], input')].filter(x => x.offsetParent !== null);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });
  drawer.addEventListener('click', e => {
    const b = e.target.closest('button[data-act]'); if (!b) return;
    const c = readCart(); const it = c.find(i => i.key === b.dataset.key); if (!it) return;
    if (b.dataset.act === 'inc') it.qty = Math.min(20, it.qty + 1);
    if (b.dataset.act === 'dec') it.qty -= 1;
    if (b.dataset.act === 'rm') it.qty = 0;
    writeCart(c.filter(i => i.qty > 0));
    const again = drawer.querySelector(`button[data-act="${b.dataset.act}"][data-key="${CSS.escape(b.dataset.key)}"]`) || drawer.querySelector('.cart-close');
    again.focus();
  });
}
export function openCart() {
  lastFocus = document.activeElement;
  document.body.classList.add('cart-open');
  document.querySelectorAll('.cart-btn').forEach(b => b.setAttribute('aria-expanded', 'true'));
  setTimeout(() => drawer.querySelector('.cart-close').focus(), 50);
}
export function closeCart() {
  if (!document.body.classList.contains('cart-open')) return;
  document.body.classList.remove('cart-open');
  document.querySelectorAll('.cart-btn').forEach(b => b.setAttribute('aria-expanded', 'false'));
  if (lastFocus && lastFocus.focus) lastFocus.focus();
}
export function renderCart() {
  const c = readCart(), t = cartTotals(c);
  document.querySelectorAll('[data-cart-count]').forEach(el => { el.textContent = t.count; });
  if (!drawer) return;
  const list = drawer.querySelector('#cart-items'), foot = drawer.querySelector('#cart-foot');
  if (!c.length) {
    list.innerHTML = `<li class="cart-empty"><p>Your cart is empty. The kettle is waiting.</p><a class="btn btn-line" href="index.html#blends">Browse the blends</a></li>`;
  } else {
    const hex = (v, d) => (/^#[0-9a-f]{6}$/i.test(v) ? v : d);
    list.innerHTML = c.map(i => ({ ...i, key: esc(i.key), letter: esc(String(i.letter || 'S').slice(0, 1)), color: hex(i.color, '#E8A33D'), ink: hex(i.ink, '#241102') })).map(i => `<li class="cart-item">
      <span class="ci-swatch" style="background:${i.color};color:${i.ink}" aria-hidden="true">${i.letter}</span>
      <div><p class="ci-name">${esc(i.name)}</p><p class="ci-meta">${esc(i.size)}${i.detail ? ' · ' + esc(i.detail) : ''}</p>
        <div class="ci-qty"><button type="button" data-act="dec" data-key="${i.key}" aria-label="One less ${esc(i.name)}">-</button><span aria-label="Quantity">${i.qty}</span><button type="button" data-act="inc" data-key="${i.key}" aria-label="One more ${esc(i.name)}">+</button></div></div>
      <div class="ci-right"><span>${money(i.price * i.qty)}</span><button class="ci-remove" type="button" data-act="rm" data-key="${i.key}">Remove</button></div></li>`).join('');
  }
  const left = FREE_SHIP - t.sub;
  foot.innerHTML = `<div class="cart-row"><span>Subtotal</span><span>${money(t.sub)}</span></div>
    <div class="cart-row"><span>Delivery</span><span>${t.sub === 0 ? '-' : t.ship ? money(t.ship) : 'Free'}</span></div>
    <div class="cart-row total"><span>Total</span><span>${money(t.total)}</span></div>
    ${t.sub > 0 && left > 0 ? `<p class="cart-ship">Add ${money(left)} more for free delivery.</p>` : ''}
    <a class="btn btn-solid" href="checkout.html" ${c.length ? '' : 'aria-disabled="true" tabindex="-1"'}>Go to checkout</a>`;
}
export const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

export function initCart() {
  buildDrawer(); renderCart();
  document.querySelectorAll('.cart-btn').forEach(b => b.addEventListener('click', openCart));
  addEventListener('storage', e => { if (e.key === KEY) renderCart(); });
}

/* ---------- magnetic buttons ---------- */
export function initMagnetic() {
  if (reduced || matchMedia('(hover: none)').matches) return;
  document.querySelectorAll('.magnetic').forEach(el => {
    let raf = 0;
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width / 2) * 0.22, y = (e.clientY - r.top - r.height / 2) * 0.3;
      cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { el.style.transform = `translate(${x}px, ${y}px)`; });
    });
    el.addEventListener('pointerleave', () => { cancelAnimationFrame(raf); el.style.transition = 'transform .6s cubic-bezier(.2,1.6,.4,1)'; el.style.transform = ''; setTimeout(() => { el.style.transition = ''; }, 600); });
  });
}

/* ---------- reveals and counters ---------- */
export function countUp(el) {
  if (el.dataset.done) return; el.dataset.done = '1';
  const to = +el.dataset.to, div = +(el.dataset.div || 1);
  const fmt = v => div > 1 ? (v / div).toFixed(1) : Math.round(v).toLocaleString('en-US');
  if (reduced) { el.textContent = fmt(to); return; }
  const t0 = performance.now(), dur = 1400;
  const step = now => { const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 4); el.textContent = fmt(to * e); if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
export function initReveals(root = document) {
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    e.target.querySelectorAll('.countup').forEach(countUp);
    if (e.target.classList.contains('countup')) countUp(e.target);
    io.unobserve(e.target);
  }), { threshold: 0.25 });
  root.querySelectorAll('[data-reveal], .countup').forEach(el => io.observe(el));
}

/* ---------- forms ---------- */
export function setErr(input, msg) {
  const err = input.getAttribute('aria-describedby') && document.getElementById(input.getAttribute('aria-describedby'));
  input.setAttribute('aria-invalid', msg ? 'true' : 'false');
  if (err) err.textContent = msg || '';
  return !msg;
}
export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export function check(input, rules) {
  const v = input.value.trim();
  for (const [test, msg] of rules) if (!test(v)) return setErr(input, msg);
  return setErr(input, '');
}
export function liveClear(form) {
  form.addEventListener('input', e => { if (e.target.getAttribute('aria-invalid') === 'true') setErr(e.target, ''); });
}

export function boot({ solidAfter } = {}) {
  initMenu(); initCart(); initMagnetic();
  initHeader(solidAfter || (() => scrollY > 40));
  if (isReel) document.body.classList.add('reel');
}
export { BLENDS, money, blendById };
