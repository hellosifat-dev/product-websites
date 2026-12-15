// The places, painted once in code to look like the real thing: the wally close with its glazed tiles, and the front of the washing machine.
const rnd = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const url = (c) => new Promise((r) => c.toBlob((b) => r(URL.createObjectURL(b)), 'image/webp', 0.88));
const lin = (g, x0, y0, x1, y1, stops) => { const l = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([t, s]) => l.addColorStop(t, s)); return l; };
function noise(g, w, h, R, a, lo = 0, hi = 255) { const d = g.getImageData(0, 0, w, h), p = d.data; for (let i = 0; i < p.length; i += 4) { const v = (lo + (hi - lo) * R() - 128) * a; p[i] += v; p[i + 1] += v; p[i + 2] += v; } g.putImageData(d, 0, 0); }
// soft blotches that wrap round the edges so the picture repeats without a seam
function blotch(g, w, h, R, n, col, rmin, rmax) { for (let i = 0; i < n; i++) { const x = R() * w, y = R() * h, r = rmin + R() * (rmax - rmin); for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { const q = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); q.addColorStop(0, col); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); } } }

// distemper over old plaster, gone a little chalky
function plaster(col) {
  const [c, g] = cv(512, 512), R = rnd(3); g.fillStyle = col; g.fillRect(0, 0, 512, 512);
  blotch(g, 512, 512, R, 26, 'rgba(255,255,255,.07)', 40, 160); blotch(g, 512, 512, R, 18, 'rgba(90,40,50,.05)', 30, 140); noise(g, 512, 512, R, 0.06); return c;
}
// glazed tiles, 132 by 66 on the screen: each one a slightly different firing, bevelled at the edge, with the light from the close mouth on the glaze
function tiles(col) {
  const W = 264, H = 792, [c, g] = cv(W, H), R = rnd(5), [r0, g0, b0] = [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16)); g.fillStyle = '#b9bdb2'; g.fillRect(0, 0, W, H);
  for (let y = 0, row = 0; y < H; y += 66, row++) for (let x = (row % 2) * -66; x < W; x += 132) {
    const t = 0.9 + R() * 0.16, X = x + 2, Y = y + 2, w = 128, h = 62, f = (k) => `rgb(${Math.min(255, r0 * t * k) | 0},${Math.min(255, g0 * t * k) | 0},${Math.min(255, b0 * t * k) | 0})`;
    const sx = 20 + R() * 60, sh = 0.1 + R() * 0.12;
    for (const dx of [-W, 0, W]) { const L = X + dx;
      g.fillStyle = lin(g, 0, Y, 0, Y + h, [[0, f(1.12)], [0.5, f(1)], [1, f(0.84)]]); g.fillRect(L, Y, w, h);
      g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(L, Y, w, 2); g.fillRect(L, Y, 2, h); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(L, Y + h - 2, w, 2); g.fillRect(L + w - 2, Y, 2, h);
      g.fillStyle = lin(g, L + sx, Y, L + sx + 40, Y + h, [[0, 'rgba(255,255,255,0)'], [0.45, `rgba(255,255,255,${sh})`], [0.55, `rgba(255,255,255,${sh})`], [1, 'rgba(255,255,255,0)']]); g.fillRect(L, Y + 4, w, h - 8); }
  }
  noise(g, W, H, R, 0.05); return c;
}
// the band at the top of the tiles: a dark green moulding, a row of yellow, another moulding
function band() {
  const W = 264, [c, g] = cv(W, 26), R = rnd(7);
  g.fillStyle = lin(g, 0, 0, 0, 4, [[0, '#2f8a6c'], [1, '#063a2c']]); g.fillRect(0, 0, W, 4); g.fillStyle = lin(g, 0, 22, 0, 26, [[0, '#2f8a6c'], [1, '#063a2c']]); g.fillRect(0, 22, W, 4);
  for (let x = 0; x < W; x += 66) { const t = 0.92 + R() * 0.1; g.fillStyle = lin(g, 0, 4, 0, 22, [[0, `rgb(255,${246 * t | 0},${170 * t | 0})`], [0.5, `rgb(${250 * t | 0},${214 * t | 0},${92 * t | 0})`], [1, `rgb(${196 * t | 0},${156 * t | 0},${52 * t | 0})`]]); g.fillRect(x + 1, 4, 64, 18); g.fillStyle = 'rgba(80,60,20,.5)'; g.fillRect(x, 4, 1, 18); }
  noise(g, W, 26, R, 0.04); return c;
}
// the floor of the close: big sandstone flags worn smooth down the middle
function flags() {
  const [c, g] = cv(512, 256), R = rnd(9); g.fillStyle = '#6f6660'; g.fillRect(0, 0, 512, 256);
  for (let y = 0; y < 256; y += 128) for (let x = (y / 128) * -90; x < 512; x += 180) { const t = 0.86 + R() * 0.2; g.fillStyle = `rgb(${134 * t | 0},${124 * t | 0},${116 * t | 0})`; g.fillRect(x + 2, y + 2, 176, 124); g.fillRect(x + 2 + 512, y + 2, 176, 124); }
  blotch(g, 512, 256, R, 14, 'rgba(255,240,225,.08)', 30, 90); blotch(g, 512, 256, R, 10, 'rgba(30,20,15,.12)', 20, 70); noise(g, 512, 256, R, 0.09); return c;
}
export async function close(el) {
  // painted once and kept as files (the painting is still above, for changing them): plaster, glazed tiles, the yellow band, flags
  const [p, t, b, f] = ['plaster', 'tiles', 'band', 'floor'].map((n) => new URL(`img/c-${n}.webp`, location.href).href);
  el.style.setProperty('--floor', `url(${f})`); el.classList.add('real');
  const fit = () => { const y = Math.round(el.clientHeight * 0.54); el.style.backgroundImage = `linear-gradient(rgba(20,10,10,.28), rgba(0,0,0,0) 30%), url(${b}), url(${t}), url(${p})`; el.style.backgroundRepeat = 'no-repeat, repeat-x, repeat-x, repeat'; el.style.backgroundPosition = `0 0, 0 ${y}px, 0 ${y + 26}px, 0 0`; el.style.backgroundSize = `100% ${y}px, 264px 26px, 264px 792px, 512px 512px`; };
  fit(); new ResizeObserver(fit).observe(el);
}
// striped wallpaper under one bulb: paper with a printed sprig in the stripe, the colour a little uneven
export function wallpaper(a, b) {
  const [c, g] = cv(184, 184), R = rnd(13); g.fillStyle = a; g.fillRect(0, 0, 184, 184); g.fillStyle = b; g.fillRect(92, 0, 92, 184);
  g.fillStyle = 'rgba(150,100,20,.16)'; for (let y = 10; y < 184; y += 46) { g.beginPath(); g.ellipse(138, y, 5, 9, 0.5, 0, 7); g.ellipse(132, y + 12, 4, 7, -0.6, 0, 7); g.fill(); g.fillRect(137, y, 1.2, 22); }
  g.fillStyle = 'rgba(120,80,10,.25)'; g.fillRect(91, 0, 1, 184); g.fillRect(183, 0, 1, 184); blotch(g, 184, 184, R, 10, 'rgba(255,255,255,.035)', 20, 70); noise(g, 184, 184, R, 0.07); return url(c);
}
