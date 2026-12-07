// Checkout: order summary from the cart, delivery form with inline validation,
// then an inline confirmation with an order number. Nothing leaves the browser.
import { money } from '../data/products.js';
import { cart, describe, announce } from './site.js';

const $ = (s, r = document) => r.querySelector(s);
const form = $('form[data-form="checkout"]');
const SHIP = { standard: 0, express: 15 };

function shipping() { return SHIP[form.elements.ship.value] ?? 0; }

function itemRow(item) {
  const d = describe(item);
  const li = document.createElement('li');
  li.className = 'sum-item';
  li.innerHTML = '<span class="cart-sw" aria-hidden="true"></span><span class="sum-text"><b></b><span></span></span><span class="sum-price"></span>';
  const sw = li.querySelector('.cart-sw');
  if (d.swatch) sw.style.setProperty('--c', d.swatch); else sw.classList.add('part');
  li.querySelector('b').textContent = `${item.qty} × ${d.title}`;
  li.querySelector('.sum-text span').textContent = d.detail;
  li.querySelector('.sum-price').textContent = money(d.unit * item.qty);
  return li;
}

function renderSummary() {
  const items = cart.items();
  const empty = items.length === 0;
  if (!$('[data-done]').hidden) return;
  $('[data-empty]').hidden = !empty;
  $('[data-checkout]').hidden = empty;
  const list = $('[data-sum-list]');
  list.innerHTML = '';
  items.forEach(i => list.appendChild(itemRow(i)));
  const sub = cart.subtotal(), ship = shipping();
  $('[data-sum="subtotal"]').textContent = money(sub);
  $('[data-sum="ship"]').textContent = ship ? money(ship) : 'Free';
  $('[data-sum="total"]').textContent = money(sub + ship);
  $('[data-place]').textContent = `Place order, ${money(sub + ship)}`;
}
cart.onChange(renderSummary);
form.addEventListener('change', (e) => { if (e.target.name === 'ship') renderSummary(); });

// ---------- validation ----------
const rules = {
  email: (v) => !v ? 'Enter your email address.' : (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Enter an email address like name@example.com.'),
  phone: (v) => !v || /^[+()\d\s-]{7,20}$/.test(v) ? '' : 'Use digits, spaces and + ( ) - only, or leave it empty.',
  name: (v) => v.length >= 2 ? '' : 'Enter the name of the person receiving the parcel.',
  line1: (v) => v.length >= 4 ? '' : 'Enter a street address.',
  city: (v) => v.length >= 2 ? '' : 'Enter a city or town.',
  postal: (v) => !v ? 'Enter a postal code.' : (/^[A-Za-z0-9][A-Za-z0-9 -]{1,9}$/.test(v) ? '' : 'Postal codes use letters, numbers, spaces and hyphens.'),
  country: (v) => v ? '' : 'Choose the country we are delivering to.',
};
const labels = { email: 'Email', phone: 'Phone', name: 'Full name', line1: 'Street address', city: 'City', postal: 'Postal code', country: 'Country' };

function validateField(name) {
  const el = form.elements[name];
  const msg = rules[name](el.value.trim());
  const err = document.getElementById(el.id + '-err');
  el.setAttribute('aria-invalid', String(!!msg));
  err.textContent = msg;
  err.hidden = !msg;
  return msg;
}
for (const name of Object.keys(rules)) {
  const el = form.elements[name];
  el.addEventListener('blur', () => { if (el.value || el.getAttribute('aria-invalid') === 'true') validateField(name); });
  el.addEventListener('input', () => { if (el.getAttribute('aria-invalid') === 'true') validateField(name); });
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const items = cart.items();
  const summary = $('[data-errors]');
  const errors = Object.keys(rules).map(n => [n, validateField(n)]).filter(([, m]) => m);
  if (!items.length) errors.unshift(['', 'Your cart is empty. Add a product before placing an order.']);
  if (errors.length) {
    const ul = summary.querySelector('ul');
    ul.innerHTML = '';
    for (const [n, m] of errors) {
      const li = document.createElement('li');
      if (n) {
        const a = document.createElement('a');
        a.href = '#' + form.elements[n].id;
        a.textContent = `${labels[n]}: ${m}`;
        a.addEventListener('click', (ev) => { ev.preventDefault(); form.elements[n].focus(); });
        li.appendChild(a);
      } else li.textContent = m;
      ul.appendChild(li);
    }
    summary.hidden = false;
    summary.focus();
    return;
  }
  summary.hidden = true;

  const data = new FormData(form);
  const d = new Date();
  const no = `SN-${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}-${Math.floor(100000 + Math.random() * 899999)}`;
  const total = cart.subtotal() + shipping();
  const hasPre = items.some(i => describe(i).status === 'preorder');
  const done = $('[data-done]');
  done.querySelector('[data-done="no"]').textContent = no;
  done.querySelector('[data-done="text"]').textContent =
    `We've sent a confirmation to ${data.get('email')}. Your order of ${money(total)} goes to ${data.get('name')}, ${data.get('city')}, ${data.get('country')}. ` +
    (hasPre ? 'In-stock items ship within two working days; Sonora One ships in March 2027. ' : 'It ships within two working days. ') +
    'You will get a secure payment link when each parcel is ready.';
  const list = done.querySelector('[data-done="items"]');
  list.innerHTML = '';
  items.forEach(i => list.appendChild(itemRow(i)));
  try { sessionStorage.setItem('sonora-last-order', no); } catch { /* ignore */ }
  cart.clear();
  $('[data-checkout]').hidden = true;
  $('[data-empty]').hidden = true;
  $('.page-head p').textContent = 'Order placed. Keep the order number for any question about it.';
  done.hidden = false;
  done.focus();
  announce(`Order ${no} placed`);
});

renderSummary();
