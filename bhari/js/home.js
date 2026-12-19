// Home: ties the scroll to the rooftop and the panels to what hangs on the line.
import { $, $$, reduced, isPhone, isReel, canGL, painted, dyePicker, sizePicker, inkPicker, addToBag, fail, phoneOk, toast, esc, GOODS, SIZES, money } from './core.js';
import { INKS, REVIEWS } from './data.js';
import { fontsReady } from './art.js';

const secs = $$('[data-stop]'), pins = secs.map((s) => $('.pin > *', s)), nudge = $('#nudge');
let api = null; const pick = { dye: 'lake', size: 'L', ink: 'bone' };
const me = GOODS.find((g) => g.id === 'bhari-500');

/* scroll -> stop number and progress inside the stop */
let tops = [];
function measure() { tops = secs.map((s) => ({ t: s.offsetTop, h: s.offsetHeight })); }
function where() {
  const y = scrollY, vh = innerHeight; let k = 0, e = 0;
  for (let i = 0; i < secs.length; i++) { const { t, h } = tops[i], hold = Math.max(1, h - vh), end = t + h - vh; if (y >= t - (i ? 0 : 1) && y <= end) { k = i; e = (y - t) / hold; break; } if (y > end && (i === secs.length - 1 || y < tops[i + 1].t)) { k = i + (i === secs.length - 1 ? 0 : (y - end) / vh); e = 1; if (k > i) e = k - i > 0.5 ? (i + 1 === 5 ? 0 : 1) : 1; break; } }
  return [Math.min(6, k), Math.min(1, Math.max(0, e))];
}
let onStop = -1; function scrolled() { if (!tops.length) return; const [k, e] = where(); if (api) api.set(k, e); secs.forEach((s, i) => { const d = Math.abs(k - i), o = i === 6 ? Math.max(0, Math.min(1, (k - 5.45) * 2.4)) : Math.max(0, Math.min(1, 1.55 - d * 3.4)); const el = pins[i], v = o.toFixed(3); if (el.ov === v) return; el.ov = v; el.style.setProperty('--o', v); el.classList.toggle('flat-on', o > 0.995); el.style.visibility = o < 0.02 ? 'hidden' : ''; /* only touch what changed: every write costs a restyle */ }); if (nudge) nudge.style.opacity = k > 0.1 ? 0 : ''; const n = Math.round(k); if (n !== onStop) { onStop = n; document.body.dataset.at = n; } }
addEventListener('scroll', scrolled, { passive: true }); addEventListener('resize', () => { measure(); scrolled(); });

