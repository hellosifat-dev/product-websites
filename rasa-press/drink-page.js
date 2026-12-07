// Product page (drink.html?id=...) and the 404 page. Both reuse the hero stage with a single drink.
import { DRINKS, byId, img, taka } from './data.js';
import { bag, toast } from './cart.js';
import { reducedMotion, initMagnets } from './ui.js';

const $ = (s, r = document) => r.querySelector(s);
const CAT_LABEL = { pressed: 'Cold-pressed', smoothie: 'Smoothie', lassi: 'Lassi', cooler: 'Cooler' };
const inkOf = d => (d.ink === 'light' ? '#FFF3F8' : '#1C0A04');
const SIZE_OPTS = [
  { ml: 250, k: 0.76 },
  { ml: 350, k: 1 },
  { ml: 500, k: 1.36 }
];
const priceFor = (d, ml) => Math.round((d.price * SIZE_OPTS.find(s => s.ml === ml).k) / 10) * 10;

function paint(d) {
  const root = document.documentElement;
  root.style.setProperty('--hi', d.hi); root.style.setProperty('--lo', d.lo);
  root.style.setProperty('--hero-ink', inkOf(d));
  root.style.setProperty('--hero-ink-inv', d.ink === 'light' ? d.lo : d.hi);
  const m = $('meta[name="theme-color"]'); if (m) m.setAttribute('content', d.hi);
}

// Shared boot: curtain, WebGL check, stage, pointer, pause handling lives inside the stage itself.
async function boot(createStage, slide, opts = {}) {
  const root = document.documentElement, stageEl = $('#stage');
  const curtain = $('#curtain'), pctEl = $('#curtain-pct'), fillEl = $('#curtain-fill');
  const setPct = p => { if (pctEl) pctEl.textContent = Math.round(p * 100); if (fillEl) fillEl.style.transform = `scaleX(${p})`; };
  const lift = () => { if (!curtain) return; curtain.classList.add('lift'); setTimeout(() => curtain.remove(), 1400); };
  let fake = 0; const tick = setInterval(() => { fake = Math.min(0.3, fake + 0.03); setPct(fake); }, 120);
  const canGL = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } })();
  const fallback = () => { clearInterval(tick); root.classList.add('no-webgl', 'static-stage'); setPct(1); lift(); };
  if (!canGL) { fallback(); return null; }
  if (reducedMotion) root.classList.add('static-stage');
  let stage;
  try {
    stage = await createStage({
      canvas: $('#scene'), host: stageEl, slides: [slide], single: true, offsetX: opts.offsetX || 0,
      mobile: matchMedia('(max-width: 760px)').matches, reduced: reducedMotion, density: opts.density || 1,
      onProgress: p => { clearInterval(tick); setPct(0.3 + p * 0.7); }
    });
  } catch (err) {
    console.warn('3D stage unavailable', err); fallback(); return null;
  }
  clearInterval(tick); setPct(1);
  root.classList.add('stage-ready');
  stage.start();
  setTimeout(() => { lift(); stage.intro(); root.classList.add('intro'); }, 220);
  stageEl.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const r = stageEl.getBoundingClientRect();
    stage.pointer(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1), true);
  });
  stageEl.addEventListener('pointerleave', () => stage.pointer(0, 0, false));
  return stage;
}

