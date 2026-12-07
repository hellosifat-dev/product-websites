// Product detail page: configurator (colour, cushions or tips, engraving), live price, specs and 3D preview.
import { PRODUCTS, SPEC_ROWS, ENGRAVING_PRICE, ENGRAVING_MAX, getProduct, getColour, getOption, unitPrice, fromPrice, money } from '../data/products.js';
import { createMaterials, setColourTargets, setSoftStyle, setEngraving } from './models.js';
import { Viewer, webglAvailable, watchColours, coloursChanged, reduceMotion } from './viewer.js';
import { addAndOpen, announce } from './site.js';
import { artSVG } from './art.js';

const params = new URLSearchParams(location.search);
const product = getProduct(params.get('id')) || PRODUCTS[0];
let colour = getColour(product, params.get('colour'));
let option = getOption(product, params.get('option'));
let qty = 1;
let engraving = '';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;

// ---------- static product content ----------
document.title = `${product.name} · Configure yours · Sonora`;
$('meta[name="description"]').setAttribute('content', `${product.name}: ${product.tagline} From ${money(fromPrice(product))}.`);
$('link[rel="canonical"]').setAttribute('href', `https://sonora-audio.sifat.codes/product.html?id=${product.id}`);
const kindText = { one: 'Flagship over-ear', air: 'Lightweight over-ear', buds: 'Noise-cancelling earbuds' }[product.id];
const text = {
  name: product.name, kind: kindText, tagline: product.tagline, status: product.statusText, blurb: product.blurb,
  optionLabel: product.options.label, engraveWhere: product.engraving.where, parts: `Spare parts for ${product.specs.parts}`,
  alt: `A 3D model of ${product.name} in the chosen colour. Drag sideways to turn it, or use the view buttons below the model.`,
};
$$('[data-p]').forEach(el => { const v = text[el.dataset.p]; if (v) el.textContent = v; });
$('.status').classList.toggle('preorder', product.status === 'preorder');

const specs = $('[data-specs]');
for (const [k, label] of SPEC_ROWS) {
  const tr = document.createElement('tr');
  const th = document.createElement('th'); th.scope = 'row'; th.textContent = label;
  const td = document.createElement('td'); td.textContent = product.specs[k];
  tr.append(th, td); specs.appendChild(tr);
}
const box = $('[data-inbox]');
product.inBox.forEach(i => { const li = document.createElement('li'); li.textContent = i; box.appendChild(li); });

const others = PRODUCTS.filter(p => p.id !== product.id);
const compareLink = $('[data-compare-link]');
compareLink.href = `compare.html?m=${product.id},${others[0].id}`;
compareLink.textContent = `Compare with ${others[0].name}`;
const more = $('[data-more]');
for (const p of others) {
  const c = getColour(p, p.cardColour);
  const art = document.createElement('article');
  art.className = 'model-card';
  art.innerHTML = `<a class="model-link"><span class="model-art" aria-hidden="true"></span><span class="model-kind"></span><h3></h3></a><p></p><p class="model-price"></p>`;
  const a = art.querySelector('a'); a.href = `product.html?id=${p.id}`;
  const artEl = art.querySelector('.model-art'); artEl.style.setProperty('--bg', c.tint); artEl.innerHTML = artSVG(p.model, c);
  art.querySelector('.model-kind').textContent = p.kind === 'in-ear' ? 'Earbuds' : 'Over-ear';
  art.querySelector('h3').textContent = p.name;
  art.querySelector('p').textContent = p.tagline;
  art.querySelector('.model-price').textContent = `From ${money(fromPrice(p))}`;
  more.appendChild(art);
}

// Structured data for this model
const ld = document.createElement('script');
ld.type = 'application/ld+json';
ld.textContent = JSON.stringify({
  '@context': 'https://schema.org', '@type': 'Product', name: product.name, description: product.blurb,
  image: 'https://sonora-audio.sifat.codes/og.jpg', brand: { '@type': 'Brand', name: 'Sonora' },
  url: `https://sonora-audio.sifat.codes/product.html?id=${product.id}`,
  offers: { '@type': 'AggregateOffer', priceCurrency: 'USD', lowPrice: String(fromPrice(product)), highPrice: String(product.base + Math.max(...product.colours.map(c => c.delta)) + Math.max(...product.options.items.map(o => o.delta)) + ENGRAVING_PRICE), availability: product.status === 'preorder' ? 'https://schema.org/PreOrder' : 'https://schema.org/InStock' },
});
document.head.appendChild(ld);

// ---------- configurator controls ----------
const colourWrap = $('[data-colours]');
for (const c of product.colours) {
  const label = document.createElement('label');
  label.className = 'sw';
  label.style.setProperty('--c', c.shell);
  label.style.setProperty('--m', c.metal);
  label.innerHTML = `<input type="radio" name="colour"><span class="sr-only"></span>`;
  const input = label.querySelector('input'); input.value = c.id; input.checked = c.id === colour.id;
  label.querySelector('.sr-only').textContent = `${c.name}${c.delta ? `, plus ${money(c.delta)}` : ''}`;
  colourWrap.appendChild(label);
}
const optWrap = $('[data-options]');
for (const o of product.options.items) {
  const label = document.createElement('label');
  label.className = 'opt-card';
  label.innerHTML = `<input type="radio" name="option"><span class="opt-name"></span><span class="opt-note"></span><span class="opt-delta"></span>`;
  const input = label.querySelector('input'); input.value = o.id; input.checked = o.id === option.id;
  label.querySelector('.opt-name').textContent = o.name;
  label.querySelector('.opt-note').textContent = o.note;
  label.querySelector('.opt-delta').textContent = o.delta ? `+${money(o.delta)}` : 'Included';
  optWrap.appendChild(label);
}

