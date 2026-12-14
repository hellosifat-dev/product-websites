// A flat can. Three pumps and it is a can again.
import { $, reduced, leave, psst, tink, root, worn } from './core.js';
import { FLAVOURS } from './data.js';
import { st, wake, openStage, run, glance } from './stage.js';
import { froth } from './froth.js';
let want = 1, v = 0, can = null, done = false; const b = $('.pump'), foam = froth(), h = $('#flat-h');
b.addEventListener('click', () => { if (done) return; want = Math.max(0, want - 0.34); psst(0.3, 0.1); wake(); if (can) { can.knock(0, 200); } b.textContent = want > 0.5 ? 'Again' : 'Once more'; if (want < 0.05) { want = 0; done = true; b.textContent = 'There it is'; if (can) { can.force = 3; foam.spit([can.x, can.y - can.h * 0.45], FLAVOURS[worn()], 14, 0.8); } tink(880, 0.1, 0.3); setTimeout(() => leave('./'), 1300); } });
const bar = await openStage(); if (bar) { can = bar.add(worn()); can.crush = 1; can.force = 4; const s = $('.spot'); st.on.push((dt, t) => { const r = s.getBoundingClientRect(); can.x = r.left + r.width / 2; can.y = r.top + r.height / 2; can.h = r.height; can.rx = 0.2; can.ry = -0.2 + Math.sin(t * 0.6) * 0.15; if (reduced) can.crush = want; else { v += ((want - can.crush) * 220 - v * 13) * dt; can.crush = Math.max(-0.05, can.crush + v * dt); } if (!done) can.force = can.crush > 0.5 ? 4 : 1; glance(can, dt); }); await run(); }
