// Home page: hero slider, scroll director, notes, quiz, reviews, FAQ, gift tool, forms and reel mode.
import { FRAGRANCES, QUIZ, REVIEWS, FAQ, fmt, byId } from './js/data.js';
import { initChrome, addToBag, setGift, validate, toast, magnetic, curtain, fontsReady, reduced } from './js/shop.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const REEL = document.documentElement.classList.contains('reel');
const lite = matchMedia('(max-width: 760px), (pointer: coarse)').matches;
const root = document.documentElement;
const HINTS = ['Move through the petals', 'Move through the smoke', 'Move through the garlands', 'Move through the saffron'];
const DESCS = [
  'rose petals and dew drops drifting around it in a crimson field',
  'oud wood chips, smoke and embers drifting around it in a midnight blue field',
  'beli jasmine flowers and leaves drifting around it in an emerald field',
  'saffron threads and amber resin beads drifting around it in a gold field',
];

let current = 0;
let stage = null;

/* ---------- theme ---------- */
function applyTheme(i) {
  const f = FRAGRANCES[i];
  const s = root.style;
  s.setProperty('--field', f.field); s.setProperty('--deep', f.deep); s.setProperty('--inner', f.inner); s.setProperty('--outer', f.outer);
  s.setProperty('--ink', f.ink); s.setProperty('--accent', f.accent); s.setProperty('--word', f.word);
  root.dataset.scent = f.id;
  const tc = $('meta[name="theme-color"]'); if (tc) tc.content = f.field;
  const fb = $('.fb-word'); if (fb) fb.textContent = f.name;
}

