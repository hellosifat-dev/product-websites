// Shared by every page: menu, bag, toast, small helpers.
import { GOODS, DYES, SIZES, ZONES, WALLS, WORN, money, goodById } from './data.js';
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, isPhone = matchMedia('(max-width: 700px)').matches, isReel = new URLSearchParams(location.search).has('reel');
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// the words are on the page before the 3D starts working
export const painted = new Promise((r) => { requestAnimationFrame(() => setTimeout(r, 0)); setTimeout(r, 400); });
export const canGL = () => { try { const c = document.createElement('canvas'); return !!c.getContext('webgl2'); } catch (e) { return false; } };
if (isReel) document.documentElement.classList.add('reel');

/* toast */
let tEl, tT; export function toast(msg) { if (!tEl) { tEl = document.createElement('p'); tEl.className = 'toast'; tEl.setAttribute('role', 'status'); document.body.append(tEl); } tEl.textContent = msg; tEl.classList.add('on'); clearTimeout(tT); tT = setTimeout(() => tEl.classList.remove('on'), 2600); }

/* menu: the links drop onto the line */
const mb = $('.menu-btn'), menu = $('#menu');
function setMenu(open) {
  mb.setAttribute('aria-expanded', String(open)); $('.menu-word').textContent = open ? 'Close' : 'Menu'; document.body.classList.toggle('menu-open', open);
  if (open) { menu.hidden = false; requestAnimationFrame(() => menu.classList.add('on')); } else { menu.classList.remove('on'); setTimeout(() => { if (!menu.classList.contains('on')) menu.hidden = true; }, reduced ? 0 : 340); }
  for (const e of [$('main'), $('.foot')]) if (e) e.inert = open;
}
mb.addEventListener('click', () => setMenu(mb.getAttribute('aria-expanded') !== 'true'));
menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('menu-open')) { setMenu(false); mb.focus(); } });
addEventListener('pageshow', (e) => { if (e.persisted) setMenu(false); });

/* bag */
const KEY = 'bhari-bag';
export const readBag = () => { try { const b = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(b) ? b.filter((i) => i && GOODS.some((g) => g.id === i.id) && i.qty > 0) : []; } catch (e) { return []; } };
export function writeBag(b) { try { localStorage.setItem(KEY, JSON.stringify(b)); } catch (e) { /* private mode */ } drawBag(); dispatchEvent(new CustomEvent('bag')); }
export const unit = (i) => goodById(i.id).price + (i.extra || 0);
export const bagTotal = (b = readBag()) => b.reduce((s, i) => s + unit(i) * i.qty, 0);
export function addToBag(item) { const b = readBag(), same = b.find((i) => i.id === item.id && i.dye === item.dye && i.size === item.size && i.words === item.words && i.ink === item.ink && i.face === item.face); if (same) same.qty = Math.min(200, same.qty + (item.qty || 1)); else b.push({ qty: 1, ...item }); writeBag(b); toast(`${goodById(item.id).name}, ${item.size}, is in your bag`); $$('[data-bag-count]').forEach((n) => { n.classList.remove('bump'); void n.offsetWidth; n.classList.add('bump'); }); }
export const lineHTML = (i, n) => { const g = goodById(i.id), d = DYES[i.dye] || DYES[g.dyes[0]]; return `<li class="line" style="--dye:${d.hex}"><span class="mini" aria-hidden="true"><svg viewBox="0 0 64 60"><path d="${g.cut.short ? 'M22 10h20l16 12-7 10-7-5v28H20V27l-7 5-7-10z' : 'M22 10h20l10 8 6 30-9 2-5-16v22H20V34l-5 16-9-2 6-30z'}"/>${g.cut.hood ? '<path d="M22 13Q22 1 32 1t10 12q-10 8-20 0z"/>' : ''}</svg></span><div><p><b>${esc(g.name)}</b></p><p>${esc(d.name)}, size ${esc(i.size)}${i.words ? `, printed “${esc(i.words.replace(/\n/g, ' '))}”` : ''}</p><div class="qty-row"><button type="button" data-q="-1" data-n="${n}" aria-label="One less">-</button><span>${i.qty}</span><button type="button" data-q="1" data-n="${n}" aria-label="One more">+</button><button type="button" class="link" data-q="0" data-n="${n}">Take out</button></div></div><b class="cost">${money(unit(i) * i.qty)}</b></li>`; };
export const bagClicks = (root) => root.addEventListener('click', (e) => { const b = e.target.closest('[data-q]'); if (!b) return; const list = readBag(), i = list[+b.dataset.n]; if (!i) return; if (b.dataset.q === '0') i.qty = 0; else i.qty = Math.min(200, i.qty + +b.dataset.q); writeBag(list.filter((x) => x.qty > 0)); (root.querySelector(`[data-q="${b.dataset.q}"][data-n="${b.dataset.n}"]`) || root.querySelector('button, a'))?.focus(); });

