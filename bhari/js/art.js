// The prints, drawn in code. White on clear: the shader lays the ink.
const FONT = '"Anek Latin", "Anek Bangla", sans-serif', BN = '"Anek Bangla", "Anek Latin", sans-serif';
export const fontsReady = () => Promise.race([Promise.all([document.fonts.load('800 expanded 80px "Anek Latin"', 'BHARI'), document.fonts.load('800 80px "Anek Latin"', 'BHARI'), document.fonts.load('800 80px "Anek Bangla"', 'ভারী বৃষ্টি')]).catch(() => 0), new Promise((r) => setTimeout(r, 2500))]);

export function sheet(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = x.strokeStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.lineJoin = x.lineCap = 'round'; return [c, x]; }
const face = (x, px, { stretch = 'expanded', weight = 800, bn = false } = {}) => { x.font = `${weight} ${stretch} ${px}px ${bn ? BN : FONT}`; if ('fontStretch' in x) x.fontStretch = stretch; };
// set a line as large as it fits; returns the height used
export function fit(x, text, cx, top, w, maxH, o = {}) {
  face(x, 100, o); const m = x.measureText(text), cap = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent || 70; let px = Math.min(w / Math.max(1, m.width) * 100, maxH / cap * 100); face(x, px, o);
  const n = x.measureText(text); x.fillText(text, cx, top + n.actualBoundingBoxAscent); return n.actualBoundingBoxAscent + n.actualBoundingBoxDescent;
}

