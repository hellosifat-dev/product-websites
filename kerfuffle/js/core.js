// Shared by every page: the froth between pages, the ring-pull menu, forms, sounds and small helpers.
import { FLAVOURS } from './data.js';
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const phone = () => innerWidth < 760;
export const REEL = new URLSearchParams(location.search).has('reel');
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const wait = ms => new Promise(r => setTimeout(r, ms));
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('kerfuffle-' + k)) ?? d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('kerfuffle-' + k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
};
export const root = document.documentElement;

/* the page wears the flavour that is open */
export function wear(i) { const f = FLAVOURS[i]; for (const k of ['g', 's', 'd', 'f']) root.style.setProperty('--' + k, f[k]); const m = $('meta[name=theme-color]'); if (m) m.content = f.g; store.set('flavour', i); }
export const worn = () => clamp(store.get('flavour', 0) | 0, 0, 3);

/* froth rises when you leave; the next page drains by itself (that half is plain CSS) */
export function leave(url) {
  if (reduced) { location.href = url; return; }
  root.classList.add('frothing'); try { sessionStorage.setItem('kerfuffle-froth', '1'); } catch (e) { /* fine */ }
  setTimeout(() => { location.href = url; }, 430);
}
addEventListener('pageshow', e => { if (e.persisted) root.classList.remove('frothing', 'frothed', 'first'); });
document.addEventListener('click', e => {
  const a = e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button || a.target || a.hasAttribute('download')) return;
  const u = new URL(a.href, location.href); if (u.origin !== location.origin || u.pathname === location.pathname && u.search === location.search) return;
  e.preventDefault(); leave(a.href);
});

/* menu: pull the ring and the lid opens */
function initChrome() {
  const btn = $('#menu-btn'), word = $('span', btn), menu = $('#menu'), rest = [$('#main'), $('footer')];
  const set = on => {
    root.classList.toggle('menu-on', on); btn.setAttribute('aria-expanded', on); word.textContent = on ? 'Close' : 'Menu'; menu.inert = !on; for (const n of rest) if (n) n.inert = on;
    if (on) { psst(0.5); setTimeout(() => $('a', menu).focus({ preventScroll: true }), 420); } else btn.focus({ preventScroll: true });
  };
  menu.inert = true; btn.addEventListener('click', () => set(!root.classList.contains('menu-on')));
  addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('menu-on')) set(false); }); menu.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
  const here = location.pathname.split('/').pop() || 'index.html'; $$('#menu a, .nav a').forEach(a => { const h = a.getAttribute('href'); if (h === here || h === './' && here === 'index.html') a.setAttribute('aria-current', 'page'); });
  const toned = $$('[data-tone]'); let tone = '', last = 0;
  const look = () => { let t = 'light'; for (const s of toned) { const r = s.getBoundingClientRect(); if (r.top <= 40 && r.bottom > 40) t = s.dataset.tone; } if (t !== tone) { tone = t; root.dataset.head = t; } };
  addEventListener('scroll', () => { look(); const y = scrollY; root.classList.toggle('bar-away', y > last && y > innerHeight * 0.06); last = y; }, { passive: true }); look();
}

const RULES = {
  name: v => v.trim().length > 1 || 'Enter your name', email: v => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v.trim()) || 'Enter an email address like name@example.com',
  street: v => v.trim().length > 4 || 'Enter a street and house number', post: v => /^[a-z]{1,2}\d[a-z\d]?\s*\d[a-z]{2}$/i.test(v.trim()) || 'Enter a UK postcode like CT19 6AA', text: v => v.trim().length > 1 || 'Fill this in so we know where to look'
};
export function initForm(form, done) {
  const check = el => {
    const m = RULES[el.dataset.rule](el.value), bad = m !== true, id = el.id + '-err'; let p = document.getElementById(id); if (!p) { p = document.createElement('p'); p.id = id; p.className = 'err'; el.after(p); el.setAttribute('aria-describedby', id); }
    p.textContent = bad ? m : ''; el.setAttribute('aria-invalid', bad); return !bad;
  };
  const els = $$('[data-rule]', form); els.forEach(el => { el.addEventListener('blur', () => el.value && check(el)); el.addEventListener('input', () => el.getAttribute('aria-invalid') === 'true' && check(el)); });
  form.setAttribute('novalidate', ''); form.addEventListener('submit', e => { e.preventDefault(); const bad = els.filter(el => !check(el)); if (bad.length) { bad[0].focus(); return; } done(new FormData(form)); });
}

export function drag(el, { start, move, end, free }) {
  let id = null, x = 0, y = 0, far = 0; el.style.touchAction = free ? 'none' : 'pan-y';
  el.addEventListener('pointerdown', e => { if (e.button || id !== null || start && start(e) === false) return; id = e.pointerId; x = e.clientX; y = e.clientY; far = 0; });
  el.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const dx = e.clientX - x, dy = e.clientY - y; far += Math.abs(dx) + Math.abs(dy); if (far > 5 && !el.hasPointerCapture(id)) try { el.setPointerCapture(id); } catch (er) { /* synthetic pointer */ } x = e.clientX; y = e.clientY; move(dx, dy, e); });
  const up = e => { if (e.pointerId !== id) return; id = null; end && end(e, far); }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
}

/* sounds, only ever after a tap: gas, a glug and a tin knock */
let ac; const audio = () => { if (!navigator.userActivation || navigator.userActivation.hasBeenActive) { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } return ac; };
export function psst(len = 0.5, vol = 0.14) {
  try {
    const a = audio(); if (!a) return; const n = a.sampleRate * len | 0, b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 1.8) * (len > 0.8 && Math.random() < 0.3 ? 1.6 : 0.8);
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); f.type = 'highpass'; f.frequency.value = 3200; g.gain.value = vol; s.buffer = b; s.connect(f).connect(g).connect(a.destination); s.start();
  } catch (e) { /* silent */ }
}
export function tink(hz = 900, vol = 0.1, len = 0.16) {
  try { const a = audio(); if (!a) return; const t = a.currentTime; for (const [m, v] of [[1, 1], [2.76, 0.5], [5.4, 0.25]]) { const o = a.createOscillator(), g = a.createGain(); o.type = 'triangle'; o.frequency.value = hz * m; g.gain.setValueAtTime(vol * v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(a.destination); o.start(t); o.stop(t + len + 0.02); } } catch (e) { /* silent */ }
}
export const hasGL = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; } };
wear(worn()); initChrome();
