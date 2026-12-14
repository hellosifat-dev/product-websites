// Evening. The magazine on the table closes itself, the candle takes over, and the card in the back tears out.
import { $, onFrame, onScreen, kick, REDUCE, lerp, wireForm, store } from './core.js';
const foot = $('.foot'), stage = $('.foot-stage'), blow = $('.blow'); let mag = null, home = null, live = false, near = false, lit = 1, was = 0;
// On the home page the same magazine is carried down here; elsewhere it is made when you get near the end
export function evening(m, from, at) { mag = m; home = { el: from, at }; if (near) enter(true); }
async function make() {
  if (mag || home) return; try { const { Magazine } = await import('./mag.js'); await Promise.all([document.fonts.load('80px "Rozha One"'), document.fonts.load('500 30px "Red Hat Text"')]); const c = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true'); stage.prepend(c); mag = new Magazine(c, { wake: kick }); mag.canvas = c; await mag.warm(0); mag.outfit(2); if (near) enter(true); } catch { mag = null; }
}
function enter(v) {
  if (!mag || v === live) return; live = v;
  if (v) { if (home) { mag.away = true; was = home.at(); stage.prepend(mag.canvas); mag.resize(); } mag.evening = .25; mag.pos = home ? Math.max(1, was) : 2; mag.aim = mag.pos; mag.held = mag.worn = null; mag.drag = false; mag.outfit(mag.pos); setTimeout(() => { if (live && mag) { mag.aim = 0; kick(); } }, REDUCE ? 0 : 700); if (REDUCE) mag.pos = mag.aim = 0; foot.classList.add('live'); } else if (home) { home.el.prepend(mag.canvas); mag.evening = 0; mag.resize(); mag.pos = mag.aim = was; mag.away = false; }
  kick();
}
if (foot) {
  if (location.pathname.replace(/index\.html$/, '').endsWith('/') && $('.table')) home = { el: null, at: () => 0 };
  onScreen(foot, v => { if (v) make(); }, '120% 0px'); onScreen(stage, v => { near = v; enter(v); }, '0px');
  onFrame(now => { if (!live || !mag) return false; mag.evening = lerp(mag.evening, lit ? .92 : 1.14, .03); mag.candleOut = !lit; return mag.render(now); });
  blow.onclick = () => { lit ^= 1; foot.classList.toggle('out', !lit); blow.textContent = lit ? 'Blow out the candle' : 'Light the candle'; kick(); };
  const card = $('.sub-card'), f = $('form', card); if (store.get('sub', 0)) card.classList.add('torn');
  wireForm(f, () => { store.set('sub', 1); card.classList.add('tearing'); setTimeout(() => card.classList.add('torn'), REDUCE ? 0 : 900); });
}
