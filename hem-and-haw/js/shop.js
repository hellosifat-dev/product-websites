// The floor: pieces slide to their new places when you sort them.
import { $, $$, REDUCE } from './core.js';
import './bag.js';
const grid = $('.scrap-grid'), all = $$('.scrap', grid), chips = $$('.chips button'), sec = $('.scraps');
const show = f => {
  const was = new Map(all.filter(e => !e.hidden).map(e => [e, e.getBoundingClientRect()])); chips.forEach(c => c.setAttribute('aria-pressed', c.dataset.f === f)); sec.style.setProperty('--floor', chips.find(c => c.dataset.f === f)?.dataset.paper || ''); all.forEach(e => { e.hidden = !!f && e.dataset.cut !== f && e.dataset.look !== f; });
  if (!REDUCE) all.forEach((e, i) => { if (e.hidden) return; const n = e.getBoundingClientRect(), o = was.get(e); if (n.top > innerHeight * 1.3 && (!o || o.top > innerHeight)) return; const dx = o ? o.left - n.left : (i % 2 ? 1 : -1) * innerWidth * .7, dy = o ? o.top - n.top : 140; e.animate([{ transform: `translate(${dx}px,${dy}px) rotate(${o ? 0 : (i % 2 ? 50 : -50)}deg)` }, { transform: `translate(${dx * .1}px,${dy * .1}px) rotate(${dx > 0 ? -7 : 7}deg)`, offset: .7 }, { transform: 'none' }], { duration: 560, delay: (i % 9) * 14, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'backwards' }); });
  history.replaceState(null, '', f ? '#' + f : location.pathname);
};
chips.forEach(c => { c.onclick = () => show(c.dataset.f); }); const h = location.hash.slice(1); if (chips.some(c => c.dataset.f === h && h)) show(h);
