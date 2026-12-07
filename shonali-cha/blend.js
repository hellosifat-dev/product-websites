// Blend detail page: blend.html?id=gold|masala|green|rose
import { boot, reduced, addToCart, blendItem, openCart, esc } from './common.js';
import { BLENDS, REVIEWS, money, photoURL, blendById } from './data.js';

const $ = s => document.querySelector(s);
const id = new URLSearchParams(location.search).get('id');
let b = blendById(id);
if (!b) { b = BLENDS[0]; if (id !== null) $('#notice').hidden = false; }

boot({ solidAfter: () => $('.pdp-hero').getBoundingClientRect().bottom < 90 });

// page copy
const st = document.body.style;
for (const k of ['field', 'deep', 'ink', 'word', 'glow']) st.setProperty('--' + k, b.colors[k]);
$('meta[name="theme-color"]').setAttribute('content', b.colors.field);
document.title = `${b.name} | Shonali Cha`;
$('#pdp-title').textContent = b.name;
$('#pdp-title').style.viewTransitionName = 'blend-' + b.id;
$('#crumb-name').textContent = b.name;
$('#pdp-kind').textContent = b.kind;
$('#pdp-short').textContent = b.short;
$('#pdp-notes').innerHTML = b.notes.map(n => `<li>${n}</li>`).join('');
$('#pdp-scene').textContent = `The picture shows a glass of ${b.name} on a coloured field with ${b.pieces} floating around it.`;
$('#pdp-long').textContent = b.long;
$('#pdp-ing').textContent = 'Ingredients: ' + b.ingredients;
$('#pdp-milk').textContent = b.brew.milk;
const mm = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
$('#facts').innerHTML = [
  ['Water', b.brew.temp === 100 ? 'Simmer' : b.brew.temp + '°C'], ['Leaf', `${b.brew.grams} g / ${b.brew.water} ml`],
  ['Steep', mm(b.brew.seconds) + ' min'], ['Grown at', b.origin.altitude + ' m'],
  ['Harvest', b.origin.harvest], ['Garden', b.origin.garden]
].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
$('#fallback-img').src = photoURL(b, 900);
$('#fallback-word').textContent = b.word;
$('#ld').textContent = JSON.stringify({
  '@context': 'https://schema.org', '@type': 'Product', name: b.name, description: b.short, image: photoURL(b, 1200),
  brand: { '@type': 'Brand', name: 'Shonali Cha' },
  offers: b.sizes.map(s => ({ '@type': 'Offer', name: s.label, price: s.price, priceCurrency: 'BDT', availability: 'https://schema.org/InStock' }))
});

// buy form
const sizes = $('#sizes');
sizes.innerHTML = b.sizes.map((s, i) => `<label><input type="radio" name="size" value="${s.id}" ${i === 0 ? 'checked' : ''}><span>${s.label}, ${money(s.price)}</span></label>`).join('');
let qty = 1;
const form = $('form[data-form=buy]');
const total = () => { const s = b.sizes.find(x => x.id === form.size.value) || b.sizes[0]; $('#buy-total').textContent = money(s.price * qty); $('#q-val').textContent = qty; };
form.addEventListener('change', total);
$('#q-minus').addEventListener('click', () => { qty = Math.max(1, qty - 1); total(); });
$('#q-plus').addEventListener('click', () => { qty = Math.min(20, qty + 1); total(); $('#buy-err').textContent = qty === 20 ? 'Twenty tins is our limit per order. Write to us for more.' : ''; });
$('#buy-open').addEventListener('click', openCart);
form.addEventListener('submit', e => {
  e.preventDefault();
  const sel = form.size.value;
  if (!sel || qty < 1 || qty > 20) { $('#buy-err').textContent = 'Please choose a size and a quantity between 1 and 20.'; return; }
  $('#buy-err').textContent = '';
  const item = blendItem(b, sel);
  addToCart(item, qty);
  form.querySelector('.form-ok').textContent = `Added ${qty} × ${item.size} of ${b.name}.`;
});
total();

// reviews and more blends
const revs = REVIEWS.filter(r => r.blend === b.id);
$('#pdp-reviews').innerHTML = revs.map(r => `<figure class="review"><span class="stars" aria-label="${r.stars} out of 5 stars">${'★'.repeat(r.stars)}${'☆'.repeat(5 - r.stars)}</span><blockquote>${esc(r.text)}</blockquote><footer><span>${esc(r.name)}, ${esc(r.city)}</span></footer></figure>`).join('');
$('#more').innerHTML = BLENDS.filter(x => x.id !== b.id).map(x => {
  const [cx, cy] = x.photo.prod;
  return `<a class="blend-card" href="blend.html?id=${x.id}" style="--c-field:${x.colors.field};--c-ink:${x.colors.ink};--c-word:${x.colors.word}">
  <span class="bc-kind">${x.kind}</span><span class="bc-word" aria-hidden="true">${x.word}</span>
  <img class="bc-img" src="${photoURL(x, 600)}" alt="${esc(x.photo.alt)}" loading="lazy" style="object-position:${Math.round(cx * 100)}% ${Math.round(cy * 100)}%">
  <span class="bc-bottom"><h3>${x.name}</h3><span class="bc-notes">${x.notes.join(', ')}</span><span class="bc-row"><span class="bc-price">From ${money(x.sizes[0].price)}</span><span class="bc-link">See the blend</span></span></span></a>`;
}).join('');

// 3D hero for this blend
(async () => {
  const hero = $('.pdp-hero');
  try {
    const { createTeaScene } = await import('./scene.js');
    const mobile = innerWidth < 700 || matchMedia('(pointer: coarse)').matches;
    const scene = await createTeaScene($('#stage'), { mode: 'single', blends: [b], layout: 'right', mobile, reduced });
    window.__scene = scene;
    scene.intro();
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && !document.hidden) scene.start(); else scene.stop(); });
    io.observe(hero);
    document.addEventListener('visibilitychange', () => { if (document.hidden) scene.stop(); else if (hero.getBoundingClientRect().bottom > 0) scene.start(); });
    hero.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const r = hero.getBoundingClientRect();
      scene.setPointer((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height * 2 - 1), true);
    });
    hero.addEventListener('pointerleave', () => scene.setPointer(0, 0, false));
  } catch (err) {
    hero.classList.add('no-webgl');
  }
})();
