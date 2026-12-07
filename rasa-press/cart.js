// Bag (cart) with localStorage, a slide-in drawer and a validated demo checkout that never sends data.
import { AREAS, FREE_OVER, taka } from './data.js';

const KEY = 'rasa-press-bag-v1';
const subs = new Set();
let items = load();

function load() { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
function save() { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) { /* private mode */ } subs.forEach(f => f(items)); }

export const bag = {
  get items() { return items; },
  add(item) {
    const found = items.find(i => i.key === item.key);
    if (found) found.qty = Math.min(20, found.qty + (item.qty || 1));
    else items.push({ qty: 1, ...item });
    save(); pulse();
  },
  setQty(key, q) { const it = items.find(i => i.key === key); if (!it) return; it.qty = Math.max(0, Math.min(20, q)); if (!it.qty) items = items.filter(i => i !== it); save(); },
  remove(key) { items = items.filter(i => i.key !== key); save(); },
  clear() { items = []; save(); },
  count() { return items.reduce((s, i) => s + i.qty, 0); },
  subtotal() { return items.reduce((s, i) => s + i.qty * i.price, 0); },
  on(f) { subs.add(f); f(items); }
};

function pulse() {
  document.querySelectorAll('.bag-btn').forEach(b => { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); });
  toast('Added to your bag');
}

