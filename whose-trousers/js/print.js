// Prints the cloth: one small picture per garment, with pockets, stitches, folds and patterns drawn in ink.
import { INK } from './data.js';
import { MAIN, LIMB } from './cut.js';
const W = 1024, H = 512;
// stitching and shadow, not outline: a dark brown laid thinly over the cloth so it takes the cloth's colour
const ink = (a) => `rgba(28,18,12,${(a * 0.42).toFixed(3)})`;
export function print(piece, way) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), c = piece.ways[way].c;
  const area = ([a, b]) => (w, h, fn) => { g.save(); g.beginPath(); g.rect((a - 0.012) * W, 0, (b - a + 0.024) * W, H); g.clip(); g.translate(a * W, 0); g.scale(((b - a) * W) / w, H / h); g.lineJoin = 'round'; g.lineCap = 'round'; fn(g); g.restore(); };
  const k = {
    main: area(MAIN), limb: area(LIMB),
    fill(col) { g.fillStyle = col; g.fillRect(0, 0, W, H); },
    lining(col) { this.in = col; },
    ink(g, lines, w = 0.5, a = 1) { g.strokeStyle = ink(a); g.lineWidth = w; g.beginPath(); for (const [x, y, X, Y] of lines) { g.moveTo(x, y); g.lineTo(X, Y); } g.stroke(); },
    box(g, x, y, w, h, l = 0.5, a = 1) { g.strokeStyle = ink(a); g.lineWidth = l; g.strokeRect(x, y, w, h); },
    dash(g, lines, col) { g.save(); g.strokeStyle = col; g.lineWidth = 0.45; g.setLineDash([1.1, 0.9]); g.lineCap = 'butt'; g.beginPath(); for (const [x, y, X, Y] of lines) { g.moveTo(x, y); g.lineTo(X, Y); } g.stroke(); g.restore(); },
    dot(g, x, y, r, col, l = 0) { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); if (l) { g.strokeStyle = ink(0.9); g.lineWidth = l; g.stroke(); } },
    // creases: ink strokes that are thick in the middle and end in nothing
    folds(g, lines, w = 1) { g.fillStyle = ink(0.5); for (const [x, y, X, Y] of lines) { const dx = X - x, dy = Y - y, l = Math.hypot(dx, dy) || 1, nx = (-dy / l) * w * 0.45, ny = (dx / l) * w * 0.45, mx = (x + X) / 2, my = (y + Y) / 2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(mx + nx * 2.2, my + ny * 2.2, X, Y); g.quadraticCurveTo(mx + nx * 0.2, my + ny * 0.2, x, y); g.fill(); } },
  };
  k.fill('#ffffff'); if (piece.paint) piece.paint(k, c);
  g.fillStyle = '#ffffff'; g.fillRect(W * 0.968, 0, W * 0.04, H); if (k.in) { g.fillStyle = k.in; g.fillRect(W * 0.968, H * 0.86, W * 0.04, H * 0.14); }
  return cv;
}
// the long johns everybody wears underneath
export function printJohns([a, b]) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const g = cv.getContext('2d'); g.fillStyle = a; g.fillRect(0, 0, 512, 256); g.fillStyle = b; for (let y = 6; y < 256; y += 17) g.fillRect(0, y, 496, 6.5);
  const x = ((MAIN[0] + MAIN[1]) / 2) * 512; g.fillStyle = a; g.fillRect(x - 9, 0, 18, 150); g.strokeStyle = 'rgba(28,18,12,.35)'; g.lineWidth = 1.2; g.strokeRect(x - 9, -4, 18, 154); for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(x, 18 + i * 29, 4.2, 0, 7); g.fillStyle = '#fff'; g.fill(); g.stroke(); }
  g.fillStyle = '#fff'; g.fillRect(496, 0, 16, 256); return cv;
}
