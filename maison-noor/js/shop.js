// Shared site chrome: navigation, the bag drawer (localStorage), a demo checkout that never sends data,
// toasts, magnetic buttons and the preloader curtain.
import { FRAGRANCES, DISCOVERY, byId, fmt } from './data.js';

const KEY = 'maison-noor-bag-v1';
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(pointer: fine)').matches;

/* ---------- bag state ---------- */
function load() {
  try { const b = JSON.parse(localStorage.getItem(KEY)); if (b && Array.isArray(b.items)) return b; } catch { /* ignore */ }
  return { items: [], gift: null };
}
let bag = load();
const listeners = new Set();
function save() { try { localStorage.setItem(KEY, JSON.stringify(bag)); } catch { /* storage may be off */ } listeners.forEach(fn => fn(bag)); render(); }
export const onBag = fn => { listeners.add(fn); fn(bag); };
export const bagCount = () => bag.items.reduce((n, i) => n + i.qty, 0);
const subtotal = () => bag.items.reduce((n, i) => n + i.qty * i.price, 0);

export function addToBag(id, ml, qty = 1) {
  let name, price;
  if (id === 'discovery') { name = DISCOVERY.name; price = DISCOVERY.price; ml = 2; }
  else { const f = byId(id); if (!f) return; const s = f.sizes.find(z => z.ml === +ml) || f.sizes[1]; name = f.name; price = s.price; ml = s.ml; }
  const key = `${id}-${ml}`;
  const hit = bag.items.find(i => i.key === key);
  if (hit) hit.qty = Math.min(9, hit.qty + qty); else bag.items.push({ key, id, ml, qty: Math.min(9, qty), price, name });
  save();
  toast(`${name}${id === 'discovery' ? '' : `, ${ml} ml`} added to your bag.`, true);
  bump();
}
export function setGift(g) { bag.gift = g; save(); }
export const getGift = () => bag.gift;

/* ---------- toast ---------- */
let toastEl;
export function toast(msg, withBag = false) {
  if (!toastEl) {
    toastEl = document.createElement('div'); toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); toastEl.setAttribute('aria-live', 'polite');
    document.body.append(toastEl);
  }
  toastEl.innerHTML = '';
  const p = document.createElement('p'); p.textContent = msg; toastEl.append(p);
  if (withBag) { const b = document.createElement('button'); b.type = 'button'; b.className = 'toast-btn'; b.textContent = 'View bag'; b.addEventListener('click', () => openBag()); toastEl.append(b); }
  toastEl.classList.remove('show'); void toastEl.offsetWidth; toastEl.classList.add('show');
  clearTimeout(toastEl._t); toastEl._t = setTimeout(() => toastEl.classList.remove('show'), 4200);
}
function bump() { document.querySelectorAll('.bag-count').forEach(el => { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }); }

