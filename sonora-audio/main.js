// Home page: the scroll film (curtain, chapters, counters, finish picker), the lineup's
// view transitions into the product pages, and the reservation form.
import { getProduct, getColour, money } from './data/products.js';
import { createMaterials, setColourTargets } from './js/models.js';
import { announce } from './js/site.js';

const root = document.documentElement;
const one = getProduct('one');
let colour = getColour(one, one.defaultColour);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
const reduce = reduceMQ.matches;
const small = window.matchMedia('(max-width: 760px)').matches;
if (reduce) root.classList.add('reduce');

// ---------------------------------------------------------------------------
// Curtain: real progress through loading, building, compiling and the first frame
// ---------------------------------------------------------------------------
const curtain = document.getElementById('curtain');
const loadNum = curtain?.querySelector('[data-load]');
let shown = 0, target = 0.3;
function tickCurtain() {
  if (!curtain || curtain.classList.contains('lift')) return;
  shown += (target - shown) * 0.18;
  if (target - shown < 0.004) shown = target;
  curtain.style.setProperty('--p', shown.toFixed(3));
  if (loadNum) loadNum.textContent = Math.round(shown * 100);
  requestAnimationFrame(tickCurtain);
}
requestAnimationFrame(tickCurtain);
const progress = (p) => { target = Math.max(target, p); };
function liftCurtain(onLift) {
  const go = () => {
    if (!curtain) { onLift?.(); return; }
    curtain.style.setProperty('--p', '1');
    if (loadNum) loadNum.textContent = '100';
    curtain.classList.add('lift');
    onLift?.();
    setTimeout(() => curtain.remove(), reduce ? 400 : 1400);
  };
  // let the counter reach 100 before the lift
  const wait = () => { if (shown >= 0.995 || reduce) go(); else requestAnimationFrame(wait); };
  target = 1; wait();
}

// ---------------------------------------------------------------------------
// The film (WebGL), with a designed fallback when it is not available
// ---------------------------------------------------------------------------
const mats = createMaterials(colour);
let film = null;
function webglAvailable() {
  try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch { return false; }
}

async function startFilm() {
  if (!webglAvailable()) throw new Error('no webgl');
  const { Film } = await import('./js/film.js');
  progress(0.38);
  if (document.fonts) await Promise.race([document.fonts.load('800 100px "Bricolage Grotesque"'), new Promise((r) => setTimeout(r, 1500))]).catch(() => {});
  progress(0.42);
  const f = new Film(document.querySelector('.world-canvas'), {
    mats, colour, finishes: one.colours, small, reduce, onPick: (id) => setColour(id),
  });
  f.attach({
    chapters: [...document.querySelectorAll('[data-chapter]')],
    tags: [...document.querySelectorAll('.film-tags [data-tag]')],
    slots: Object.fromEntries([...document.querySelectorAll('[data-slot]')].map((el) => [el.dataset.slot, el])),
  });
  await f.init(progress);
  return f;
}

