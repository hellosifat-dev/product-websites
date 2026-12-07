// Shared on every page: mobile menu, cart storage, cart drawer and a polite live region.
import { getProduct, getColour, getOption, getPart, unitPrice, money, ENGRAVING_PRICE } from '../data/products.js';

// ---------------------------------------------------------------------------
// Cart storage (localStorage). Prices are computed from data/products.js on read.
// ---------------------------------------------------------------------------
const KEY = 'sonora-cart-v1';
const MAX_QTY = 5;
const listeners = new Set();

function read() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(raw) ? raw.filter(i => i && describe(i)) : [];
  } catch { return []; }
}
function write(items) {
  try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* private mode: keep in memory only */ memory = items; }
  listeners.forEach(fn => fn(items));
}
let memory = null;
const items = () => memory || read();

export function describe(item) {
  if (item.type === 'part') {
    const p = getPart(item.id);
    if (!p) return null;
    return { title: p.name, detail: p.note, unit: p.price, swatch: null, href: 'support.html#parts' };
  }
  const p = getProduct(item.id);
  if (!p) return null;
  const c = getColour(p, item.colour), o = getOption(p, item.option);
  const bits = [c.name, o.name];
  if (item.engraving) bits.push(`Engraved "${item.engraving}" (+${money(ENGRAVING_PRICE)})`);
  return {
    title: p.name,
    detail: bits.join(', '),
    unit: unitPrice(p, c.id, o.id, item.engraving),
    swatch: c.shell,
    href: `product.html?id=${p.id}&colour=${c.id}&option=${o.id}`,
    status: p.status,
  };
}

export const cart = {
  items,
  count: () => items().reduce((n, i) => n + i.qty, 0),
  subtotal: () => items().reduce((s, i) => s + (describe(i)?.unit || 0) * i.qty, 0),
  add(entry) {
    const key = [entry.type || 'product', entry.id, entry.colour || '', entry.option || '', (entry.engraving || '').trim()].join('|');
    const list = items();
    const found = list.find(i => i.key === key);
    if (found) found.qty = Math.min(MAX_QTY, found.qty + (entry.qty || 1));
    else list.push({ key, type: entry.type || 'product', id: entry.id, colour: entry.colour, option: entry.option, engraving: (entry.engraving || '').trim(), qty: Math.min(MAX_QTY, entry.qty || 1) });
    write(list);
    return key;
  },
  setQty(key, qty) {
    const list = items();
    const i = list.find(x => x.key === key);
    if (!i) return;
    i.qty = Math.max(1, Math.min(MAX_QTY, qty));
    write(list);
  },
  remove(key) { write(items().filter(i => i.key !== key)); },
  clear() { write([]); },
  onChange(fn) { listeners.add(fn); },
  MAX_QTY,
};
window.addEventListener('storage', (e) => { if (e.key === KEY) listeners.forEach(fn => fn(items())); });

// ---------------------------------------------------------------------------
// Live region for short announcements
// ---------------------------------------------------------------------------
const live = document.createElement('div');
live.className = 'sr-only';
live.setAttribute('aria-live', 'polite');
document.body.appendChild(live);
export function announce(msg) { live.textContent = ''; setTimeout(() => { live.textContent = msg; }, 30); }

// ---------------------------------------------------------------------------
// Mobile menu
// ---------------------------------------------------------------------------
const menuBtn = document.getElementById('menu-btn');
const menu = document.getElementById('menu');
if (menuBtn && menu) {
  const closeMenu = () => { menuBtn.setAttribute('aria-expanded', 'false'); menu.classList.remove('open'); };
  menuBtn.addEventListener('click', () => {
    const open = menuBtn.getAttribute('aria-expanded') !== 'true';
    menuBtn.setAttribute('aria-expanded', String(open));
    menu.classList.toggle('open', open);
  });
  menu.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMenu));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') { closeMenu(); menuBtn.focus(); } });
  window.addEventListener('resize', () => { if (window.innerWidth > 960) closeMenu(); });
}

// ---------------------------------------------------------------------------
// Cart drawer
// ---------------------------------------------------------------------------
const drawer = document.createElement('div');
drawer.className = 'drawer';
drawer.id = 'cart';
drawer.hidden = true;
drawer.innerHTML = `
  <div class="drawer-scrim" data-cart-close></div>
  <section class="drawer-panel" role="dialog" aria-modal="true" aria-labelledby="cart-title" tabindex="-1">
    <header class="drawer-head">
      <h2 id="cart-title">Your cart</h2>
      <button class="icon-btn" type="button" data-cart-close aria-label="Close cart"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
    </header>
    <ul class="cart-list" data-cart-list></ul>
    <div class="cart-empty" data-cart-empty>
      <p>Your cart is empty.</p>
      <p><a href="product.html?id=one">Configure Sonora One</a> or <a href="compare.html">compare the lineup</a>.</p>
    </div>
    <footer class="drawer-foot" data-cart-foot>
      <div class="drawer-total"><span>Subtotal</span><strong data-cart-subtotal>$0</strong></div>
      <p class="fine">Delivery is free. Nothing is charged until your order ships.</p>
      <a class="btn btn-signal btn-lg btn-block" href="checkout.html">Go to checkout</a>
      <button class="btn btn-ghost btn-block" type="button" data-cart-close>Keep shopping</button>
    </footer>
  </section>`;
