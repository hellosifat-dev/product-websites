// The pile of back issues. Pull one by its spine and the cover swings out.
import { $, $$, REDUCE, clamp } from './core.js';
import { ISSUES, coverHTML, piece, eur } from './data.js';
const sec = $('.pile-box');
if (sec) {
  const pile = $('.pile', sec), view = $('.pile-cover', sec), text = $('.pile-text', sec), btns = $$('button', pile); let now = -1;
  const show = (n, quick) => {
    if (n === now) return; const back = n < now; now = n; const b = ISSUES.find(i => i.n === +btns[n].dataset.n); btns.forEach((x, i) => { x.setAttribute('aria-pressed', i === n); x.style.setProperty('--pull', i === n ? 1 : 0); });
    const c = document.createElement('div'); c.className = 'pile-sheet'; c.innerHTML = coverHTML(b); const old = [...view.children]; view.append(c); if (!REDUCE && !quick) { const y = btns[n].getBoundingClientRect(), v = view.getBoundingClientRect(), dy = y.top + y.height / 2 - v.top - v.height / 2; c.animate([{ transform: `translate(${innerWidth < 800 ? 0 : -60}px,${dy}px) rotateX(${back ? -88 : 88}deg) scale(.96)`, opacity: 1 }, { transform: `translateY(${dy * .25}px) rotateX(${back ? -30 : 30}deg) rotate(${back ? 3 : -4}deg)`, offset: .55 }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.2,.7,.3,1)' }); } old.forEach(o => setTimeout(() => o.remove(), REDUCE || quick ? 0 : 560));
    text.innerHTML = `<h3>${b.title}</h3><p>${b.text}</p><p class="pile-meta">Issue ${b.n}, ${b.season}</p><ul>${b.set.map(id => { const p = piece(id); return `<li><a href="piece.html?id=${id}">${p.name}</a><span>${eur(p.price)}</span></li>`; }).join('')}</ul>`;
  };
  btns.forEach((b, i) => { b.onclick = () => show(i); let g = null; b.addEventListener('pointerdown', e => { g = e.clientX; }); b.addEventListener('pointermove', e => { if (g === null || !e.buttons) return; const d = clamp(Math.abs(e.clientX - g) / 90); b.style.setProperty('--pull', Math.max(d, i === now ? 1 : 0)); if (d >= 1) { g = null; show(i); } }); for (const t of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(t, () => { g = null; b.style.setProperty('--pull', i === now ? 1 : 0); }); });
  pile.addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const n = clamp(now + d, 0, btns.length - 1); btns[n].focus(); show(n); });
  const h = +(location.hash.match(/issue-(\d)/) || [])[1]; show(Math.max(0, btns.findIndex(b => +b.dataset.n === h)), true);
}