const bagEl = document.createElement('dialog'); bagEl.className = 'bag'; bagEl.id = 'bag'; bagEl.setAttribute('aria-labelledby', 'bag-t');
bagEl.innerHTML = '<div class="bag-in"><div class="bag-head"><h2 id="bag-t">Your bag</h2><button type="button" class="chip" data-close>Close</button></div><ul></ul><div class="bag-foot"></div></div>'; document.body.append(bagEl);
function drawBag() {
  const b = readBag(), n = b.reduce((s, i) => s + i.qty, 0); $$('[data-bag-count]').forEach((e) => { e.textContent = n; });
  $('ul', bagEl).innerHTML = b.length ? b.map(lineHTML).join('') : '<li class="none"><p>Nothing in here yet. Half a kilo of cotton would fix that.</p><a class="btn" href="shop.html">Shop the line</a></li>';
  $('.bag-foot', bagEl).innerHTML = b.length ? `<p><span>Total before delivery</span><b>${money(bagTotal(b))}</b></p><a class="btn" href="bag.html">Go to checkout</a>` : '';
}
drawBag(); bagClicks(bagEl);
const bb = $('.bag-btn'); bb.addEventListener('click', () => { bagEl.showModal(); bb.setAttribute('aria-expanded', 'true'); });
bagEl.addEventListener('click', (e) => { if (e.target === bagEl || e.target.closest('[data-close]')) bagEl.close(); }); bagEl.addEventListener('close', () => bb.setAttribute('aria-expanded', 'false'));
addEventListener('storage', drawBag);

/* pickers */
const ink = (hex) => { const n = parseInt(hex.slice(1), 16), l = ((n >> 16) * 0.3 + (n >> 8 & 255) * 0.59 + (n & 255) * 0.11); return l > 150 ? '#12312b' : '#fff'; };
export function dyePicker(root, keys, cur, fn) {
  const box = $('div', root), name = $('[data-dye-name]', root), id = root.id; box.innerHTML = keys.map((k) => `<label class="dye" style="--c:${DYES[k].hex};--on:${ink(DYES[k].hex)}"><input type="radio" name="${id}" value="${k}"${k === cur ? ' checked' : ''}><span class="sr">${DYES[k].name}</span></label>`).join(''); name.textContent = DYES[cur].name;
  box.onchange = (e) => { name.textContent = DYES[e.target.value].name; fn(e.target.value); };
}
export function sizePicker(root, stock, cur, fn) {
  const box = $('div', root), name = $('[data-size-name]', root), id = root.id; const say = (s) => { const z = SIZES.find((x) => x.id === s); name.textContent = z ? `${z.id}, for chests of ${z.fits[0]} to ${z.fits[1]} cm` : 'choose one'; };
  box.innerHTML = SIZES.map((s) => `<label class="size"><input type="radio" name="${id}" value="${s.id}"${s.id === cur ? ' checked' : ''}${stock && !stock[s.id] ? ' disabled' : ''}><span>${s.id}</span></label>`).join(''); say(cur); box.onchange = (e) => { say(e.target.value); fn(e.target.value); };
}
export function pillPicker(root, list, cur, fn) { const box = $('div', root), id = root.id; box.innerHTML = list.map((o) => `<label class="pill"><input type="radio" name="${id}" value="${o.id}"${o.id === cur ? ' checked' : ''}><span>${o.html || esc(o.name)}</span></label>`).join(''); box.onchange = (e) => fn(e.target.value); }
export function inkPicker(root, inks, cur, fn) { const box = $('div', root), n = $('[data-ink-name]', root), id = root.id; box.innerHTML = inks.map((i) => `<label class="dye ink" style="--c:${i.hex};--on:${ink(i.hex)}"><input type="radio" name="${id}" value="${i.id}"${i.id === cur ? ' checked' : ''}><span class="sr">${i.name}</span></label>`).join(''); const say = (v) => { if (n) { const i = inks.find((x) => x.id === v); n.textContent = i.name + (i.extra ? `, ${money(i.extra)} more` : ''); } }; say(cur); box.onchange = (e) => { say(e.target.value); fn(e.target.value); }; }

