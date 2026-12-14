// Worker: cuts and sews a garment away from the page.
import { sew } from './sew.js';
onmessage = (e) => { const { id, o, res } = e.data; const m = sew(o, res); postMessage({ id, m }, [m.pos.buffer, m.nor.buffer, m.ao.buffer, m.kind.buffer, m.index.buffer]); };
