// Four cans on a shelf. Knock one and it lands in its own section further down.
import { $, $$, reduced, phone, clamp, drag, tink, root } from './core.js';
import { FLAVOURS } from './data.js';
import { st, wake, openStage, run, glance } from './stage.js';

const slots = $$('.slot'), secs = $$('.fl'), say = $('.s-say'), SAID = ['It is fine. It landed on its pride.', 'It has started complaining already.', 'It did that on purpose.', 'It made no sound at all. Typical.'];
const cans = []; const jump = i => { secs[i].scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); };
slots.forEach((b, i) => { b.addEventListener('click', () => { say.textContent = `${FLAVOURS[i].name}. ${SAID[i]}`; tink(300 + i * 90, 0.14, 0.4); const c = cans[i]; if (c) { c.knock(900, -900, 5); c.p = 0.5; setTimeout(() => { c.p = 0; }, 900); } setTimeout(() => jump(i), reduced || !c ? 0 : 420); }); b.addEventListener('pointerenter', e => { const c = cans[i]; if (c && e.pointerType === 'mouse') { c.knock((e.movementX || 4) * 30 + 260 * Math.sign(e.movementX || 1), 0, 0.8); tink(1200 + i * 120, 0.025, 0.09); wake(); } }); });
const bar = await openStage();
if (bar) {
  FLAVOURS.forEach((f, i) => cans.push(Object.assign(bar.add(i), { at: 'shelf', yaw: 0, spin: 0, ry: -0.12 + i * 0.08 })));
  secs.forEach((s, i) => drag($('.fl-can', s), { move: dx => { cans[i].yaw += dx * 0.011; cans[i].spin = dx * 0.35; cans[i].knock(dx * 5); wake(); } }));
  st.on.push((dt, t) => {
    cans.forEach((c, i) => {
      const top = secs[i].getBoundingClientRect().top, on = top < innerHeight * (c.at === 'shelf' ? 0.52 : 0.7), want = on ? 'fl' : 'shelf', r = (on ? $('.fl-can', secs[i]) : slots[i]).getBoundingClientRect(), h = Math.min(r.height * (on ? 0.94 : 0.97), r.width * (on ? 1.3 : 1.7)), x = r.left + r.width / 2, y = on ? r.top + r.height / 2 : r.bottom - h * 0.5;
      if (want !== c.at) { if (c.y !== undefined && st.t > 0.3 && !reduced) { c.oy = clamp(c.y + c.oy - y, -innerHeight * 1.1, innerHeight); c.ox = clamp(c.x - x, -600, 600); c.vr += i % 2 ? 4 : -4; } c.at = want; }
      c.x = x; c.y = y; c.h = h; c.rx = on ? 0.16 : 0.06; c.yaw += c.spin * dt; c.spin *= Math.exp(-dt * 2.4); if (Math.abs(c.spin) < 0.4) { const home = Math.round(c.yaw / 6.2832) * 6.2832; c.yaw += (home - c.yaw) * Math.min(1, dt * 1.4); } c.ry = c.yaw + Math.sin(t * 0.6 + i * 2) * 0.16; c.shadow = 1; glance(c, dt);
    });
  });
  await run();
}