const A = {
  bhari(x, w, h) { fit(x, 'ভারী', w / 2, h * 0.06, w * 0.96, h * 0.56, { bn: true }); fit(x, 'HEAVY SINCE THE ROOF', w / 2, h * 0.70, w * 0.94, h * 0.2, { stretch: 'condensed' }); x.fillRect(w * 0.03, h * 0.86, w * 0.94, h * 0.02); fit(x, '500 GRAMS A SQUARE METRE', w / 2, h * 0.91, w * 0.94, h * 0.06, { stretch: 'expanded', weight: 700 }); },
  bulb(x, w, h) {
    const cx = w / 2; x.lineWidth = w * 0.02; x.beginPath(); x.arc(cx, h * 0.36, w * 0.21, 0.74 * Math.PI, 0.26 * Math.PI); x.lineTo(cx + w * 0.09, h * 0.62); x.lineTo(cx - w * 0.09, h * 0.62); x.closePath(); x.stroke();
    x.lineWidth = w * 0.014; x.beginPath(); x.moveTo(cx - w * 0.06, h * 0.6); x.lineTo(cx - w * 0.08, h * 0.4); for (let i = 0; i <= 8; i++) x.lineTo(cx - w * 0.08 + w * 0.02 * i, h * (0.4 + (i % 2) * 0.05)); x.lineTo(cx + w * 0.06, h * 0.6); x.stroke();
    for (let i = 0; i < 4; i++) x.fillRect(cx - w * (0.085 - i * 0.008), h * (0.64 + i * 0.03), w * (0.17 - i * 0.016), h * 0.018);
    for (let i = 0; i < 15; i++) { const a = -Math.PI * (0.02 + i / 14 * 0.96), r0 = w * 0.27, r1 = w * (i % 2 ? 0.36 : 0.42); x.lineWidth = w * 0.016; x.beginPath(); x.moveTo(cx + Math.cos(a) * r0, h * 0.36 + Math.sin(a) * r0 * 0.86); x.lineTo(cx + Math.cos(a) * r1, h * 0.36 + Math.sin(a) * r1 * 0.86); x.stroke(); }
    fit(x, 'LOAD SHEDDING', cx, h * 0.81, w * 0.96, h * 0.14);
  },
  wheel(x, w, h) {
    const cx = w / 2, cy = h * 0.44, R = w * 0.40; x.lineWidth = w * 0.035; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.stroke(); x.lineWidth = w * 0.008; x.beginPath(); x.arc(cx, cy, R * 0.88, 0, 7); x.stroke();
    for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2, b = a + (i % 2 ? 0.9 : -0.9); x.lineWidth = w * 0.005; x.beginPath(); x.moveTo(cx + Math.cos(b) * R * 0.14, cy + Math.sin(b) * R * 0.14); x.lineTo(cx + Math.cos(a) * R * 0.88, cy + Math.sin(a) * R * 0.88); x.stroke(); }
    x.beginPath(); x.arc(cx, cy, R * 0.15, 0, 7); x.fill(); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 - Math.PI / 2; x.save(); x.translate(cx + Math.cos(a) * R * 0.62, cy + Math.sin(a) * R * 0.62); x.rotate(a + Math.PI / 2); x.beginPath(); for (let k = 0; k < 10; k++) { const r = (k % 2 ? 0.032 : 0.07) * w, t = k / 10 * Math.PI * 2; x.lineTo(Math.sin(t) * r, -Math.cos(t) * r); } x.fill(); x.restore(); }
    fit(x, 'NOT FOR HIRE', cx, h * 0.90, w * 0.9, h * 0.09);
  },
  roof(x, w, h) { fit(x, 'ROOF', w / 2, h * 0.24, w * 0.9, h * 0.22); fit(x, 'CREW', w / 2, h * 0.49, w * 0.9, h * 0.22); x.lineWidth = w * 0.012; x.beginPath(); x.moveTo(0, h * 0.14); x.quadraticCurveTo(w / 2, h * 0.23, w, h * 0.12); x.stroke(); for (const k of [0.2, 0.42, 0.63, 0.84]) x.fillRect(w * k, h * 0.145, w * 0.016, h * 0.07); },
  goli(x, w, h) { const cx = w / 2; x.save(); x.translate(cx, h * 0.62); const s = 'OLD DHAKA'; face(x, w * 0.17); for (let i = 0; i < s.length; i++) { x.save(); x.rotate((i - (s.length - 1) / 2) * 0.235); x.fillText(s[i], 0, -h * 0.40); x.restore(); } x.restore(); fit(x, 'গলি', cx, h * 0.38, w * 0.5, h * 0.3, { bn: true }); fit(x, 'NO CARS PAST HERE', cx, h * 0.78, w * 0.7, h * 0.08, { stretch: 'condensed' }); },
  rain(x, w, h) { let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 130; i++) { const X = r() * w, Y = r() * h, l = h * (0.03 + r() * 0.1); x.lineWidth = w * (0.003 + r() * 0.006); x.beginPath(); x.moveTo(X, Y); x.lineTo(X - l * 0.22, Y + l); x.stroke(); } x.save(); x.globalCompositeOperation = 'destination-out'; x.fillRect(0, h * 0.29, w, h * 0.42); x.restore(); fit(x, 'ভারী বৃষ্টি', w / 2, h * 0.33, w * 0.98, h * 0.34, { bn: true }); },
  jam(x, w, h) {
    const car = (X, Y, L, k) => { const H = h * 0.072; x.lineWidth = w * 0.008; x.beginPath(); if (k === 0) { x.roundRect(X, Y - H * 1.5, L, H * 1.5, H * 0.15); for (let i = 0; i < 4; i++) x.rect(X + L * (0.08 + i * 0.22), Y - H * 1.28, L * 0.16, H * 0.5); } else if (k === 1) { x.moveTo(X, Y); x.lineTo(X, Y - H * 0.6); x.lineTo(X + L * 0.2, Y - H * 0.62); x.lineTo(X + L * 0.34, Y - H * 1.1); x.lineTo(X + L * 0.74, Y - H * 1.1); x.lineTo(X + L * 0.88, Y - H * 0.6); x.lineTo(X + L, Y - H * 0.55); x.lineTo(X + L, Y); x.closePath(); } else { x.moveTo(X, Y); x.lineTo(X + L * 0.1, Y - H * 1.2); x.lineTo(X + L * 0.75, Y - H * 1.2); x.lineTo(X + L, Y - H * 0.5); x.lineTo(X + L, Y); x.closePath(); } x.stroke(); for (const c of [0.22, 0.78]) { x.beginPath(); x.arc(X + L * c, Y, H * 0.24, 0, 7); x.fill(); } };
    const L = [[0, 0.26], [1, 0.18], [2, 0.12], [1, 0.19], [0, 0.25], [2, 0.12], [1, 0.17], [2, 0.13], [0, 0.28], [1, 0.18]]; for (let r = 0; r < 5; r++) { let X = -w * (0.03 + (r * 0.37 % 0.12)), i = r * 3; while (X < w) { const [k, l] = L[i++ % L.length]; car(X, h * (0.15 + r * 0.135), w * l, k); X += w * (l + 0.018); } }
    fit(x, 'JAM', w / 2, h * 0.78, w * 0.98, h * 0.2);
  },
  tee(x, w, h) { fit(x, '260', w / 2, h * 0.3, w * 0.9, h * 0.4); },
};
export function art(name) { const [c, x] = sheet(768, 808); (A[name] || A.bhari)(x, 768, 808); return c; }
export function chest(name) { const [c, x] = sheet(512, 256); if (name === 'tee') fit(x, '260', 256, 60, 300, 130); else fit(x, 'ভারী', 256, 40, 300, 170, { bn: true }); return c; }

