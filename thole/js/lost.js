// A page that is not there: the watch has stopped at four minutes past four.
import { $, root, store, phone } from './core.js';
import { Stage, BASE } from './stage.js';
import { DIALS, by } from './data.js';
const d = by(DIALS, store.get('dial', 'marmalade')); root.style.setProperty('--ground', d.ground); const stage = await Stage.open($('#bench'));
if (stage) { stage.floor(d.ground); stage.frozen = 4 * 3600 + 4 * 60; const set = () => { stage.want = { ...BASE, ...(phone() ? { y: 0.2, s: 0.5, rz: 0.1 } : { x: 0.23, s: 0.74, rx: -0.1, ry: -0.2, rz: 0.12 }) }; }; set(); stage.at = { ...stage.want }; addEventListener('resize', set); stage.grab($(".sec")); window.stage = stage; stage.run(); }
