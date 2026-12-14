// The page that is not there: a chair in pieces, and a button that does something about it.
import { $, look, reduced, spin } from './core.js';
import { World, THREE, hasGL, damp } from './world.js';
import { Piece } from './pieces.js';
import { Eye, phone } from './eye.js';
if (hasGL()) {
  const W = new World($('#c'), { shadow: 1.6 }); window.__w = W; W.setWood(look.wood, true); W.setCloth(look.cloth, true); const P = new Piece('chair', W); W.scene.add(P.root); let u = reduced ? 1 : 0, to = 1; const b = $('#fix'), flip = () => { to = to ? 0 : 1; b.textContent = to ? 'Put it back together' : 'Knock it apart again'; W.wake(); }; b.addEventListener('click', flip);
  const shot = () => { const m = phone.matches; return { t: new THREE.Vector3(0, .46, 0), w: .9 + u * .55, h: .95 + u * .3, az: 30 + u * 14, el: 14, x: m ? 0 : .42, y: m ? -.4 : 0, fw: m ? .86 : .52, fh: m ? .44 : .78, hour: 16 }; }, eye = new Eye(W, shot()), sp = spin($('#stage'), W, { tap: flip });
  W.onTick((dt) => { u = damp(u, to, reduced ? 1e3 : 3.6, dt); const z = Math.abs(u - to) > .002; P.open(u); P.root.rotation.y = damp(P.root.rotation.y, sp.yaw, 12, dt); return eye.tick(dt, shot(), 5) || z || Math.abs(P.root.rotation.y - sp.yaw) > .002; });
} else $('#fix').hidden = true;
