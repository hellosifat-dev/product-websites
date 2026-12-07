// Home page: curtain, product-hero slider, scroll director, brew timer, blends, club, reviews, forms, reel mode.
import { boot, reduced, isReel, addToCart, blendItem, initReveals, check, setErr, liveClear, EMAIL, esc, countUp } from './common.js';
import { BLENDS, REVIEWS, PLANS, CADENCE, money, photoURL } from './data.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const film = $('#film');
const chapters = $$('.ch', film);
let scene = null, cur = 0, busy = false;

// on narrow screens the hero copy and slider controls scroll up under the header, so give it a solid bar as soon as the page moves
const narrow = matchMedia('(max-width: 960px)');
boot({ solidAfter: () => film.getBoundingClientRect().bottom < 90 || (narrow.matches && scrollY > 24) });

/* ---------- colours and slide copy ---------- */
function applyColors(b) {
  const s = document.body.style;
  for (const k of ['field', 'deep', 'ink', 'word', 'glow']) s.setProperty('--' + k, b.colors[k]);
  $('meta[name="theme-color"]').setAttribute('content', b.colors.field);
}
const info = $('#slide-info');
function fillInfo(b) {
  info.querySelector('[data-f=kind]').textContent = b.kind;
  info.querySelector('[data-f=name]').textContent = b.name;
  info.querySelector('[data-f=short]').textContent = b.short;
  info.querySelector('[data-f=price]').textContent = money(b.sizes[0].price);
  $('#hero-link').href = `blend.html?id=${b.id}`;
  $('#hero-link').setAttribute('aria-label', `See the ${b.name} blend`);
  $('#hero-add').setAttribute('aria-label', `Add a 50 g tin of ${b.name} to your cart, ${money(b.sizes[0].price)}`);
  $('#fallback-img').src = photoURL(b, 900);
  $('#fallback-word').textContent = b.word;
}

const tabs = $('#tabs');
tabs.innerHTML = BLENDS.map((b, i) => `<button class="tab" type="button" role="tab" id="tab-${b.id}" aria-selected="${i === 0}" aria-controls="slide-info" tabindex="${i === 0 ? 0 : -1}">${b.name}</button>`).join('');
info.setAttribute('role', 'tabpanel');
info.setAttribute('aria-labelledby', 'tab-gold');
tabs.addEventListener('click', e => { const t = e.target.closest('.tab'); if (t) go($$('.tab', tabs).indexOf(t)); });
tabs.addEventListener('keydown', e => {
  const list = $$('.tab', tabs), i = list.indexOf(document.activeElement);
  if (i < 0) return;
  let n = null;
  if (e.key === 'ArrowRight') n = (i + 1) % list.length; if (e.key === 'ArrowLeft') n = (i - 1 + list.length) % list.length;
  if (e.key === 'Home') n = 0; if (e.key === 'End') n = list.length - 1;
  if (n !== null) { e.preventDefault(); list[n].focus(); go(n); }
});

function go(i, dir) {
  i = (i + BLENDS.length) % BLENDS.length;
  if (i === cur) return;
  dir = dir ?? (i > cur ? 1 : -1);
  cur = i;
  const b = BLENDS[i];
  applyColors(b);
  $$('.tab', tabs).forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
  info.setAttribute('aria-labelledby', 'tab-' + b.id);
  const c = $('#count-cur'); c.textContent = String(i + 1).padStart(2, '0'); c.classList.remove('flip'); void c.offsetWidth; c.classList.add('flip');
  if (reduced) fillInfo(b);
  else { info.classList.add('swap'); setTimeout(() => { fillInfo(BLENDS[cur]); info.classList.remove('swap'); }, 360); }
  if (scene) scene.go(i, dir);
  syncTimerBlend(i);
}
$('#next').addEventListener('click', () => go(cur + 1, 1));
$('#prev').addEventListener('click', () => go(cur - 1, -1));
$('#hero-add').addEventListener('click', () => addToCart(blendItem(BLENDS[cur], '50')));

addEventListener('keydown', e => {
  if (e.target.closest('input, textarea, select, [role=tablist], .cart')) return;
  const r = $('#top').getBoundingClientRect();
  if (r.bottom < innerHeight * 0.5) return;
  if (e.key === 'ArrowRight') go(cur + 1, 1);
  if (e.key === 'ArrowLeft') go(cur - 1, -1);
});
// horizontal swipe on the hero changes the blend; vertical movement keeps scrolling the page
(() => {
  let sx = 0, sy = 0, on = false;
  const hero = $('#top');
  hero.addEventListener('pointerdown', e => { if (e.target.closest('a, button')) return; on = true; sx = e.clientX; sy = e.clientY; });
  hero.addEventListener('pointerup', e => {
    if (!on) return; on = false;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4) go(cur + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  });
})();