let toastT;
export function toast(msg) {
  let t = document.querySelector('.toast');
  if (!t) { t = document.createElement('p'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200);
}

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function initCart() {
  const drawer = document.getElementById('cart'), scrim = document.querySelector('.cart-scrim'), body = document.getElementById('cart-body');
  if (!drawer) return;
  let lastFocus = null, view = 'bag', placed = null;

  const open = () => {
    lastFocus = document.activeElement; view = placed ? 'done' : 'bag';
    render();
    drawer.hidden = false; scrim.hidden = false;
    requestAnimationFrame(() => { drawer.classList.add('on'); scrim.classList.add('on'); });
    document.querySelectorAll('[data-open-cart]').forEach(b => b.setAttribute('aria-expanded', 'true'));
    document.documentElement.classList.add('cart-open');
    setTimeout(() => drawer.querySelector('.cart-x').focus(), 60);
  };
  const close = () => {
    drawer.classList.remove('on'); scrim.classList.remove('on');
    document.querySelectorAll('[data-open-cart]').forEach(b => b.setAttribute('aria-expanded', 'false'));
    document.documentElement.classList.remove('cart-open');
    setTimeout(() => { drawer.hidden = true; scrim.hidden = true; }, 380);
    if (placed) { placed = null; }
    lastFocus && lastFocus.focus && lastFocus.focus();
  };
  document.querySelectorAll('[data-open-cart]').forEach(b => b.addEventListener('click', open));
  document.querySelectorAll('[data-close-cart]').forEach(b => b.addEventListener('click', close));
  document.addEventListener('keydown', e => {
    if (drawer.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') { // keep focus inside the drawer
      const f = [...drawer.querySelectorAll('button, a[href], input, select, textarea')].filter(x => !x.disabled && x.offsetParent);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });

  bag.on(() => {
    document.querySelectorAll('[data-cart-count]').forEach(c => { c.textContent = bag.count(); c.classList.toggle('has', bag.count() > 0); });
    if (!drawer.hidden && view !== 'done') render();
  });

  function fee(areaName, sub) {
    const a = AREAS.find(x => x.name === areaName);
    if (!a) return 0;
    return sub >= FREE_OVER && a.ring < 3 ? 0 : a.fee;
  }

  function render() {
    if (view === 'done' && placed) {
      body.innerHTML = `<div class="cart-done">
        <p class="done-big">Order ${esc(placed.no)} is in the queue</p>
        <p>Thanks, ${esc(placed.name)}. This is a demo shop, so nothing was sent and no rider is coming. On the real site you would get an SMS when your bottles leave the press.</p>
        <p class="done-total">${esc(placed.count)} bottles, ${taka(placed.total)} to ${esc(placed.area)}</p>
        <button class="btn btn-ink" type="button" data-close-done>Back to the juice</button></div>`;
      body.querySelector('[data-close-done]').addEventListener('click', close);
      return;
    }
    if (!items.length) {
      body.innerHTML = `<div class="cart-empty"><p class="done-big">Your bag is empty</p><p>Pick a bottle from the menu, or build your own.</p><a class="btn btn-ink" href="index.html#menu" data-close-link>See the menu</a></div>`;
      body.querySelector('[data-close-link]').addEventListener('click', close);
      return;
    }
    const sub = bag.subtotal();
    body.innerHTML = `
      <ul class="cart-items">${items.map(i => `
        <li class="cart-item">
          <span class="ci-dot" style="background:${esc(i.color || '#FFC21A')}"></span>
          <div class="ci-main"><p class="ci-name">${esc(i.name)}</p><p class="ci-meta">${esc(i.meta || '')}</p></div>
          <div class="ci-qty" role="group" aria-label="Quantity of ${esc(i.name)}">
            <button type="button" data-q="-1" data-k="${esc(i.key)}" aria-label="One less">−</button>
            <span>${i.qty}</span>
            <button type="button" data-q="1" data-k="${esc(i.key)}" aria-label="One more">+</button>
          </div>
          <p class="ci-price">${taka(i.price * i.qty)}</p>
          <button class="ci-rm" type="button" data-rm="${esc(i.key)}" aria-label="Remove ${esc(i.name)}">Remove</button>
        </li>`).join('')}
      </ul>
      <form class="checkout" data-form="order" id="order-form" novalidate>
        <h3>Delivery details</h3>
        <div class="field"><label for="o-name">Name</label><input id="o-name" name="name" autocomplete="name" required></div>
        <div class="field"><label for="o-phone">Mobile number</label><input id="o-phone" name="phone" inputmode="tel" autocomplete="tel" placeholder="01XXXXXXXXX" required></div>
        <div class="field"><label for="o-area">Area</label><select id="o-area" name="area" required><option value="">Choose your area</option>${AREAS.map(a => `<option>${esc(a.name)}</option>`).join('')}</select></div>
        <div class="field"><label for="o-addr">House, road and flat</label><input id="o-addr" name="address" autocomplete="street-address" required></div>
        <div class="field"><label for="o-slot">When</label><select id="o-slot" name="slot"><option>As soon as possible</option><option>Tomorrow, 7 to 9 am</option><option>Tomorrow, 12 to 2 pm</option><option>Tomorrow, 6 to 8 pm</option></select></div>
        <fieldset class="pay"><legend>Payment on delivery</legend>
          <label><input type="radio" name="pay" value="cash" checked> Cash</label>
          <label><input type="radio" name="pay" value="mobile"> Mobile wallet at the door</label>
        </fieldset>
        <dl class="cart-sum">
          <div><dt>Bottles</dt><dd>${taka(sub)}</dd></div>
          <div><dt>Delivery</dt><dd id="o-fee">Choose an area</dd></div>
          <div class="sum-total"><dt>Total</dt><dd id="o-total">${taka(sub)}</dd></div>
        </dl>
        <button class="btn btn-ink btn-wide" type="submit">Place demo order</button>
        <p class="form-note">Demo shop: this form checks your details but never sends them anywhere.</p>
      </form>`;
    body.querySelectorAll('[data-q]').forEach(b => b.addEventListener('click', () => { const it = items.find(i => i.key === b.dataset.k); bag.setQty(b.dataset.k, it.qty + +b.dataset.q); }));
    body.querySelectorAll('[data-rm]').forEach(b => b.addEventListener('click', () => bag.remove(b.dataset.rm)));
    const f = body.querySelector('#order-form'), areaSel = f.querySelector('#o-area');
    const upd = () => {
      const fe = areaSel.value ? fee(areaSel.value, sub) : null;
      f.querySelector('#o-fee').textContent = fe === null ? 'Choose an area' : fe === 0 ? 'Free' : taka(fe);
      f.querySelector('#o-total').textContent = taka(sub + (fe || 0));
    };
    areaSel.addEventListener('change', upd);
    f.addEventListener('submit', e => {
      e.preventDefault();
      const v = Object.fromEntries(new FormData(f));
      const errs = {};
      if (!v.name || v.name.trim().length < 2) errs.name = 'Tell us who to hand the bag to.';
      const ph = String(v.phone || '').replace(/[\s-]/g, '').replace(/^\+?880/, '0');
      if (!/^01[3-9]\d{8}$/.test(ph)) errs.phone = 'Use an 11-digit Bangladeshi mobile number, like 01711555014.';
      if (!v.area) errs.area = 'Pick your area so we can price the ride.';
      if (!v.address || v.address.trim().length < 6) errs.address = 'Add your house, road and flat so the rider finds you.';
      showErrors(f, errs);
      if (Object.keys(errs).length) return;
      const fe = fee(v.area, sub);
      placed = { no: 'RP-' + String(Date.now()).slice(-5), name: v.name.trim().split(' ')[0], count: bag.count(), total: sub + fe, area: v.area };
      view = 'done';
      items = []; save();
      render();
      body.querySelector('.cart-done button').focus();
    });
  }
}

export function showErrors(form, errs) {
  form.querySelectorAll('.field-error.auto').forEach(n => n.remove());
  form.querySelectorAll('[aria-invalid]').forEach(n => { n.removeAttribute('aria-invalid'); n.removeAttribute('aria-describedby'); });
  let first = null;
  for (const [name, msg] of Object.entries(errs)) {
    const el = form.querySelector(`[name="${name}"]`);
    if (!el) continue;
    const p = document.createElement('p'); p.className = 'field-error auto'; p.id = `${form.id || 'f'}-${name}-err`; p.textContent = msg;
    el.closest('.field, fieldset')?.appendChild(p);
    el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', p.id);
    first = first || el;
  }
  if (first) first.focus();
}