/* price tags that follow the clothes */
const tagBox = $('#tags'), tags = new Map(); GOODS.forEach((g) => { const a = document.createElement('a'); a.href = `product.html?id=${g.id}`; a.className = 'tag'; a.tabIndex = -1; a.innerHTML = `<b>${esc(g.name)}</b><span>${money(g.price)}</span>`; tagBox.append(a); tags.set(g.id, a); });
let over = null; function drawTags(a) {
  const k = a.state.kk, eve = k > 4.72 && k < 5.4; for (const it of a.items) { const el = tags.get(it.id), show = it.vis && it.fall === 0 && (eve || (k < 0.4 && over === it.id)); if (el.on !== show) { el.on = show; el.classList.toggle('on', show); } if (!show) continue; const g = it.g, len = g.hook + (it.d.cut.short ? 0.73 : 0.75) * g.size, [x, y] = a.screen(g.pivot.x + Math.sin(g.roll) * len, g.pivot.y - Math.cos(g.roll) * len - 0.05, 0.1); el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,0) rotate(${(-g.roll * 0.7 - g.vr * 0.05).toFixed(3)}rad)`; }
}

/* 1: dye and size */
dyePicker($('#dyes'), me.dyes, pick.dye, (d) => { pick.dye = d; api?.dye(d); });
sizePicker($('#sizes'), me.stock, pick.size, (s) => { pick.size = s; api?.fit(SIZES.find((x) => x.id === s).scale); });
$('#add').addEventListener('click', () => addToBag({ id: me.id, dye: pick.dye, size: pick.size }));
$('#flip').addEventListener('click', () => { if (api) api.turn(api.main.g.yawTo > 1.5 ? 0 : Math.PI); });

/* 2: the scale */
const MASS = [1000, 500, 200, 200, 100, 50]; let left = 1150; $('#irons').innerHTML = MASS.map((g, i) => `<button type="button" aria-pressed="false" data-i="${i}" style="--s:${(0.55 + Math.cbrt(g / 1000) * 0.45).toFixed(2)}">${g === 1000 ? '1 kg' : g + ' g'}</button>`).join('');
let pan = MASS.map(() => false); const irons = $$('#irons button');
function scaleSays(total, on) { pan = on; irons.forEach((b, i) => b.setAttribute('aria-pressed', String(on[i]))); $('#reading').textContent = total.toLocaleString('en-US') + ' g'; const d = total - left; const level = Math.abs(d) < 25; $('#verdict').textContent = level ? (left === 1150 ? 'Level. That is a Bhari 500, size L.' : 'Level. That is what most shops call a hoodie.') : d < 0 ? 'The hoodie is heavier.' : 'Too much iron.'; $('.reading').classList.toggle('level', level); }
irons.forEach((b, i) => b.addEventListener('click', () => { if (api) api.weigh(i); else { pan[i] = !pan[i]; scaleSays(MASS.reduce((s, g, j) => s + (pan[j] ? g : 0), 0), pan); } }));
$$('[data-left]').forEach((b) => b.addEventListener('click', () => { $$('[data-left]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); left = +b.dataset.left; if (api) { api.swap(left); api.main.g.gsm = left === 600 ? 240 : 500; } else scaleSays(MASS.reduce((s, g, j) => s + (pan[j] ? g : 0), 0), pan); }));

/* 3: print */
const w = $('#w'), note = $('#print-note'), pull = $('#pull'); let loaded = false;
inkPicker($('#inks'), INKS, pick.ink, (id) => { pick.ink = id; if (api) api.inkFor(INKS.find((i) => i.id === id).hex); link(); });
const link = () => { $('#more-print').href = `print.html?t=${encodeURIComponent(w.value)}&k=${pick.ink}&d=${pick.dye}`; };
w.addEventListener('input', () => { link(); if (loaded) return; if (api) api.words(w.value, 'wide'); });
$('form[data-form="words"]').addEventListener('submit', () => {
  if (!w.value.trim()) { fail(w, 'Type at least one letter first.'); w.focus(); return; } if (!api) { note.textContent = 'Your words are saved for the print studio.'; return; }
  if (!loaded) { api.words(w.value, 'wide'); api.load(); loaded = true; pull.textContent = 'Pull the ink'; note.textContent = isPhone ? 'Drag across the hoodie, or press the button.' : 'Drag the squeegee from left to right, or press the button.'; } else api.pull();
}); link();
function printed() { if (!loaded) return; loaded = false; pull.textContent = 'Print it again'; note.innerHTML = `Printed. A hoodie like this is ${money(me.price + 650)}. <a href="${$('#more-print').getAttribute('href')}">Order it</a>`; }

/* 4: storm, held down */
const rain = $('#rain'); const hold = (v) => api?.storm(v); rain.addEventListener('pointerdown', () => hold(true)); for (const e of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) rain.addEventListener(e, () => hold(false)); rain.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) hold(true); }); rain.addEventListener('keyup', () => hold(false)); rain.addEventListener('contextmenu', (e) => e.preventDefault());

/* 6: light, visit, reviews */
const cord = $('#cord'); cord.addEventListener('click', () => { if (api) { api.tug(); api.bulb(); } });
const bulbSays = (on) => { cord.textContent = on ? 'Switch the light off' : 'Switch the light on'; document.body.classList.toggle('dark', !on); };
$('#heard').innerHTML = REVIEWS.map((r) => `<li><p>${esc(r.text)}</p><p class="who">${esc(r.who)}, ${esc(r.what)}</p></li>`).join('');
const day = $('#v-day'), time = $('#v-time'); { const d = new Date(), o = []; for (let i = 0; o.length < 8; i++) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i); if (x.getDay() === 5) continue; if (i === 0 && d.getHours() >= 19) continue; o.push(`<option value="${i}">${i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : x.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</option>`); } day.innerHTML = o.join(''); const times = () => { const h0 = day.value === '0' ? Math.max(11, d.getHours() + 1) : 11; time.innerHTML = Array.from({ length: 20 - h0 + 1 }, (_, i) => { const h = h0 + i; return `<option>${h > 12 ? h - 12 : h}:00 ${h >= 12 ? 'pm' : 'am'}</option>`; }).join(''); }; day.addEventListener('change', times); times(); }
$('form[data-form="visit"]').addEventListener('submit', (e) => { const f = e.target, n = $('#v-name'), p = $('#v-phone'); const a = fail(n, n.value.trim().length < 2 ? 'Tell us who to shout for.' : ''), b = fail(p, phoneOk(p.value) ? '' : 'Use a full phone number, like 01700 555 260.'); if (!a || !b) { (a ? p : n).focus(); return; } const ok = $('.ok', f); ok.hidden = false; ok.textContent = `See you ${day.options[day.selectedIndex].text.toLowerCase().replace(/^(mon|tues|wednes|thurs|satur|sun)/, (m) => 'on ' + m[0].toUpperCase() + m.slice(1))} at ${time.value}, ${n.value.trim().split(' ')[0]}. Ring the bell marked 6 and start climbing.`; $('button[type="submit"]', f).textContent = 'Change the booking'; });

/* go */
/* every panel is painted once, unseen, while the roof loads, so its first real appearance needs no new raster work on the GPU */
async function warmPanels() {
  const fr = () => new Promise((r) => requestAnimationFrame(r)), keep = secs.map((s) => { const p = $('.pin', s); return [p, p.getAttribute('style')]; });
  for (const [p] of keep) p.style.cssText += ';position:fixed;inset:0;opacity:.004;pointer-events:none;z-index:-1';
  pins.forEach((el) => { el.style.visibility = 'visible'; el.style.setProperty('--o', '1'); el.classList.add('flat-on'); });
  await fr(); await fr(); await fr();
  for (const [p, st] of keep) { if (st === null) p.removeAttribute('style'); else p.setAttribute('style', st); }
  pins.forEach((el) => { el.ov = null; el.classList.remove('flat-on'); }); scrolled();
}
async function start() {
  measure(); scrolled(); if (!reduced) warmPanels();
  await painted; if (!canGL()) { document.body.classList.add('flat'); return; }
  const fonts = fontsReady(), { createRoof } = await import('./roof.js');
  try {
    api = await createRoof($('#scene'), { phone: isPhone, reduced, fonts, on: { frame: drawTags, over: (id) => { over = id; }, touch: () => nudge?.classList.add('gone'), pick: (id) => { if (Math.round(api.state.kk) !== 1) location.href = `product.html?id=${id}`; }, scale: scaleSays, printed, bulb: bulbSays, storm: (v) => rain.classList.toggle('on', v) } });
  } catch (err) { document.body.classList.add('flat'); return; }
  api.fit(1.02); api.dress(); const [k, e] = where(); api.jump(k, e); scaleSays(0, MASS.map(() => false));
  await api.warm(); { const [k2, e2] = where(); api.jump(k2, e2); }
  const seen = (() => { try { const s = sessionStorage.getItem('bhari-open'); sessionStorage.setItem('bhari-open', '1'); return s; } catch (x) { return 1; } })();
  if (!seen || isReel) api.open(); else { api.state.open = 1; }
  api.start(); $('#scene').classList.add('on'); measure(); scrolled(); window.__bhari = api;
  document.addEventListener('visibilitychange', () => (document.hidden ? api.halt() : api.start()));
  if (isReel) reel();
}
/* a hands-free tour, about 20 seconds */
async function reel() {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)), y = (i, e = 0) => tops[i].t + (tops[i].h - innerHeight) * e, html = document.documentElement; html.style.scrollBehavior = 'auto';
  const go = (to, ms) => new Promise((r) => { const a = scrollY, s = performance.now(); const f = (n) => { const t = Math.min(1, (n - s) / ms), q = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2; scrollTo(0, a + (to - a) * q); t < 1 ? requestAnimationFrame(f) : r(); }; requestAnimationFrame(f); });
  await api.all; await wait(1500); api.items[0].v = 5.5; api.gust(1.4); await wait(1700); await go(y(1, 0.2), 1500); api.turn(Math.PI * 2); api.dye('tomato'); await wait(1400); api.dye('lake'); api.turn(0); await wait(700);
  await go(y(2, 0.2), 1600); api.weigh(0); await wait(420); api.weigh(4); await wait(380); api.weigh(5); await wait(1300); api.load(); await go(y(3, 0.2), 1600); await wait(350); api.pull(); await wait(1700);
  await go(y(4, 0.2), 1500); api.storm(true); await wait(1700); api.storm(false); await go(y(5, 0), 1500); await go(y(5, 1), 4200); await go(y(6, 0), 1500); await wait(900); api.tug(); api.bulb(); await wait(900); api.tug(); api.bulb();
}
start();
