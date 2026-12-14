// Shared by every page: the fog between pages, the menu, forms, the box of samples and small helpers.
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const phone = () => innerWidth < 760;
export const REEL = new URLSearchParams(location.search).has('reel');
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('aludel-' + k)) ?? d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('aludel-' + k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
};
const root = document.documentElement;

/* the window fogs over when you leave; the next page wipes itself clear (that half is plain CSS) */
export function leave(url) {
  if (reduced) { location.href = url; return; }
  root.classList.add('fogging'); try { sessionStorage.setItem('aludel-fog', '1'); } catch (e) { /* fine */ }
  setTimeout(() => { location.href = url; }, 360);
}
addEventListener('pageshow', e => { if (e.persisted) root.classList.remove('fogging', 'fogged', 'first'); });
document.addEventListener('click', e => {
  const a = e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button || a.target || a.hasAttribute('download')) return;
  const u = new URL(a.href, location.href); if (u.origin !== location.origin || u.pathname === location.pathname && u.search === location.search) return;
  e.preventDefault(); leave(a.href);
});

/* menu: the page fills with liquid */
function initChrome() {
  const btn = $('#menu-btn'), menu = $('#menu'), rest = [$('#main'), $('footer')];
  const set = on => {
    root.classList.toggle('menu-on', on); btn.setAttribute('aria-expanded', on); btn.textContent = on ? 'Close' : 'Menu'; menu.inert = !on;
    for (const n of rest) if (n) n.inert = on;
    if (on) setTimeout(() => $('a', menu).focus({ preventScroll: true }), 380); else btn.focus({ preventScroll: true });
  };
  menu.inert = true; btn.addEventListener('click', () => set(!root.classList.contains('menu-on')));
  addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('menu-on')) set(false); });
  menu.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
  const here = location.pathname.split('/').pop() || 'index.html';
  $$('#menu a, .nav a').forEach(a => { const h = a.getAttribute('href'); if (h === here || h === './' && here === 'index.html' || h === 'perfumes.html' && here === 'perfume.html') a.setAttribute('aria-current', 'page'); });
  // the header takes its colour from whatever is under it
  const toned = $$('[data-tone]:not(.win)'); let tone = '', last = 0;
  const look = () => { let t = 'light'; for (const s of toned) { const r = s.getBoundingClientRect(); if (r.top <= 40 && r.bottom > 40) t = s.dataset.tone; } if (t !== tone) { tone = t; root.dataset.head = t; } };
  addEventListener('scroll', () => { look(); const y = scrollY; root.classList.toggle('bar-away', y > last && y > innerHeight * 0.35); last = y; }, { passive: true });
  addEventListener('tone', look); look();
}
export const retone = (el, t) => { if (el.dataset.tone !== t) { el.dataset.tone = t; dispatchEvent(new Event('tone')); } };

/* the sample box lives in the browser until the order form is sent (nowhere) */
export const box = {
  get: () => store.get('box', []), has: id => box.get().includes(id),
  toggle(id) { let b = box.get(); b = b.includes(id) ? b.filter(x => x !== id) : [...b, id].slice(-3); box.set(b); return b.includes(id); },
  set(b) { store.set('box', b); box.show(); },
  show() { const n = box.get().length; $$('.box-n').forEach(e => { e.textContent = n; }); $$('.box-link').forEach(e => e.setAttribute('aria-label', `Sample box, ${n} of 3 chosen`)); }
};

const openDay = v => {
  if (!v) return 'Choose a day'; const d = new Date(v + 'T12:00'), n = new Date(); n.setHours(0, 0, 0, 0);
  if (d <= n) return 'Choose a day from tomorrow on'; if (d - n > 1.6e10) return 'We book up to six months ahead. Choose an earlier day.';
  return d.getDay() > 1 || 'We are closed on Sundays and Mondays. Choose Tuesday to Saturday.';
};
const RULES = {
  name: v => v.trim().length > 1 || 'Enter your name', email: v => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v.trim()) || 'Enter an email address like name@example.com',
  street: v => v.trim().length > 4 || 'Enter a street and house number', city: v => v.trim().length > 1 || 'Enter your town and postcode', date: openDay, text: v => v.trim().length > 1 || 'Give it a name, even a bad one'
};
export function initForm(form, done) {
  const check = el => {
    const r = RULES[el.dataset.rule]; if (!r) return true; const m = r(el.value), bad = m !== true, id = el.id + '-err'; let p = document.getElementById(id);
    if (!p) { p = document.createElement('p'); p.id = id; p.className = 'err'; el.after(p); el.setAttribute('aria-describedby', id); }
    p.textContent = bad ? m : ''; el.setAttribute('aria-invalid', bad); return !bad;
  };
  const els = $$('[data-rule]', form);
  els.forEach(el => { el.addEventListener('blur', () => el.value && check(el)); el.addEventListener('input', () => el.getAttribute('aria-invalid') === 'true' && check(el)); });
  form.setAttribute('novalidate', '');
  form.addEventListener('submit', e => { e.preventDefault(); const bad = els.filter(el => !check(el)); if (bad.length) { bad[0].focus(); return; } done(new FormData(form)); });
}

// sideways drags that leave vertical scrolling alone
export function drag(el, { start, move, end, axis = 'x' }) {
  let id = null, x = 0, y = 0, far = 0; el.style.touchAction = axis === 'x' ? 'pan-y' : 'none';
  el.addEventListener('pointerdown', e => { if (e.button || id !== null || start && start(e) === false) return; id = e.pointerId; x = e.clientX; y = e.clientY; far = 0; });
  el.addEventListener('pointermove', e => {
    if (e.pointerId !== id) return; const dx = e.clientX - x, dy = e.clientY - y; far += Math.abs(dx) + (axis === 'x' ? 0 : Math.abs(dy));
    if (far > 5 && !el.hasPointerCapture(id)) try { el.setPointerCapture(id); } catch (er) { /* synthetic pointer */ }
    move(dx, dy, e); x = e.clientX; y = e.clientY;
  });
  const up = e => { if (e.pointerId !== id) return; id = null; end && end(e, far); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
}

/* sound: a breath of air for the pump, a glass note for a drop */
let ac; const audio = () => { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); return ac; };
export function hiss() {
  try {
    const a = audio(), n = a.sampleRate * 0.45, b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.4);
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); f.type = 'bandpass'; f.frequency.value = 5200; f.Q.value = 0.6; g.gain.value = 0.16; s.buffer = b; s.connect(f).connect(g).connect(a.destination); s.start();
  } catch (e) { /* silent */ }
}
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26];
export function plink(k = 0) {
  try {
    const a = audio(), o = a.createOscillator(), g = a.createGain(), t = a.currentTime; o.type = 'sine'; o.frequency.setValueAtTime(620 * Math.pow(1.0595, SCALE[k % 12]), t);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5); o.connect(g).connect(a.destination); o.start(); o.stop(t + 0.55);
  } catch (e) { /* silent */ }
}
export const hasGL = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; } };
initChrome(); box.show();
