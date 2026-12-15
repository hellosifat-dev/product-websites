// Paints the street once, as it would look on a bright day: a row of red and blond sandstone tenements with sash windows,
// bays, closes and shops, and the city behind it in the haze. Light comes from high on the left.
const rnd = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const toUrl = (c, w, h) => new Promise((r) => c.toBlob((b) => r({ url: URL.createObjectURL(b), w, h }), 'image/webp', 0.9));
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const rgb = ([r, g, b], k = 1, a = 1) => `rgba(${Math.round(Math.min(255, r * k))},${Math.round(Math.min(255, g * k))},${Math.round(Math.min(255, b * k))},${a})`;
function grain(n, R, lo = 0.4, hi = 1) {
  const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), d = g.createImageData(n, n);
  for (let i = 0; i < n * n; i++) { const v = (lo + (hi - lo) * R()) * 255; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255; } g.putImageData(d, 0, 0); return c;
}
// photographed surfaces (Poly Haven, CC0): stone grain for the ashlar and the flags, a real road
const pic = (n) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = new URL(`../img/tex/${n}.webp`, import.meta.url).href; });
const TEX = {}; export const texReady = Promise.all(['stone', 'asphalt'].map(async (n) => (TEX[n] = await pic(n))));
const grit = (g, x, y, w, h, a = 0.5, mode = 'overlay') => { if (!TEX.stone) return; g.save(); g.globalCompositeOperation = mode; g.globalAlpha = a; g.fillStyle = g.createPattern(TEX.stone, 'repeat'); g.fillRect(x, y, w, h); g.restore(); };
export async function street(k = 1) {
  await texReady;
  const W = 3000, H = 640, c = document.createElement('canvas'), q = Math.min(k < 1 ? 1 : 1.36, (devicePixelRatio || 1) * k + 0.25); c.width = W * q; c.height = H * q; const g = c.getContext('2d'), R = rnd(77); g.scale(q, q);
  const lin = (x0, y0, x1, y1, stops) => { const l = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([t, s]) => l.addColorStop(t, s)); return l; };
  const rect = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x, y, w, h); };
  // a shadow that something throws onto the wall below and to its right
  // soft shadows are drawn as fading bands, not blurred: blur filters are slow on phones
  const cast = (x, y, w, h, d = 6, a = 0.32) => { const y0 = y + d - 3, y1 = y + d + h + 4; rect(x + d * 0.6, y0, w, y1 - y0, lin(0, y0, 0, y1, [[0, `rgba(30,14,8,0)`], [0.3, `rgba(30,14,8,${a})`], [0.6, `rgba(30,14,8,${a * 0.7})`], [1, 'rgba(30,14,8,0)']])); };
  const vshade = (x, y, w, h, a) => rect(x, y, w, h, lin(x, 0, x + w, 0, [[0, `rgba(30,14,8,${a})`], [1, 'rgba(30,14,8,0)']]));
  const stones = ['#a5503a', '#c9a27a', '#9c4a36', '#c29a72', '#ad5a41', '#cfac83'], shops = [['Rolls', '#8e2f22'], ['Keys cut', '#1f3f73'], ['Fish', '#0e5a52'], ['Launderette', '#7a2547'], ['Pianos', '#3d2552'], ['Wool', '#7e1f1c']], step = W / 6;
  const sky = [196, 214, 230];
  // the glass of a window: the sky above it in the top, the dark room behind, a net curtain or a blind, and now and then a lamp on
  const glass = (x, y, w, h, lit) => {
    rect(x, y, w, h, lin(x, y, x, y + h, [[0, rgb(sky, 0.92)], [0.35, rgb(sky, 0.55)], [0.62, 'rgba(32,30,34,1)'], [1, 'rgba(18,16,20,1)']]));
    if (lit) { const r = g.createRadialGradient(x + w * 0.5, y + h * 0.75, 2, x + w * 0.5, y + h * 0.75, h * 0.7); r.addColorStop(0, 'rgba(255,196,120,.55)'); r.addColorStop(1, 'rgba(255,170,90,0)'); g.fillStyle = r; g.fillRect(x, y, w, h); }
    const net = R(); if (net < 0.55) { g.fillStyle = 'rgba(240,236,228,.42)'; g.fillRect(x, y + h * 0.5, w, h * 0.5); g.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < w; i += 3) g.fillRect(x + i, y + h * 0.5, 1, h * 0.5); }
    else if (net < 0.8) { g.fillStyle = 'rgba(214,200,172,.85)'; g.fillRect(x, y, w, h * (0.15 + R() * 0.3)); }
    g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.moveTo(x, y + h * 0.42); g.lineTo(x + w * 0.55, y); g.lineTo(x + w * 0.8, y); g.lineTo(x, y + h * 0.7); g.fill();
  };
  // a sash window in a deep stone reveal, with a sill and a lintel
  const sash = (x, y, w, h, s, lit) => {
    rect(x - 7, y - 12, w + 14, 12, rgb(s, 1.06)); rect(x - 7, y - 1, w + 14, 2, 'rgba(40,18,10,.35)');                               // lintel
    rect(x - 3, y - 2, w + 6, h + 4, 'rgba(40,20,14,1)');                                                                            // the reveal
    rect(x - 3, y - 2, w + 6, h + 4, lin(x - 3, y, x + 10, y, [[0, 'rgba(0,0,0,.55)'], [1, 'rgba(0,0,0,0)']]));
    const fx = x + 3, fy = y + 4, fw = w - 6, fh = h - 6, m = fh / 2;
    glass(fx, fy, fw, m - 2, lit); glass(fx, fy + m + 2, fw, m - 2, lit);
    g.strokeStyle = '#f2ede2'; g.lineWidth = 3.2; g.strokeRect(fx, fy, fw, fh); g.lineWidth = 4; g.beginPath(); g.moveTo(fx, fy + m); g.lineTo(fx + fw, fy + m); g.stroke();
    g.lineWidth = 1.4; g.beginPath(); g.moveTo(fx + fw / 2, fy); g.lineTo(fx + fw / 2, fy + fh); g.stroke();
    rect(fx, fy - 1, fw, 5, 'rgba(0,0,0,.35)');                                                                                       // the top of the reveal throws a shadow on the frame
    cast(x - 9, y + h + 2, w + 18, 4, 5, 0.4); rect(x - 9, y + h + 1, w + 18, 9, rgb(s, 1.08)); rect(x - 9, y + h + 1, w + 18, 2, 'rgba(255,240,220,.35)'); rect(x - 9, y + h + 8, w + 18, 2, 'rgba(30,14,8,.4)');   // sill
    g.save(); g.globalAlpha = 0.18; rect(x - 4, y + h + 10, w + 8, 34, lin(0, y + h + 10, 0, y + h + 44, [[0, 'rgba(20,10,6,1)'], [1, 'rgba(20,10,6,0)']])); g.restore();          // rain off the sill
  };
  // dressed ashlar: courses of blocks, each a little different, with fine joints that catch the light on their lower lip
  const ashlar = (x, y, w, h, s, Rb) => {
    rect(x, y, w, h, rgb(s));
    for (let yy = y; yy < y + h; ) { const ch = 17 + Rb() * 5; let xx = x - Rb() * 60; while (xx < x + w) { const bw = 46 + Rb() * 54, t = 0.9 + Rb() * 0.18; rect(Math.max(x, xx), yy, Math.min(bw, x + w - Math.max(x, xx)), ch, rgb(s, t)); xx += bw; rect(xx - 1, yy, 1.2, ch, 'rgba(50,26,16,.32)'); }
      rect(x, yy + ch - 1.2, w, 1.2, 'rgba(50,26,16,.34)'); rect(x, yy + ch, w, 0.8, 'rgba(255,236,214,.16)'); yy += ch; }
    grit(g, x, y, w, h, 0.55);
  };
  for (let b = 0; b < 6; b++) {
    await new Promise((r) => setTimeout(r, 0));      // one building per task, so the page keeps moving while the street is painted
    const x = b * step, top = 46 + (b % 3) * 14, s = hex(stones[b]), Rb = rnd(11 + b * 7);
    ashlar(x, top, step, H - 60 - top, s, Rb);
    // chimney stacks and their pots, then the cornice along the top
    for (let i = 0; i < 3; i++) { const cx = x + 60 + i * 170; ashlar(cx, top - 44, 56, 46, s, Rb); rect(cx, top - 44, 56, 46, lin(cx, 0, cx + 56, 0, [[0, 'rgba(255,240,220,.1)'], [0.7, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.3)']])); rect(cx - 3, top - 48, 62, 6, rgb(s, 0.9));
      for (let j = 0; j < 3; j++) { const px = cx + 5 + j * 17; rect(px, top - 62, 12, 15, lin(px, 0, px + 12, 0, [[0, '#d58a5e'], [0.4, '#b4603e'], [1, '#6e3420']])); rect(px - 1, top - 64, 14, 3, '#a2553a'); } }
    rect(x, top - 16, step, 18, lin(0, top - 16, 0, top + 2, [[0, rgb(s, 1.15)], [0.35, rgb(s, 1.02)], [0.5, rgb(s, 0.7)], [0.7, rgb(s, 1.05)], [1, rgb(s, 0.78)]])); cast(x, top + 2, step, 5, 4, 0.35);
    for (const y of [top + 148, top + 290]) { rect(x, y, step, 7, rgb(s, 1.08)); rect(x, y, step, 1.5, 'rgba(255,240,220,.35)'); rect(x, y + 6, step, 1.5, 'rgba(30,14,8,.35)'); cast(x, y + 7, step, 3, 3, 0.25); }   // string courses
    for (let f = 0; f < 2; f++) { const y = top + 34 + f * 140;
      for (const wx of [40, 190, 400]) {
        if (wx === 190) {        // the bay: three windows on a box that stands out from the wall and throws a shadow to the right
          vshade(x + 320, y - 12, 30, 134, 0.38);
          ashlar(x + 170, y - 18, 150, 124, s, Rb); rect(x + 170, y - 18, 22, 124, 'rgba(255,238,215,.12)'); rect(x + 282, y - 18, 38, 124, 'rgba(30,14,8,.26)');
          sash(x + 190, y, 26, 80, s, R() > 0.75); sash(x + 230, y, 44, 80, s, R() > 0.7); sash(x + 288, y, 22, 80, s, false);
        } else sash(x + wx, y, 52, 80, s, R() > 0.72);
      } }
    // soot: darker towards the top and down from every ledge, as old sandstone goes
    g.save(); g.globalCompositeOperation = 'multiply'; rect(x, top - 16, step, 200, lin(0, top - 16, 0, top + 190, [[0, 'rgba(90,70,64,.55)'], [1, 'rgba(255,255,255,0)']]));
    for (let i = 0; i < 9; i++) { const sx = x + Rb() * step, sw = 6 + Rb() * 30; rect(sx, top, sw, 80 + Rb() * 260, lin(0, top, 0, top + 300, [[0, 'rgba(80,64,58,.28)'], [1, 'rgba(255,255,255,0)']])); } g.restore();
    // the shop
    const y = H - 246, [n, col] = shops[b], cc = hex(col);
    rect(x + 8, y - 6, 304, 196, rgb([238, 230, 214], 0.94)); cast(x + 12, y + 34, 296, 6, 5, 0.5);
    rect(x + 12, y, 296, 40, lin(0, y, 0, y + 40, [[0, rgb(cc, 1.35)], [0.15, rgb(cc, 1.05)], [0.8, rgb(cc, 0.9)], [1, rgb(cc, 0.6)]]));      // the fascia, gloss paint
    rect(x + 12, y + 3, 296, 2, 'rgba(255,255,255,.3)'); g.strokeStyle = 'rgba(214,176,92,.9)'; g.lineWidth = 1.5; g.strokeRect(x + 18, y + 5, 284, 30);
    g.font = '700 25px Georgia, "Times New Roman", serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(0,0,0,.45)'; g.fillText(n, x + 161, y + 30); g.fillStyle = lin(0, y + 10, 0, y + 30, [[0, '#f6e2a8'], [0.5, '#d9b465'], [1, '#a9813a']]); g.fillText(n, x + 160, y + 29);
    // the window and its reflections, the door with its glass panel, the stall riser under the window
    rect(x + 28, y + 56, 164, 92, '#1c1d22'); glass(x + 30, y + 58, 160, 88, b % 2 === 0);
    g.fillStyle = 'rgba(255,255,255,.09)'; g.beginPath(); g.moveTo(x + 40, y + 146); g.lineTo(x + 110, y + 58); g.lineTo(x + 150, y + 58); g.lineTo(x + 80, y + 146); g.fill();
    g.strokeStyle = rgb(cc, 0.8); g.lineWidth = 4; g.strokeRect(x + 30, y + 58, 160, 88); g.lineWidth = 2.5; g.beginPath(); g.moveTo(x + 110, y + 58); g.lineTo(x + 110, y + 146); g.stroke();
    rect(x + 26, y + 148, 168, 36, lin(0, y + 148, 0, y + 184, [[0, rgb(cc, 1.1)], [1, rgb(cc, 0.62)]])); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1; g.strokeRect(x + 34, y + 154, 70, 24); g.strokeRect(x + 116, y + 154, 70, 24);
    rect(x + 208, y + 56, 78, 130, '#151317'); rect(x + 210, y + 58, 74, 128, lin(x + 210, 0, x + 284, 0, [[0, rgb(cc, 1.15)], [1, rgb(cc, 0.7)]])); glass(x + 222, y + 70, 50, 62, false); g.strokeStyle = 'rgba(0,0,0,.35)'; g.strokeRect(x + 222, y + 142, 50, 34);
    rect(x + 262, y + 140, 10, 3, '#d8c08a');
    // the blind rolled out over the window
    g.save(); g.beginPath(); g.moveTo(x + 22, y + 42); g.lineTo(x + 198, y + 42); g.lineTo(x + 204, y + 62); g.lineTo(x + 16, y + 62); g.closePath(); g.clip();
    for (let i = 0; i < 10; i++) rect(x + 14 + i * 20, y + 42, 20, 20, i % 2 ? '#f1ebdf' : rgb(cc, 1.2)); rect(x + 14, y + 42, 196, 20, lin(0, y + 42, 0, y + 62, [[0, 'rgba(255,255,255,.25)'], [0.5, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.3)']])); g.restore(); cast(x + 16, y + 62, 188, 4, 6, 0.45);
    // the close: a stone doorway, a fanlight with the number in gold, the tiled walls going back into the dark
    ashlar(x + 346, y - 6, 116, 192, s, Rb); rect(x + 346, y - 6, 116, 8, rgb(s, 1.12));
    rect(x + 360, y + 14, 88, 172, lin(0, y + 14, 0, y + 186, [[0, '#18120f'], [1, '#2c2420']])); rect(x + 360, y + 120, 88, 66, lin(0, y + 120, 0, y + 186, [[0, '#2e6d58'], [1, '#173a2f']]));
    g.fillStyle = 'rgba(255,255,255,.12)'; for (let ty = y + 122; ty < y + 186; ty += 9) g.fillRect(x + 360, ty, 88, 1); for (let tx = x + 362; tx < x + 448; tx += 13) g.fillRect(tx, y + 120, 1, 66);
    rect(x + 360, y + 14, 88, 172, lin(x + 360, 0, x + 448, 0, [[0, 'rgba(0,0,0,.6)'], [0.25, 'rgba(0,0,0,0)'], [0.8, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.45)']]));
    rect(x + 360, y - 2, 88, 14, '#20262c'); glass(x + 362, y, 84, 10, false); g.font = '700 11px Georgia, serif'; g.fillStyle = '#e2c27a'; g.fillText(String(82 + b * 6), x + 404, y + 9);
    rect(x + 352, y + 186, 104, 4, rgb(s, 0.8));
  }
  // the pavement: big worn slabs, then the granite kerb
  rect(0, H - 60, W, 40, lin(0, H - 60, 0, H - 20, [[0, '#9d968e'], [1, '#b7b0a6']]));
  for (let x = -20; x < W; x += 92 + R() * 30) { rect(x, H - 60, 1.4, 40, 'rgba(50,44,40,.4)'); rect(x + 2, H - 60, 30 + R() * 50, 40, `rgba(${R() > 0.5 ? '255,255,255' : '40,34,30'},${(0.03 + R() * 0.05).toFixed(3)})`); }
  rect(0, H - 41, W, 1.2, 'rgba(50,44,40,.3)');
  rect(0, H - 20, W, 20, lin(0, H - 20, 0, H, [[0, '#8a8a8e'], [0.15, '#6e6e74'], [1, '#4c4c52']])); rect(0, H - 20, W, 1.5, 'rgba(255,255,255,.35)');
  rect(0, H - 70, W, 12, lin(0, H - 70, 0, H - 58, [[0, 'rgba(30,20,16,0)'], [1, 'rgba(30,20,16,.38)']]));       // where the wall meets the pavement
  // cast-iron lamp posts with lanterns
  for (let i = 0; i < 4; i++) { const x = 330 + i * 750;
    vshade(x + 9, H - 380, 16, 326, 0.26);
    rect(x - 7, H - 58, 23, 14, lin(x - 7, 0, x + 16, 0, [[0, '#3a3d40'], [0.3, '#1d1f22'], [1, '#0c0d0e']])); rect(x - 2, H - 140, 13, 84, lin(x - 2, 0, x + 11, 0, [[0, '#3a3d40'], [0.35, '#16181a'], [1, '#0a0a0b']]));
    rect(x + 1, H - 398, 7, 260, lin(x + 1, 0, x + 8, 0, [[0, '#4a4e52'], [0.3, '#1d1f22'], [1, '#08090a']])); rect(x - 5, H - 400, 19, 5, '#161718');
    g.beginPath(); g.moveTo(x - 10, H - 400); g.lineTo(x + 19, H - 400); g.lineTo(x + 23, H - 428); g.lineTo(x - 14, H - 428); g.closePath(); g.fillStyle = lin(x - 14, 0, x + 23, 0, [[0, 'rgba(255,246,220,.85)'], [0.5, 'rgba(250,236,200,.65)'], [1, 'rgba(200,190,170,.7)']]); g.fill();
    g.strokeStyle = '#121314'; g.lineWidth = 2; g.stroke(); rect(x - 16, H - 434, 41, 7, '#121314'); g.beginPath(); g.moveTo(x - 8, H - 434); g.lineTo(x + 4.5, H - 446); g.lineTo(x + 17, H - 434); g.fill(); }
  // everything gets the grain of real stone; the sky stays clear
  const mask = document.createElement('canvas'); mask.width = c.width; mask.height = c.height; mask.getContext('2d').drawImage(c, 0, 0);
  g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.35; g.fillStyle = g.createPattern(grain(160, rnd(5), 0.3, 0.75), 'repeat'); g.fillRect(0, 0, W, H); g.restore();
  g.save(); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = 0.4; g.fillStyle = g.createPattern(grain(64, rnd(9), 0.35, 0.65), 'repeat'); g.setTransform(q * 7, 0, 0, q * 5, 0, 0); g.fillRect(0, 0, W / 7, H / 5); g.restore();
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(mask, 0, 0); g.restore();
  return toUrl(c, W * k, H * k);
}
// the ground the walker is on: sandstone flags, then a granite kerb and the gutter (one repeat is 3.6 m by 4.8 m)
export function pavement() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const g = c.getContext('2d'), R = rnd(19), ph = 1024 / 4.8;
  g.fillStyle = '#a49c92'; g.fillRect(0, 0, 1024, 1024); const kerb = 4.5 * ph;
  for (let y = 0, row = 0; y < kerb; row++) { const h = (0.6 + R() * 0.3) * ph, end = Math.min(kerb, y + h); for (let x = -R() * 200; x < 1024; ) { const w = (0.7 + R() * 0.5) * ph * 0.75, t = 0.86 + R() * 0.2; g.fillStyle = `rgb(${164 * t | 0},${156 * t | 0},${146 * t | 0})`; g.fillRect(x + 2, y + 2, w - 4, end - y - 4); x += w; } y = end; }
  g.fillStyle = '#6d6a6c'; g.fillRect(0, kerb, 1024, 0.22 * ph); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(0, kerb, 1024, 4); for (let x = 0; x < 1024; x += 0.9 * ph) g.fillRect(x, kerb, 2, 0.22 * ph);
  g.fillStyle = '#3e3d40'; g.fillRect(0, kerb + 0.22 * ph, 1024, 1024);
  const n = grain(256, R, 0.25, 0.8); g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.5; g.fillStyle = g.createPattern(n, 'repeat'); g.fillRect(0, 0, 1024, 1024);
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; grit(g, 0, 0, 1024, kerb, 0.6);
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.25; for (let i = 0; i < 40; i++) { const r = g.createRadialGradient(R() * 1024, R() * kerb, 0, 0, 0, 0); void r; g.fillStyle = 'rgba(120,110,100,.5)'; g.beginPath(); g.ellipse(R() * 1024, R() * kerb, 20 + R() * 60, 8 + R() * 30, 0, 0, 7); g.fill(); }
  return c;
}
// the road: worn asphalt with its stones showing, and the double yellow line along the kerb
export function asphalt() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), R = rnd(23); g.fillStyle = '#3a3a3d'; g.fillRect(0, 0, 512, 512);
  if (TEX.asphalt) { g.drawImage(TEX.asphalt, 0, 0, 512, 512); return c; }
  for (let i = 0; i < 9000; i++) { const v = 40 + R() * 70; g.fillStyle = `rgb(${v},${v},${v + 3})`; g.fillRect(R() * 512, R() * 512, 1 + R() * 2.5, 1 + R() * 2); }
  g.globalAlpha = 0.18; for (let i = 0; i < 30; i++) { g.fillStyle = R() > 0.5 ? '#000' : '#888'; g.beginPath(); g.ellipse(R() * 512, R() * 512, 30 + R() * 80, 10 + R() * 40, R() * 3, 0, 7); g.fill(); }
  return c;
}
// the city behind, lost in the haze: roofs, a spire, a dome and two cranes
export function skyline(k = 1) {
  const W = 2000, H = 420, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), R = rnd(31);
  g.filter = 'blur(1.6px)'; g.fillStyle = 'rgba(70,76,92,.26)';
  for (let x = 0; x < W; ) { const w = 50 + R() * 90, h = 90 + R() * 120; g.fillRect(x, H - h, w + 1, h); if (R() > 0.5) g.fillRect(x + w * 0.3, H - h - 14, 8, 14); x += w; }
  g.fillRect(262, 92, 30, 330); g.beginPath(); g.moveTo(256, 94); g.lineTo(277, 8); g.lineTo(298, 94); g.fill(); g.fillRect(1480, 130, 44, 300); g.beginPath(); g.arc(1502, 130, 34, Math.PI, 0); g.fill(); g.fillRect(1499, 82, 6, 18);
  g.filter = 'blur(0.7px)'; g.strokeStyle = 'rgba(70,76,92,.4)'; g.lineWidth = 1;
  for (const x of [760, 1180]) { // lattice cranes
    for (let y = 60; y < H; y += 12) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 12, y + 12); g.moveTo(x + 12, y); g.lineTo(x, y + 12); g.stroke(); }
    g.strokeRect(x, 60, 12, H - 60); g.strokeRect(x - 90, 66, 300, 9); for (let i = x - 90; i < x + 210; i += 10) { g.beginPath(); g.moveTo(i, 66); g.lineTo(i + 10, 75); g.stroke(); }
    g.fillStyle = 'rgba(70,76,92,.4)'; g.fillRect(x - 90, 70, 34, 26); g.fillRect(x + 150.5, 76, 1, 110); g.fillRect(x + 142, 186, 18, 12); g.beginPath(); g.moveTo(x - 2, 66); g.lineTo(x + 6, 26); g.lineTo(x + 14, 66); g.stroke(); }
  return toUrl(c, W * k, H * k);
}