// ---------- 3D ----------
const mats = createMaterials(colour);
watchColours(mats);
setSoftStyle(mats, option.id);
const stage = $('#pdp-stage');
let viewer = null;
const baseYaw = product.model === 'buds' ? 0.4 : 0.55;
if (webglAvailable()) {
  try {
    viewer = new Viewer(stage, mats, { kind: product.model, yaw: baseYaw, margin: 1.12 });
    root.classList.add('has-webgl');
  } catch { root.classList.add('no-webgl'); }
} else root.classList.add('no-webgl');
const VIEWS = product.model === 'buds'
  ? { angled: 0, front: -baseYaw, engraving: -baseYaw }
  : { angled: 0, front: -baseYaw, engraving: Math.PI / 2 - baseYaw - 0.22 };
if (product.model === 'buds') $('[data-view="engraving"]').textContent = 'Case';
function setView(name) {
  $$('[data-view]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === name)));
  if (viewer) viewer.turnTo(VIEWS[name]);
}
$$('[data-view]').forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));

// ---------- state -> UI ----------
function update({ instant = false, announceIt = false } = {}) {
  const now = instant || reduceMotion.matches;
  setColourTargets(mats, colour, now);
  coloursChanged(now);
  setSoftStyle(mats, option.id);
  if (viewer) { setEngraving(viewer.model, engraving); viewer.dirty = true; }
  root.style.setProperty('--tint', colour.tint);
  root.style.setProperty('--finish', colour.shell);
  root.style.setProperty('--finish-metal', colour.metal);
  root.style.setProperty('--finish-soft', colour.soft);
  $('[data-fallback]').innerHTML = artSVG(product.model, colour);

  $('[data-sel="colour"]').textContent = colour.name;
  $('[data-sel="edition"]').textContent = product.id === 'one' ? colour.edition : '';
  const unit = unitPrice(product, colour.id, option.id, engraving);
  const total = unit * qty;
  $('[data-price]').textContent = money(total);
  const bits = [`${product.name} ${money(product.base)}`];
  if (colour.delta) bits.push(`${colour.name} +${money(colour.delta)}`);
  if (option.delta) bits.push(`${option.name} +${money(option.delta)}`);
  if (engraving) bits.push(`engraving +${money(ENGRAVING_PRICE)}`);
  if (qty > 1) bits.push(`× ${qty}`);
  $('[data-price-note]').textContent = bits.join(', ');
  $('[data-qty-val]').textContent = qty;
  $('[data-qty="-1"]').disabled = qty <= 1;
  $('[data-qty="1"]').disabled = qty >= 5;
  $('[data-add]').textContent = `Add to cart, ${money(total)}`;

  const url = new URL(location.href);
  url.searchParams.set('id', product.id);
  url.searchParams.set('colour', colour.id);
  url.searchParams.set('option', option.id);
  history.replaceState(null, '', url);
  if (announceIt) announce(`${colour.name}, ${option.name}. ${money(total)}`);
}

const form = $('form[data-form="configure"]');
form.addEventListener('change', (e) => {
  if (e.target.name === 'colour') { colour = getColour(product, e.target.value); update({ announceIt: true }); }
  if (e.target.name === 'option') { option = getOption(product, e.target.value); update({ announceIt: true }); }
});
$$('[data-qty]').forEach(b => b.addEventListener('click', () => { qty = Math.max(1, Math.min(5, qty + Number(b.dataset.qty))); update(); }));

const engraveInput = $('#engrave-text');
const engraveErr = $('#engrave-error');
const ALLOWED = /^[A-Za-z0-9 .,'&!?-]*$/;
let typedOnce = false;
function checkEngraving() {
  const v = engraveInput.value;
  const ok = ALLOWED.test(v);
  engraveInput.setAttribute('aria-invalid', String(!ok));
  engraveErr.hidden = ok;
  engraveErr.textContent = ok ? '' : 'Use letters, numbers, spaces and . , \' & ! ? - only.';
  return ok;
}
engraveInput.maxLength = ENGRAVING_MAX;
engraveInput.addEventListener('input', () => {
  $('[data-engrave-count]').textContent = engraveInput.value.length;
  const ok = checkEngraving();
  engraving = ok ? engraveInput.value.trim() : engraving;
  if (!typedOnce && engraveInput.value) { typedOnce = true; setView('engraving'); }
  update();
});

form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!checkEngraving()) { engraveInput.focus(); return; }
  engraving = engraveInput.value.trim();
  addAndOpen({ id: product.id, colour: colour.id, option: option.id, engraving, qty }, `${qty > 1 ? qty + ' × ' : ''}${product.name} in ${colour.name}`);
});

update({ instant: true });