/* ---------- drawer ---------- */
const DRAWER = `
<div class="bag-scrim" data-bag-close hidden></div>
<aside class="bag" id="bag" role="dialog" aria-modal="true" aria-labelledby="bag-title" hidden>
  <div class="bag-head">
    <h2 id="bag-title">Your bag</h2>
    <button type="button" class="icon-btn" data-bag-close aria-label="Close bag"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg></button>
  </div>
  <div class="bag-view" data-view="items">
    <ul class="bag-list" aria-label="Items in your bag"></ul>
    <div class="bag-empty">
      <p>Your bag is empty. Start with the discovery set: its price comes back as credit on your first full bottle.</p>
      <button type="button" class="btn btn-line" data-add-discovery>Add the discovery set, ${fmt(DISCOVERY.price)}</button>
    </div>
    <div class="bag-gift" hidden></div>
    <dl class="bag-sum">
      <div><dt>Subtotal</dt><dd data-sum="sub">Tk 0</dd></div>
      <div><dt>Delivery</dt><dd data-sum="ship">Calculated at checkout</dd></div>
    </dl>
    <p class="bag-note">Orders above Tk 6,000 ship free anywhere in Bangladesh.</p>
    <button type="button" class="btn btn-solid bag-go" data-step="checkout">Checkout</button>
  </div>
  <div class="bag-view" data-view="checkout" hidden>
    <button type="button" class="link-back" data-step="items">Back to bag</button>
    <form class="checkout" data-form="checkout" novalidate>
      <h3>Delivery details</h3>
      <div class="field"><label for="co-name">Full name</label><input id="co-name" name="name" autocomplete="name" required minlength="2" aria-describedby="co-name-err"><p class="err" id="co-name-err"></p></div>
      <div class="field-row">
        <div class="field"><label for="co-phone">Mobile number</label><input id="co-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="01XXX-XXXXXX" required aria-describedby="co-phone-err"><p class="err" id="co-phone-err"></p></div>
        <div class="field"><label for="co-email">Email</label><input id="co-email" name="email" type="email" autocomplete="email" required aria-describedby="co-email-err"><p class="err" id="co-email-err"></p></div>
      </div>
      <div class="field"><label for="co-address">Address</label><textarea id="co-address" name="address" rows="2" autocomplete="street-address" required minlength="8" aria-describedby="co-address-err"></textarea><p class="err" id="co-address-err"></p></div>
      <div class="field"><label for="co-city">City</label>
        <select id="co-city" name="city" required aria-describedby="co-city-err">
          <option value="">Choose a city</option><option>Dhaka</option><option>Chattogram</option><option>Sylhet</option><option>Khulna</option><option>Rajshahi</option><option>Barishal</option><option>Rangpur</option><option>Mymensingh</option>
        </select><p class="err" id="co-city-err"></p></div>
      <fieldset class="choice">
        <legend>Delivery</legend>
        <label class="opt"><input type="radio" name="speed" value="standard" checked> <span>Standard, 1 to 5 days</span></label>
        <label class="opt"><input type="radio" name="speed" value="express"> <span>Same day in Dhaka, Tk 120 extra</span></label>
        <p class="err" id="co-speed-err"></p>
      </fieldset>
      <fieldset class="choice">
        <legend>Payment</legend>
        <label class="opt"><input type="radio" name="pay" value="cod" checked> <span>Cash on delivery</span></label>
        <label class="opt"><input type="radio" name="pay" value="card"> <span>Card on delivery</span></label>
      </fieldset>
      <label class="opt agree"><input type="checkbox" name="agree" required aria-describedby="co-agree-err"> <span>I understand this is a demo shop: no order is placed and nothing is sent.</span></label>
      <p class="err" id="co-agree-err"></p>
      <dl class="bag-sum">
        <div><dt>Subtotal</dt><dd data-sum="sub">Tk 0</dd></div>
        <div><dt>Delivery</dt><dd data-sum="ship2">Tk 0</dd></div>
        <div class="total"><dt>Total</dt><dd data-sum="total">Tk 0</dd></div>
      </dl>
      <p class="form-status" role="status" aria-live="polite"></p>
      <button type="submit" class="btn btn-solid">Place demo order</button>
    </form>
  </div>
  <div class="bag-view" data-view="done" hidden>
    <div class="done">
      <h3>Thank you</h3>
      <p class="done-ref"></p>
      <p>This is a demo shop, so nothing was charged and your details never left this browser. In a real order we would send a confirmation by SMS within the hour.</p>
      <button type="button" class="btn btn-line" data-bag-close>Keep browsing</button>
    </div>
  </div>
</aside>`;

