// The tin: three slots, eight vials at most. Drag or tap.
import { $, $$, box, store, initForm, esc, plink, reduced } from './core.js';
import { VIALS, blend, nameFor } from './data.js';

const mix = store.get('mix', []), all = [...VIALS]; if (mix.length > 2) { const b = blend(mix), rgb = (c, k) => `rgb(${c.map(v => Math.round(Math.min(1, v) * k)).join()})`; all.push({ id: 'own', name: store.get('mixname', '') || nameFor(mix), col: rgb(b.lite, 235), deep: rgb(b.deep, 255), say: `Your own, ${mix.length} drops. We make a small one by hand.` }); }
const svg = v => `<svg viewBox="0 0 46 100" aria-hidden="true"><rect x="14" y="1" width="18" height="17" rx="3" fill="#2A2038"/><path d="M14 8h18" stroke="#fff" stroke-opacity=".35" stroke-width="2"/><path d="M10 18h26v66a13 13 0 0 1-26 0z" fill="#fff" fill-opacity=".55" stroke="#1F1838" stroke-width="2"/><path d="M12 34h22v50a11 11 0 0 1-22 0z" fill="${v.col}"/><path d="M12 64h22v20a11 11 0 0 1-22 0z" fill="${v.deep}" fill-opacity=".62"/><path d="M12 34h22v4H12z" fill="#fff" fill-opacity=".5"/><path d="M16 26v50" stroke="#fff" stroke-width="3.500" stroke-linecap="round" stroke-opacity=".85"/></svg>`;
const bench = $('.bench'), slots = $$('.slot'), say = $('.tin-say'), tin = $('.tin'), what = $('.post-what'), get = id => all.find(v => v.id === id);
const make = v => { const b = document.createElement('button'); b.type = 'button'; b.className = 'sv'; b.dataset.id = v.id; b.innerHTML = svg(v) + `<span>${esc(v.name)}</span>`; return b; };
bench.append(...all.map(make));
let last = '';
function paint() {
  const b = box.get().filter(get); slots.forEach((s, i) => { const v = get(b[i]), had = s.firstChild?.dataset.id; if (had === v?.id) return; s.replaceChildren(); if (v) { const q = make(v); q.setAttribute('aria-label', `Take ${v.name} out of the tin`); s.append(q); wire(q, true); if (!reduced) q.animate([{ transform: 'translateY(-46px)' }, { transform: 'translateY(5px)', offset: 0.7 }, { transform: 'none' }], { duration: 380, easing: 'ease-in' }); } });
  $$('.sv', bench).forEach(q => { const on = b.includes(q.dataset.id), v = get(q.dataset.id); q.classList.toggle('in', on); q.setAttribute('aria-pressed', on); q.setAttribute('aria-label', `${v.name}. ${v.say}`); });
  say.textContent = b.length === 3 ? 'Full. Tell us where to post it.' : last ? `${get(last).name}. ${get(last).say}` : b.length ? `${3 - b.length} more will fit.` : 'The tin is empty. Drag a vial in.'; what.textContent = b.length ? `${b.map(id => get(id).name).join(', ')}. €12 with postage.` : 'Choose at least one vial first.';
}
const put = (id, k) => { const b = box.get().filter(get); if (b.includes(id)) return; if (b.length < 3) b.push(id); else b[k ?? 2] = id; last = id; box.set(b); plink(all.findIndex(v => v.id === id) + 2); paint(); }, out = id => { last = ''; box.set(box.get().filter(x => x !== id)); paint(); };
function wire(b, inside) {
  const id = b.dataset.id; let pid = null, sx = 0, sy = 0, g = null, moved = false;
  b.addEventListener('pointerdown', e => { if (e.button) return; pid = e.pointerId; sx = e.clientX; sy = e.clientY; moved = false; });
  b.addEventListener('pointermove', e => {
    if (e.pointerId !== pid) return; if (!g) { if (Math.hypot(e.clientX - sx, e.clientY - sy) < 10) return; moved = true; try { b.setPointerCapture(pid); } catch (er) { /* synthetic */ } g = $('svg', b).cloneNode(true); g.classList.add('sghost'); document.body.append(g); b.classList.add('away'); }
    g.style.transform = `translate(${e.clientX}px,${e.clientY}px) rotate(${Math.max(-24, Math.min(24, e.movementX * 2))}deg)`; slots.forEach(s => s.classList.toggle('hot', hit(s, e)));
  });
  const up = e => { if (e.pointerId !== pid) return; pid = null; if (!g) return; g.remove(); g = null; b.classList.remove('away'); const k = slots.findIndex(s => hit(s, e)); slots.forEach(s => s.classList.remove('hot')); if (e.type === 'pointercancel') return; if (k >= 0 && !inside) put(id, k); else if (k < 0 && inside) out(id); };
  b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
  b.addEventListener('click', () => { if (moved) { moved = false; return; } if (inside || box.has(id)) out(id); else put(id); });
}
const hit = (s, e) => { const r = s.getBoundingClientRect(); return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top - 60 && e.clientY < r.bottom + 30; };
$$('.sv', bench).forEach(b => wire(b, false)); paint();
const form = $('#post-form'); initForm(form, d => {
  const b = box.get().filter(get); if (!b.length) { what.textContent = 'The tin is empty. Go up and put at least one vial in it.'; what.className = 'post-what err'; $('.bench .sv').focus(); return; }
  tin.classList.add('shut'); say.textContent = 'Shut, and ready to go.'; form.classList.add('sent'); form.innerHTML = `<h2 tabindex="-1">The lid is on</h2><p>${b.map(id => esc(get(id).name)).join(', ')}, to ${esc(d.get('name'))}, ${esc(d.get('street'))}, ${esc(d.get('city'))}. We would post it tomorrow at nine.</p><p>This is a demonstration site, so nothing was sent or charged.</p><a class="btn" href="./">Back to the sill</a>`; $('h2', form).focus(); box.set([]);
});