/* ================= product page ================= */
export async function initDrink(createStage) {
  const id = new URLSearchParams(location.search).get('id');
  const known = byId(id);
  const d = known || DRINKS[0];
  let stage = null;
  paint(d);

  document.title = known ? `${d.name} | Rasa Press` : 'Drink not found | Rasa Press';
  $('#p-kicker').textContent = known ? `${CAT_LABEL[d.cat]}, ${d.ml} ml` : 'We could not find that bottle';
  const h1 = $('#p-name'); h1.textContent = d.name; h1.style.viewTransitionName = `t-${d.id}`;
  $('#p-blurb').textContent = known ? d.blurb : `That link points at a drink we do not press. Here is our most-ordered bottle instead: ${d.blurb}`;
  $('#p-long').textContent = d.long;
  $('#fallback-img').src = img(d.photo, 900, 80);
  $('#fallback-word').textContent = d.word;
  $('#p-veg').textContent = d.vegan ? 'Vegan' : 'Contains dairy';

  // ingredients: bars sized by share of the bottle
  const ing = $('#p-ing');
  ing.innerHTML = d.ing.map(([n, p]) => `<li><span class="ing-name">${n}</span><span class="ing-bar"><i data-w="${p}"></i></span><span class="ing-pct">${p}%</span></li>`).join('');
  const bars = [...ing.querySelectorAll('i')];
  const grow = () => bars.forEach((b, i) => { b.style.transitionDelay = `${i * 80}ms`; b.style.transform = `scaleX(${b.dataset.w / 100})`; });
  if (reducedMotion) grow();
  else new IntersectionObserver((es, io) => { if (es.some(e => e.isIntersecting)) { grow(); io.disconnect(); } }, { threshold: 0.3 }).observe(ing);

  // nutrition per bottle size
  const rows = [['Energy', 'kcal', d.kcal], ['Natural sugars', 'g', d.sugar], ['Fibre', 'g', d.fibre], ['Protein', 'g', d.protein], ['Vitamin C', 'mg', d.vitC]];
  const nut = $('#p-nut'), nutCap = $('#p-nut-cap');
  const renderNut = ml => {
    const f = ml / d.ml;
    nutCap.textContent = `Per ${ml} ml bottle`;
    nut.innerHTML = rows.map(([n, u, v]) => `<tr><th scope="row">${n}</th><td>${(Math.round(v * f * 10) / 10).toString()} ${u}</td></tr>`).join('');
  };

  // size, quantity, add to bag
  let ml = 350, qty = 1;
  const sizes = $('#p-sizes'), priceEl = $('#p-price'), qtyEl = $('#p-qty');
  sizes.innerHTML = SIZE_OPTS.map(s => `<button type="button" class="size" data-ml="${s.ml}" aria-pressed="${s.ml === ml}">${s.ml} ml<span>${taka(priceFor(d, s.ml))}</span></button>`).join('');
  const update = () => {
    priceEl.textContent = taka(priceFor(d, ml) * qty);
    qtyEl.textContent = qty;
    sizes.querySelectorAll('.size').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.ml === ml)));
    $('#p-minus').disabled = qty <= 1;
    renderNut(ml);
  };
  sizes.addEventListener('click', e => { const b = e.target.closest('[data-ml]'); if (b) { ml = +b.dataset.ml; update(); } });
  $('#p-minus').addEventListener('click', () => { qty = Math.max(1, qty - 1); update(); });
  $('#p-plus').addEventListener('click', () => { qty = Math.min(12, qty + 1); update(); });
  $('#p-add').addEventListener('click', () => {
    for (let i = 0; i < qty; i++) bag.add({ key: `${d.id}-${ml}`, name: d.name, price: priceFor(d, ml), meta: `${ml} ml bottle`, color: d.hi });
  });
  update();

  // pairs with: same palette family first, then the rest
  const pairs = DRINKS.filter(x => x.id !== d.id).sort((a, b) => (b.kit === d.kit) - (a.kit === d.kit) || a.price - b.price).slice(0, 3);
  $('#p-pairs').innerHTML = pairs.map(x => {
    const ox = Math.round((x.crop.x + x.crop.w / 2) * 100), oy = Math.round((x.crop.y + x.crop.h / 2) * 100);
    return `<li class="card" style="--tint:${x.tint};--hi:${x.hi};--lo:${x.lo}">
      <a class="card-link" href="drink.html?id=${x.id}">
        <span class="card-img"><img src="${img(x.photo, 640, 72)}" alt="${x.name}" loading="lazy" width="640" height="800" style="object-position:${ox}% ${oy}%"></span>
        <span class="card-cat">${CAT_LABEL[x.cat]}</span>
        <h3 class="card-name" style="view-transition-name:t-${x.id}">${x.name}</h3>
      </a>
      <p class="card-blurb">${x.blurb}</p>
      <div class="card-buy">
        <p class="card-price">${taka(x.price)} <span>${x.ml} ml, ${x.kcal} kcal</span></p>
        <button type="button" class="add mag" data-add="${x.id}" aria-label="Add ${x.name} to bag"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button>
      </div>
    </li>`;
  }).join('');
  $('#p-pairs').addEventListener('click', e => {
    const b = e.target.closest('[data-add]'); if (!b) return;
    const x = byId(b.dataset.add); bag.add({ key: `${x.id}-350`, name: x.name, price: x.price, meta: `${x.ml} ml bottle`, color: x.hi });
  });
  initMagnets($('#p-pairs'));
  if (!known) toast('That drink is not on the menu, so here is our favourite.');

  stage = await boot(createStage, d, { offsetX: 0.36 });
}

/* ================= 404 ================= */
export async function initLost(createStage) {
  const d = { ...byId('citrus-sunrise'), word: 'oops' };
  paint(d);
  await boot(createStage, d, { density: 0.8, offsetX: 0.3 });
}