let drawer, scrim, lastFocus;
function ensureDrawer() {
  if (drawer) return;
  document.body.insertAdjacentHTML('beforeend', DRAWER);
  drawer = document.getElementById('bag'); scrim = document.querySelector('.bag-scrim');
  document.querySelectorAll('[data-bag-close]').forEach(b => b.addEventListener('click', closeBag));
  drawer.querySelectorAll('[data-step]').forEach(b => b.addEventListener('click', () => step(b.dataset.step)));
  drawer.querySelector('[data-add-discovery]').addEventListener('click', () => addToBag('discovery'));
  drawer.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeBag();
    if (e.key === 'Tab') { // keep focus inside the dialog
      const f = [...drawer.querySelectorAll('button, a[href], input, select, textarea')].filter(el => el.offsetParent !== null && !el.disabled);
      if (!f.length) return; const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  drawer.querySelector('.bag-list').addEventListener('click', e => {
    const b = e.target.closest?.('button[data-act]'); if (!b) return;
    const it = bag.items.find(i => i.key === b.dataset.key); if (!it) return;
    if (b.dataset.act === 'inc') it.qty = Math.min(9, it.qty + 1);
    if (b.dataset.act === 'dec') it.qty -= 1;
    if (b.dataset.act === 'rm' || it.qty <= 0) bag.items = bag.items.filter(i => i !== it);
    save();
    const again = drawer.querySelector(`button[data-key="${CSS.escape(b.dataset.key)}"][data-act="${b.dataset.act}"]`);
    (again || drawer.querySelector('.bag-head .icon-btn')).focus();
  });
  drawer.querySelector('.bag-gift').addEventListener('click', e => { if (e.target.closest?.('[data-gift-rm]')) { setGift(null); toast('Gift card removed.'); } });
  const form = drawer.querySelector('form[data-form="checkout"]');
  form.addEventListener('change', render);
  form.addEventListener('submit', e => { e.preventDefault(); checkout(form); });
  render();
}
function step(v) {
  if (v === 'checkout' && !bag.items.length) { toast('Add a fragrance first.'); return; }
  drawer.querySelectorAll('.bag-view').forEach(el => { el.hidden = el.dataset.view !== v; });
  const target = drawer.querySelector(`[data-view="${v}"]`).querySelector('input, button');
  if (target) target.focus();
  render();
}
export function openBag() {
  ensureDrawer(); lastFocus = document.activeElement;
  step(drawer.querySelector('[data-view="done"]').hidden ? 'items' : 'items');
  scrim.hidden = false; drawer.hidden = false;
  requestAnimationFrame(() => { drawer.classList.add('open'); scrim.classList.add('open'); });
  document.documentElement.classList.add('bag-open');
  drawer.querySelector('.bag-head .icon-btn').focus();
}
export function closeBag() {
  if (!drawer || drawer.hidden) return;
  drawer.classList.remove('open'); scrim.classList.remove('open');
  document.documentElement.classList.remove('bag-open');
  setTimeout(() => { drawer.hidden = true; scrim.hidden = true; }, reduced ? 0 : 420);
  if (lastFocus && lastFocus.focus) lastFocus.focus();
}
function shipping() {
  const form = drawer && drawer.querySelector('form[data-form="checkout"]');
  const city = form ? form.city.value : '';
  const express = form ? form.speed.value === 'express' : false;
  const sub = subtotal();
  let ship = sub >= 6000 ? 0 : (city && city !== 'Dhaka' ? 150 : 80);
  if (express) ship += 120;
  return { sub, ship, total: sub + (bag.items.length ? ship : 0) };
}
function render() {
  document.querySelectorAll('.bag-count').forEach(el => { const n = bagCount(); el.textContent = n; el.dataset.n = n; });
  document.querySelectorAll('[data-open-bag]').forEach(el => el.setAttribute('aria-label', `Open bag, ${bagCount()} items`));
  if (!drawer) return;
  const list = drawer.querySelector('.bag-list'); list.innerHTML = '';
  for (const i of bag.items) {
    const f = byId(i.id);
    const li = document.createElement('li'); li.className = 'bag-item';
    li.style.setProperty('--sw', f ? f.field : '#5a4a3a');
    li.innerHTML = `<span class="sw" aria-hidden="true"></span>
      <div class="bi-main"><p class="bi-name"></p><p class="bi-meta"></p></div>
      <div class="qty" role="group" aria-label="Quantity">
        <button type="button" class="q" data-act="dec" aria-label="One less">−</button>
        <span class="qn"></span>
        <button type="button" class="q" data-act="inc" aria-label="One more">+</button>
      </div>
      <p class="bi-price"></p>
      <button type="button" class="link-rm" data-act="rm">Remove</button>`;
    li.querySelectorAll('[data-act]').forEach(b => { b.dataset.key = i.key; });
    li.querySelector('.qn').textContent = i.qty; li.querySelector('.bi-price').textContent = fmt(i.qty * i.price);
    li.querySelector('.bi-name').textContent = i.name;
    li.querySelector('.bi-meta').textContent = i.id === 'discovery' ? 'Four 2 ml vials' : `Eau de parfum, ${i.ml} ml`;
    list.append(li);
  }
  drawer.querySelector('.bag-empty').hidden = bag.items.length > 0;
  drawer.querySelector('.bag-go').disabled = !bag.items.length;
  const g = drawer.querySelector('.bag-gift');
  g.hidden = !bag.gift;
  if (bag.gift) {
    g.innerHTML = '<p class="bg-title">Gift card included</p><p class="bg-msg"></p><button type="button" class="link-rm" data-gift-rm>Remove gift card</button>';
    g.querySelector('.bg-msg').textContent = `To ${bag.gift.to}: “${bag.gift.msg}” From ${bag.gift.from}`;
  }
  const s = shipping();
  drawer.querySelectorAll('[data-sum="sub"]').forEach(el => { el.textContent = fmt(s.sub); });
  drawer.querySelector('[data-sum="ship2"]').textContent = s.ship === 0 && bag.items.length ? 'Free' : fmt(bag.items.length ? s.ship : 0);
  drawer.querySelector('[data-sum="total"]').textContent = fmt(s.total);
}

/* ---------- validation (shared by every form) ---------- */
const PHONE = /^(?:\+?88)?01[3-9]\d{8}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export function validate(form, extra = {}) {
  let first = null;
  for (const el of form.querySelectorAll('input, select, textarea')) {
    if (el.type === 'radio' || el.type === 'hidden' || el.disabled) continue;
    const errEl = form.querySelector(`#${el.id}-err`) || (el.getAttribute('aria-describedby') && document.getElementById(el.getAttribute('aria-describedby')));
    let msg = '';
    const v = (el.value || '').trim();
    if (el.type === 'checkbox') { if (el.required && !el.checked) msg = 'Please tick this box to continue.'; }
    else if (el.required && !v) msg = el.tagName === 'SELECT' ? 'Please choose one.' : 'This field is required.';
    else if (v && el.minLength > 0 && v.length < el.minLength) msg = `Please write at least ${el.minLength} characters.`;
    else if (v && el.maxLength > 0 && v.length > el.maxLength) msg = `Please keep it under ${el.maxLength} characters.`;
    else if (v && el.type === 'email' && !EMAIL.test(v)) msg = 'Please enter an email like name@example.com.';
    else if (v && el.type === 'tel' && !PHONE.test(v.replace(/[\s-]/g, ''))) msg = 'Please enter a Bangladeshi mobile number, like 01712-345678.';
    if (!msg && extra[el.name]) msg = extra[el.name](v, el) || '';
    if (errEl) errEl.textContent = msg;
    el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (msg && !first) first = el;
  }
  if (first) first.focus();
  return !first;
}

function checkout(form) {
  const status = form.querySelector('.form-status');
  if (!bag.items.length) { status.textContent = 'Your bag is empty.'; return; }
  if (!validate(form)) { status.textContent = 'Please check the highlighted fields.'; return; }
  const ref = 'MN-' + Math.floor(100000 + Math.random() * 899999);
  const name = form.name.value.trim().split(/\s+/)[0];
  const s = shipping();
  drawer.querySelector('.done-ref').textContent = `${name}, your demo order ${ref} for ${fmt(s.total)} is confirmed.`;
  bag = { items: [], gift: null }; save();
  form.reset(); status.textContent = '';
  form.querySelectorAll('[aria-invalid]').forEach(el => el.setAttribute('aria-invalid', 'false'));
  step('done');
  drawer.querySelector('[data-view="done"] h3').setAttribute('tabindex', '-1');
  drawer.querySelector('[data-view="done"] h3').focus();
}

/* ---------- chrome ---------- */
export function initChrome() {
  ensureDrawer();
  document.querySelectorAll('[data-open-bag]').forEach(b => b.addEventListener('click', openBag));
  const toggle = document.querySelector('.menu-toggle'); const nav = document.getElementById('site-nav');
  if (toggle && nav) {
    const set = open => { toggle.setAttribute('aria-expanded', String(open)); document.documentElement.classList.toggle('menu-open', open); };
    toggle.addEventListener('click', () => set(toggle.getAttribute('aria-expanded') !== 'true'));
    nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => set(false)));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') { set(false); toggle.focus(); } });
  }
  // header turns solid after the hero
  const head = document.querySelector('.site-head');
  const onScroll = () => head && head.classList.toggle('scrolled', scrollY > 40);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  magnetic();
  render();
}

