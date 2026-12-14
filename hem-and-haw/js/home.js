// Home: the table. Turn the pages, pick up a piece, dress the look.
import { $, $$, onFrame, kick, onScreen, once, REDUCE, REEL, clamp, reelScroll } from './core.js';
import { LOOKS, eur, total, pageHTML, look } from './data.js';
import { bag, sizeOptions } from './bag.js';
import './flip.js';
import './shelf.js';
import { tape } from './tape.js';
import { swatches } from './rake.js';
import { evening } from './foot.js';

const sec = $('.table'), stage = $('.stage', sec), cv = $('canvas', stage), panel = $('.piece-card'), tabs = $$('.tabs button'), say = $('.now'), wear = $('.wear'), buy = $('.buy-look'), LAST = LOOKS.length;
let mag = null, at = 0, touched = false, seen = true, flat = null;

// What the buttons say depends on the page
function state(n) {
  at = n; sec.classList.toggle('open', n > 0); tabs.forEach((b, i) => b.setAttribute('aria-current', i + 1 === n ? 'true' : 'false')); $('.prev').disabled = n === 0; $('.next').disabled = n === LAST; const l = LOOKS[n - 1];
  if (l) { say.innerHTML = `<a href="look-${l.id}.html">${l.title}</a><span>${l.line}</span>`; $('b', buy).textContent = eur(total(l)); sec.style.setProperty('--tab', l.paper); } wear.setAttribute('aria-pressed', 'false'); wear.textContent = 'Wear the look';
  if (flat) flat.innerHTML = l ? `<div class="flat-text" style="--paper:${l.paper};--ink:${l.ink}"><h2>${l.title}</h2><p>${l.line}</p></div>${pageHTML(l, { link: true })}` : '<img class="still" src="img/cover.webp" alt="">';
}
const go = n => { touched = true; n = clamp(n, 0, LAST); if (mag) { mag.drag = false; mag.go(n); } if (n !== at) state(n); };
$('.prev').onclick = () => go(at - 1); $('.next').onclick = () => go(at + 1); $('.open-it').onclick = () => go(1); tabs.forEach((b, i) => b.onclick = () => go(i + 1));
sec.addEventListener('keydown', e => { if (/INPUT|SELECT/.test(e.target.tagName)) return; if (e.key === 'ArrowRight') go(at + 1); else if (e.key === 'ArrowLeft') go(at - 1); else if (e.key === 'Escape' && mag?.held) mag.putBack(); });
wear.onclick = () => { if (!mag) return; const on = !!mag.worn; if (on) mag.undress(); else if (!mag.dress()) return; wear.setAttribute('aria-pressed', !on); wear.textContent = on ? 'Wear the look' : 'Lay it back down'; };
buy.onclick = () => { const l = LOOKS[at - 1]; if (l) { const r = stage.getBoundingClientRect(); bag.add(l.pieces.map(p => p.id), null, { left: r.left + r.width * .45, top: r.top + r.height * .3, width: 220, height: 220 }); } };

// The card that comes with the piece in your hand
function pick(p) {
  sec.classList.toggle('holding', !!p); panel.inert = !p; if (!p) return; wear.setAttribute('aria-pressed', 'false'); wear.textContent = 'Wear the look';
  panel.innerHTML = `<h2>${p.name}</h2><p class="price">${eur(p.price)}</p><p>${p.note}</p><p class="cloth">${p.cloth}</p><div class="size-row" data-piece><label>Size<select>${sizeOptions(p)}</select></label><button class="btn" type="button" data-add="${p.id}">Put in bag</button></div><div class="card-foot"><button type="button" class="link closer">Look closer</button><a class="link" href="piece.html?id=${p.id}">All details</a><button type="button" class="link back">Put it back</button></div>`;
  $('.back', panel).onclick = () => mag.putBack(); $('.closer', panel).onclick = e => { const on = mag.close === 1; mag.close = on ? 2.5 : 1; e.target.textContent = on ? 'Step back' : 'Look closer'; mag.on.wake(); };
}