/* ---------- pointer ---------- */
addEventListener('pointermove', e => {
  if (!scene || e.pointerType !== 'mouse') return;
  scene.setPointer(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight * 2 - 1), true);
}, { passive: true });
document.addEventListener('pointerleave', () => scene && scene.setPointer(0, 0, false));

/* ---------- scroll director ---------- */
function chapterValue() {
  const mid = innerHeight * 0.5;
  for (let i = 0; i < chapters.length; i++) {
    const r = chapters[i].getBoundingClientRect();
    if (mid >= r.top && mid < r.bottom) return Math.max(0, Math.min(chapters.length - 1, i + (mid - r.top) / r.height - 0.5));
  }
  return film.getBoundingClientRect().top > 0 ? 0 : chapters.length - 1;
}
const stepsEl = $('.steps');
function stepsBand() {
  if (!stepsEl || innerWidth / innerHeight < 0.8) return null;
  const r = stepsEl.getBoundingClientRect();
  return r.bottom < 0 || r.top > innerHeight ? null : [r.top - 18, r.bottom + 10];
}
let ticking = false;
addEventListener('scroll', () => {
  if (ticking) return; ticking = true;
  requestAnimationFrame(() => { ticking = false; if (scene) { scene.setChapter(chapterValue()); scene.setBand(stepsBand()); } });
}, { passive: true });

/* ---------- brew timer ---------- */
const T = { idx: 0, total: 240, left: 240, run: false, id: 0, extra: 0 };
const pick = $('#timer-pick');
pick.innerHTML = BLENDS.map((b, i) => `<button class="pick" type="button" role="radio" aria-checked="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-i="${i}">${b.name}</button>`).join('');
const fmt = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
function timerBlend(i, fromSlider) {
  T.idx = i; T.extra = 0;
  $$('.pick', pick).forEach((p, k) => { p.setAttribute('aria-checked', String(k === i)); p.tabIndex = k === i ? 0 : -1; });
  resetTimer();
  if (!fromSlider && i !== cur) go(i);
}
function syncTimerBlend(i) { if (!T.run && T.idx !== i) timerBlend(i, true); }
function drawTimer() {
  const b = BLENDS[T.idx];
  $('#timer-time').textContent = fmt(T.left);
  const p = 1 - T.left / T.total;
  $('#dial-fill').style.strokeDashoffset = String(326.7 * (1 - p));
  $('#brew-facts').innerHTML = `<dt>Water</dt><dd>${b.brew.temp === 100 ? 'Rolling boil, then simmer' : b.brew.temp + '°C'}</dd><dt>Leaf</dt><dd>${b.brew.grams} g for ${b.brew.water} ml</dd><dt>Steep</dt><dd>${fmt(T.total)}</dd><dt>Milk</dt><dd>${esc(b.brew.milk)}</dd>`;
  if (scene) scene.setSteep(T.run || T.left < T.total ? p : 0);
}
function resetTimer() {
  clearInterval(T.id); T.run = false;
  T.total = Math.max(60, BLENDS[T.idx].brew.seconds + T.extra); T.left = T.total;
  $('#timer-start').textContent = 'Start';
  $('.timer-card').classList.remove('done');
  $('#timer-status').textContent = '';
  drawTimer();
}
function tick() {
  T.left = Math.max(0, T.left - 1);
  drawTimer();
  if (T.left === 0) {
    clearInterval(T.id); T.run = false;
    $('#timer-start').textContent = 'Brew again';
    $('.timer-card').classList.add('done');
    $('#timer-status').textContent = `Your ${BLENDS[T.idx].name} is ready. Strain the leaves now.`;
  }
}
pick.addEventListener('click', e => { const p = e.target.closest('.pick'); if (p) timerBlend(+p.dataset.i); });
pick.addEventListener('keydown', e => {
  const list = $$('.pick', pick), i = list.indexOf(document.activeElement); if (i < 0) return;
  let n = null; if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = (i + 1) % list.length; if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = (i - 1 + list.length) % list.length;
  if (n !== null) { e.preventDefault(); list[n].focus(); timerBlend(n); }
});
$('#timer-start').addEventListener('click', () => {
  if (T.left === 0) resetTimer();
  if (T.run) { clearInterval(T.id); T.run = false; $('#timer-start').textContent = 'Resume'; $('#timer-status').textContent = 'Paused.'; return; }
  T.run = true; $('#timer-start').textContent = 'Pause';
  $('#timer-status').textContent = `Steeping ${BLENDS[T.idx].name} for ${fmt(T.total)}.`;
  T.id = setInterval(tick, 1000);
});
$('#timer-reset').addEventListener('click', resetTimer);
const adjust = d => { if (T.run) return; T.extra = Math.max(-90, Math.min(120, T.extra + d)); resetTimer(); $('#timer-status').textContent = d > 0 ? 'A little stronger.' : 'A little lighter.'; };
$('#timer-plus').addEventListener('click', () => adjust(15));
$('#timer-minus').addEventListener('click', () => adjust(-15));
drawTimer();

