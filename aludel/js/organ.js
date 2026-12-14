// The organ: twelve vials round an empty bottle. Tap one for a drop, or pick it up and pour.
import { $, $$, reduced, phone, clamp, store, plink, retone } from './core.js';
import { NOTES, MAX_DROPS, blend, nameFor, advice, note } from './data.js';
import { show, act, touch } from './show.js';

const START = ['fig', 'fig', 'slate', 'violet', 'fig', 'orange', 'honey', 'slate', 'orange'];
const VIAL = c => `<svg viewBox="0 0 48 104" aria-hidden="true"><rect x="17" y="1" width="14" height="15" rx="3" fill="#8A5230"/><path d="M15 14h18v10c0 5 9 8 9 18v46a13 13 0 0 1-13 13H19A13 13 0 0 1 6 88V42c0-10 9-13 9-18z" fill="#fff" fill-opacity=".42" stroke="#fff" stroke-opacity=".9" stroke-width="1.6"/><path d="M8 52h32v36a11 11 0 0 1-11 11H19A11 11 0 0 1 8 88z" fill="${c}"/><path d="M8 52h32v5H8z" fill="#fff" fill-opacity=".35"/><path d="M12.500 44v42" stroke="#fff" stroke-width="3.500" stroke-linecap="round" stroke-opacity=".75"/></svg>`;

