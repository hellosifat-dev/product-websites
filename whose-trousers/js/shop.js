// All the clothes, hung on kitchen pulleys. They swing when you scroll.
import { $, $$, reduced, PIECES, SLOTS, money, person, addToBag, esc, setWho, who } from './core.js';
import { SLOT_NAMES } from './data.js';
import { faces } from './bits.js';
const host = $('#rails'); let owner = '', max = 245;
host.innerHTML = SLOTS.map((s) => `<section class="rail" data-slot="${s}"><h2>${SLOT_NAMES[s]}</h2><div class="pole" aria-hidden="true"></div><ul class="hung">${PIECES.filter((p) => p.slot === s).map((p, i) => `<li data-id="${p.id}" style="--k:${(0.7 + ((i * 7) % 5) / 6).toFixed(2)}"><a href="piece.html?id=${p.id}"><span class="im"><img src="img/${p.id}-0.webp" width="400" height="400" alt="" loading="lazy"></span><h3>${esc(p.name)}</h3></a><p>${money(p.price)}. ${esc(person(p.who).first)}’s.</p><div class="buyline"><div class="sw" role="group" aria-label="Colour of the ${esc(p.name)}">${p.ways.map((w, n) => `<button type="button" data-w="${n}" style="--c:${w.hex}" aria-pressed="${!n}" aria-label="${esc(w.name)}"></button>`).join('')}</div><button type="button" class="plain" data-add>Add to bag</button></div></li>`).join('')}</ul></section>`).join('');
function sift() {
  let n = 0; for (const li of $$('.hung li')) { const p = PIECES.find((x) => x.id === li.dataset.id), ok = (!owner || p.who === owner) && p.price <= max; li.classList.toggle('gone', !ok); n += ok; }
  for (const r of $$('.rail')) r.hidden = !r.querySelector('li:not(.gone)'); $('#s-n').textContent = n ? `${n} ${n === 1 ? 'piece' : 'pieces'}` : 'Nothing at that price. Slide it up a bit.'; kick = 9; go();
}
faces($('#s-who'), '', (id, b) => { owner = owner === id ? '' : id; $$('#s-who button').forEach((x) => x.setAttribute('aria-pressed', String(x === b && !!owner))); setWho(owner || who(), false); sift(); });
$('#s-max').addEventListener('input', (e) => { max = +e.target.value; $('#s-out').textContent = money(max); sift(); });
host.addEventListener('click', (e) => {
  const li = e.target.closest('li'); if (!li) return; const w = e.target.closest('[data-w]');
  if (w) { $$('[data-w]', li).forEach((b) => b.setAttribute('aria-pressed', String(b === w))); $('img', li).src = `img/${li.dataset.id}-${w.dataset.w}.webp`; $('a', li).href = `piece.html?id=${li.dataset.id}&way=${w.dataset.w}`; }
  if (e.target.closest('[data-add]')) addToBag([{ id: li.dataset.id, way: +$('[aria-pressed=true]', li).dataset.w }]);
});
// one spring for every hanger
let a = 0, v = 0, kick = 0, raf = 0, last = scrollY, t0 = 0;
function step(t) { const dt = Math.min(0.04, (t - t0) / 1000 || 0.016); t0 = t; const d = scrollY - last; last = scrollY; v += (-a * 60 - v * 3.2) * dt + d * 0.11 + kick; kick = 0; a = Math.max(-11, Math.min(11, a + v * dt)); document.documentElement.style.setProperty('--sw', a.toFixed(2)); raf = Math.abs(a) + Math.abs(v) > 0.05 ? requestAnimationFrame(step) : 0; }
function go() { if (!raf && !reduced) { t0 = performance.now(); raf = requestAnimationFrame(step); } }
addEventListener('scroll', go, { passive: true }); $$('.hung').forEach((h) => { let x = h.scrollLeft; h.addEventListener('scroll', () => { kick += (h.scrollLeft - x) * 0.3; x = h.scrollLeft; go(); }, { passive: true }); }); kick = 14; go();
