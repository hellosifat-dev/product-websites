// Product page: scent.html?id=<fragrance>. Notes, sizes, quantity and add-to-bag, with the fragrance's own stage.
import { FRAGRANCES, byId, fmt } from './js/data.js';
import { initChrome, addToBag, validate, curtain, fontsReady, reduced, magnetic } from './js/shop.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const params = new URLSearchParams(location.search);
const f = byId(params.get('id') || 'gulab');
const lite = matchMedia('(max-width: 760px), (pointer: coarse)').matches;
const BASE = 'https://maison-noor.sifat.codes/';
const SCALE = { 10: 0.8, 50: 1, 100: 1.1 };
let stage = null;
let size = 50;

initChrome();

if (!f) notFound(); else fill();

function theme(x) {
  const s = root.style;
  for (const k of ['field', 'deep', 'inner', 'outer', 'ink', 'accent', 'word']) s.setProperty(`--${k}`, x[k]);
  root.dataset.scent = x.id;
  $('meta[name="theme-color"]').content = x.field;
}

function fill() {
  theme(f);
  document.title = `${f.name} eau de parfum | Maison Noor`;
  const desc = `${f.name} (${f.line.toLowerCase()}): ${f.blurb} From ${fmt(f.sizes[0].price)}.`;
  $('meta[name="description"]').content = desc;
  $('link[rel="canonical"]').href = `${BASE}scent.html?id=${f.id}`;
  $('meta[property="og:url"]').content = `${BASE}scent.html?id=${f.id}`;
  $('meta[property="og:title"]').content = `${f.name} | Maison Noor`;
  $$('[data-p="name"]').forEach(el => { el.textContent = f.name; });
  $('[data-p="bn"]').textContent = f.bn;
  $('[data-p="line"]').textContent = f.line;
  $('[data-p="blurb"]').textContent = f.blurb;
  $('[data-p="story"]').textContent = f.story;
  $('[data-p="rating"]').textContent = `${f.rating} from ${f.reviews} reviews`;
  $('.fb-word').textContent = f.name;
  $('#stage-desc').textContent = `A glass perfume bottle labelled ${f.name} with a faceted brass cap, surrounded by ${f.pieces.toLowerCase()}.`;
  $$('.site-nav a').forEach(a => { if (a.getAttribute('href') === `scent.html?id=${f.id}`) a.setAttribute('aria-current', 'page'); });

  // sizes
  const box = $('.size-opts');
  f.sizes.forEach(s => {
    const l = document.createElement('label'); l.className = 'size';
    l.innerHTML = `<input type="radio" name="size" value="${s.ml}" ${s.ml === 50 ? 'checked' : ''}><span class="sz-ml">${s.ml} ml</span><span class="sz-price">${fmt(s.price)}</span><span class="sz-note">${s.ml === 10 ? 'Travel spray' : s.ml === 50 ? 'Most chosen' : 'Best value per ml'}</span>`;
    box.append(l);
  });
  const form = $('.p-buy');
  const qty = $('#p-qty');
  const update = () => {
    size = +form.size.value;
    const s = f.sizes.find(z => z.ml === size);
    const n = Math.min(9, Math.max(1, parseInt(qty.value, 10) || 1));
    $('[data-p="price"]').textContent = fmt(s.price * n);
    $('.p-add').setAttribute('aria-label', `Add ${n} × ${f.name} ${size} ml to bag, ${fmt(s.price * n)}`);
    stage?.setBottleScale(SCALE[size]); stage?.setLabelMl(size);
  };
  form.addEventListener('change', update);
  qty.addEventListener('input', update);
  $$('.stepper [data-step]').forEach(b => b.addEventListener('click', () => {
    qty.value = Math.min(9, Math.max(1, (parseInt(qty.value, 10) || 1) + +b.dataset.step)); update();
  }));
  form.addEventListener('submit', e => {
    e.preventDefault();
    const ok = validate(form, { qty: v => (/^\d+$/.test(v) && +v >= 1 && +v <= 9 ? '' : 'Choose between 1 and 9 bottles.') });
    if (!ok) return;
    addToBag(f.id, size, +qty.value);
  });
  update();

  // notes
  const tiers = [['t-top', 'Top notes', 'The first fifteen minutes', f.notes.top], ['t-heart', 'Heart', 'From the first hour', f.notes.heart], ['t-base', 'Base', 'Late into the night', f.notes.base]];
  $('.big-pyramid').innerHTML = tiers.map(([c, t, w, l]) => `<li class="tier ${c}"><h3>${t}</h3><p class="when">${w}</p><p class="tier-notes">${l.join(', ')}</p></li>`).join('');
  $('.p-wear').innerHTML = `
    <div><dt>Lasts</dt><dd><span class="meter" style="--v:${f.wear.longevity / 12}"><i></i></span><span>about ${f.wear.longevity} hours on skin</span></dd></div>
    <div><dt>Projection</dt><dd><span class="meter" style="--v:${f.wear.sillage / 5}"><i></i></span><span>${['', 'very close', 'close', 'moderate', 'strong', 'room-filling'][f.wear.sillage]}</span></dd></div>
    <div><dt>Best for</dt><dd><span>${f.wear.season}</span></dd></div>
    <div><dt>In the air</dt><dd><span>${f.pieces}</span></dd></div>`;

  // the other three
  const others = $('.others');
  FRAGRANCES.filter(x => x !== f).forEach(x => {
    const li = document.createElement('li');
    li.style.setProperty('--c', x.field); li.style.setProperty('--ci', x.inner); li.style.setProperty('--co', x.outer); li.style.setProperty('--w', x.word);
    li.innerHTML = `<a href="scent.html?id=${x.id}"><span class="o-word" aria-hidden="true"></span><span class="o-bn" lang="bn"></span><span class="o-name"></span><span class="o-line"></span><span class="o-price"></span></a>`;
    li.querySelector('.o-word').textContent = x.name;
    li.querySelector('.o-bn').textContent = x.bn;
    li.querySelector('.o-name').textContent = x.name;
    li.querySelector('.o-line').textContent = x.line;
    li.querySelector('.o-price').textContent = `From ${fmt(x.sizes[0].price)}`;
    others.append(li);
  });

  // structured data
  const ld = document.createElement('script'); ld.type = 'application/ld+json';
  ld.textContent = JSON.stringify({
    '@context': 'https://schema.org', '@type': 'Product', name: `${f.name} eau de parfum`, description: f.blurb, brand: { '@type': 'Brand', name: 'Maison Noor' },
    image: `${BASE}og.jpg`, url: `${BASE}scent.html?id=${f.id}`,
    aggregateRating: { '@type': 'AggregateRating', ratingValue: f.rating, reviewCount: f.reviews },
    offers: f.sizes.map(s => ({ '@type': 'Offer', name: `${s.ml} ml`, price: s.price, priceCurrency: 'BDT', availability: 'https://schema.org/InStock' })),
  });
  document.head.append(ld);
  magnetic();
  boot();
}

