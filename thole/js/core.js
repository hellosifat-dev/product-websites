// Shared by every page: the spring that keeps running between visits, the menu, moving between pages, forms, the tick.
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, phone = () => innerWidth < 800, REEL = new URLSearchParams(location.search).has('reel');
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('thole-' + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('thole-' + k, JSON.stringify(v)); } catch (e) { /* private mode */ } } };
export const root = document.documentElement;

/* ---------- the spring: 52 hours from the last winding, also while the page is closed ---------- */
export const FULL = 52; const HOUR = 3600e3; let saved = store.get('spring', null), told = [];
export const spring = {
  get hours() { return saved ? clamp(saved.h - (Date.now() - saved.at) / HOUR, 0, FULL) : 0; }, get full() { return this.hours / FULL; }, get stopped() { return this.hours <= 0.01; }, get everWound() { return !!saved; },
  get stoppedAt() { return saved ? new Date(saved.at + saved.h * HOUR) : null; },
  wind(h) { const now = Math.min(FULL, this.hours + h); saved = { h: now, at: Date.now() }; this.dirty = true; tell(); }, keep() { if (this.dirty) { this.dirty = false; store.set('spring', saved); } }, on(f) { told.push(f); f(); }
};
if (REEL) saved = null;
const tell = () => told.forEach(f => f()); setInterval(tell, 20000); addEventListener('pagehide', () => spring.keep());
export const hoursText = () => { const h = spring.hours; return spring.stopped ? 'Stopped' : h >= FULL - 0.5 ? 'Fully wound' : h < 1 ? 'Under an hour left' : Math.round(h) + ' hours left'; };

/* ---------- moving between pages: a watch glass closes over this one and opens on the next ---------- */
export function leave(url, x = innerWidth / 2, y = innerHeight / 2) { spring.keep(); if (reduced) { location.href = url; return; } root.style.setProperty('--ox', x + 'px'); root.style.setProperty('--oy', y + 'px'); root.classList.add('closing'); try { sessionStorage.setItem('thole-open', '1'); } catch (e) { /* fine */ } setTimeout(() => { location.href = url; }, 440); }
addEventListener('pageshow', e => { if (e.persisted) root.classList.remove('closing', 'opening'); });
document.addEventListener('click', e => { const a = e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button || a.target || a.hasAttribute('download')) return; const u = new URL(a.href, location.href); if (u.origin !== location.origin || u.pathname === location.pathname && u.search === location.search) return; e.preventDefault(); leave(a.href, e.clientX || undefined, e.clientY || undefined); });

function chrome() {
  const btn = $('#menu-btn'), menu = $('#menu'), rest = [$('#main'), $('footer')].filter(Boolean);
  const set = on => { root.classList.toggle('menu-on', on); btn.setAttribute('aria-expanded', on); $('span', btn).textContent = on ? 'Close' : 'Menu'; menu.inert = !on; rest.forEach(n => { n.inert = on; }); if (on) setTimeout(() => $('a', menu).focus({ preventScroll: true }), 300); else btn.focus({ preventScroll: true }); };
  menu.inert = true; btn.addEventListener('click', () => set(!root.classList.contains('menu-on'))); addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('menu-on')) set(false); }); menu.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
  const here = location.pathname.split('/').pop() || 'index.html'; $$('#menu a, .nav a').forEach(a => { const h = a.getAttribute('href'); if (h === here || h === './' && here === 'index.html') a.setAttribute('aria-current', 'page'); });
  const g = $('.gauge'); if (g) { spring.on(() => { $('b', g).textContent = hoursText(); g.style.setProperty('--p', spring.full.toFixed(4)); g.classList.toggle('low', spring.hours < 6); }); holdToWind(g); }
  const toned = $$('[data-tone]'); let tone = ''; const look = () => { let t = 'day'; for (const s of toned) { const r = s.getBoundingClientRect(); if (r.top <= 48 && r.bottom > 48) t = s.dataset.tone; } if (t !== tone) root.dataset.head = tone = t; }; addEventListener('scroll', look, { passive: true }); look();
}
/* hold anything with this on it and the spring fills: forty turns in about three seconds */
export const winding = { on: false, turns: 0 };
export function holdToWind(el) {
  let last = 0, id = 0; const go = now => { if (!winding.on) return; const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; turn(dt * 14); id = requestAnimationFrame(go); };
  const start = e => { if (e.button) return; if (e.type === 'keydown') { if (e.key !== 'Enter' && e.key !== ' ' || winding.on) return; e.preventDefault(); } winding.on = true; el.classList.add('held'); last = performance.now(); id = requestAnimationFrame(go); };
  const stop = () => { if (!winding.on) return; winding.on = false; el.classList.remove('held'); cancelAnimationFrame(id); turn(1.2); spring.keep(); };
  el.addEventListener('pointerdown', start); el.addEventListener('keydown', start); for (const n of ['pointerup', 'pointercancel', 'pointerleave', 'keyup', 'blur']) el.addEventListener(n, stop); el.addEventListener('contextmenu', e => e.preventDefault());
}
let click = 0; export function turn(n) { winding.turns += n; if (spring.full < 1) spring.wind(n * FULL / 40); click += n * 5; if (click > 1) { click %= 1; if (spring.full < 0.999) tick(1500 + spring.full * 900, 0.03); } }

/* ---------- forms ---------- */
const RULES = { name: v => v.trim().length > 1 || 'Enter your name', email: v => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v.trim()) || 'Enter an email address like name@example.com', street: v => v.trim().length > 4 || 'Enter a street and house number', post: v => /^[a-z]{1,2}\d[a-z\d]?\s*\d[a-z]{2}$/i.test(v.trim()) || 'Enter a UK postcode like DD1 4HN' };
export function initForm(form, done) {
  const check = el => { const m = RULES[el.dataset.rule](el.value), bad = m !== true, id = el.id + '-err'; let p = document.getElementById(id); if (!p) { p = document.createElement('p'); p.id = id; p.className = 'err'; el.after(p); el.setAttribute('aria-describedby', id); } p.textContent = bad ? m : ''; el.setAttribute('aria-invalid', bad); return !bad; };
  const els = $$('[data-rule]', form); els.forEach(el => { el.addEventListener('blur', () => el.value && check(el)); el.addEventListener('input', () => el.getAttribute('aria-invalid') === 'true' && check(el)); }); form.setAttribute('novalidate', ''); form.addEventListener('submit', e => { e.preventDefault(); const bad = els.filter(el => !check(el)); if (bad.length) { bad[0].focus(); return; } done(new FormData(form)); });
}

/* ---------- the tick: a short click of steel on ruby, only after you ask for it ---------- */
let ac, noise; export const sound = { on: false };
export function tick(hz = 4200, vol = 0.12) {
  if (!navigator.userActivation?.hasBeenActive) return; try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); if (!noise) { noise = ac.createBuffer(1, 900, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < 900; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / 130); }
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = 'bandpass'; f.frequency.value = hz; f.Q.value = 5; g.gain.value = vol * 6; s.connect(f).connect(g).connect(ac.destination); s.start(); } catch (e) { /* silent */ }
}
chrome();

/* the page takes its colours from the dial */
export const tint = d => { const lum = parseInt(d.ground.slice(3, 5), 16); for (const [k, v] of [['--ground', d.ground], ['--ink', d.words], ['--btn', d.btn], ['--btn-ink', d.btnInk], ['--hot', d.hot], ['--sheet-mix', lum < 110 ? '#04161a 26%' : '#fff 40%']]) root.style.setProperty(k, v); const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = d.ground; };
