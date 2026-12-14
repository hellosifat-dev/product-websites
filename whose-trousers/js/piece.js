// One piece of clothing, on whoever you like.
import { $, $$, PEOPLE, SIZES, SLOTS, money, person, piece, esc, setWho, store, addToBag, lookLink, fail } from './core.js';
import { faces, solo } from './bits.js';
const q = new URLSearchParams(location.search), d = piece(q.get('id') || 'terminus-trousers'); let way = Math.min(2, Math.max(0, Math.round(+q.get('way')) || 0)), on = person(q.get('who') || d.who).id, sz = store.get('size', person(on).size), S = null;
document.title = `${d.name} | Whose Trousers`; $('#p-name').textContent = d.name; $('#p-price').textContent = money(d.price); $('#p-long').textContent = d.long; $('#p-whose').textContent = `Belongs to ${person(d.who).first}, mostly`; $('#p-made').innerHTML = d.made.map((m) => `<li>${esc(m)}</li>`).join('');
const wears = (id) => ({ ...person(id).wears, [d.slot]: d.id }), ways = () => ({ [d.slot]: way });
$('#p-ways').innerHTML = d.ways.map((w, i) => `<button type="button" data-w="${i}" style="--c:${w.hex}" aria-label="${esc(w.name)}"></button>`).join('');
$('#p-sizes').innerHTML = SIZES.map((s) => `<button type="button" data-s="${s.id}" aria-label="Size ${s.id}, chest ${s.fits[0]} to ${s.fits[1]} cm">${s.id}</button>`).join('');
const verdict = { morag: ['I could swim in this. I have, actually.', 'A bit dry for my taste, but go on.'], kenna: ['Hold tight. That’s the one.', 'I’d wear it. I probably have.'], suhani: ['In tune. Don’t touch anything.', 'A shade flat on the left. I like it.'], tomek: ['I’m fine. It’s the onions.', 'It fits! Everybody come and look!'], bo: ['The bees have no objection.', 'Mm. Slow down. Yes.'], yusra: ['Where do I put the sandwich?', 'It’ll hold in a force six.'] };
const press = (sel, k, v) => $$(sel + ' button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset[k] === String(v))));
function draw() { const p = setWho(on); $('#p-way').textContent = d.ways[way].name; press('#p-ways', 'w', way); press('#p-sizes', 's', sz); press('#p-who', 'id', on); $('#p-says').textContent = `${p.first}: “${verdict[on][d.who === on ? 0 : 1]}”`; $('#p-mix').href = lookLink(on, wears(on), ways()); }
faces($('#p-who'), on, (id) => { if (id === on) return; on = id; S?.put(on, wears(on), ways()); draw(); });
$('#p-ways').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; way = +b.dataset.w; S?.a.wear(d.slot, d.id, way); S?.a.jump(1); draw(); });
$('#p-sizes').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; sz = b.dataset.s; store.set('size', sz); draw(); });
$('#p-add').addEventListener('click', () => { addToBag([{ id: d.id, way, sz }]); if (!S) return; const a = S.a; a.strike('cheer', 9).smile('laugh'); a.jump(2.4); setTimeout(() => a.strike(a.p.pose).smile(), 1300); });
$('#p-find').addEventListener('click', (e) => { const f = $('#finder'); f.hidden = !f.hidden; e.currentTarget.setAttribute('aria-expanded', String(!f.hidden)); if (!f.hidden) $('#f-c').focus(); });
$('#finder').addEventListener('submit', () => {
  const c = $('#f-c'), w = $('#f-w'), n = (i) => parseFloat(i.value.replace(',', '.')), ok = [fail(c, n(c) >= 60 && n(c) <= 160 ? '' : 'A number from 60 to 160'), fail(w, n(w) >= 50 && n(w) <= 150 ? '' : 'A number from 50 to 150')]; if (ok.includes(false)) { (ok[0] ? w : c).focus(); return; }
  const at = (v, k) => { const i = SIZES.findIndex((s) => v < s[k][1]); return i < 0 ? 4 : i; }, i = d.slot === 'bottom' ? at(n(w), 'waist') : Math.max(at(n(c), 'fits'), at(n(w), 'waist') - 1); sz = SIZES[i].id; store.set('size', sz);
  const lend = PEOPLE.filter((p) => p.size === sz).map((p) => p.first); $('#f-a').textContent = lend.length ? `Size ${sz}. You can borrow from ${lend.join(' and ')}.` : `Size ${sz}. Nobody here is a ${sz}, so nobody will borrow it.`; draw();
});
$('#p-also').textContent = `${person(d.who).first} wears it with`; $('#p-strip').innerHTML = SLOTS.filter((s) => s !== d.slot).map((s) => piece(person(d.who).wears[s])).map((p) => `<a href="piece.html?id=${p.id}"><img src="img/${p.id}-0.webp" width="400" height="400" alt="" loading="lazy"><h3>${esc(p.name)}</h3><p>${money(p.price)}</p></a>`).join('');
draw(); S = solo($('#p-look canvas'), { who: on, wears: wears(on), ways: ways(), grab: $('#p-look .grab'), fill: 1.22, foot: 0.15 });
