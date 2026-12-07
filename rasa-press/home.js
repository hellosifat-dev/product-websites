// Home page: hero slider + scroll director, menu filters, bottle builder, plans, delivery checker, reviews, FAQ.
import { DRINKS, HERO, CATS, FRUITS, BOOSTS, SIZES, PLANS, AREAS, FREE_OVER, REVIEWS, FAQ, byId, img, taka } from './data.js';
import { bag, showErrors, toast } from './cart.js';
import { reducedMotion, isReel, initMagnets, countUp, demoForm } from './ui.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const sstep = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const CAT_LABEL = { pressed: 'Cold-pressed', smoothie: 'Smoothie', lassi: 'Lassi', cooler: 'Cooler' };
const inkOf = d => (d.ink === 'light' ? '#FFF3F8' : '#1C0A04');

/* ================= hero ================= */
export async function initHero(createStage) {
  const slides = HERO.map(byId);
  const root = document.documentElement, stageEl = $('#stage'), track = $('.stage-track');
  let cur = 0, stage = null, busy = false;

  // tabs: the non-3D way to pick a drink
  const tabs = $('#slide-tabs');
  tabs.innerHTML = slides.map((d, i) => `<li><button type="button" class="tab" data-go="${i}" aria-pressed="${i === 0}" style="--dot:${d.hi}"><span class="tab-dot"></span>${d.name}</button></li>`).join('');

  const paint = d => {
    root.style.setProperty('--hi', d.hi); root.style.setProperty('--lo', d.lo); root.style.setProperty('--hero-ink', inkOf(d));
    root.style.setProperty('--hero-ink-inv', d.ink === 'light' ? d.lo : d.hi);
    $('meta[name="theme-color"]').setAttribute('content', d.hi);
  };
  const fill = (d, i) => {
    $('[data-slide="kicker"]').textContent = `${CAT_LABEL[d.cat]}, ${d.ml} ml`;
    $('[data-slide="name"]').textContent = d.name;
    $('[data-slide="blurb"]').textContent = d.blurb;
    $('[data-slide="price"]').textContent = taka(d.price);
    $('[data-slide="num"]').textContent = String(i + 1).padStart(2, '0');
    $('[data-slide-link]').href = `drink.html?id=${d.id}`;
    $('#fallback-img').src = img(d.photo, 900, 80);
    $('#fallback-word').textContent = d.word;
    $$('.tab', tabs).forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
  };
  paint(slides[0]);

  const go = (i, dir) => {
    i = (i + slides.length) % slides.length;
    if (i === cur || busy) return;
    if (stage && !stage.goTo(i, dir)) return;
    cur = i; busy = true;
    const d = slides[i], txt = $('.slide-text'), buy = $('.slide-buy');
    if (reducedMotion) { fill(d, i); paint(d); busy = false; return; }
    txt.classList.add('swap-out'); buy.classList.add('swap-out');
    $('.counter').classList.add('roll');
    setTimeout(() => { paint(d); }, 260);
    setTimeout(() => {
      fill(d, i); txt.classList.remove('swap-out'); buy.classList.remove('swap-out');
      txt.classList.add('swap-in'); buy.classList.add('swap-in');
      $('.counter').classList.remove('roll');
      setTimeout(() => { txt.classList.remove('swap-in'); buy.classList.remove('swap-in'); busy = false; }, 650);
    }, 380);
  };
  $('[data-next]').addEventListener('click', () => go(cur + 1, 1));
  $('[data-prev]').addEventListener('click', () => go(cur - 1, -1));
  tabs.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(+b.dataset.go, +b.dataset.go > cur ? 1 : -1); });
  $('[data-slide-add]').addEventListener('click', () => { const d = slides[cur]; bag.add({ key: d.id + '-350', name: d.name, price: d.price, meta: `${d.ml} ml bottle`, color: d.hi }); });
  document.addEventListener('keydown', e => {
    if (e.target.closest('input, textarea, select') || document.documentElement.classList.contains('cart-open')) return;
    const r = stageEl.getBoundingClientRect(); if (r.bottom < innerHeight * 0.5 || (stage && stage.progress > 0.3)) return;
    if (e.key === 'ArrowRight') go(cur + 1, 1); else if (e.key === 'ArrowLeft') go(cur - 1, -1);
  });
  // swipe on touch screens; vertical scrolling stays native
  let sx = 0, sy = 0, st = 0;
  stageEl.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; st = performance.now(); });
  stageEl.addEventListener('pointerup', e => {
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (performance.now() - st < 700 && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4 && !e.target.closest('button, a')) go(cur + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  });

  // ---- 3D ----
  const curtain = $('#curtain'), pctEl = $('#curtain-pct'), fillEl = $('#curtain-fill');
  const setPct = p => { pctEl.textContent = Math.round(p * 100); fillEl.style.transform = `scaleX(${p})`; };
  const lift = () => { curtain.classList.add('lift'); setTimeout(() => curtain.remove(), 1400); };
  let fake = 0; const tick = setInterval(() => { fake = Math.min(0.3, fake + 0.03); setPct(fake); }, 120);

  const canGL = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } })();
  if (!canGL) { clearInterval(tick); root.classList.add('no-webgl', 'static-stage'); setPct(1); lift(); fill(slides[0], 0); return; }
  if (reducedMotion) root.classList.add('static-stage');

  const mobile = matchMedia('(max-width: 760px)').matches;
  const chapters = $$('.chapter'), heroUI = $('#hero-ui'), counted = new Set();
  try {
    stage = await createStage({
      canvas: $('#scene'), host: stageEl, slides, mobile, reduced: reducedMotion,
      onProgress: p => { clearInterval(tick); setPct(0.3 + p * 0.7); },
      onFrame: s => director(s)
    });
  } catch (err) {
    console.warn('3D stage unavailable', err);
    clearInterval(tick); root.classList.add('no-webgl', 'static-stage'); setPct(1); lift(); return;
  }
  clearInterval(tick); setPct(1);
  root.classList.add('stage-ready');
  stage.start();
  setTimeout(() => { lift(); stage.intro(); root.classList.add('intro'); if (isReel) reel(); }, 220);

  // pointer: pieces part around the cursor, the camera leans a little
  stageEl.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const r = stageEl.getBoundingClientRect();
    stage.pointer(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1), true);
  });
  stageEl.addEventListener('pointerleave', () => stage.pointer(0, 0, false));

  // scroll director: native scroll drives chapter progress; the stage smooths the value
  const onScroll = () => {
    if (root.classList.contains('static-stage')) return;
    const total = track.offsetHeight - innerHeight;
    const p = Math.min(1, Math.max(0, -track.getBoundingClientRect().top / Math.max(1, total)));
    stage.scroll = p * 4;
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  function director(s) {
    if (root.classList.contains('static-stage')) return;
    const hv = 1 - sstep(0.04, 0.34, s);
    heroUI.style.setProperty('--vis', hv.toFixed(3));
    heroUI.classList.toggle('gone', hv < 0.05);
    chapters.forEach(ch => {
      // hold each card for most of its stretch and hand over quickly at the midpoint, so no step reads as a ghost
      const k = +ch.dataset.ch, a = 1 - sstep(0.4, 0.49, Math.abs(s - k));
      ch.style.setProperty('--a', a.toFixed(3));
      const on = a > 0.5;
      if (on !== ch.classList.contains('on')) ch.classList.toggle('on', on);
      if (on && !counted.has(k)) { counted.add(k); const b = ch.querySelector('[data-count]'); if (b) countUp(b); }
    });
  }

  // reel mode: unattended demo for screen recording
  function reel() {
    // slide 1 holds 2.4 s after the intro, then every 2.4 s until the loop is back at the first drink
    [1, 2, 3, 4].forEach(k => setTimeout(() => go(cur + 1, 1), 800 + 2400 * k));
    const startAt = 800 + 2400 * 4 + 1600;
    setTimeout(() => {
      const end = $('#build').offsetTop - 40, t0 = performance.now(), dur = 14000;
      const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
      const step = now => { const k = Math.min(1, (now - t0) / dur); scrollTo({ top: end * ease(k), behavior: 'instant' }); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }, startAt);
  }
}

/* ================= menu ================= */
export function initMenu() {
  const grid = $('#menu-grid'), chips = $('#cat-chips'), vegan = $('#vegan-only'), sort = $('#sort'), count = $('#menu-count');
  if (!grid) return;
  let cat = 'all';
  chips.innerHTML = CATS.map(c => `<button type="button" class="chip" data-cat="${c.id}" aria-pressed="${c.id === 'all'}">${c.label}</button>`).join('');
  const card = d => {
    const ox = Math.round((d.crop.x + d.crop.w / 2) * 100), oy = Math.round((d.crop.y + d.crop.h / 2) * 100);
    return `<li class="card" style="--tint:${d.tint};--hi:${d.hi};--lo:${d.lo};view-transition-name:card-${d.id}">
      <a class="card-link" href="drink.html?id=${d.id}">
        <span class="card-img"><img src="${img(d.photo, 640, 72)}" alt="${d.name}" loading="lazy" width="640" height="800" style="object-position:${ox}% ${oy}%"></span>
        <span class="card-cat">${CAT_LABEL[d.cat]}</span>
        <h3 class="card-name" style="view-transition-name:t-${d.id}">${d.name}</h3>
      </a>
      <p class="card-blurb">${d.blurb}</p>
      <div class="card-buy">
        <p class="card-price">${taka(d.price)} <span>${d.ml} ml, ${d.kcal} kcal</span></p>
        <button type="button" class="add mag" data-add="${d.id}" aria-label="Add ${d.name} to bag"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button>
      </div>
    </li>`;
  };
  const render = () => {
    let list = DRINKS.filter(d => (cat === 'all' || d.cat === cat) && (!vegan.checked || d.vegan));
    const s = sort.value;
    if (s === 'price-asc') list = [...list].sort((a, b) => a.price - b.price);
    if (s === 'price-desc') list = [...list].sort((a, b) => b.price - a.price);
    if (s === 'kcal') list = [...list].sort((a, b) => a.kcal - b.kcal);
    const html = list.length ? list.map(card).join('') : '<li class="menu-empty">Nothing matches that mix. Try another filter.</li>';
    const apply = () => { grid.innerHTML = html; count.textContent = `${list.length} ${list.length === 1 ? 'drink' : 'drinks'}`; initMagnets(grid); };
    if (document.startViewTransition && !reducedMotion && grid.children.length) document.startViewTransition(apply); else apply();
  };
  chips.addEventListener('click', e => {
    const b = e.target.closest('[data-cat]'); if (!b) return;
    cat = b.dataset.cat; $$('.chip', chips).forEach(c => c.setAttribute('aria-pressed', String(c === b))); render();
  });
  vegan.addEventListener('change', render); sort.addEventListener('change', render);
  grid.addEventListener('click', e => {
    const b = e.target.closest('[data-add]'); if (!b) return;
    const d = byId(b.dataset.add); bag.add({ key: d.id + '-350', name: d.name, price: d.price, meta: `${d.ml} ml bottle`, color: d.hi });
  });
  render();
}

/* ================= builder ================= */
export function initBuilder() {
  const form = $('#builder'); if (!form) return;
  $('#size-opts').innerHTML = SIZES.map((s, i) => `<label class="opt"><input type="radio" name="size" value="${s.ml}" ${i === 1 ? 'checked' : ''}><span>${s.ml} ml</span></label>`).join('');
  $('#fruit-opts').innerHTML = FRUITS.map(f => `<label class="opt opt-fruit" style="--c:${f.color}"><input type="checkbox" name="fruit" value="${f.id}"><span><i></i>${f.name}</span></label>`).join('');
  $('#boost-opts').innerHTML = BOOSTS.map(b => `<label class="opt"><input type="checkbox" name="boost" value="${b.id}"><span>${b.name} <small>+${taka(b.price)}</small></span></label>`).join('');
  const layers = $('#bottle-layers'), priceEl = $('#build-price'), kcalEl = $('#build-kcal'), mix = $('#build-mix');
  let shownPrice = 0, raf = 0;
  const calc = () => {
    const size = SIZES.find(s => s.ml === +form.querySelector('[name=size]:checked').value);
    const fruits = $$('[name=fruit]:checked', form).map(i => FRUITS.find(f => f.id === i.value));
    const boosts = $$('[name=boost]:checked', form).map(i => BOOSTS.find(b => b.id === i.value));
    const price = fruits.length ? size.base + fruits.reduce((s, f) => s + f.price, 0) * size.factor * 0.6 + boosts.reduce((s, b) => s + b.price, 0) : 0;
    const kcal = fruits.length ? size.factor * 2.5 * (fruits.reduce((s, f) => s + f.kcal, 0) / fruits.length) + boosts.reduce((s, b) => s + b.kcal, 0) : 0;
    return { size, fruits, boosts, price: Math.round(price / 10) * 10, kcal: Math.round(kcal) };
  };
  const update = () => {
    const c = calc();
    $$('[name=fruit]', form).forEach(i => { i.disabled = !i.checked && c.fruits.length >= 4; i.closest('.opt').classList.toggle('off', i.disabled); });
    // pour the layers: each fruit is a band, the fill rises with the size
    const fillTop = 300 - [150, 210, 262][SIZES.indexOf(c.size)];
    const n = c.fruits.length, band = n ? (300 - fillTop) / n : 0;
    layers.innerHTML = c.fruits.map((f, i) => `<rect x="0" width="160" y="${fillTop + i * band}" height="${band + 1}" fill="${f.color}"/>`).join('') +
      (n ? `<path d="M0 ${fillTop} q20 -7 40 0 t40 0 t40 0 t40 0 v8 h-160z" fill="${c.fruits[0].color}"/>` : '');
    layers.style.setProperty('--fill', n ? 1 : 0);
    $('#bottle-ml').textContent = `${c.size.ml} ml`;
    const nm = $('#blend-name').value.trim();
    $('#bottle-label').textContent = (nm || 'rasa').slice(0, 12);
    kcalEl.textContent = `${c.kcal} kcal`;
    mix.textContent = n < 2 ? 'Choose at least two fruits to start pouring.' : `${c.fruits.map(f => f.name.toLowerCase()).join(', ')}${c.boosts.length ? ' with ' + c.boosts.map(b => b.name.toLowerCase()).join(', ') : ''}.`;
    // the price rolls to its new value
    cancelAnimationFrame(raf);
    const from = shownPrice, to = c.price, t0 = performance.now();
    const step = t => { const k = reducedMotion ? 1 : Math.min(1, (t - t0) / 420); shownPrice = from + (to - from) * (1 - Math.pow(1 - k, 3)); priceEl.textContent = taka(shownPrice); if (k < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
  };
  form.addEventListener('input', update);
  form.addEventListener('submit', e => {
    e.preventDefault();
    const c = calc(), nm = $('#blend-name').value.trim(), errs = {};
    $('#fruit-error').textContent = ''; $('#name-error').textContent = '';
    if (c.fruits.length < 2) $('#fruit-error').textContent = 'Pick at least two fruits or vegetables.';
    if (nm && !/^[\p{L}\p{N} '’-]{2,24}$/u.test(nm)) errs.blend = 'Use 2 to 24 letters, numbers or spaces.';
    showErrors(form, errs);
    if (c.fruits.length < 2 || Object.keys(errs).length) { $('#build-ok').textContent = ''; if (c.fruits.length < 2) form.querySelector('[name=fruit]').focus(); return; }
    const key = 'blend-' + c.size.ml + '-' + c.fruits.map(f => f.id).join('+') + '-' + c.boosts.map(b => b.id).join('+') + '-' + nm.toLowerCase();
    bag.add({ key, name: nm ? `${nm} (your blend)` : 'Your blend', price: c.price, meta: `${c.size.ml} ml: ${c.fruits.map(f => f.name).join(', ')}${c.boosts.length ? ' + ' + c.boosts.map(b => b.name).join(', ') : ''}`, color: c.fruits[0].color });
    $('#build-ok').textContent = 'Poured. Your bottle is in the bag.';
  });
  // a friendly starting pour
  ['mango', 'pineapple'].forEach(id => { form.querySelector(`[name=fruit][value=${id}]`).checked = true; });
  update();
}

/* ================= plans ================= */
export function initPlans() {
  const grid = $('#plan-grid'); if (!grid) return;
  let period = 'week';
  const render = () => {
    grid.innerHTML = PLANS.map(p => {
      const price = p.kind === 'once' ? p.week : period === 'week' ? p.week : Math.round(p.week * 4 * 0.9 / 10) * 10;
      const per = p.kind === 'once' ? 'one-off' : period === 'week' ? 'a week' : 'a month';
      const bottles = p.kind === 'once' ? p.bottles : period === 'week' ? p.bottles : p.bottles * 4;
      return `<article class="plan${p.featured ? ' plan-hot' : ''}">
        ${p.featured ? '<p class="plan-flag">Most picked</p>' : ''}
        <h3>${p.name}</h3>
        <p class="plan-price"><b>${taka(price)}</b> <span>${per}</span></p>
        <p class="plan-bottles">${bottles} bottles, about ${taka(price / bottles)} each</p>
        <p class="plan-note">${p.note}</p>
        <button type="button" class="btn ${p.featured ? 'btn-ink' : 'btn-line'} mag" data-plan="${p.id}">Add plan to bag</button>
      </article>`;
    }).join('');
    initMagnets(grid);
  };
  $$('.bill-opt').forEach(b => b.addEventListener('click', () => {
    period = b.dataset.bill; $$('.bill-opt').forEach(x => x.setAttribute('aria-pressed', String(x === b))); render();
  }));
  grid.addEventListener('click', e => {
    const b = e.target.closest('[data-plan]'); if (!b) return;
    const p = PLANS.find(x => x.id === b.dataset.plan);
    const price = p.kind === 'once' ? p.week : period === 'week' ? p.week : Math.round(p.week * 4 * 0.9 / 10) * 10;
    bag.add({ key: p.id + '-' + (p.kind === 'once' ? 'once' : period), name: p.name, price, meta: p.kind === 'once' ? 'One-off plan' : `Subscription, billed ${period === 'week' ? 'weekly' : 'monthly'}`, color: '#FFC21A' });
  });
  render();
}

/* ================= delivery ================= */
export function initDelivery() {
  const form = $('#area-form'); if (!form) return;
  $('#area-list').innerHTML = AREAS.map(a => `<option value="${a.name}"></option>`).join('');
  const rings = [[1, 'Ring 1', '2 km'], [2, 'Ring 2', '5 km'], [3, 'Ring 3', '12 km']];
  $('#zone-rows').innerHTML = rings.map(([r, label]) => {
    const as = AREAS.filter(a => a.ring === r);
    const fees = [...new Set(as.map(a => a.fee))].map(f => (f ? taka(f) : 'Free')).join(' to ');
    const etas = as.map(a => a.eta.split('–').map(Number));
    return `<tr><th scope="row">${label}</th><td><div class="area-chips">${as.map(a => `<button type="button" class="area-chip" data-area="${a.name}">${a.name}</button>`).join('')}</div></td><td>${fees}</td><td>${Math.min(...etas.map(e => e[0]))}–${Math.max(...etas.map(e => e[1]))} min</td></tr>`;
  }).join('');
  // map: rings drawn on a square-root scale so the near areas get room
  const R = km => Math.sqrt(km / 12) * 230;
  const svg = $('#area-map');
  const ringR = [2.2, 5.2, 12];
  svg.innerHTML = `
    ${ringR.map((k, i) => `<circle class="ring ring-${i + 1}" r="${R(k)}"/>`).join('')}
    ${ringR.map((k, i) => `<text class="ring-t" x="${R(k) * 0.71 + 6}" y="${-R(k) * 0.71 - 4}">${['2 km', '5 km', '12 km'][i]}</text>`).join('')}
    ${AREAS.map(a => {
      const rr = R(a.km), t = (a.deg - 90) * Math.PI / 180, x = Math.cos(t) * rr, y = Math.sin(t) * rr;
      const anchor = x > 30 ? 'start' : x < -30 ? 'end' : 'middle';
      return `<g class="pin" data-pin="${a.name}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6"/><text x="${(x + (anchor === 'start' ? 10 : anchor === 'end' ? -10 : 0)).toFixed(1)}" y="${(y + (anchor === 'middle' ? -12 : 4)).toFixed(1)}" text-anchor="${anchor}">${a.name}</text></g>`;
    }).join('')}
    <g class="press"><circle r="16"/><path d="M0-10c4 5.5 6.5 9 6.5 12.5a6.5 6.5 0 0 1-13 0C-6.5-1-4-4.5 0-10z"/></g>`;
  const input = $('#area-in'), out = $('#area-result'), err = $('#area-error');
  const check = q => {
    const v = q.trim().toLowerCase().replace(/\s+/g, ' ');
    err.textContent = ''; input.removeAttribute('aria-invalid');
    $$('.pin', svg).forEach(p => p.classList.remove('hit'));
    if (v.length < 3) { err.textContent = 'Type at least three letters of your area.'; input.setAttribute('aria-invalid', 'true'); out.innerHTML = ''; input.focus(); return; }
    const a = AREAS.find(x => x.name.toLowerCase() === v) || AREAS.find(x => x.name.toLowerCase().includes(v)) || AREAS.find(x => v.includes(x.name.toLowerCase().split(' ')[0]));
    if (!a) {
      out.innerHTML = `<p class="res-no"><b>Not yet.</b> We do not ride to ${q.trim().replace(/[<>&"]/g, '')} today. You can still pick up at Road 103, Gulshan 2, every day from 7 am.</p>`;
      return;
    }
    $(`.pin[data-pin="${a.name}"]`, svg)?.classList.add('hit');
    out.innerHTML = `<p class="res-yes"><b>Yes, we ride to ${a.name}.</b> Ring ${a.ring}, about ${a.km} km from the press. Usually ${a.eta} minutes, ${a.fee ? taka(a.fee) + ' delivery' : 'free delivery'}${a.fee && a.ring < 3 ? `, free over ${taka(FREE_OVER)}` : ''}.</p>`;
  };
  form.addEventListener('submit', e => { e.preventDefault(); check(input.value); });
  $('#zone-rows').addEventListener('click', e => { const b = e.target.closest('[data-area]'); if (!b) return; input.value = b.dataset.area; check(b.dataset.area); });
}

/* ================= reviews + faq + contact ================= */
export function initReviews() {
  const g = $('#review-grid'); if (!g) return;
  const star = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>';
  g.innerHTML = REVIEWS.map((r, i) => `<li class="review r${i % 3}">
    <p class="stars" aria-label="${r.stars} out of 5">${star.repeat(r.stars)}</p>
    <blockquote><p>${r.text}</p></blockquote>
    <p class="who"><b>${r.name}</b> ${r.area}, on ${r.drink}</p></li>`).join('');
}
export function initFaq() {
  const l = $('#faq-list'); if (!l) return;
  l.innerHTML = FAQ.map(([q, a], i) => `<details${i === 0 ? ' open' : ''}><summary>${q}</summary><p>${a}</p></details>`).join('');
}
export function initContact() { demoForm($('#contact-form'), 'Thanks, message received. This demo keeps it on your screen only; nothing was sent.'); }