/* ---------- hero slider ---------- */
const info = $('.slide-info');
function fillSlide(i) {
  const f = FRAGRANCES[i];
  $('.slide-bn').textContent = f.bn;
  $('.slide-name-text').textContent = f.name;
  $('.slide-line').textContent = f.line;
  $('.slide-blurb').textContent = f.blurb.split('. ')[0] + '.';
  $('[data-price]').textContent = fmt(f.sizes[1].price);
  $('[data-discover]').href = `scent.html?id=${f.id}`;
  $('[data-discover-name]').textContent = f.name;
  $('[data-add-current]').setAttribute('aria-label', `Add ${f.name}, 50 ml, to bag, ${fmt(f.sizes[1].price)}`);
  $('.c-now').textContent = String(i + 1).padStart(2, '0');
  $$('.slide-tabs [data-go]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.go === i)));
  $('.hint-text').textContent = HINTS[i];
  $('#stage-desc').textContent = `A glass perfume bottle with a faceted brass cap, labelled ${f.name}, with ${DESCS[i]}.`;
}
let lock = 0;
function go(i, { force = false } = {}) {
  i = (i + FRAGRANCES.length) % FRAGRANCES.length;
  if (i === current && !force) return;
  const now = performance.now(); if (now < lock && !force) return; lock = now + 420;
  const dir = i > current || (current === 3 && i === 0) ? 1 : -1;
  current = i;
  applyTheme(i);
  stage?.setFragrance(i);
  syncNotes(i);
  if (reduced || !info.animate) { fillSlide(i); return; }
  const kids = [...info.children];
  const out = kids.map((k, n) => k.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: `translateY(${-18 * dir}px)`, opacity: 0 }], { duration: 260, delay: n * 25, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' }));
  out[out.length - 1].finished.then(() => {
    fillSlide(i);
    kids.forEach((k, n) => k.animate([{ transform: `translateY(${26 * dir}px)`, opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], { duration: 620, delay: 120 + n * 60, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' }));
    const nm = $('.slide-name-text');
    nm.animate([{ transform: 'translateY(105%)' }, { transform: 'translateY(0)' }], { duration: 760, delay: 140, easing: 'cubic-bezier(.2,.9,.1,1)' });
  }).catch(() => fillSlide(i));
}
$('[data-prev]').addEventListener('click', () => go(current - 1));
$('[data-next]').addEventListener('click', () => go(current + 1));
$$('.slide-tabs [data-go]').forEach(b => b.addEventListener('click', () => go(+b.dataset.go)));
$('[data-add-current]').addEventListener('click', () => addToBag(FRAGRANCES[current].id, 50));
$('[data-add-discovery-home]').addEventListener('click', () => addToBag('discovery'));
addEventListener('keydown', e => {
  if (e.target.closest?.('input, textarea, select, [role="tablist"], .bag')) return;
  if (scrollY > innerHeight * 0.6) return;
  if (e.key === 'ArrowRight') go(current + 1);
  if (e.key === 'ArrowLeft') go(current - 1);
});
// swipe on the hero (horizontal only, so vertical scrolling stays native)
{
  const hero = $('.hero'); let sx = 0, sy = 0, on = false;
  hero.addEventListener('touchstart', e => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; on = true; }, { passive: true });
  hero.addEventListener('touchend', e => {
    if (!on) return; on = false; const t = e.changedTouches[0]; const dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) go(current + (dx < 0 ? 1 : -1));
  }, { passive: true });
}

/* ---------- pointer ---------- */
addEventListener('pointermove', e => {
  if (!stage || e.pointerType === 'touch') return;
  stage.setPointer((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1, true);
}, { passive: true });
document.addEventListener('pointerleave', () => stage?.setPointer(0, 0, false));

/* ---------- notes ---------- */
function buildNotes() {
  const tabs = $('.notes .tabs'), panels = $('.notes .tabpanels');
  FRAGRANCES.forEach((f, i) => {
    const t = document.createElement('button');
    t.type = 'button'; t.setAttribute('role', 'tab'); t.id = `nt-${f.id}`; t.setAttribute('aria-controls', `np-${f.id}`);
    t.setAttribute('aria-selected', String(i === 0)); t.tabIndex = i === 0 ? 0 : -1; t.textContent = f.name;
    t.addEventListener('click', () => go(i));
    tabs.append(t);
    const p = document.createElement('div');
    p.className = 'tabpanel'; p.id = `np-${f.id}`; p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', t.id); p.hidden = i !== 0;
    const tier = (cls, title, when, list) => `<li class="tier ${cls}"><h3>${title}</h3><p class="when">${when}</p><p class="tier-notes">${list.join(', ')}</p></li>`;
    p.innerHTML = `<ol class="pyramid">${tier('t-top', 'Top notes', 'The first fifteen minutes', f.notes.top)}${tier('t-heart', 'Heart', 'From the first hour', f.notes.heart)}${tier('t-base', 'Base', 'Late into the night', f.notes.base)}</ol>
      <dl class="wear">
        <div><dt>Lasts</dt><dd><span class="meter" style="--v:${f.wear.longevity / 12}"><i></i></span><span>about ${f.wear.longevity} hours</span></dd></div>
        <div><dt>Projection</dt><dd><span class="meter" style="--v:${f.wear.sillage / 5}"><i></i></span><span>${['', 'very close', 'close', 'moderate', 'strong', 'room-filling'][f.wear.sillage]}</span></dd></div>
        <div><dt>Best for</dt><dd><span>${f.wear.season}</span></dd></div>
      </dl>
      <a class="btn btn-line" href="scent.html?id=${f.id}">${f.name}: sizes and full notes</a>`;
    panels.append(p);
  });
  tabs.addEventListener('keydown', e => {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    let n = current + (e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0);
    if (e.key === 'Home') n = 0; if (e.key === 'End') n = FRAGRANCES.length - 1;
    go(n); $$('.notes [role="tab"]')[(n + 4) % 4].focus();
  });
}
function syncNotes(i) {
  $$('.notes [role="tab"]').forEach((t, n) => { t.setAttribute('aria-selected', String(n === i)); t.tabIndex = n === i ? 0 : -1; });
  $$('.notes .tabpanel').forEach((p, n) => { p.hidden = n !== i; });
}

/* ---------- quiz ---------- */
let qStep = 0;
function buildQuiz() {
  const steps = $('.q-steps');
  QUIZ.forEach((q, qi) => {
    const fs = document.createElement('fieldset'); fs.className = 'q-step'; fs.hidden = qi !== 0; fs.dataset.q = qi;
    const lg = document.createElement('legend'); lg.className = 'q-title'; lg.textContent = q.q; fs.append(lg);
    const grid = document.createElement('div'); grid.className = 'q-opts';
    q.a.forEach((a, ai) => {
      const l = document.createElement('label'); l.className = 'q-opt';
      l.innerHTML = `<input type="radio" name="q${qi}" value="${ai}" required><span></span>`;
      l.querySelector('span').textContent = a.t;
      grid.append(l);
    });
    fs.append(grid); steps.append(fs);
  });
  const form = $('.quiz-form');
  form.addEventListener('change', e => {
    if (e.target.type !== 'radio') return;
    $('.quiz-form .form-status').textContent = '';
    if (qStep < QUIZ.length - 1 && !reduced) setTimeout(() => showStep(qStep + 1), 320);
  });
  $('[data-q-next]').addEventListener('click', () => {
    if (!form.querySelector(`input[name="q${qStep}"]:checked`)) { $('.quiz-form .form-status').textContent = 'Choose one answer to continue.'; return; }
    showStep(qStep + 1);
  });
  $('[data-q-back]').addEventListener('click', () => showStep(qStep - 1));
  form.addEventListener('submit', e => {
    e.preventDefault();
    const miss = QUIZ.findIndex((_, qi) => !form.querySelector(`input[name="q${qi}"]:checked`));
    if (miss > -1) { showStep(miss); $('.quiz-form .form-status').textContent = `Answer question ${miss + 1} to see your scent.`; return; }
    const score = Object.fromEntries(FRAGRANCES.map(f => [f.id, 0]));
    const picks = QUIZ.map((q, qi) => q.a[+form.querySelector(`input[name="q${qi}"]:checked`).value]);
    picks.forEach(a => Object.entries(a.w).forEach(([k, v]) => { score[k] += v; }));
    const best = FRAGRANCES.reduce((b, f) => (score[f.id] > score[b.id] ? f : b), FRAGRANCES[0]);
    const idx = FRAGRANCES.indexOf(best);
    const res = $('.quiz-result');
    res.querySelector('.qr-bn').textContent = best.bn;
    res.querySelector('.qr-title').textContent = `Your scent is ${best.name}`;
    res.querySelector('.qr-why').textContent = `${best.line}. You picked ${picks[1].t.toLowerCase()}, ${picks[2].t.toLowerCase()} and ${picks[3].t.toLowerCase()}: ${best.name} has ${best.notes.heart[0]} at its heart and lasts about ${best.wear.longevity} hours.`;
    res.querySelector('[data-qr-link]').href = `scent.html?id=${best.id}`;
    res.querySelector('[data-qr-link]').textContent = `Read the ${best.name} notes`;
    res.querySelector('[data-qr-add]').textContent = `Add ${best.name} 50 ml, ${fmt(best.sizes[1].price)}`;
    res.querySelector('[data-qr-add]').onclick = null;
    res.dataset.id = best.id;
    form.hidden = true; res.hidden = false; res.focus();
    go(idx);
  });
  $('[data-qr-add]').addEventListener('click', () => addToBag($('.quiz-result').dataset.id, 50));
  $('[data-qr-again]').addEventListener('click', () => { form.reset(); form.hidden = false; $('.quiz-result').hidden = true; showStep(0); form.querySelector('input').focus(); });
  showStep(0);
}
function showStep(n) {
  qStep = Math.max(0, Math.min(QUIZ.length - 1, n));
  $$('.q-steps .q-step').forEach((fs, i) => { fs.hidden = i !== qStep; });
  $('.q-num').textContent = qStep + 1;
  $('.q-bar i').style.transform = `scaleX(${(qStep + 1) / QUIZ.length})`;
  $('[data-q-back]').disabled = qStep === 0;
  $('[data-q-next]').hidden = qStep === QUIZ.length - 1;
  $('[data-q-submit]').hidden = qStep !== QUIZ.length - 1;
}

/* ---------- reviews ---------- */
function buildReviews() {
  const filter = $('.rev-filter'), list = $('.rev-list');
  const opts = [['all', 'All'], ...FRAGRANCES.map(f => [f.id, f.name]), ['discovery', 'Discovery set']];
  const draw = id => {
    list.innerHTML = '';
    REVIEWS.filter(r => id === 'all' || r.id === id).forEach(r => {
      const li = document.createElement('li'); li.className = 'rev';
      const f = byId(r.id);
      li.style.setProperty('--sw', f ? f.accent : '#e6c27a');
      li.innerHTML = `<p class="stars" role="img" aria-label="${r.stars} out of 5 stars">${'★'.repeat(r.stars)}<span aria-hidden="true">${'★'.repeat(5 - r.stars)}</span></p><blockquote><p></p></blockquote><p class="who"><b></b> <span></span></p>`;
      li.querySelector('blockquote p').textContent = r.text;
      li.querySelector('.who b').textContent = r.name;
      li.querySelector('.who span').textContent = `${r.city}, wears ${f ? f.name : 'the discovery set'}`;
      list.append(li);
    });
  };
  opts.forEach(([id, label], n) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = label; b.setAttribute('aria-pressed', String(n === 0));
    b.addEventListener('click', () => { $$('.chip', filter).forEach(c => c.setAttribute('aria-pressed', String(c === b))); draw(id); });
    filter.append(b);
  });
  draw('all');
}

/* ---------- FAQ ---------- */
function buildFaq() {
  const box = $('.faq-list');
  FAQ.forEach(({ q, a }) => {
    const d = document.createElement('details');
    d.innerHTML = '<summary><span></span><i aria-hidden="true"></i></summary><p></p>';
    d.querySelector('summary span').textContent = q; d.querySelector('p').textContent = a;
    box.append(d);
  });
}

/* ---------- gift tool ---------- */
function initGift() {
  const form = $('.gift-form'); const card = $('.gift-card');
  const sync = () => {
    const to = form.to.value.trim(), from = form.from.value.trim(), msg = form.msg.value.trim();
    $('[data-gc="to"]').textContent = to || 'someone dear';
    $('[data-gc="from"]').textContent = from || 'me';
    $('[data-gc="msg"]').textContent = msg || 'A little rose from Dhaka, for the days you miss home.';
    const id = form.for.value; const f = byId(id);
    $('[data-gc="gift"]').textContent = f ? f.name : 'Discovery set';
    $('[data-gc="bn"]').textContent = f ? f.bn : '';
    card.style.setProperty('--card', f ? f.field : '#3a2a1c'); card.style.setProperty('--card-deep', f ? f.outer : '#1a120b');
    card.dataset.ink = form.ink.value;
    $('#g-msg-count').textContent = `${form.msg.value.length} of 160 characters`;
  };
  form.addEventListener('input', sync); form.addEventListener('change', sync);
  form.addEventListener('submit', e => {
    e.preventDefault();
    const st = form.querySelector('.form-status');
    if (!validate(form)) { st.textContent = 'Please check the highlighted fields.'; return; }
    setGift({ to: form.to.value.trim(), from: form.from.value.trim(), msg: form.msg.value.trim(), for: form.for.value, ink: form.ink.value });
    st.textContent = `Gift card for ${form.to.value.trim()} added. It ships with your order, written by hand.`;
    toast('Gift card added to your bag.', true);
  });
  sync();
}

/* ---------- simple forms ---------- */
function initContact() {
  const form = $('.contact-form');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const st = form.querySelector('.form-status');
    if (!validate(form)) { st.textContent = 'Please check the highlighted fields.'; return; }
    st.textContent = `Thank you, ${form.name.value.trim().split(/\s+/)[0]}. This is a demo, so nothing was sent, but a real reply would reach ${form.email.value.trim()} within a day.`;
    form.reset();
  });
}
function initNewsletter() {
  const form = $('.news');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const st = form.querySelector('.form-status');
    if (!validate(form)) { st.textContent = ''; return; }
    st.textContent = 'You are on the list. Demo only: nothing was sent.'; form.reset();
  });
}