// the visitor's own words, one to three lines
export function words(text, id = 'wide') {
  const W = 768, H = 808, [c, x] = sheet(W, H); const lines = String(text || '').toUpperCase().split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 3); if (!lines.length) return c;
  const o = { wide: { stretch: 'expanded' }, tall: { stretch: 'condensed' }, stencil: { stretch: 'expanded' }, hand: { stretch: 'normal', weight: 800 } }[id] || {};
  const gap = 34, hMax = id === 'tall' ? (H * 0.94 - gap * (lines.length - 1)) / lines.length : Math.min(H * 0.42, (H * 0.94 - gap * (lines.length - 1)) / lines.length);
  const hs = lines.map((l) => { const [, t] = sheet(8, 8); return fit(t, l, 0, 0, W * 0.97, hMax, o); }); let y = id === 'tall' ? 12 : Math.max(10, (H * 0.78 - hs.reduce((a, b) => a + b + gap, -gap)) / 2);
  lines.forEach((l, i) => {
    if (id === 'hand') { x.save(); x.transform(1, -0.07, -0.16, 1, W * 0.07, 26); fit(x, l, W / 2, y, W * 0.86, hMax, o); x.restore(); } else if (id === 'tall') { // stretch each line to the full width and height
      const [t, tx] = sheet(W, 900); const used = fit(tx, l, W / 2, 0, W, 900, o); const m = tx.measureText(l).width; x.drawImage(t, (W - m) / 2, 0, m, used, W * 0.015, y, W * 0.97, hMax); hs[i] = hMax;
    } else fit(x, l, W / 2, y, W * 0.97, hMax, o);
    if (id === 'stencil') { x.save(); x.globalCompositeOperation = 'destination-out'; x.fillRect(0, y + hs[i] * 0.46, W, Math.max(7, hs[i] * 0.055)); x.restore(); }
    y += hs[i] + gap;
  });
  if (id === 'hand') { x.lineWidth = 16; x.beginPath(); x.moveTo(W * 0.1, Math.min(H - 20, y + 16)); x.quadraticCurveTo(W * 0.5, Math.min(H - 40, y - 24), W * 0.93, Math.min(H - 60, y - 40)); x.stroke(); }
  return c;
}
// big words for the walls
export function wallWord(lines, { w = 2048, h = 1024, bn = false, stretch = 'expanded', pad = 0.02 } = {}) {
  const [c, x] = sheet(w, h); const n = lines.length, H = (h - h * pad * 2 - (n - 1) * h * 0.05) / n; lines.forEach((l, i) => { const [t, tx] = sheet(w, 1400); const used = fit(tx, l, w / 2, 0, w, 1400, { bn, stretch }); const m = Math.min(w, tx.measureText(l).width); x.drawImage(t, (w - m) / 2, 0, m, used, w * pad, h * pad + i * (H + h * 0.05), w * (1 - 2 * pad), H); }); return c;
}
