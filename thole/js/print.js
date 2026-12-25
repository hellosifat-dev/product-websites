// What is printed on the dial and cut into the back, drawn once and read by the metal as ink.
import { THREE } from './watch.js';
const TAU = Math.PI * 2, FACE = '"Hepta Slab"', TEXT = '"Schibsted Grotesk"';
const sheet = px => { const c = document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, px, px); return [c, x]; };
const tex = c => { const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.colorSpace = THREE.NoColorSpace; return t; };
export const fontsReady = () => Promise.race([Promise.all([document.fonts.load(`600 60px ${FACE}`), document.fonts.load(`500 30px ${TEXT}`)]), new Promise(r => setTimeout(r, 1800))]).catch(() => {});
/* red: main ink, green: second ink, blue: accent ink. 33.6 mm across */
export function dialInk(small) {
  const px = small ? 1024 : 2048, [c, x] = sheet(px), k = px / 33.6; x.translate(px / 2, px / 2); x.scale(k, k); x.textAlign = 'center'; x.textBaseline = 'middle';
  const tick = (cx, cy, a, r0, r1, w, col) => { x.save(); x.translate(cx, cy); x.rotate(a); x.fillStyle = col; x.fillRect(-w / 2, -r1, w, r1 - r0); x.restore(); };
  x.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 300; i++) { const near = Math.min(i % 25, 25 - i % 25), one = i % 5 === 0; if (near < 2) continue; tick(0, 0, i / 300 * TAU, one ? 15.05 : 15.5, 15.95, one ? 0.11 : 0.05, '#f00'); }
  x.font = `600 .92px ${FACE}`; x.fillStyle = '#f00'; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, m = i * 5 || 60, flip = i > 3 && i < 9; x.save(); x.rotate(a); x.translate(0, -15.45); if (flip) x.rotate(Math.PI); x.fillText(String(m), 0, 0.04); x.restore(); }
  x.font = `600 2.5px ${FACE}`; x.fillText('Thole', 0, -6.7); x.font = `500 .86px ${TEXT}`; x.fillText('Dundee', 0, -4.85);
  for (let i = 0; i < 60; i++) { const five = i % 5 === 0; tick(0, 7, i / 60 * TAU, five ? 2.95 : 3.3, 3.62, five ? 0.1 : 0.05, '#f00'); }
  x.font = `600 .78px ${FACE}`; for (const [m, a] of [[60, 0], [15, 1], [30, 2], [45, 3]]) x.fillText(String(m), Math.sin(a * TAU / 4) * 2.38, 7 - Math.cos(a * TAU / 4) * 2.38);
  return tex(c);
}
export function backInk(words = '', small) {
  const px = small ? 1024 : 2048, [c, x] = sheet(px), k = px / 34; x.translate(px / 2, px / 2); x.scale(k, k); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const ring = (t, r, a0, font, sp, low) => { x.font = font; const w = [...t].map(ch => x.measureText(ch).width + sp), sum = w.reduce((a, b) => a + b, 0); let s = -sum / 2; [...t].forEach((ch, i) => { const a = (s + w[i] / 2) / r; s += w[i]; x.save(); if (low) { x.rotate(a0 - a); x.translate(0, r); } else { x.rotate(a0 + a); x.translate(0, -r); } x.fillText(ch, 0, 0); x.restore(); }); };
  ring('Thole, made in Dundee', 15.0, 0, `600 1.35px ${FACE}`, 0.16); ring(words || 'Wind me every morning', 15.0, 0, `600 1.35px ${FACE}`, 0.16, true); return tex(c);
}
