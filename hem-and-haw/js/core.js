// Shared behaviour for every page: helpers, menu, page changes, frame loop, reveals, forms and toasts.
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const easeOut = t => 1 - Math.pow(1 - t, 3);
export const easeIO = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
export const params = new URLSearchParams(location.search);
export const REEL = params.has('reel');
export const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
const root = document.documentElement;
if (REDUCE) root.classList.add('reduce');
if (REEL) root.classList.add('reel');

const KEY = 'hh-';
export const store = {
  get(k, d) { try { const v = localStorage.getItem(KEY + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch { /* private mode */ } },
};

// True the first time in a visit, then never again
export const once = k => { try { if (sessionStorage.getItem(KEY + k)) return false; sessionStorage.setItem(KEY + k, 1); return true; } catch { return false; } };

// One frame loop for the whole page. A task returns true to ask for another frame.
const tasks = new Set();
let running = false;
function loop(now) {
  let busy = false;
  for (const t of tasks) if (t(now) === true) busy = true;
  if (busy && !document.hidden) requestAnimationFrame(loop); else running = false;
}
export const kick = () => { if (!running) { running = true; requestAnimationFrame(loop); } };
export const onFrame = fn => { tasks.add(fn); kick(); return () => tasks.delete(fn); };
addEventListener('scroll', kick, { passive: true });
addEventListener('resize', kick);
document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });

// Calls cb when an element enters or leaves the screen.
export function onScreen(el, cb, rootMargin = '10% 0px') {
  new IntersectionObserver(es => { cb(es[es.length - 1].isIntersecting); }, { rootMargin }).observe(el);
}

// Menu
const burger = $('.burger'), menu = $('#menu');
if (burger && menu) {
  const set = (open, back = true) => {
    root.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.inert = !open;
    if (open) setTimeout(() => $('a', menu).focus(), 60); else if (back) burger.focus();
  };
  menu.inert = true;
  burger.addEventListener('click', () => set(!root.classList.contains('menu-open')));
  $$('a', menu).forEach(a => a.addEventListener('click', () => set(false, false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('menu-open')) set(false); });
}

// Page changes start where you clicked: the next page reads this point before its first frame
addEventListener('click', e => {
  const a = e.target.closest?.('a[href]'); if (!a || a.origin !== location.origin || a.target || e.defaultPrevented || e.metaKey || e.ctrlKey) return; const r = a.getBoundingClientRect();
  try { sessionStorage.setItem('from', [e.clientX || r.left + r.width / 2, e.clientY || r.top + r.height / 2].map(Math.round).join(' ')); } catch { /* private mode */ }
});

// Header: hides on the way down, returns on the way up.
const hdr = $('.hdr');
if (hdr) {
  let last = scrollY;
  onFrame(() => {
    const y = scrollY, d = y - last;
    hdr.classList.toggle('stuck', y > 40);
    if (Math.abs(d) > 6) { hdr.classList.toggle('away', d > 0 && y > innerHeight * .6 && !root.classList.contains('menu-open')); last = y; }
    return false;
  });
  hdr.addEventListener('focusin', () => hdr.classList.remove('away'));
}

// Reveals: [data-in] gets .in once. Numbers with data-count run up to their value.
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  io.unobserve(e.target); e.target.classList.add('in');
  if (e.target.dataset.count) count(e.target);
}), { rootMargin: '0px 0px -12% 0px' });
function count(el) {
  const to = +el.dataset.count, f = v => Math.round(v).toLocaleString('en');
  if (REDUCE) { el.textContent = f(to); return; }
  const t0 = performance.now();
  const step = now => { const k = clamp((now - t0) / 1100); el.textContent = f(to * easeOut(k)); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
export const reveal = (r = document) => $$('[data-in],[data-count]', r).forEach(el => io.observe(el));

// Toasts
let box;
export function toast(msg) {
  if (!box) { box = document.createElement('div'); box.className = 'toasts'; box.setAttribute('role', 'status'); document.body.append(box); }
  const t = document.createElement('p'); t.className = 'toast'; t.textContent = msg; box.append(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, 3200);
}

// Forms: data-rules="required email date min10" on inputs inside .field
const RULES = {
  required: v => v.trim() ? '' : 'Fill this in so we can reply properly.',
  name: v => v.trim().length > 1 ? '' : 'Enter your name.',
  email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Enter an email like name@example.com.',
  date: v => !v ? 'Choose a date.' : new Date(v + 'T23:59') > new Date() ? '' : 'Choose a date in the future.',
  min10: v => v.trim().length >= 10 ? '' : 'Write at least one sentence.',
};
const check = input => {
  const field = input.closest('.field');
  const msg = input.dataset.rules.split(' ').map(r => RULES[r](input.value)).find(Boolean) || '';
  let err = $('.err', field);
  if (!err) { err = document.createElement('p'); err.className = 'err'; err.id = (input.id || input.name) + '-err'; field.append(err); input.setAttribute('aria-describedby', err.id); }
  err.textContent = msg; field.classList.toggle('bad', !!msg); input.setAttribute('aria-invalid', !!msg);
  return !msg;
};
export const validate = scope => {
  const bad = $$('[data-rules]', scope).filter(i => !check(i));
  if (bad[0]) bad[0].focus();
  return !bad.length;
};
export function wireForm(form, onOk) {
  if (!form) return;
  form.noValidate = true;
  $$('[data-rules]', form).forEach(i => {
    i.addEventListener('blur', () => { if (i.value) check(i); });
    i.addEventListener('input', () => { if (i.closest('.field').classList.contains('bad')) check(i); });
  });
  form.addEventListener('submit', e => { e.preventDefault(); if (validate(form)) onOk(new FormData(form), form); });
}
export function done(form, title, text) {
  form.innerHTML = `<div class="sent" tabindex="-1" role="status"><svg viewBox="0 0 48 48" aria-hidden="true"><path pathLength="1" d="M8 25l11 11 21-24"/></svg><h2>${esc(title)}</h2><p>${esc(text)}</p></div>`;
  form.firstChild.focus({ preventScroll: true });
}

// Reel mode: scroll the page along a list of [y, seconds, hold] stops.
export async function reelScroll(stops) {
  const wait = s => new Promise(r => setTimeout(r, s * 1000));
  root.style.scrollBehavior = 'auto';
  for (const [to, dur, hold = 0] of stops) {
    const a = scrollY, b = typeof to === 'function' ? to() : to;
    await new Promise(res => {
      const t0 = performance.now();
      const step = now => { const k = clamp((now - t0) / (dur * 1000)); scrollTo(0, a + (b - a) * easeIO(k)); k < 1 ? requestAnimationFrame(step) : res(); };
      requestAnimationFrame(step);
    });
    await wait(hold);
  }
}
reveal();
