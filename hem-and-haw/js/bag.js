// The yellow bag: kept on this device, shown in the header on every page.
import { $, $$, store, toast, REDUCE } from './core.js';
import { piece } from './data.js';
const read = () => store.get('bag', []).filter(l => piece(l.id));
export const bag = {
  get lines() { return read(); },
  get count() { return read().reduce((n, l) => n + l.n, 0); },
  get total() { return read().reduce((n, l) => n + l.n * piece(l.id).price, 0); },
  save(l) { store.set('bag', l); show(); dispatchEvent(new Event('bag')); },
  set(id, size, n) { const l = read(), i = l.findIndex(x => x.id === id && x.size === size); if (i < 0) l.push({ id, size, n }); else if (n < 1) l.splice(i, 1); else l[i].n = n; this.save(l); },
  add(ids, size, from) {
    const l = read(); for (const id of [].concat(ids)) { const p = piece(id), s = size || fit(p), o = l.find(x => x.id === id && x.size === s); if (o) o.n++; else l.push({ id, size: s, n: 1 }); }
    this.save(l); if (from) fly([].concat(ids), from); else bump(); const p = piece([].concat(ids)[0]); toast([].concat(ids).length > 1 ? `${[].concat(ids).length} pieces are in your bag.` : `${p.name} is in your bag${p.sizes.length > 1 ? ', size ' + (size || fit(p)) : ''}.`);
  },
};
// The size from the tape measure if you have used it, otherwise the middle one
export const fit = p => { const m = store.get('size', null); if (p.sizes.length === 1) return p.sizes[0]; if (p.cut === 'feet') { const s = m?.shoe; return p.sizes.includes(s) ? s : 39; } if (p.id === 'socks') return (m?.shoe || 39) > 40 ? p.sizes[1] : p.sizes[0]; return m?.size && p.sizes.includes(m.size) ? m.size : 'M'; };
export const sizeOptions = p => p.sizes.map(s => `<option${String(s) === String(fit(p)) ? ' selected' : ''}>${s}</option>`).join('');
const btn = $('.hdr-bag');
function show() { if (!btn) return; const n = bag.count; $('b', btn).textContent = n; btn.setAttribute('aria-label', `Your bag, ${n} ${n === 1 ? 'piece' : 'pieces'}`); btn.classList.toggle('full', n > 0); }
export function bump() { if (REDUCE || !btn) return; $('svg', btn).animate([{ transform: 'none' }, { transform: 'translateY(5px) scale(1.16, .86)' }, { transform: 'translateY(-4px) scale(.94, 1.08)' }, { transform: 'none' }], { duration: 460, easing: 'ease-out' }); }
// The piece folds itself in half twice on the way
export function fly(ids, from) {
  if (REDUCE || !btn) return bump(); const to = btn.getBoundingClientRect(), r = from.getBoundingClientRect ? from.getBoundingClientRect() : from;
  ids.forEach((id, i) => { const im = new Image(); im.src = `img/${id}.webp`; im.alt = ''; im.className = 'flying'; const w = Math.min(260, r.width), x = r.left + r.width / 2 - w / 2, y = r.top + r.height / 2 - w / 2; im.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${w}px`; document.body.append(im); const dx = to.left + to.width / 2 - x - w / 2, dy = to.top + to.height / 2 - y - w / 2; im.animate([{ transform: 'none', offset: 0 }, { transform: `translate(${dx * .12}px,${dy * .1 - 70}px) scale(.9,.9) rotate(-5deg)`, offset: .3 }, { transform: `translate(${dx * .5}px,${dy * .5 - 60}px) scale(.45,.5) rotate(8deg)`, offset: .66 }, { transform: `translate(${dx}px,${dy}px) scale(.08,.08) rotate(0)`, offset: 1 }], { duration: 760, delay: i * 90, easing: 'cubic-bezier(.4,0,.5,1)', fill: 'both' }).finished.then(() => { im.remove(); bump(); }); });
}
addEventListener('storage', show); addEventListener('pageshow', show); show();
// Any button with data-add puts that piece in the bag
addEventListener('click', e => { const b = e.target.closest('[data-add]'); if (!b) return; const box = b.closest('[data-piece]'), s = box && $('select', box), im = box && $$('img', box)[0]; const p = piece(b.dataset.add); bag.add(p.id, s ? (p.sizes.find(x => String(x) === s.value) ?? s.value) : undefined, im || b); });