/* ---------- scroll director ---------- */
const chapters = ['#top', '#house', '#notes', '#quiz'].map(s => $(s));
let anchors = [0, 1, 2, 3];
function measure() {
  const vh = innerHeight;
  anchors = chapters.map((el, i) => (i === 0 ? 0 : el.offsetTop + Math.max(0, (el.offsetHeight - vh) / 2)));
}
function scrollValue() {
  const y = scrollY;
  if (y <= anchors[0]) return 0;
  for (let i = 0; i < anchors.length - 1; i++) {
    if (y <= anchors[i + 1]) return i + (y - anchors[i]) / Math.max(1, anchors[i + 1] - anchors[i]);
  }
  return anchors.length - 1;
}
const counted = new WeakSet();
function countUp(el) {
  if (counted.has(el)) return; counted.add(el);
  const to = parseFloat(el.dataset.count); const dec = +(el.dataset.dec || 0);
  const show = v => { el.textContent = dec ? v.toFixed(dec) : Math.round(v).toLocaleString('en-US'); };
  if (reduced) return show(to);
  const t0 = performance.now(); const dur = 1400;
  const tick = now => { const k = Math.min(1, (now - t0) / dur); show(to * (1 - Math.pow(1 - k, 4))); if (k < 1) requestAnimationFrame(tick); };
  show(0); requestAnimationFrame(tick);
}
function startDirector() {
  measure();
  addEventListener('resize', measure);
  new ResizeObserver(measure).observe(document.body);
  const onScroll = () => {
    const s = scrollValue();
    stage?.setScroll(s);
    root.style.setProperty('--hero-out', Math.min(1, s * 1.6).toFixed(3));
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  // chapter reveals: line-by-line titles and counters fire when a chapter is reached
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    e.target.querySelectorAll('[data-count]').forEach(countUp);
  }), { threshold: 0, rootMargin: '-35% 0px -35% 0px' });
  $$('.chapter, .after > section, .reviews').forEach(el => io.observe(el));
  // pause the stage when the solid sections cover it
  const io2 = new IntersectionObserver(es => es.forEach(e => stage?.setVisible(e.isIntersecting)));
  io2.observe($('.chapters'));
}

