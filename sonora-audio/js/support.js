// Support page: accessible accordion, spare parts that go into the cart, warranty registration demo form.
import { PARTS, getProduct, money } from '../data/products.js';
import { addAndOpen, announce } from './site.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// ---------- accordion (button + region pattern, arrow-key navigation) ----------
const buttons = $$('.acc-btn');
function setOpen(btn, open) {
  btn.setAttribute('aria-expanded', String(open));
  document.getElementById(btn.getAttribute('aria-controls')).hidden = !open;
}
buttons.forEach((btn, i) => {
  btn.addEventListener('click', () => { setOpen(btn, btn.getAttribute('aria-expanded') !== 'true'); syncAll(); });
  btn.addEventListener('keydown', (e) => {
    const go = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: buttons.length - 1 }[e.key];
    if (go === undefined) return;
    e.preventDefault();
    buttons[(go + buttons.length) % buttons.length].focus();
  });
});
const allBtn = $('[data-acc-all]');
function syncAll() {
  const allOpen = buttons.every(b => b.getAttribute('aria-expanded') === 'true');
  allBtn.textContent = allOpen ? 'Close all answers' : 'Open all answers';
}
allBtn.addEventListener('click', () => {
  const open = !buttons.every(b => b.getAttribute('aria-expanded') === 'true');
  buttons.forEach(b => setOpen(b, open));
  syncAll();
});
// Open the first answer so the pattern is visible.
if (buttons[0]) setOpen(buttons[0], true);

// ---------- spare parts ----------
const tbody = $('[data-parts]');
for (const p of PARTS) {
  const tr = document.createElement('tr');
  tr.innerHTML = '<th scope="row"><b></b><span></span></th><td></td><td class="num"></td><td><button type="button" class="btn btn-ghost btn-sm">Add</button></td>';
  tr.querySelector('b').textContent = p.name;
  tr.querySelector('th span').textContent = p.note;
  tr.children[1].textContent = getProduct(p.fits).name;
  tr.children[2].textContent = money(p.price);
  const b = tr.querySelector('button');
  b.setAttribute('aria-label', `Add ${p.name} to cart, ${money(p.price)}`);
  b.addEventListener('click', () => addAndOpen({ type: 'part', id: p.id, qty: 1 }, p.name));
  tbody.appendChild(tr);
}

// ---------- warranty registration ----------
const form = $('form[data-form="warranty"]');
const done = $('[data-warranty-done]');
const dateInput = form.elements.date;
const today = new Date();
const iso = (d) => d.toISOString().slice(0, 10);
dateInput.max = iso(today);
dateInput.min = '2024-01-01';
const PREFIX = { one: 'SO1', air: 'SA1', buds: 'SB1' };

const rules = {
  product: (v) => v ? '' : 'Choose which model you are registering.',
  serial: (v) => {
    if (!v) return 'Enter the serial number.';
    const s = v.toUpperCase().replace(/\s+/g, '');
    if (!/^S[OAB]1-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(s)) return 'Serial numbers look like SO1-4F7K-29QX.';
    const pre = PREFIX[form.elements.product.value];
    if (pre && !s.startsWith(pre)) return `A ${getProduct(form.elements.product.value).name} serial starts with ${pre}.`;
    return '';
  },
  date: (v) => {
    if (!v) return 'Enter the date you bought it.';
    if (v > iso(today)) return 'The purchase date cannot be in the future.';
    if (v < '2024-01-01') return 'Sonora products went on sale in 2024. Check the date.';
    return '';
  },
  where: (v) => v ? '' : 'Tell us where it was bought.',
  name: (v) => v.length >= 2 ? '' : 'Enter your name.',
  email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Enter an email address like name@example.com.',
  consent: (_, el) => el.checked ? '' : 'Tick the box so we can keep your registration.',
};
function check(name) {
  const el = form.elements[name];
  const msg = rules[name](el.type === 'checkbox' ? '' : el.value.trim(), el);
  const err = document.getElementById(el.id + '-err');
  el.setAttribute('aria-invalid', String(!!msg));
  err.textContent = msg;
  err.hidden = !msg;
  return msg;
}
for (const name of Object.keys(rules)) {
  const el = form.elements[name];
  el.addEventListener(el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'blur', () => { if (el.value || el.getAttribute('aria-invalid') === 'true') check(name); });
}
form.elements.serial.addEventListener('input', (e) => {
  const el = e.target;
  const pos = el.selectionStart;
  el.value = el.value.toUpperCase();
  el.setSelectionRange(pos, pos);
});

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const bad = Object.keys(rules).filter(n => check(n));
  if (bad.length) { form.elements[bad[0]].focus(); announce(`${bad.length} ${bad.length === 1 ? 'field needs' : 'fields need'} attention`); return; }
  const product = getProduct(form.elements.product.value);
  const bought = new Date(form.elements.date.value + 'T12:00:00');
  const until = new Date(bought); until.setFullYear(until.getFullYear() + 2);
  const fmt = (d) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const id = 'WR-' + Math.floor(1000000 + Math.random() * 8999999);
  done.querySelector('[data-w="text"]').textContent =
    `${product.name} (${form.elements.serial.value.toUpperCase().trim()}) is covered until ${fmt(until)}. We've emailed the details to ${form.elements.email.value.trim()}.`;
  done.querySelector('[data-w="id"]').textContent = id;
  form.hidden = true;
  done.hidden = false;
  done.focus();
});
$('[data-w-again]').addEventListener('click', () => {
  form.reset();
  $$('[aria-invalid]', form).forEach(el => el.removeAttribute('aria-invalid'));
  done.hidden = true;
  form.hidden = false;
  form.elements.product.focus();
});
