// Draws the street once: a row of tenements with closes, bay windows and shops, and the city behind it.
const INK = '#33101f';
const rnd = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const toUrl = (c, w, h) => new Promise((r) => c.toBlob((b) => r({ url: URL.createObjectURL(b), w, h }), 'image/webp', 0.92));
export async function street(k = 1) {
  try { await Promise.race([document.fonts.load('900 30px "Londrina Solid"'), new Promise((r) => setTimeout(r, 2500))]); } catch (e) { /* the fallback will do */ }
  const W = 3000, H = 640, c = document.createElement('canvas'), q = Math.min(1.5, (devicePixelRatio || 1) * k + 0.25) * 1; c.width = W * q; c.height = H * q; const g = c.getContext('2d'), R = rnd(77); g.scale(q, q); g.lineJoin = 'round'; g.lineWidth = 3; g.strokeStyle = INK;
  const box = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x, y, w, h); g.strokeRect(x, y, w, h); }, win = (x, y, w, h, lit) => { box(x - 5, y - 7, w + 10, h + 13, '#fff1dc'); box(x, y, w, h, lit ? '#ffe27a' : '#5a6fa8'); g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.moveTo(x + 2, y + h * 0.7); g.lineTo(x + w * 0.7, y + 2); g.lineTo(x + w - 2, y + 2); g.lineTo(x + 2, y + h - 2); g.fill(); g.beginPath(); g.moveTo(x, y + h / 2); g.lineTo(x + w, y + h / 2); g.stroke(); };
  const shops = [['Rolls', '#f2643c'], ['Keys cut', '#2d62c9'], ['Fish', '#0f8a7c'], ['Launderette', '#e2558c'], ['Pianos', '#7a3fa0'], ['Wool', '#d8322f']], stone = ['#d9785a', '#e6b98a', '#cc6a52', '#dfa77c', '#d48a66', '#eac79a'], step = W / 6;
  for (let b = 0; b < 6; b++) {
    const x = b * step, top = 46 + (b % 3) * 14, s = stone[b]; box(x, top, step, H - 60 - top, s); box(x - 2, top - 14, step + 4, 18, '#fff1dc'); for (let i = 0; i < 3; i++) { const cx = x + 60 + i * 170; box(cx, top - 42, 54, 28, s); for (let j = 0; j < 3; j++) box(cx + 4 + j * 17, top - 54, 11, 14, '#b5523a'); }
    for (const y of [top + 148, top + 290]) { g.fillStyle = 'rgba(51,16,31,.22)'; g.fillRect(x, y, step, 5); }
    for (let f = 0; f < 3; f++) { const y = top + 34 + f * 140; if (f === 2) break; for (const wx of [40, 190, 400]) { if (wx === 190) { box(x + 170, y - 18, 150, 124, s); g.fillStyle = 'rgba(51,16,31,.16)'; g.fillRect(x + 282, y - 17, 37, 122); win(x + 186, y, 30, 80, R() > 0.75); win(x + 228, y, 44, 80, R() > 0.7); win(x + 284, y, 24, 80, false); } else win(x + wx, y, 52, 80, R() > 0.72); } }
    const y = H - 246, [n, col] = shops[b]; box(x + 12, y, 296, 186, '#fff1dc'); box(x + 12, y, 296, 40, col); g.fillStyle = '#fffdf7'; g.font = '900 30px "Londrina Solid", Impact, sans-serif'; g.textAlign = 'center'; g.fillText(n, x + 160, y + 31); box(x + 30, y + 58, 160, 88, '#4b5f95'); g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.moveTo(x + 40, y + 144); g.lineTo(x + 110, y + 60); g.lineTo(x + 150, y + 60); g.lineTo(x + 80, y + 144); g.fill(); box(x + 210, y + 58, 74, 128, col); box(x + 222, y + 70, 50, 62, '#4b5f95');
    g.save(); g.beginPath(); g.rect(x + 22, y + 42, 176, 22); g.clip(); for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#fffdf7' : col; g.fillRect(x + 22 + i * 20, y + 42, 20, 18); } g.restore(); g.strokeRect(x + 22, y + 42, 176, 18);
    box(x + 346, y - 6, 116, 192, '#fff1dc'); box(x + 360, y + 14, 88, 172, '#2a1430'); box(x + 360, y + 120, 88, 66, '#1f7a5c'); for (let i = 1; i < 5; i++) { g.fillStyle = '#fff1dc'; g.fillRect(x + 360, y + 120 - i * 2, 88, 1.5); } g.fillStyle = INK; g.font = '900 20px "Londrina Solid", Impact, sans-serif'; g.fillText(String(82 + b * 6), x + 404, y + 8);
  }
  g.fillStyle = '#b9a9b8'; g.fillRect(0, H - 60, W, 60); g.beginPath(); g.moveTo(0, H - 60); g.lineTo(W, H - 60); g.stroke(); g.fillStyle = '#8d7a92'; g.fillRect(0, H - 20, W, 20); g.beginPath(); g.moveTo(0, H - 20); g.lineTo(W, H - 20); g.stroke(); g.lineWidth = 2; g.globalAlpha = 0.35; for (let x = 0; x < W; x += 75) { g.beginPath(); g.moveTo(x, H - 60); g.lineTo(x - 22, H - 20); g.stroke(); } g.globalAlpha = 1;
  for (let i = 0; i < 4; i++) { const x = 330 + i * 750; g.lineWidth = 3; box(x, H - 400, 9, 352, '#2a1430'); box(x - 12, H - 424, 33, 30, '#ffe27a'); box(x - 8, H - 52, 25, 12, '#2a1430'); }
  return toUrl(c, W * k, H * k);
}
export function skyline(k = 1) {
  const W = 2000, H = 420, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), R = rnd(31); g.fillStyle = 'rgba(51,16,31,.2)';
  for (let x = 0; x < W; ) { const w = 50 + R() * 90, h = 90 + R() * 120; g.fillRect(x, H - h, w + 1, h); x += w; } g.fillRect(260, 90, 34, 330); g.beginPath(); g.moveTo(254, 92); g.lineTo(277, 10); g.lineTo(300, 92); g.fill(); g.fillRect(1480, 130, 44, 300); g.beginPath(); g.arc(1502, 130, 34, Math.PI, 0); g.fill();
  for (const x of [760, 1180]) { g.fillRect(x, 60, 12, 360); g.fillRect(x - 90, 66, 300, 10); g.fillRect(x - 90, 70, 34, 26); g.fillRect(x + 150, 76, 2, 110); g.fillRect(x + 140, 186, 22, 14); g.beginPath(); g.moveTo(x - 4, 66); g.lineTo(x + 6, 26); g.lineTo(x + 16, 66); g.fill(); } return toUrl(c, W * k, H * k);
}