/* ---------- reel mode ---------- */
const wait = ms => new Promise(r => setTimeout(r, ms));
function scrollToY(y, dur) {
  return new Promise(res => {
    const y0 = scrollY, t0 = performance.now();
    const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const step = now => { const k = Math.min(1, (now - t0) / dur); scrollTo({ top: y0 + (y - y0) * ease(k), behavior: 'instant' }); if (k < 1) requestAnimationFrame(step); else res(); };
    requestAnimationFrame(step);
  });
}
async function runReel() {
  await wait(3000);
  for (let k = 0; k < FRAGRANCES.length; k++) { go(current + 1, { force: true }); await wait(2400); }
  measure();
  const stops = [anchors[1], anchors[2], anchors[3], $('#discovery').offsetTop + $('.after').offsetTop - 0, $('#reviews').offsetTop + $('.after').offsetTop - 40];
  for (const y of stops) { await scrollToY(y, 1700); await wait(900); }
}

/* ---------- boot ---------- */
initChrome();
buildNotes(); buildQuiz(); buildReviews(); buildFaq(); initGift(); initContact(); initNewsletter();
applyTheme(0); fillSlide(0);
magnetic();
const cur = curtain();
let lifted = false;
const lift = () => { if (lifted) return; lifted = true; cur.lift(); stage?.start(); startDirector(); if (REEL) runReel(); };
setTimeout(lift, 14000); // never keep the curtain down for long
(async () => {
  cur.progress(0.06);
  await fontsReady(); cur.progress(0.2);
  try {
    const { createStage } = await import('./js/stage.js');
    stage = await createStage({ canvas: $('#stage-canvas'), mode: 'home', index: current, reduced, lite, onProgress: p => cur.progress(0.2 + p * 0.78) });
    if (current !== 0) stage.setFragrance(current);
    if (lifted) { stage.start(); stage.setScroll(scrollValue()); }
  } catch (err) {
    root.classList.add('no-webgl');
  }
  lift();
})();
