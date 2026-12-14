// Starts the home page. If the 3D scene cannot run, the still picture stays and the words carry on.
import { ring } from './core.js';
import('./home.js').then((m) => m.start()).catch((e) => { document.documentElement.classList.add('still'); document.querySelector('#scene').classList.add('still'); if (!/WebGL/i.test(String(e))) console.error(e); });
void ring;