/* ---------- blends grid ---------- */
$('#blend-grid').innerHTML = BLENDS.map(b => {
  const [cx, cy] = b.photo.prod;
  return `<a class="blend-card" href="blend.html?id=${b.id}" style="--c-field:${b.colors.field};--c-ink:${b.colors.ink};--c-word:${b.colors.word}">
    <span class="bc-kind">${b.kind}</span>
    <span class="bc-word" aria-hidden="true">${b.word}</span>
    <img class="bc-img round" src="${photoURL(b, 700)}" alt="${esc(b.photo.alt)}" loading="lazy" style="object-position:${Math.round(cx * 100)}% ${Math.round(cy * 100)}%">
    <span class="bc-bottom"><h3 style="view-transition-name:blend-${b.id}">${b.name}</h3><span class="bc-notes">${b.notes.join(', ')}</span>
    <span class="bc-row"><span class="bc-price">From ${money(b.sizes[0].price)}</span><span class="bc-link">See the blend</span></span></span></a>`;
}).join('');

/* ---------- tea club ---------- */
$('#club-plan').innerHTML = PLANS.map((p, i) => `<label><input type="radio" name="plan" value="${p.id}" ${i === 0 ? 'checked' : ''}><span>${p.label}</span></label>`).join('');
$('#club-cadence').innerHTML = CADENCE.map((p, i) => `<label><input type="radio" name="cadence" value="${p.id}" ${i === 0 ? 'checked' : ''}><span>${p.label}</span></label>`).join('');
$('#club-blend').innerHTML = BLENDS.map(b => `<option value="${b.id}">${b.name}</option>`).join('') + '<option value="mix">A mix of all four</option>';
const club = $('form[data-form=club]');
function clubPrice() {
  const plan = PLANS.find(p => p.id === club.plan.value), bid = club.blend.value;
  const each = bid === 'mix' ? BLENDS.reduce((s, b) => s + b.sizes[1].price, 0) / BLENDS.length : BLENDS.find(b => b.id === bid).sizes[1].price;
  const was = each * plan.tins, now = Math.round(was * 0.85 / 10) * 10;
  $('#club-price').textContent = money(now); $('#club-was').textContent = money(was);
  return { now, plan };
}
club.addEventListener('change', clubPrice); clubPrice(); liveClear(club);
club.addEventListener('submit', e => {
  e.preventDefault();
  const ok = check(club.email, [[v => v.length > 0, 'Please add your email.'], [v => EMAIL.test(v), 'That email looks incomplete.']]);
  const out = club.querySelector('.form-ok');
  if (!ok) { out.textContent = ''; club.email.focus(); return; }
  const { now, plan } = clubPrice();
  const cad = CADENCE.find(c => c.id === club.cadence.value);
  out.textContent = `You are in. ${plan.label} ${cad.label.toLowerCase()} for ${money(now)} a delivery. A welcome note is on its way to ${club.email.value.trim()}. (Demo: nothing was sent.)`;
  club.reset(); clubPrice();
});

/* ---------- reviews ---------- */
const avg = REVIEWS.reduce((s, r) => s + r.stars, 0) / REVIEWS.length;
$('.rating .countup').dataset.to = String(Math.round(avg * 10));
$('#rating-bars').innerHTML = [5, 4, 3, 2, 1].map(n => { const c = REVIEWS.filter(r => r.stars === n).length; return `<div><span>${n} stars</span><i><b data-w="${Math.round(c / REVIEWS.length * 100)}"></b></i><span>${c}</span></div>`; }).join('');
const barsIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { $$('#rating-bars b').forEach(b => { b.style.width = b.dataset.w + '%'; }); barsIO.disconnect(); } }));
barsIO.observe($('#rating-bars'));
const chips = $('#review-chips');
chips.innerHTML = [['all', 'All blends'], ...BLENDS.map(b => [b.id, b.name])].map(([id, n], i) => `<button class="chip" type="button" aria-pressed="${i === 0}" data-id="${id}">${n}</button>`).join('');
function showReviews(id) {
  const list = REVIEWS.filter(r => id === 'all' || r.blend === id);
  $('#review-list').innerHTML = list.map((r, i) => `<figure class="review" style="animation-delay:${i * 60}ms"><span class="stars" aria-label="${r.stars} out of 5 stars">${'★'.repeat(r.stars)}${'☆'.repeat(5 - r.stars)}</span><blockquote>${esc(r.text)}</blockquote><footer><span>${esc(r.name)}, ${esc(r.city)}</span><span class="tag">${BLENDS.find(b => b.id === r.blend).name}</span></footer></figure>`).join('');
}
chips.addEventListener('click', e => { const c = e.target.closest('.chip'); if (!c) return; $$('.chip', chips).forEach(x => x.setAttribute('aria-pressed', String(x === c))); showReviews(c.dataset.id); });
showReviews('all');