function wire() {
  let g = null; const P = mag;
  stage.addEventListener('pointerdown', e => { if (e.target !== cv || e.button) return; touched = true; const [x, y] = P.point(e); g = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, from: P.pos, px: x, py: y, vx: 0, lx: e.clientX, lt: e.timeStamp, mode: P.held ? 'spin' : '' }; if (g.mode) { P.spinning = true; cv.setPointerCapture(e.pointerId); } });
  stage.addEventListener('pointermove', e => {
    const r = stage.getBoundingClientRect(); if (e.pointerType === 'mouse') { P.mx = (e.clientX - r.left) / r.width * 2 - 1; P.my = 1 - (e.clientY - r.top) / r.height * 2; if (!g && !P.held) { const [x, y] = P.point(e); cv.style.cursor = P.pick(x, y) ? 'pointer' : 'grab'; } }
    if (!g || g.id !== e.pointerId) return; const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (g.mode === 'spin') { P.spin.vy = (e.clientX - g.lx) * .55; P.spin.y += (e.clientX - g.lx) * .011; P.spin.x = clamp(P.spin.x + (e.movementY || 0) * .004, -.5, .5); g.lx = e.clientX; return; }
    if (!g.mode && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) { g.mode = 'turn'; P.worn = null; P.drag = true; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing'; for (const i of [-1, 0, 1, 2]) if (P.pos + i >= 0) P.outfit(Math.floor(P.pos + i)); }
    if (g.mode === 'turn') { const w = P.phone ? r.width * .95 : r.width * .62; g.vx = (e.clientX - g.lx) / Math.max(1, e.timeStamp - g.lt); g.lx = e.clientX; g.lt = e.timeStamp; P.pos = clamp(g.from - dx / w, Math.max(0, Math.round(g.from) - 1), Math.min(LAST, Math.round(g.from) + 1)); kick(); }
  });
  const end = e => {
    if (!g || g.id !== e.pointerId) return; const k = g; g = null; P.spinning = false; cv.style.cursor = '';
    if (k.mode === 'turn') { P.drag = false; const d = P.pos - Math.round(k.from), n = Math.round(k.from) + (Math.abs(d) > .5 || (Math.abs(d) > .04 && Math.abs(k.vx) > .35 && Math.sign(-k.vx) === Math.sign(d)) ? Math.sign(d) : 0); P.vel = clamp(-k.vx * 2.4, -2.4, 2.4); P.aim = -1; go(n); P.aim = clamp(n, 0, LAST); return; }
    if (e.type === 'pointercancel' || Math.hypot(e.clientX - k.x, e.clientY - k.y) > 10) return;
    if (P.held) { P.putBack(); return; } if (P.worn) { wear.click(); return; } const o = P.pick(k.px, k.py); if (o && at > 0) P.raise(o); else if (at === 0 || k.px > 0) go(at + 1); else go(at - 1);
  };
  stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end); stage.addEventListener('pointerleave', () => { P.mx = P.my = 0; });
}

async function start() {
  const first = once('drop') && !REDUCE; state(0);
  try {
    const [{ Magazine }] = await Promise.all([import('./mag.js'), document.fonts.load('80px "Rozha One"'), document.fonts.load('500 30px "Red Hat Text"'), document.fonts.load('600 30px "Red Hat Text"')]);
    mag = new Magazine(cv, { pick, wake: kick, lost: v => sec.classList.toggle('live', !v) }); mag.outfit(0);
  } catch { flat = document.createElement('div'); flat.className = 'flats'; stage.append(flat); sec.classList.add('nogl'); state(0); return; }
  await Promise.race([mag.warm(0), new Promise(r => setTimeout(r, 1600))]); wire(); let shown = false, peek = 0;
  onFrame(now => {
    if (!seen || mag.away) return false; if (!shown) { if (!mag.looks[0].ready) return true; shown = true; sec.classList.add('live'); if (first) mag.open(now); peek = now + 2600; }
    // the corner lifts by itself until you take it
    if (!touched && !REDUCE && now > peek) { const t = (now - peek) / 1000 % 5; mag.drag = t < 1.5; if (mag.drag) mag.pos = Math.sin(t / 1.5 * 3.1416) * .07; } else if (!touched) mag.drag = false;
    return mag.render(now);
  });
  onScreen(stage, v => { seen = v; if (v) kick(); }, '0px');
  const want = look(location.hash.slice(1)); if (want) go(LOOKS.indexOf(want) + 1);
  // draw the other pages while nothing is happening, one per pause
  const idle = window.requestIdleCallback || (f => setTimeout(f, 120)); let n = 1; const more = () => { if (n > LAST) return; mag.r.initTexture(mag.front(n)); idle(() => { mag.r.initTexture(mag.back(n - 1)); n++; setTimeout(() => idle(more), n > 2 ? 500 : 60); }); }; setTimeout(() => idle(more), 900);
  evening(mag, stage, () => at);
}
start();
$$('.tape-box').forEach(tape);
swatches($('.rake'));

if (REEL) (async () => { const w = s => new Promise(r => setTimeout(r, s * 1000)); await w(2.5); for (let i = 1; i < 4; i++) { go(i); await w(2.2); if (i === 2) { wear.click(); await w(4); wear.click(); await w(.8); } } const y = s => () => $(s).getBoundingClientRect().top + scrollY; reelScroll([[y('.mix'), 1.6, 2.4], [y('.cloth-sec'), 1.6, 2.4], [y('.fit'), 1.6, 2.4], [y('.back-sec'), 1.6, 2.4], [() => document.body.scrollHeight, 1.8, 4]]); })();