export function initOrgan(el) {
  let drops = store.get('mix', null) || [...START], named = store.get('mixname', ''), flask = null, mouth = [0, 0, 100], env = [2, 2, 0], timer = 0;
  const list = { name: $('.o-name', el), n: $('.o-n', el), price: $('.o-price', el), say: $('.o-say', el), bars: $$('.o-bars i', el) };
  $$('.vial', el).forEach(b => { const n = note(b.dataset.id); b.insertAdjacentHTML('afterbegin', VIAL(n.col)); b.insertAdjacentHTML('beforeend', '<b></b>'); });

  const title = () => named || nameFor(drops);
  function paint() {
    const b = blend(drops), c = {}; drops.forEach(d => { c[d] = (c[d] || 0) + 1; });
    if (flask) { flask.set({ ...b, level: b.n ? 0.12 + b.n / MAX_DROPS * 0.82 : -0.05 }); clearTimeout(timer); timer = setTimeout(() => { flask.lines = b.n ? title().split(' ').slice(0, 2).map(s => s.slice(0, 12)) : ['']; flask.small = b.n ? 'Mixed by you' : ''; flask.print = b.n ? 1 : 0; touch(); }, 350); }
    list.n.textContent = b.n; list.price.textContent = b.n ? `€${b.price}` : '€0'; list.say.textContent = advice(drops); if (document.activeElement !== list.name) list.name.value = b.n ? title() : ''; list.bars.forEach((i, k) => { i.style.setProperty('--v', b.w[k]); });
    $$('.vial', el).forEach(v => { const n = c[v.dataset.id] || 0; $('b', v).textContent = n || ''; v.setAttribute('aria-label', `${note(v.dataset.id).name}, ${n} ${n === 1 ? 'drop' : 'drops'} in the bottle. Add one.`); });
    env = b.n ? b.env : [0, 0, 0]; retone(el, (b.n && b.w[3] > 0.55) ? 'dark' : 'light'); $$('.o-undo', el).forEach(u => { u.disabled = !b.n; }); store.set('mix', drops); touch(); el.dispatchEvent(new CustomEvent('mix', { detail: { drops, name: title(), ...b } }));
  }
  function land(id) { if (drops.length >= MAX_DROPS) { list.say.textContent = 'The bottle is full. Take a drop back or pour some out.'; return false; } drops.push(id); plink(NOTES.findIndex(n => n.id === id)); if (flask) { flask.push((Math.random() - 0.5) * 2.4, 0.6); } paint(); return true; }
  function fall(id, x, y) {
    if (drops.length >= MAX_DROPS) { land(id); return; }
    const r = el.getBoundingClientRect(), tx = mouth[0] + r.left, ty = mouth[1] + r.top; if (reduced || !flask) { land(id); return; }
    const d = document.createElement('i'); d.className = 'drop'; d.style.background = note(id).col; document.body.append(d); const up = Math.min(y, ty) - 70;
    d.animate([{ transform: `translate(${x}px,${y}px) scale(.4)` }, { transform: `translate(${(x + tx) / 2}px,${up}px) scale(1)`, easing: 'cubic-bezier(.5,0,.9,.6)', offset: 0.5 }, { transform: `translate(${tx}px,${ty}px) scale(.8,1.2)`, easing: 'linear', offset: 0.86 }, { transform: `translate(${tx}px,${ty + mouth[2] * 0.3}px) scale(.5,1.4)`, opacity: 0.2 }], { duration: 620, easing: 'cubic-bezier(.2,.6,.5,1)' }).onfinish = () => { d.remove(); land(id); };
  }
  // pick up, carry, pour
  $$('.vial', el).forEach(v => {
    const id = v.dataset.id; let pid = null, sx = 0, sy = 0, ghost = null, pour = 0, carried = false; v.style.touchAction = 'pan-x';
    const stop = () => { clearInterval(pour); pour = 0; };
    v.addEventListener('pointerdown', e => { if (e.button) return; pid = e.pointerId; sx = e.clientX; sy = e.clientY; carried = false; });
    v.addEventListener('pointermove', e => {
      if (e.pointerId !== pid) return;
      if (!ghost) { if (Math.hypot(e.clientX - sx, e.clientY - sy) < 12) return; try { v.setPointerCapture(pid); } catch (er) { /* synthetic */ } carried = true; ghost = $('svg', v).cloneNode(true); ghost.classList.add('ghost'); document.body.append(ghost); v.classList.add('away'); }
      const r = el.getBoundingClientRect(), mx = mouth[0] + r.left, my = mouth[1] + r.top, near = Math.abs(e.clientX - mx) < mouth[2] * 0.34 && e.clientY < my + mouth[2] * 0.42; const side = e.clientX < mx ? 1 : -1;
      ghost.style.transform = near ? `translate(${mx - side * 46}px,${my - 46}px) rotate(${side * 118}deg)` : `translate(${e.clientX}px,${e.clientY}px) rotate(${clamp((e.clientX - sx) * 0.08, -20, 20)}deg)`;
      if (near && !pour) { land(id); pour = setInterval(() => { if (!land(id)) stop(); }, 230); } else if (!near) stop();
    });
    const up = e => { if (e.pointerId !== pid) return; pid = null; stop(); if (ghost) { ghost.remove(); ghost = null; v.classList.remove('away'); } };
    v.addEventListener('pointerup', up); v.addEventListener('pointercancel', up);
    v.addEventListener('click', e => { if (carried) { carried = false; e.preventDefault(); return; } const r = v.getBoundingClientRect(); v.animate?.(reduced ? [] : [{ transform: 'none' }, { transform: 'translateY(-14px) rotate(16deg)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' }); fall(id, r.left + r.width / 2, r.top + 8); });
  });
  $('.o-undo', el).addEventListener('click', () => { drops.pop(); flask?.push(1.2); paint(); });
  $('.o-clear', el).addEventListener('click', () => { drops = []; named = ''; store.set('mixname', ''); flask?.push(5); paint(); });
  list.name.addEventListener('input', () => { named = list.name.value.trim().slice(0, 24); store.set('mixname', named); paint(); });
  list.name.addEventListener('blur', () => paint());

  if (show.stage) {
    flask = new show.Flask(blend(drops)); let ry = 0.1, vr = 0, gx = null;
    const well = $('.o-well', el); well.style.touchAction = 'pan-y';
    well.addEventListener('pointerdown', e => { gx = e.clientX; well.setPointerCapture(e.pointerId); }); well.addEventListener('pointermove', e => { if (gx === null) return; const d = e.clientX - gx; gx = e.clientX; vr += d * 0.05; flask.push(d * 0.06); touch(); }); for (const n of ['pointerup', 'pointercancel']) well.addEventListener(n, () => { gx = null; });
    act(el, (r, dt) => {
      const ph = phone(), w = r.width, h = r.height, bh = ph ? Math.min(h * 0.42, 380) : Math.min(h * 0.66, w * 0.5), x = w * 0.5, y = ph ? Math.min(h * 0.14, 110) + bh : h * 0.80;
      vr *= Math.exp(-dt * 4); ry += vr * dt; ry += (0.1 - ry) * Math.min(1, dt * 1.2); flask.step(dt); mouth = [x, y - bh * 0.83, bh];
      return { env, sill: ph ? 1 - (y - bh * 0.03 + 14) / h : 0.24, flasks: [{ x, y, h: bh, ry, st: flask, open: true }] };
    });
  }
  paint(); flask && Object.assign(flask.cur, structuredClone(flask.goal));
  return { get drops() { return drops; }, get name() { return title(); }, flask: () => flask, set(d) { drops = d; paint(); }, fall: id => { const v = $(`.vial[data-id="${id}"]`, el), r = v.getBoundingClientRect(); fall(id, r.left + r.width / 2, r.top); } };
}
