// Compare page: 2–3 models side by side. The selection lives in the URL (?m=one,air,buds).
import { PRODUCTS, SPEC_ROWS, getProduct, getColour, fromPrice, money } from '../data/products.js';
import { addAndOpen } from './site.js';
import { artSVG } from './art.js';

const $ = (s, r = document) => r.querySelector(s);
const selects = [...document.querySelectorAll('[data-slot]')];
const form = $('form[data-form="compare"]');
const diffBox = $('[data-diff]');

function readURL() {
  const p = new URLSearchParams(location.search);
  const ids = (p.get('m') || 'one,air').split(',').map(s => s.trim()).filter(id => getProduct(id));
  const unique = [...new Set(ids)].slice(0, 3);
  while (unique.length < 2) unique.push(PRODUCTS.find(x => !unique.includes(x.id)).id);
  diffBox.checked = p.get('diff') === '1';
  return unique;
}
let chosen = readURL();

function writeURL() {
  const url = new URL(location.href);
  url.searchParams.set('m', chosen.join(','));
  if (diffBox.checked) url.searchParams.set('diff', '1'); else url.searchParams.delete('diff');
  history.replaceState(null, '', url);
}

function fillSelects() {
  selects.forEach((sel, i) => {
    sel.innerHTML = '';
    if (i === 2) sel.add(new Option('None', ''));
    for (const p of PRODUCTS) sel.add(new Option(`${p.name}, from ${money(fromPrice(p))}`, p.id));
    sel.value = chosen[i] || '';
  });
}

function render() {
  const products = chosen.map(getProduct);
  const head = $('[data-head]'), body = $('[data-body]');
  head.innerHTML = ''; body.innerHTML = '';
  $('[data-table]').style.setProperty('--cols', products.length);

  const hr = document.createElement('tr');
  const corner = document.createElement('td');
  corner.className = 'corner';
  hr.appendChild(corner);
  for (const p of products) {
    const c = getColour(p, p.cardColour);
    const th = document.createElement('th');
    th.scope = 'col';
    th.innerHTML = `<span class="cmp-art" aria-hidden="true"></span><span class="cmp-name"></span><span class="cmp-price"></span><span class="cmp-status"></span><span class="cmp-actions"><a class="btn btn-ghost">Configure</a><button type="button" class="btn btn-signal">Add to cart</button></span>`;
    const art = th.querySelector('.cmp-art'); art.style.setProperty('--bg', c.tint); art.innerHTML = artSVG(p.model, c);
    th.querySelector('.cmp-name').textContent = p.name;
    th.querySelector('.cmp-price').textContent = `From ${money(fromPrice(p))}`;
    th.querySelector('.cmp-status').textContent = p.status === 'preorder' ? 'Pre-order, ships March 2027' : 'In stock';
    const a = th.querySelector('a'); a.href = `product.html?id=${p.id}`; a.setAttribute('aria-label', `Configure ${p.name}`);
    const b = th.querySelector('button');
    b.setAttribute('aria-label', `Add ${p.name} in ${c.name} to cart`);
    b.addEventListener('click', () => addAndOpen({ id: p.id, colour: c.id, option: p.options.items[0].id, qty: 1 }, `${p.name} in ${c.name}`));
    hr.appendChild(th);
  }
  head.appendChild(hr);

  // Colour row with swatches
  const colourRow = document.createElement('tr');
  colourRow.innerHTML = '<th scope="row">Colours</th>';
  for (const p of products) {
    const td = document.createElement('td');
    const ul = document.createElement('ul');
    ul.className = 'cmp-swatches';
    for (const c of p.colours) {
      const li = document.createElement('li');
      li.style.setProperty('--c', c.shell);
      li.textContent = c.name;
      ul.appendChild(li);
    }
    td.appendChild(ul);
    colourRow.appendChild(td);
  }
  body.appendChild(colourRow);
  const extra = [['Options', p => p.options.items.map(o => o.name + (o.delta ? ` (+${money(o.delta)})` : '')).join(', ')]];
  for (const [label, get] of [...extra, ...SPEC_ROWS.map(([k, l]) => [l, p => p.specs[k]])]) {
    const tr = document.createElement('tr');
    const th = document.createElement('th'); th.scope = 'row'; th.textContent = label;
    tr.appendChild(th);
    const vals = products.map(get);
    const differs = new Set(vals).size > 1;
    tr.classList.toggle('differs', differs);
    for (const v of vals) { const td = document.createElement('td'); td.textContent = v; tr.appendChild(td); }
    body.appendChild(tr);
  }
  $('[data-table]').classList.toggle('show-diff', diffBox.checked);
}

form.addEventListener('change', (e) => {
  if (e.target.matches('[data-slot]')) {
    const i = Number(e.target.dataset.slot);
    const v = e.target.value;
    if (i === 2 && !v) chosen = chosen.slice(0, 2);
    else {
      // Keep models unique: if the pick is already in another column, swap the two columns.
      const prev = chosen[i];
      const dup = chosen.indexOf(v);
      if (dup !== -1 && dup !== i) {
        if (prev) chosen[dup] = prev; else chosen.splice(dup, 1);
      }
      chosen[i] = v;
    }
    chosen = [...new Set(chosen.filter(Boolean))];
    while (chosen.length < 2) chosen.push(PRODUCTS.find(x => !chosen.includes(x.id)).id);
    fillSelects();
  }
  writeURL();
  render();
});
form.addEventListener('submit', (e) => { e.preventDefault(); render(); });

fillSelects();
writeURL();
render();