/* forms */
export const fail = (input, msg) => { const e = document.getElementById(input.id + '-e'); if (e) e.textContent = msg || ''; input.setAttribute('aria-invalid', msg ? 'true' : 'false'); return !msg; };
export const phoneOk = (v) => /^(?:\+?\d[\d\s-]{8,16})$/.test(v.trim());
$$('form').forEach((f) => { f.addEventListener('submit', (e) => e.preventDefault()); f.addEventListener('input', (e) => { if (e.target.getAttribute('aria-invalid') === 'true') fail(e.target, ''); }); });
// a style photo pinned to the corner of the card: somebody else, wearing something like it
const worn = (id) => { const w = WORN[id]?.[0]; return w ? `<span class="pinned"><img src="img/worn/${w.n}-s.webp" alt="Style photo by ${esc(w.by)}: ${esc(w.what)}" width="300" height="400" loading="lazy" style="object-position:${w.pos}"><small>Style photo, ${esc(w.by)}</small></span>` : ''; };
export const card = (g) => `<li data-id="${g.id}" style="--wall:${WALLS[g.id]}"><a href="product.html?id=${g.id}"><span class="pic"><img src="img/${g.id}.jpg" alt="${esc(g.name)} hanging on a line" width="560" height="660" loading="lazy">${worn(g.id)}</span><span class="card-t"><b>${esc(g.name)}</b><span>${money(g.price)}</span></span><span class="card-s">${g.gsm} g/m², in ${g.dyes.length} dyes</span></a></li>`;
export { GOODS, DYES, SIZES, ZONES, WALLS, WORN, money, goodById };

/* the footer line: little pegged squares that swing when you pass */
const fl = $('[data-footline]'); if (fl) { const cs = Object.values(DYES).map((d) => d.hex); fl.innerHTML = '<svg viewBox="0 0 1600 60" preserveAspectRatio="none"><path d="M0 8Q800 84 1600 8" vector-effect="non-scaling-stroke"/></svg>' + cs.map((c, i) => { const t = (i + 0.5) / cs.length; return `<i style="--c:${c};left:${t * 100}%;top:${8 + 4 * 38 * t * (1 - t)}px"></i>`; }).join('');
  const st = $$('i', fl).map((el) => ({ el, a: 0, v: 0 })); let on = false, last = 0; const tick = (n) => { const dt = Math.min(0.033, (n - last) / 1000); last = n; let e = 0; for (const s of st) { s.v += (-s.a * 34 - s.v * 1.3) * dt; s.a += s.v * dt; e += Math.abs(s.v) + Math.abs(s.a); s.el.style.transform = `translateX(-50%) rotate(${s.a}rad)`; } if (e > 0.02) requestAnimationFrame(tick); else on = false; };
  const kick = (x, v) => { if (reduced) return; st.forEach((s) => { const r = s.el.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - x); if (d < 90) s.v += v * (1 - d / 90); }); if (!on) { on = true; last = performance.now(); requestAnimationFrame(tick); } };
  fl.addEventListener('pointermove', (e) => kick(e.clientX, -Math.max(-24, Math.min(24, e.movementX)) * 0.16)); new IntersectionObserver((es) => { if (es[0].isIntersecting) st.forEach((s, i) => setTimeout(() => kick(s.el.getBoundingClientRect().left + 20, i % 2 ? 2.4 : -2.4), i * 50)); }, { threshold: 0.6 }).observe(fl); }