function notFound() {
  theme(FRAGRANCES[1]);
  root.classList.add('no-webgl', 'ready');
  document.title = 'Fragrance not found | Maison Noor';
  $$('[data-p="name"]').forEach(el => { el.textContent = 'Not in our collection'; });
  $('[data-p="bn"]').textContent = '';
  $('[data-p="line"]').textContent = 'We make four fragrances, and this is not one of them.';
  $('.p-rating').hidden = true;
  $('.p-buy').hidden = true;
  $('.fb-word').textContent = '?';
  const p = $('[data-p="blurb"]');
  p.textContent = '';
  FRAGRANCES.forEach(x => { const a = document.createElement('a'); a.className = 'btn btn-line'; a.href = `scent.html?id=${x.id}`; a.textContent = x.name; p.append(a, ' '); });
  p.classList.add('nf-links');
  $('.p-after').hidden = true;
  const c = $('.curtain'); if (c) c.hidden = true;
}

function boot() {
  const cur = curtain();
  let lifted = false;
  const lift = () => { if (lifted) return; lifted = true; cur.lift(); stage?.start(); };
  setTimeout(lift, 14000);
  addEventListener('pointermove', e => {
    if (!stage || e.pointerType === 'touch') return;
    const r = $('.p-stage').getBoundingClientRect();
    stage.setPointer(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1, true);
  }, { passive: true });
  (async () => {
    cur.progress(0.06);
    await fontsReady(); cur.progress(0.2);
    try {
      const { createStage } = await import('./js/stage.js');
      stage = await createStage({ canvas: $('#stage-canvas'), mode: 'product', index: FRAGRANCES.indexOf(f), reduced, lite, onProgress: p => cur.progress(0.2 + p * 0.78) });
      stage.setBottleScale(SCALE[size]); stage.setLabelMl(size);
      if (lifted) stage.start();
    } catch {
      root.classList.add('no-webgl');
    }
    lift();
  })();
}
