// Shared interface pieces: mobile nav, heading reveals, magnetic buttons, counters, demo forms.
import { showErrors } from './cart.js';

export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const isReel = new URLSearchParams(location.search).has('reel');

export function initNav() {
  const btn = document.getElementById('menu-btn'), links = document.getElementById('nav-links');
  if (!btn || !links) return;
  const set = open => {
    btn.setAttribute('aria-expanded', String(open));
    btn.querySelector('.sr-only').textContent = open ? 'Close menu' : 'Open menu';
    document.documentElement.classList.toggle('nav-open', open);
  };
  btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
  links.querySelectorAll('a').forEach(a => a.addEventListener('click', () => set(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { set(false); btn.focus(); } });
}

// Headings rise in word by word, once, when they enter.
export function initReveals() {
  const els = document.querySelectorAll('.reveal');
  if (reducedMotion) return;
  els.forEach(h => {
    const words = h.textContent.trim().split(/\s+/);
    h.setAttribute('aria-label', h.textContent.trim());
    h.textContent = '';
    words.forEach((w, i) => {
      const o = document.createElement('span'), s = document.createElement('span');
      o.className = 'rw'; o.setAttribute('aria-hidden', 'true');
      s.style.transitionDelay = `${i * 55}ms`; s.textContent = w;
      o.appendChild(s); h.appendChild(o); if (i < words.length - 1) h.appendChild(document.createTextNode(' '));
    });
    h.classList.add('pre');
  });
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
  els.forEach(h => io.observe(h));
}

export function initMagnets(root = document) {
  if (reducedMotion || matchMedia('(hover: none)').matches) return;
  root.querySelectorAll('.mag:not([data-mag])').forEach(b => {
    b.dataset.mag = '1';
    b.addEventListener('pointermove', e => {
      const r = b.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width / 2) / r.width, y = (e.clientY - r.top - r.height / 2) / r.height;
      b.style.transform = `translate(${x * 10}px, ${y * 8}px)`;
    });
    b.addEventListener('pointerleave', () => { b.style.transform = ''; });
  });
}

export function countUp(el) {
  const to = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0), suf = el.dataset.suffix || '', sep = el.dataset.sep;
  const fmt = v => (sep ? Math.round(v).toLocaleString('en-IN') : v.toFixed(dec)) + suf;
  if (reducedMotion) { el.textContent = fmt(to); return; }
  const t0 = performance.now(), dur = 1100;
  const step = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(to * e); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

export function initCounters(root = document) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { countUp(e.target); io.unobserve(e.target); } }), { threshold: 0.6 });
  root.querySelectorAll('[data-count]:not(.chap-stat b)').forEach(el => io.observe(el));
}

// Simple demo form: validates required fields and email, shows an inline thank-you, sends nothing.
export function demoForm(form, msg) {
  if (!form) return;
  form.addEventListener('submit', e => {
    e.preventDefault();
    const errs = {};
    form.querySelectorAll('[required]').forEach(el => {
      const v = el.value.trim();
      if (!v) errs[el.name] = 'This one is needed.';
      else if (el.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) errs[el.name] = 'That email does not look right.';
      else if (el.tagName === 'TEXTAREA' && v.length < 10) errs[el.name] = 'A few more words, please.';
    });
    showErrors(form, errs);
    const ok = form.querySelector('.form-ok');
    if (Object.keys(errs).length) { if (ok) ok.textContent = ''; return; }
    if (ok) ok.textContent = msg;
    form.reset();
  });
}