/* ---------- contact ---------- */
const contact = $('form[data-form=contact]');
liveClear(contact);
contact.addEventListener('submit', e => {
  e.preventDefault();
  const a = check(contact.name, [[v => v.length >= 2, 'Please tell us your name.']]);
  const b = check(contact.email, [[v => v.length > 0, 'Please add your email.'], [v => EMAIL.test(v), 'That email looks incomplete.']]);
  const c = check(contact.message, [[v => v.length >= 10, 'A few more words, please (10 characters or more).']]);
  const out = contact.querySelector('.form-ok');
  if (!(a && b && c)) { out.textContent = ''; contact.querySelector('[aria-invalid="true"]').focus(); return; }
  out.textContent = `Thank you, ${contact.name.value.trim().split(' ')[0]}. We reply within a day. (Demo: your message stayed in this browser.)`;
  contact.reset();
});

initReveals();

/* ---------- scene and curtain ---------- */
const pct = $('#pct'), bar = $('.curtain-bar');
const progress = p => { pct.textContent = Math.round(p * 100); bar.style.setProperty('--p', p.toFixed(3)); };
let lifted = false;
function lift() {
  if (lifted) return; lifted = true;
  document.body.classList.add('is-ready'); document.body.classList.remove('is-loading');
  if (scene) scene.intro();
  setTimeout(() => { $('#hero-title').classList.add('in'); info.classList.add('in'); }, reduced ? 0 : 450);
  if (isReel) runReel();
}
applyColors(BLENDS[0]); fillInfo(BLENDS[0]);
const filmIO = new IntersectionObserver(([e]) => {
  document.body.classList.toggle('film-done', !e.isIntersecting);
  if (!scene) return; if (e.isIntersecting && !document.hidden) scene.start(); else scene.stop();
}, { threshold: 0 });
document.addEventListener('visibilitychange', () => { if (!scene) return; if (document.hidden) scene.stop(); else if (!document.body.classList.contains('film-done')) scene.start(); });

(async () => {
  const safety = setTimeout(() => { if (!scene) { document.body.classList.add('no-webgl'); lift(); } }, 25000);
  try {
    const { createTeaScene } = await import('./scene.js');
    const s = await createTeaScene($('#stage'), { mobile: innerWidth < 700 || matchMedia('(pointer: coarse)').matches, reduced, onProgress: progress });
    scene = s; window.__scene = s;
    document.body.classList.remove('no-webgl');
    clearTimeout(safety);
    s.setChapter(chapterValue()); s.setBand(stepsBand());
    filmIO.observe(film);
    if (lifted) { s.go(cur, 1); s.intro(); s.start(); } else { s.start(); setTimeout(lift, reduced ? 0 : 200); }
  } catch (err) {
    clearTimeout(safety);
    document.body.classList.add('no-webgl');
    progress(1); lift();
  }
})();

/* ---------- reel mode: unattended demo for screen recording ---------- */
function runReel() {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const glide = (to, dur) => new Promise(res => {
    const from = scrollY, t0 = performance.now();
    const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const step = now => { const p = Math.min(1, (now - t0) / dur); scrollTo(0, from + (to - from) * ease(p)); if (p < 1) requestAnimationFrame(step); else res(); };
    requestAnimationFrame(step);
  });
  (async () => {
    document.documentElement.style.scrollBehavior = 'auto';
    scrollTo(0, 0);
    await wait(1700);
    for (let i = 0; i < BLENDS.length; i++) { go(cur + 1, 1); await wait(2300); }
    const brew = $('#brew'), end = brew.offsetTop + brew.offsetHeight * 0.35 - innerHeight * 0.3;
    await glide(end, 4200);
    document.body.classList.add('reel-done');
  })();
}
export { countUp, setErr };