export function magnetic(root = document) {
  if (reduced || !fine) return;
  root.querySelectorAll('[data-magnetic]').forEach(el => {
    if (el._mag) return; el._mag = true;
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width / 2) * 0.28, y = (e.clientY - r.top - r.height / 2) * 0.35;
      el.style.transform = `translate(${x}px, ${y}px)`;
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });
}

/* ---------- curtain ---------- */
export function curtain() {
  const el = document.querySelector('.curtain'); const bar = el && el.querySelector('.curtain-bar i'); const pct = el && el.querySelector('.curtain-pct');
  let shown = 0;
  return {
    progress(p) { if (!el) return; shown = Math.max(shown, p); if (bar) bar.style.transform = `scaleX(${shown})`; if (pct) pct.textContent = Math.round(shown * 100) + '%'; },
    lift() { if (!el || el.classList.contains('up')) return; this.progress(1); document.documentElement.classList.add('ready'); el.classList.add('up'); setTimeout(() => { el.hidden = true; }, reduced ? 0 : 1300); },
  };
}

export async function fontsReady(timeout = 3500) {
  if (!document.fonts) return;
  const want = ['500 120px "Bodoni Moda"', '600 40px "Hanken Grotesk"', '500 40px "Hanken Grotesk"', '400 64px "Tiro Bangla"'];
  await Promise.race([Promise.all(want.map(f => document.fonts.load(f, f.includes('Tiro') ? 'গোলাপ' : 'Aa').catch(() => {}))), new Promise(r => setTimeout(r, timeout))]);
}

export { reduced, fine, FRAGRANCES };