// ---------------------------------------------------------------------------
// Finish: hero swatches, the colourway buttons, the carousel and the form stay in sync
// ---------------------------------------------------------------------------
const themeMeta = document.querySelector('meta[name="theme-color"]');
function setColour(id, { instant = false } = {}) {
  const c = getColour(one, id);
  const changed = c !== colour;
  colour = c;
  const now = instant || reduce;
  setColourTargets(mats, c, now);
  if (film) film.setFinish(c, now);
  root.style.setProperty('--tint', c.tint);
  root.style.setProperty('--finish', c.shell);
  root.style.setProperty('--finish-metal', c.metal);
  root.style.setProperty('--finish-soft', c.soft);
  for (const k of ['glow', 'mid', 'deep', 'accent']) root.style.setProperty(`--w-${k}`, c.world[k]);
  themeMeta?.setAttribute('content', c.world.mid);
  const price = one.base + c.delta;
  document.querySelectorAll('input[data-finish-input]').forEach((i) => { i.checked = i.value === id; });
  document.querySelectorAll('[data-finish-pick]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.finishPick === id)));
  const text = { name: c.name, edition: c.edition, price: money(price), monthly: money(price / 4) };
  document.querySelectorAll('[data-finish-text]').forEach((el) => {
    const val = text[el.dataset.finishText];
    if (el.textContent === val) return;
    el.textContent = val;
    if (changed && !reduce) { el.classList.remove('swap'); void el.offsetWidth; el.classList.add('swap'); }
  });
  document.querySelectorAll('[data-configure-link]').forEach((a) => { a.href = `product.html?id=one&colour=${c.id}`; });
  if (changed) announce(`${c.name} selected, ${money(price)}`);
}
document.addEventListener('change', (e) => { if (e.target.matches('input[data-finish-input]')) setColour(e.target.value); });
document.querySelectorAll('[data-finish-pick]').forEach((b) => b.addEventListener('click', () => setColour(b.dataset.finishPick)));
setColour(colour.id, { instant: true });

// "Take it apart" in the hero
const apartBtn = document.getElementById('apart');
apartBtn?.addEventListener('click', () => {
  const on = apartBtn.getAttribute('aria-pressed') !== 'true';
  apartBtn.setAttribute('aria-pressed', String(on));
  apartBtn.querySelector('span').textContent = on ? 'Put it back together' : 'Take it apart';
  film?.setManualExplode(on);
  announce(on ? 'Taken apart: frame, driver, cushion and battery. The same parts are described in the Inside chapter.' : 'Put back together');
});

// ---------------------------------------------------------------------------
// Chapters: line reveals, cues inside a chapter, counters, nav state
// ---------------------------------------------------------------------------
const chapters = [...document.querySelectorAll('[data-chapter]')].map((el) => ({
  el, cues: [...el.querySelectorAll('[data-from]')].map((c) => ({ el: c, from: +c.dataset.from, to: +c.dataset.to, on: null })),
  counters: [...el.querySelectorAll('[data-count-to]')], in: null,
}));
const heroCh = chapters[0];
const filmEl = document.getElementById('film');
const dbEl = document.querySelector('[data-db]');
const hoursEl = document.querySelector('[data-hours]');
let ready = false, lastFocus = null;

function countUp(el) {
  const to = +el.dataset.countTo, unit = el.querySelector('small');
  const set = (v) => { el.firstChild.nodeValue = String(v); };
  if (el.firstChild.nodeType !== 3) el.insertBefore(document.createTextNode(''), unit);
  if (reduce) { set(to); return; }
  const t0 = performance.now(), dur = 1300;
  const step = (now) => { const k = clamp((now - t0) / dur, 0, 1); set(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

function domTick(info) {
  const vh = window.innerHeight;
  for (const ch of chapters) {
    const r = ch.el.getBoundingClientRect();
    const inView = (reduce || r.top < vh * 0.62) && r.bottom > vh * 0.3 && (ch !== heroCh || ready);
    if (inView !== ch.in) {
      ch.in = inView;
      ch.el.classList.toggle('in', inView);
      if (inView) ch.counters.forEach(countUp);
    }
    if (!ch.cues.length || (r.bottom < -vh || r.top > vh * 2)) continue;
    const q = clamp(-r.top / Math.max(1, r.height - vh), 0, 1);
    for (const c of ch.cues) {
      const on = reduce || (q >= c.from && q < c.to);
      if (on !== c.on) { c.on = on; c.el.classList.toggle('on', on); }
    }
  }
  const step = document.querySelector('.step.on');
  const focus = step && !reduce ? step.dataset.part : null;
  if (focus !== lastFocus) { lastFocus = focus; if (film) { film.focus = focus; film.dirty = true; } }
  if (info) {
    if (dbEl) dbEl.textContent = String(reduce ? 38 : info.db);
    if (hoursEl) hoursEl.textContent = String(reduce ? 60 : info.hours);
  }
  const fr = filmEl.getBoundingClientRect();
  root.classList.toggle('past-film', fr.bottom < 72);
  root.classList.toggle('scrolled', window.scrollY > 40);
}

// When the film is off-screen the world stops drawing.
new IntersectionObserver(([e]) => {
  root.classList.toggle('film-off', !e.isIntersecting);
  film?.setVisible(e.isIntersecting);
}, { rootMargin: '0px 0px 0px 0px' }).observe(filmEl);

function begin() {
  ready = true;
  root.classList.add('film-ready');
  domTick(film?.info);
}

startFilm().then((f) => {
  film = f;
  root.classList.add('has-webgl');
  film.setFinish(colour, true);
  film.onFrame(domTick);
  film.kick();
  liftCurtain(() => { film.playIntro(); setTimeout(begin, reduce ? 0 : 450); });
}).catch(() => {
  root.classList.add('no-webgl');
  liftCurtain(begin);
  window.addEventListener('scroll', () => domTick(null), { passive: true });
  window.addEventListener('resize', () => domTick(null));
});

// ---------------------------------------------------------------------------
// Micro-craft: springy magnetic buttons on precise pointers
// ---------------------------------------------------------------------------
if (!reduce && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
  document.querySelectorAll('[data-magnet]').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${((e.clientX - (r.left + r.width / 2)) * 0.2).toFixed(1)}px`);
      el.style.setProperty('--my', `${((e.clientY - (r.top + r.height / 2)) * 0.3).toFixed(1)}px`);
    });
    el.addEventListener('pointerleave', () => { el.style.setProperty('--mx', '0px'); el.style.setProperty('--my', '0px'); });
  });
}

// ---------------------------------------------------------------------------
// Lineup -> product page: hand the frame over so the view transition morphs the model
// ---------------------------------------------------------------------------
document.querySelectorAll('[data-vt]').forEach((a) => a.addEventListener('click', (e) => {
  if (!film || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const slot = a.querySelector('.slot');
  const shot = film.snapshot(slot.getBoundingClientRect());
  if (!shot) return;
  shot.className = 'slot-shot';
  slot.querySelector('.slot-shot')?.remove();
  slot.appendChild(shot);
  try { sessionStorage.setItem('sonora-vt', JSON.stringify({ id: a.dataset.vt, src: shot.toDataURL('image/jpeg', 0.86), at: Date.now() })); } catch { /* storage full or blocked */ }
}));
window.addEventListener('pageshow', () => document.querySelectorAll('.slot-shot').forEach((c) => c.remove()));

// ---------------------------------------------------------------------------
// Reservation form: validates, then confirms inline. Nothing is sent anywhere.
// ---------------------------------------------------------------------------
const form = document.querySelector('form[data-form="preorder"]');
const done = document.getElementById('preorder-done');
form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!form.checkValidity()) { form.reportValidity(); return; }
  const data = new FormData(form);
  const name = String(data.get('name') || '').trim().split(/\s+/)[0] || 'there';
  const email = String(data.get('email') || '').trim();
  const qty = Number(data.get('qty') || 1);
  const price = one.base + colour.delta;
  const ref = 'SO-' + String(Math.floor(10000 + Math.random() * 89999));
  done.querySelector('[data-done="title"]').textContent = `You're on the list, ${name}.`;
  done.querySelector('[data-done="body"]').textContent =
    `${qty > 1 ? qty + ' pairs of ' : ''}Sonora One in ${colour.name} (${colour.edition.toLowerCase()}, ${money(price * qty)}) ${qty > 1 ? 'are' : 'is'} reserved. Nothing has been charged. We'll write to ${email} two weeks before your order ships in March 2027.`;
  done.querySelector('[data-done="ref"]').textContent = ref;
  form.hidden = true;
  done.hidden = false;
  done.focus();
});
document.getElementById('preorder-again')?.addEventListener('click', () => {
  form.reset();
  setColour(colour.id, { instant: true });
  done.hidden = true;
  form.hidden = false;
  form.querySelector('input[name="name"]').focus();
});
