// The tenement with the front wall off.
import { $, $$, SLOTS, money, person, piece, esc, setWho, who, reduced, small, lookLink } from './core.js';
import { outfitPrice } from './data.js';
import { THREE, view, lights, canGL, go } from './stage.js';
import { makePerson } from './person.js';
import { room as photo, stair as close, ashlar } from './rooms.js';
const I = '#33101f', st = `stroke="${I}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`, R = (x, y, w, h, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${st}/>`, L = (d, f = 'none') => `<path d="${d}" fill="${f}" ${st}/>`, C = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${st}/>`;
const win = (x, y, c) => R(x, y, 84, 104, '#fff6ea') + R(x + 8, y + 8, 68, 88, c) + L(`M${x + 8} ${y + 52}h68`);
const room = (wall, stripe, floor) => `<rect width="420" height="320" fill="${wall}"/>` + (stripe ? Array.from({ length: 11 }, (_, i) => `<rect x="${i * 40}" width="18" height="260" fill="${stripe}"/>`).join('') : '') + R(-4, 252, 428, 14, '#fff6ea') + R(-4, 266, 428, 60, floor);
const ROOMS = {
  // a crane out of the window, and the washing
  yusra: room('#7cc2f8', '', '#c98a55') + win(34, 92, '#d8edff') + L('M58 188v-72h42M58 124l26-8M92 116v22') + L('M-4 30q120 46 230 10t200 0') + R(96, 46, 28, 38, '#ff6a1f') + R(290, 32, 28, 38, '#fff6ea') + R(336, 30, 28, 38, '#e8384f') + R(290, 150, 108, 102, '#ffcb45') + R(300, 160, 88, 24, '#fff0c2') + R(300, 192, 88, 24, '#fff0c2'),
  // a hive, indoors
  bo: room('#c9eca9', '#b7e28f', '#a86a3c') + win(312, 44, '#ffe9a8') + R(34, 168, 92, 28, '#ffcf52') + R(34, 196, 92, 28, '#ffb92e') + R(34, 224, 92, 28, '#ffcf52') + L('M26 168h108l-12-16H38z', '#fff6ea') + [[60, 120], [122, 104], [44, 84], [140, 136]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="9" ry="6" fill="#ffc61a" ${st}/>`).join('') + L('M338 236c-10-34 6-54 18-68 8 18 26 38 12 68z', '#3f9a4a') + R(328, 226, 54, 28, '#f47fb2'),
  // the piano
  suhani: room('#82d9c5', '#73ccb7', '#8a4a3a') + R(262, 140, 138, 112, '#5a2438') + R(254, 188, 154, 16, '#fff6ea') + Array.from({ length: 11 }, (_, i) => `<rect x="${262 + i * 13}" y="188" width="6" height="9" fill="${I}"/>`).join('') + R(274, 150, 114, 28, '#7a3550') + win(40, 70, '#fff3c4') + C(330, 84, 30, '#fff6ea') + L('M330 84V64M330 84l14 8'),
  // the sofa, and a map of the N2
  kenna: room('#ab9dff', '#9d8df7', '#6d4a7a') + R(24, 186, 130, 66, '#e2558c') + R(12, 200, 28, 52, '#ff7fb0') + R(138, 200, 28, 52, '#ff7fb0') + R(28, 78, 112, 66, '#fff6ea') + L('M38 128c20-40 40 10 58-20s26 6 34-12') + R(330, 70, 60, 182, '#ffcb45') + L('M340 90h40M340 112h40M340 134h40') + C(360, 48, 18, '#e8432e'),
  // the bath, a lifebelt, towels
  morag: room('#ffb39c', '', '#3f8fae') + win(300, 34, '#8fd0ff') + L('M262 186h146q-4 60-34 62h-78q-32-2-34-62z', '#fff6ea') + L('M392 186v-34h-18') + C(80, 96, 34, '#fff6ea') + C(80, 96, 15, '#ffb39c') + L('M80 62v19M80 111v19M46 96h19M95 96h19') + L('M20 164h130') + R(32, 164, 30, 52, '#1c5fd0') + R(72, 164, 28, 44, '#ffd84a') + R(110, 164, 28, 56, '#e9583a'),
  // the oven, flour, two loaves
  tomek: room('#ffdf8a', '#ffd567', '#b5523a') + R(282, 128, 120, 124, '#c9ccde') + R(294, 168, 96, 62, '#2a1430') + L('M304 222c8-18 20-18 28 0zM346 222c8-18 20-18 28 0z', '#f0a24a') + C(302, 148, 7, '#e8432e') + C(328, 148, 7, '#fff') + L('M16 252v-70q32-18 64 0v70z', '#fff6ea') + L('M62 252v-54q32-16 62 0v54z', '#f2e3c8') + L('M20 116h130') + L('M36 116c0-28 40-28 40 0zM92 116c0-32 44-32 44 0z', '#e89a3c'),
};
const order = ['yusra', 'bo', 'suhani', 'kenna', 'morag', 'tomek'], flats = $('#h-flats');
const flat = (id) => `<button type="button" class="flat" data-id="${id}" aria-pressed="false"><svg viewBox="0 0 420 320" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${ROOMS[id]}</svg><span class="nm">${person(id).first}</span></button>`;
const stair = (f) => `<div class="stair" aria-hidden="true"><svg viewBox="0 0 110 320" preserveAspectRatio="none"><rect width="110" height="320" fill="#ffb9c8"/><rect y="150" width="110" height="170" fill="#127a5e"/><rect y="142" width="110" height="9" fill="#ffe27a"/>${f < 2 ? L('M-4 324v-40h22v-38h22v-38h22v-38h22v-38h30v190z', '#8d7a92') : L('M28 284V160h54v124z', '#e2558c') + L('M-4 324v-40h118v40z', '#8d7a92')}</svg></div>`;
flats.innerHTML = [0, 1, 2].map((f) => flat(order[f * 2]) + stair(f) + flat(order[f * 2 + 1])).join('');
let cur = ''; const cast = {};
function knock(id, first) {
  cur = id; const p = setWho(id); $$('.flat').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === id)));
  for (const k in cast) { const a = cast[k]; if (k === id) { a.strike(first ? p.pose : 'wave', 9).smile('laugh'); if (!first && !reduced) a.jump(1.4); setTimeout(() => { if (cur === k) a.strike(a.p.pose).smile(); }, 1100); } else a.strike('quiet', 6).smile(); }
  $('#h-who').innerHTML = `<div><h2>${esc(p.name)}</h2><p>Flat ${p.flat}. Aged ${p.age}, ${esc(p.job)}. Size ${p.size}, ${p.tall} cm tall.</p><p class="q">“${esc(p.says)}”</p><p>${esc(p.quirk)}</p><p class="row go"><a class="btn" href="${lookLink(p.id, p.wears)}">Raid the wardrobe</a></p></div><div><p><b>Everything ${p.first} has on comes to ${money(outfitPrice(p.wears))}</b></p><div class="strip">${SLOTS.map((s) => piece(p.wears[s])).map((d) => `<a href="piece.html?id=${d.id}"><img src="img/${d.id}-0.webp" width="400" height="400" alt=""><h3>${esc(d.name)}</h3><p>${money(d.price)}</p></a>`).join('')}</div></div>`;
}
flats.addEventListener('click', (e) => { const b = e.target.closest('.flat'); if (b) knock(b.dataset.id); });
if (canGL()) {
  const cv = $('.wall canvas'), scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 30), boxes = {}; cam.position.set(0, 0, 12); lights(scene, { size: 5, at: [0, 0, 0] }); let pt = [0, 0], U = 1;
  for (const id of order) { const a = cast[id] = makePerson(id); a.strike('quiet').snap(); scene.add(a.group); }
  // each flat becomes a photograph of the real room, taken once at the size it is shown
  const shoot = async () => { for (const b of document.querySelectorAll('.flat')) { const k = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(b.clientWidth * k), h = Math.round(b.clientHeight * k); if (!w || !h || (b.shot && Math.abs(b.shot - w) / w < 0.2)) continue; b.shot = w; const u = await photo(b.dataset.id, w, h); if (!u) return; let i = b.querySelector('img.ph'); if (!i) { i = new Image(); i.className = 'ph'; i.alt = ''; b.prepend(i); } i.src = u; b.classList.add('real'); await new Promise((r) => setTimeout(r, 30)); }
    for (const [f, b] of [...document.querySelectorAll('.stair')].entries()) { const k = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(b.clientWidth * k), h = Math.round(b.clientHeight * k); if (!w || !h || (b.shot && Math.abs(b.shot - w) / w < 0.2)) continue; b.shot = w; const u = await close(f === 2, w, h); if (!u) return; let i = b.querySelector('img.ph'); if (!i) { i = new Image(); i.className = 'ph'; i.alt = ''; b.prepend(i); } i.src = u; b.classList.add('real'); } };
  document.querySelector('.wall').style.borderImage = `url(${ashlar()}) 40 round`; document.querySelector('.tenement').classList.add('real');
  setTimeout(shoot, 60); let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(shoot, 400); });
  addEventListener('pointermove', (e) => { const r = cv.getBoundingClientRect(); pt = [e.clientX - r.left, e.clientY - r.top]; }, { passive: true });
  view(cv, { scene, camera: cam, live: true, px: small ? 1.3 : 1.7, resize(v) {
    const r = cv.getBoundingClientRect(), f = $$('.flat').map((b) => [b.dataset.id, b.getBoundingClientRect()]), fh = f[0][1].height; U = (fh * (small ? 0.68 : 0.76)) / 1.98; cam.right = v.cw / 2 / U; cam.left = -cam.right; cam.top = v.ch / 2 / U; cam.bottom = -cam.top; cam.updateProjectionMatrix();
    for (const [id, b] of f) { const x = b.left + b.width * 0.52 - r.left, y = b.bottom - r.top - fh * 0.06; boxes[id] = [x, y]; cast[id].group.position.set((x - v.cw / 2) / U, (v.ch / 2 - y) / U, 0); }
  }, tick(t, dt) { for (const id of order) { const a = cast[id], b = boxes[id], me = id === cur; a.look(me ? (pt[0] - b[0]) / 260 : Math.sin(t * 0.3 + b[0]) * 0.8, me ? -(pt[1] - b[1] + a.b.headY * U) / 260 : 0); a.update(t, dt); } } }); go();
} else {
  // no 3D: the same rooms, kept as photographs, with each neighbour standing in theirs
  for (const b of document.querySelectorAll(".flat")) { const i = new Image(); i.className = "ph"; i.alt = ""; i.src = `img/r-${b.dataset.id}.webp`; const m = new Image(); m.className = "nogl-person"; m.alt = ""; m.src = `img/p-${b.dataset.id}.webp`; m.style.cssText = "height:72%;bottom:4%"; b.prepend(i); b.append(m); b.classList.add("real"); }
  [...document.querySelectorAll(".stair")].forEach((b, f) => { const i = new Image(); i.className = "ph"; i.alt = ""; i.src = `img/s-${f === 2 ? 1 : 0}.webp`; b.prepend(i); b.classList.add("real"); });
  document.querySelector(".wall").style.borderImage = `url(${ashlar()}) 40 round`; document.querySelector(".tenement").classList.add("real");
}
knock(who(), true);