document.body.appendChild(drawer);
const panel = drawer.querySelector('.drawer-panel');
let opener = null;

export function openCart() {
  opener = document.activeElement;
  render();
  drawer.hidden = false;
  document.documentElement.classList.add('drawer-open');
  requestAnimationFrame(() => drawer.classList.add('open'));
  document.querySelectorAll('[data-cart-open]').forEach(b => b.setAttribute('aria-expanded', 'true'));
  setTimeout(() => drawer.querySelector('.drawer-head [data-cart-close]').focus(), 30);
}
export function closeCart() {
  if (drawer.hidden) return;
  drawer.classList.remove('open');
  document.documentElement.classList.remove('drawer-open');
  document.querySelectorAll('[data-cart-open]').forEach(b => b.setAttribute('aria-expanded', 'false'));
  setTimeout(() => { drawer.hidden = true; }, 260);
  if (opener && opener.focus) opener.focus();
}
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-cart-open]')) { e.preventDefault(); openCart(); }
  else if (e.target.closest('[data-cart-close]')) closeCart();
});
drawer.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { closeCart(); return; }
  if (e.key !== 'Tab') return;
  const f = [...panel.querySelectorAll('a[href], button:not([disabled]), input, select')].filter(el => el.offsetParent !== null);
  if (!f.length) return;
  const first = f[0], lastEl = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); lastEl.focus(); }
  else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); first.focus(); }
});

const list = drawer.querySelector('[data-cart-list]');
function render() {
  const all = items();
  list.innerHTML = '';
  for (const item of all) {
    const d = describe(item);
    const li = document.createElement('li');
    li.className = 'cart-item';
    li.innerHTML = `
      <span class="cart-sw" aria-hidden="true"></span>
      <div class="cart-info">
        <a class="cart-title"></a>
        <p class="cart-detail"></p>
        <div class="qty" role="group">
          <button type="button" class="qty-btn" data-dec><span aria-hidden="true">&minus;</span></button>
          <span class="qty-val" aria-live="polite"></span>
          <button type="button" class="qty-btn" data-inc><span aria-hidden="true">+</span></button>
          <button type="button" class="link-btn" data-remove>Remove</button>
        </div>
      </div>
      <p class="cart-price"></p>`;
    const sw = li.querySelector('.cart-sw');
    if (d.swatch) sw.style.setProperty('--c', d.swatch); else sw.classList.add('part');
    const a = li.querySelector('.cart-title');
    a.textContent = d.title; a.href = d.href;
    li.querySelector('.cart-detail').textContent = d.detail + (d.status === 'preorder' ? '. Pre-order, ships March 2027' : '');
    li.querySelector('.qty').setAttribute('aria-label', `Quantity of ${d.title}`);
    li.querySelector('.qty-val').textContent = item.qty;
    const dec = li.querySelector('[data-dec]'), inc = li.querySelector('[data-inc]');
    dec.setAttribute('aria-label', `One fewer ${d.title}`);
    inc.setAttribute('aria-label', `One more ${d.title}`);
    dec.disabled = item.qty <= 1;
    inc.disabled = item.qty >= MAX_QTY;
    li.querySelector('[data-remove]').setAttribute('aria-label', `Remove ${d.title}, ${d.detail}`);
    li.querySelector('.cart-price').textContent = money(d.unit * item.qty);
    dec.addEventListener('click', () => { cart.setQty(item.key, item.qty - 1); focusAfter(item.key, '[data-dec]'); });
    inc.addEventListener('click', () => { cart.setQty(item.key, item.qty + 1); focusAfter(item.key, '[data-inc]'); });
    li.querySelector('[data-remove]').addEventListener('click', () => { cart.remove(item.key); announce(`${d.title} removed from your cart`); panel.focus(); });
    li.dataset.key = item.key;
    list.appendChild(li);
  }
  drawer.querySelector('[data-cart-empty]').hidden = all.length > 0;
  drawer.querySelector('[data-cart-foot]').hidden = all.length === 0;
  drawer.querySelector('[data-cart-subtotal]').textContent = money(cart.subtotal());
}
function focusAfter(key, sel) {
  const li = [...list.children].find(l => l.dataset.key === key);
  const b = li && li.querySelector(sel);
  if (b && !b.disabled) b.focus(); else li?.querySelector('[data-remove]').focus();
}

function updateBadges() {
  const n = cart.count();
  document.querySelectorAll('[data-cart-count]').forEach(el => { el.textContent = n; el.hidden = n === 0; });
  document.querySelectorAll('[data-cart-label]').forEach(el => { el.textContent = n === 1 ? 'Cart, 1 item' : `Cart, ${n} items`; });
}
cart.onChange(() => { render(); updateBadges(); });
updateBadges();

export function addAndOpen(entry, label) {
  cart.add(entry);
  announce(`${label} added to your cart`);
  openCart();
}
