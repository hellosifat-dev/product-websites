// The six flats and the close, built as real rooms with the front wall off and photographed once each.
// A room is 3.4 m wide, 2.6 m high and 2.6 m deep; the open front is at z = 0.
import { THREE, bake } from './stage.js';
import { studio } from './real.js';
// photographed surfaces (Poly Haven, CC0), loaded once: oak for the boards
const pic = (n) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = new URL(`../img/tex/${n}.webp`, import.meta.url).href; });
let OAK = null; const oakReady = pic('oak').then((i) => { if (!i) return; const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.translate(512, 0); g.rotate(Math.PI / 2); g.drawImage(i, 0, 0, 512, 512); OAK = c; });
const W = 3.4, H = 2.6, D = 2.6, rnd = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const canvas = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; };
const tex = (c, rx = 1, ry = 1) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const grain = (g, w, h, R, a) => { const d = g.getImageData(0, 0, w, h), p = d.data; for (let i = 0; i < p.length; i += 4) { const v = (R() - 0.5) * a; p[i] += v; p[i + 1] += v; p[i + 2] += v; } g.putImageData(d, 0, 0); };
const mat = (o) => new THREE.MeshStandardMaterial({ roughness: 0.7, ...o });
const gloss = (color) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.2 });

// wallpaper: a printed paper with a faint figure in it, and stripes where there are stripes
function paper(base, stripe, seed) {
  return canvas(256, 256, (g, w, h) => { const R = rnd(seed); g.fillStyle = base; g.fillRect(0, 0, w, h);
    if (stripe) { g.fillStyle = stripe; for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 28, h); }
    g.fillStyle = 'rgba(255,255,255,.07)'; for (let y = 16; y < h; y += 32) for (let x = (y / 32) % 2 ? 16 : 0; x < w; x += 32) { g.beginPath(); g.ellipse(x, y, 5, 8, 0, 0, 7); g.fill(); }
    grain(g, w, h, R, 14); });
}
// floorboards: 14 cm wide, each a different piece of pine, with the grain running along them
function boards(base, seed) {
  return canvas(512, 512, (g, w, h) => { const R = rnd(seed), [r, gg, b] = [1, 3, 5].map((i) => parseInt(base.slice(i, i + 2), 16));
    for (let y = 0; y < h; y += 32) { for (let x = -R() * 300; x < w; ) { const l = 200 + R() * 260, t = 0.82 + R() * 0.3; g.fillStyle = `rgb(${r * t | 0},${gg * t | 0},${b * t | 0})`; g.fillRect(x, y, l, 31);
      if (OAK) { g.save(); g.globalCompositeOperation = 'luminosity'; g.globalAlpha = 0.85; g.drawImage(OAK, R() * 200, R() * 480, Math.min(l, 312), 31, x, y, l, 31); g.restore(); g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.5; g.fillStyle = `rgb(${r * t | 0},${gg * t | 0},${b * t | 0})`; g.fillRect(x, y, l, 31); g.restore(); } g.strokeStyle = 'rgba(60,30,10,.18)'; g.lineWidth = 1;
      for (let k = 0; k < 6; k++) { g.beginPath(); const yy = y + 3 + R() * 26; g.moveTo(x, yy); g.bezierCurveTo(x + l * 0.3, yy + (R() - 0.5) * 6, x + l * 0.7, yy + (R() - 0.5) * 6, x + l, yy + (R() - 0.5) * 4); g.stroke(); }
      g.fillStyle = 'rgba(30,14,4,.55)'; g.fillRect(x + l - 1, y, 1.5, 31); x += l; } g.fillStyle = 'rgba(30,14,4,.6)'; g.fillRect(0, y + 31, w, 1.5); }
    grain(g, w, h, R, 10); });
}
// square quarry or bathroom tiles
function floorTiles(base, seed, n = 8) {
  return canvas(256, 256, (g, w, h) => { const R = rnd(seed), s = w / n, [r, gg, b] = [1, 3, 5].map((i) => parseInt(base.slice(i, i + 2), 16)); g.fillStyle = '#cfcac2'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const t = 0.88 + R() * 0.2; g.fillStyle = `rgb(${Math.min(255, r * t) | 0},${Math.min(255, gg * t) | 0},${Math.min(255, b * t) | 0})`; g.fillRect(x * s + 1.5, y * s + 1.5, s - 3, s - 3); }
    grain(g, w, h, R, 12); });
}
// what you see through the glass
function outside(kind) {
  return canvas(256, 320, (g, w, h) => { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#9fc2e6'); s.addColorStop(0.7, '#d9e6f2'); s.addColorStop(1, '#eef2f4'); g.fillStyle = s; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(120,110,105,.55)'; for (let x = 0, R = rnd(4); x < w; ) { const bw = 30 + R() * 50, bh = 40 + R() * 70; g.fillRect(x, h - bh, bw + 1, bh); x += bw; }
    if (kind === 'crane') { g.strokeStyle = 'rgba(60,60,70,.8)'; g.lineWidth = 2; g.strokeRect(70, 60, 10, 260); for (let y = 60; y < h; y += 10) { g.beginPath(); g.moveTo(70, y); g.lineTo(80, y + 10); g.stroke(); } g.strokeRect(20, 60, 230, 8); g.fillStyle = 'rgba(214,120,30,.95)'; g.fillRect(60, 48, 28, 18); g.fillStyle = 'rgba(60,60,70,.8)'; g.fillRect(200, 68, 1.5, 70); g.fillRect(192, 138, 16, 10); }
    if (kind === 'sea') { g.fillStyle = 'rgba(70,110,140,.7)'; g.fillRect(0, h * 0.72, w, h * 0.28); } });
}
// a printed thing on the wall: Kenna's map of the N2
function routeMap() {
  return canvas(256, 160, (g, w, h) => { g.fillStyle = '#f4efe2'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(80,90,110,.25)'; g.lineWidth = 1; for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(Math.random() * w, 0); g.lineTo(Math.random() * w, h); g.stroke(); }
    g.strokeStyle = '#d6303a'; g.lineWidth = 5; g.lineJoin = 'round'; g.beginPath(); g.moveTo(14, 130); g.bezierCurveTo(70, 40, 110, 140, 150, 70); g.bezierCurveTo(180, 30, 210, 90, 244, 40); g.stroke();
    g.fillStyle = '#fff'; g.strokeStyle = '#222'; g.lineWidth = 2; for (const [x, y] of [[14, 130], [62, 82], [118, 104], [150, 70], [200, 62], [244, 40]]) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); g.stroke(); }
    g.fillStyle = '#222'; g.font = '700 14px Georgia, serif'; g.fillText('N2', 20, 24); });
}
const keysPic = () => canvas(512, 32, (g, w, h) => { g.fillStyle = '#f4f0e6'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 0; i < 52; i++) g.fillRect(i * (w / 52), 0, 1, h); g.fillStyle = '#16120f'; for (let i = 0; i < 52; i++) if (![2, 6].includes(i % 7)) g.fillRect((i + 0.68) * (w / 52), 0, (w / 52) * 0.62, h * 0.6); });
const dialPic = () => canvas(128, 128, (g) => { g.fillStyle = '#f8f5ee'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.strokeStyle = '#222'; g.lineWidth = 3; for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; g.beginPath(); g.moveTo(64 + Math.sin(a) * 50, 64 - Math.cos(a) * 50); g.lineTo(64 + Math.sin(a) * 58, 64 - Math.cos(a) * 58); g.stroke(); } g.lineWidth = 4; g.beginPath(); g.moveTo(64, 64); g.lineTo(64, 24); g.moveTo(64, 64); g.lineTo(92, 78); g.stroke(); });
const belt = () => canvas(256, 16, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f4f1ea' : '#d8352c'; g.fillRect((i * w) / 8, 0, w / 8, h); } });

// one slab of a room, with a hole in it for a window if asked
function wall(w, h, m, hole) {
  if (!hole) return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  const s = new THREE.Shape(); s.moveTo(-w / 2, -h / 2); s.lineTo(w / 2, -h / 2); s.lineTo(w / 2, h / 2); s.lineTo(-w / 2, h / 2); s.closePath();
  const [x, y, hw, hh] = hole, p = new THREE.Path(); p.moveTo(x - hw / 2, y - hh / 2); p.lineTo(x - hw / 2, y + hh / 2); p.lineTo(x + hw / 2, y + hh / 2); p.lineTo(x + hw / 2, y - hh / 2); p.closePath(); s.holes.push(p);
  const g = new THREE.ShapeGeometry(s), uv = g.attributes.uv, pos = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + w / 2) / w, (pos.getY(i) + h / 2) / h); return new THREE.Mesh(g, m);
}
const box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; return b; };
const rounded = (w, h, d, r, m, x, y, z) => { const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r; s.moveTo(-a, -h / 2); s.lineTo(a, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -b); s.lineTo(w / 2, b); s.quadraticCurveTo(w / 2, h / 2, a, h / 2); s.lineTo(-a, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, b); s.lineTo(-w / 2, -b); s.quadraticCurveTo(-w / 2, -h / 2, -a, -h / 2);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 0.02, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2, curveSegments: 6 }); g.translate(0, 0, -(d - 0.02) / 2); const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const ball = (r, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), m); o.scale.set(sx, sy, sz); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const cyl = (r, h, m, x, y, z, r2 = r) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r2, h, 32), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };

// the shell: floor, ceiling, three walls, skirting, a cornice, a window in the back or side wall
function shell(o) {
  const g = new THREE.Group(), wp = mat({ map: tex(paper(o.wall, o.stripe, o.seed), W / 0.9, H / 0.9), roughness: 0.85 }), side = wp.clone(), white = mat({ color: '#f3efe6', roughness: 0.45 });
  side.map = wp.map.clone(); side.map.repeat.set(D / 0.9, H / 0.9); side.map.needsUpdate = true;
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), mat({ map: o.floor, roughness: o.floorRough ?? 0.55 })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, -D / 2); fl.receiveShadow = true; g.add(fl);
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(W, D), mat({ color: '#f1ede6', roughness: 0.9 })); ce.rotation.x = Math.PI / 2; ce.position.set(0, H, -D / 2); g.add(ce);
  const back = wall(W, H, wp, o.win?.wall === 'back' ? o.win.at : null); back.position.set(0, H / 2, -D); back.receiveShadow = true; g.add(back);
  for (const s of [-1, 1]) { const w = wall(D, H, side, o.win?.wall === (s < 0 ? 'left' : 'right') ? o.win.at : null); w.rotation.y = -s * Math.PI / 2; w.position.set(s * W / 2, H / 2, -D / 2); w.receiveShadow = true; g.add(w); g.add(box(0.02, 0.14, D, white, s * (W / 2 - 0.01), 0.07, -D / 2), box(0.06, 0.08, D, white, s * (W / 2 - 0.03), H - 0.04, -D / 2)); }
  g.add(box(W, 0.14, 0.02, white, 0, 0.07, -D + 0.01), box(W, 0.08, 0.06, white, 0, H - 0.04, -D + 0.03));
  if (o.win) {      // the window: a painted frame, a sash bar, glass, the outside, a sill, and the daylight coming in
    const { wall: wl, at: [x, y, w, h] } = o.win, frame = mat({ color: '#f2eee6', roughness: 0.4 }), out = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.4, h + 0.4), new THREE.MeshBasicMaterial({ map: tex(outside(o.view)), toneMapped: false })), win = new THREE.Group();
    out.position.set(0, 0, -0.35); win.add(out); for (const [fw, fh, fx, fy] of [[w, 0.06, 0, h / 2], [w, 0.06, 0, -h / 2], [0.06, h, -w / 2, 0], [0.06, h, w / 2, 0], [w, 0.05, 0, 0], [0.03, h, 0, 0]]) win.add(box(fw, fh, 0.08, frame, fx, fy, -0.02));
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.04, transparent: true, opacity: 0.12, envMapIntensity: 1.5 })); glass.position.z = -0.03; win.add(glass); win.add(box(w + 0.16, 0.04, 0.16, frame, 0, -h / 2 - 0.03, 0.05));
    for (const [rw, rh, rx, ry] of [[w, 0.2, 0, h / 2 + 0.1], [w, 0.2, 0, -h / 2 - 0.1], [0.2, h + 0.4, -w / 2 - 0.1, 0], [0.2, h + 0.4, w / 2 + 0.1, 0]]) { const r = box(rw, rh, 0.22, side, rx, ry, -0.12); r.visible = false; win.add(r); }
    if (wl === 'back') win.position.set(x, y + H / 2, -D); else { const s = wl === 'left' ? -1 : 1; win.rotation.y = -s * Math.PI / 2; win.position.set(s * W / 2, y + H / 2, -D / 2 - x * -s); }
    g.add(win); g.win = win;
  }
  return g;
}
function light(scene, o) {
  scene.environment = studio(bakeR()); scene.environmentIntensity = 0.45;
  const sun = new THREE.DirectionalLight('#fff2df', o.sun ?? 2.2), [x, y, z] = o.from || [-1.2, 3.2, 2.4]; sun.position.set(x, y, z); sun.target.position.set(0, 0.6, -D / 2); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); const c = sun.shadow.camera; c.left = c.bottom = -3; c.right = c.top = 3; c.near = 0.5; c.far = 12; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02; sun.shadow.radius = 3; scene.add(sun, sun.target);
  const lamp = new THREE.PointLight('#ffd7a6', o.lamp ?? 4, 6, 1.6); lamp.position.set(0.2, H - 0.3, -D * 0.45); scene.add(lamp, new THREE.HemisphereLight('#f4f1ec', '#6b5a4c', 0.45));
}
let R0 = null; const bakeR = () => R0;
const C = (hex) => new THREE.Color(hex);
const ROOMS = {
  // a crane out of the window, and the washing across the room
  yusra: (g) => { const line = new THREE.CatmullRomCurve3([new THREE.Vector3(-W / 2, 2.25, -1.2), new THREE.Vector3(0, 2.05, -1.25), new THREE.Vector3(W / 2, 2.25, -1.3)]); g.add(new THREE.Mesh(new THREE.TubeGeometry(line, 40, 0.006, 6), mat({ color: '#ddd' })));
    for (const [t, col, w, h] of [[0.18, '#ff6a1f', 0.28, 0.4], [0.62, '#f4f1ea', 0.3, 0.42], [0.76, '#e8384f', 0.28, 0.38]]) { const p = line.getPoint(t), c = box(w, h, 0.01, mat({ color: col, roughness: 0.9, side: THREE.DoubleSide }), p.x, p.y - h / 2, p.z); c.rotation.z = (t - 0.5) * 0.1; g.add(c); }
    const wood = mat({ color: '#d79a3c', roughness: 0.5 }); g.add(box(1.0, 0.95, 0.5, wood, 1.05, 0.475, -D + 0.27)); for (let i = 0; i < 3; i++) { g.add(box(0.9, 0.26, 0.02, mat({ color: '#e7b25a', roughness: 0.45 }), 1.05, 0.2 + i * 0.3, -D + 0.53)); g.add(ball(0.025, gloss('#3a2a1a'), 0.85, 0.2 + i * 0.3, -D + 0.55), ball(0.025, gloss('#3a2a1a'), 1.25, 0.2 + i * 0.3, -D + 0.55)); } },
  // a hive, indoors, and the bees out of it
  bo: (g) => { const y1 = mat({ color: '#f2c14a', roughness: 0.6 }), y2 = mat({ color: '#e9a92a', roughness: 0.6 }), white = mat({ color: '#f1ece2', roughness: 0.6 });
    for (let i = 0; i < 3; i++) g.add(box(0.55, 0.28, 0.5, i % 2 ? y2 : y1, -1.0, 0.22 + i * 0.29, -1.9)); g.add(box(0.5, 0.06, 0.45, white, -1.0, 0.05, -1.9)); g.add(box(0.64, 0.09, 0.58, white, -1.0, 1.11, -1.9), box(0.12, 0.02, 0.01, mat({ color: '#2a2016' }), -1.0, 0.13, -1.64));
    const bee = mat({ color: '#e6b31e', roughness: 0.5 }); for (const [x, y, z] of [[-0.6, 1.3, -1.6], [-0.3, 1.55, -1.5], [-1.3, 1.6, -1.4], [-0.75, 1.0, -1.2], [0.2, 1.7, -1.7]]) g.add(ball(0.014, bee, x, y, z, 1.5, 1, 1));
    g.add(cyl(0.16, 0.26, gloss('#e979a8'), 1.3, 0.13, -2.1, 0.12)); for (let i = 0; i < 9; i++) { const l = ball(0.08, mat({ color: '#3f8a3e', roughness: 0.55 }), 1.3 + Math.sin(i * 2.4) * 0.12, 0.42 + i * 0.05, -2.1 + Math.cos(i * 2.4) * 0.1, 0.5, 2.2, 0.25); l.rotation.set(Math.sin(i) * 0.5, i * 0.7, Math.cos(i * 1.3) * 0.6); g.add(l); } },
  // the piano and the clock
  suhani: (g) => { const wood = new THREE.MeshPhysicalMaterial({ color: '#3a1820', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 }); g.add(box(1.5, 1.25, 0.55, wood, 0.75, 0.625, -D + 0.3), box(1.56, 0.06, 0.62, wood, 0.75, 1.28, -D + 0.32), box(1.5, 0.1, 0.28, wood, 0.75, 0.68, -D + 0.68));
    const keys = box(1.36, 0.02, 0.15, mat({ map: tex(keysPic()), roughness: 0.25 }), 0.75, 0.74, -D + 0.62); keys.material.map.wrapS = THREE.ClampToEdgeWrapping; g.add(keys); g.add(box(0.5, 0.32, 0.02, mat({ color: '#f6f1e4', roughness: 0.8 }), 0.75, 1.02, -D + 0.6));
    g.add(box(0.5, 0.48, 0.38, wood, 0.75, 0.24, -D + 1.05)); const cl = cyl(0.24, 0.06, mat({ map: tex(dialPic()), roughness: 0.3 }), 0.9, 1.95, -D + 0.04); cl.rotation.x = Math.PI / 2; cl.rotation.y = Math.PI; g.add(cl); },
  // the sofa, a map of the N2, the tall yellow cupboard and a red lamp
  kenna: (g) => { const fab = new THREE.MeshPhysicalMaterial({ color: '#c94a78', roughness: 0.9, sheen: 1, sheenRoughness: 0.5, sheenColor: C('#ffb0cc') });
    g.add(rounded(1.7, 0.42, 0.85, 0.06, fab, -0.75, 0.21, -D + 0.5), rounded(1.7, 0.5, 0.22, 0.08, fab, -0.75, 0.6, -D + 0.15), rounded(0.2, 0.62, 0.85, 0.08, fab, -1.65, 0.31, -D + 0.5), rounded(0.2, 0.62, 0.85, 0.08, fab, 0.15, 0.31, -D + 0.5));
    for (const x of [-1.15, -0.35]) g.add(rounded(0.78, 0.14, 0.7, 0.05, fab, x, 0.48, -D + 0.52));
    const map = box(1.0, 0.62, 0.02, mat({ map: tex(routeMap()), roughness: 0.6 }), -0.75, 1.55, -D + 0.02); map.material.map.wrapS = map.material.map.wrapT = THREE.ClampToEdgeWrapping; g.add(map, box(1.06, 0.68, 0.015, mat({ color: '#222', roughness: 0.4 }), -0.75, 1.55, -D + 0.008));
    g.add(box(0.62, 1.85, 0.45, mat({ color: '#e9b33a', roughness: 0.45 }), 1.25, 0.925, -D + 0.24)); for (const y of [0.5, 1.1, 1.6]) g.add(box(0.56, 0.01, 0.01, mat({ color: '#7a5414' }), 1.25, y, -D + 0.47));
    g.add(cyl(0.012, 1.5, mat({ color: '#222', metalness: 1, roughness: 0.3 }), 0.55, 0.75, -D + 0.35), cyl(0.12, 0.02, mat({ color: '#222', metalness: 1, roughness: 0.3 }), 0.55, 0.01, -D + 0.35)); const shade = ball(0.17, gloss('#d8352c'), 0.55, 1.6, -D + 0.35, 1, 0.8, 1); g.add(shade); },
  // the bath, a lifebelt and towels on a rail
  morag: (g) => { const enamel = new THREE.MeshPhysicalMaterial({ color: '#f7f5f0', roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05 }); g.add(rounded(1.6, 0.58, 0.72, 0.26, enamel, 0.75, 0.37, -D + 0.42)); const water = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.55), new THREE.MeshPhysicalMaterial({ color: '#9cc6d4', roughness: 0.05, transparent: true, opacity: 0.8 })); water.rotation.x = -Math.PI / 2; water.position.set(0.75, 0.6, -D + 0.42); g.add(water);
    for (const x of [0.1, 1.4]) for (const z of [-D + 0.16, -D + 0.68]) g.add(ball(0.04, mat({ color: '#c09a3e', metalness: 1, roughness: 0.3 }), x, 0.04, z));
    g.add(cyl(0.012, 0.3, mat({ color: '#ccc', metalness: 1, roughness: 0.2 }), 1.45, 0.82, -D + 0.12));
    const lb = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.075, 18, 48), mat({ map: tex(belt()), roughness: 0.5 })); lb.position.set(-0.9, 1.55, -D + 0.08); lb.castShadow = true; g.add(lb);
    g.add(cyl(0.012, 1.3, mat({ color: '#d0d0d0', metalness: 1, roughness: 0.2 }), -0.9, 1.0, -D + 0.1)); g.children.at(-1).rotation.z = Math.PI / 2;
    for (const [x, col, l] of [[-1.35, '#1c5fd0', 0.5], [-0.95, '#ffd84a', 0.42], [-0.55, '#e9583a', 0.56]]) g.add(rounded(0.3, l, 0.06, 0.02, new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.95, sheen: 1, sheenRoughness: 0.6, sheenColor: C('#ffffff') }), x, 1.0 - l / 2, -D + 0.12)); },
  // the oven with two loaves in it, flour sacks, and bread on the shelf
  tomek: (g) => { const cream = new THREE.MeshPhysicalMaterial({ color: '#e9e4d6', roughness: 0.25, clearcoat: 0.8 }); g.add(box(1.0, 1.0, 0.65, cream, 1.05, 0.5, -D + 0.34)); g.add(box(0.8, 0.5, 0.02, new THREE.MeshPhysicalMaterial({ color: '#141010', roughness: 0.05, clearcoat: 1 }), 1.05, 0.42, -D + 0.67));
    g.add(box(0.8, 0.03, 0.04, mat({ color: '#ccc', metalness: 1, roughness: 0.25 }), 1.05, 0.73, -D + 0.7)); for (const x of [0.75, 0.95, 1.15, 1.35]) { const k = cyl(0.035, 0.03, gloss('#222'), x, 0.88, -D + 0.68); k.rotation.x = Math.PI / 2; g.add(k); }
    const crust = new THREE.MeshPhysicalMaterial({ color: '#b86a2c', roughness: 0.6, clearcoat: 0.3 }); g.add(ball(0.13, crust, 0.9, 0.36, -D + 0.45, 1.4, 0.6, 1), ball(0.13, crust, 1.2, 0.36, -D + 0.45, 1.4, 0.6, 1));
    const sack = mat({ color: '#e6dcc4', roughness: 0.95 }); g.add(ball(0.3, sack, -1.25, 0.32, -D + 0.45, 1, 1.15, 0.85), ball(0.26, sack, -0.75, 0.28, -D + 0.4, 1, 1.1, 0.85));
    g.add(box(1.3, 0.04, 0.26, mat({ color: '#8a5a30', roughness: 0.5 }), -0.95, 1.55, -D + 0.14)); for (const x of [-1.35, -0.95, -0.55]) g.add(ball(0.12, crust, x, 1.66, -D + 0.14, 1.5, 0.65, 0.9)); },
};
const LOOK = {
  yusra: { wall: '#8db6d8', floor: () => boards('#b07a48', 11), win: { wall: 'back', at: [-0.9, 0.15, 0.85, 1.15] }, view: 'crane' },
  bo: { wall: '#bfdc9f', stripe: '#b2d38e', floor: () => boards('#9a6237', 12), win: { wall: 'back', at: [0.9, 0.3, 0.8, 1.05] } },
  suhani: { wall: '#8bcdbd', stripe: '#80c3b2', floor: () => boards('#7a4232', 13), win: { wall: 'back', at: [-1.0, 0.2, 0.8, 1.1] } },
  kenna: { wall: '#a99bdc', stripe: '#9d8fd2', floor: () => boards('#5e4466', 14) },
  morag: { wall: '#f0b4a0', floor: () => floorTiles('#3f8fae', 15, 10), floorRough: 0.3, win: { wall: 'back', at: [0.75, 0.55, 0.75, 0.75] }, view: 'sea' },
  tomek: { wall: '#f2d68e', stripe: '#ecca72', floor: () => floorTiles('#a9503a', 16, 6), floorRough: 0.6 },
};
const cache = new Map();
// a photograph of one room at w by h pixels; the camera stands just in front of the missing wall
export async function room(id, w, h, R) {
  R0 = R; const key = `${id}:${w}x${h}`; if (cache.has(key)) return cache.get(key); await oakReady;
  const o = LOOK[id], scene = new THREE.Scene(); light(scene, o); const s = shell({ ...o, floor: tex(o.floor(), id === 'morag' || id === 'tomek' ? 3 : 2.2, id === 'morag' || id === 'tomek' ? 2.4 : 1.7), seed: id.length * 7 }); scene.add(s); ROOMS[id](s);
  // the open front fills the picture: the sides or the ceiling are cropped, never the floor
  const a = w / h, cam = new THREE.PerspectiveCamera(46, a, 0.05, 30), half = Math.min(H / 2, W / 2 / a), fit = half / Math.tan((23 * Math.PI) / 180); cam.position.set(0, half, fit); cam.lookAt(0, half, -10);
  const c = bake(scene, cam, w, h); scene.traverse((m) => { m.geometry?.dispose(); }); const url = c ? await new Promise((r) => c.toBlob((b) => r(URL.createObjectURL(b)), 'image/webp', 0.88)) : null; cache.set(key, url); return url;
}
// the close between the flats: distemper above, glazed green tiles below, stone stairs climbing to the right; the top floor has a door instead
function closeWall() {
  return canvas(256, 512, (g, w, h) => { const R = rnd(21), y = Math.round(h * 0.46); g.fillStyle = '#e9b0bb'; g.fillRect(0, 0, w, y); g.fillStyle = '#0a5a45'; g.fillRect(0, y, w, 4); g.fillStyle = '#f2d36a'; g.fillRect(0, y + 4, w, 12); g.fillStyle = '#0a5a45'; g.fillRect(0, y + 16, w, 4); g.fillStyle = '#c4c8bf'; g.fillRect(0, y + 20, w, h);
    for (let ty = y + 20, row = 0; ty < h; ty += 26, row++) for (let tx = (row % 2) * -26; tx < w; tx += 52) { const t = 0.88 + R() * 0.18; g.fillStyle = `rgb(${18 * t | 0},${122 * t | 0},${94 * t | 0})`; g.fillRect(tx + 1, ty + 1, 50, 24); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(tx + 1, ty + 1, 50, 2); }
    grain(g, w, h, R, 12); });
}
export async function stair(top, w, h) {
  const key = `stair${top}:${w}x${h}`; if (cache.has(key)) return cache.get(key);
  const Ws = 1.5, scene = new THREE.Scene(); light(scene, { sun: 1.4, lamp: 3, from: [1.5, 3, 2] }); const t = tex(closeWall(), 1, 1), wm = mat({ map: t, roughness: 0.5 }), sm = mat({ map: t.clone(), roughness: 0.5 }), stone = mat({ color: '#9a918a', roughness: 0.85 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(Ws, H), wm); back.position.set(0, H / 2, -D); scene.add(back); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(D, H), sm); m.rotation.y = -s * Math.PI / 2; m.position.set(s * Ws / 2, H / 2, -D / 2); scene.add(m); }
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(Ws, D), stone); fl.rotation.x = -Math.PI / 2; fl.position.z = -D / 2; fl.receiveShadow = true; scene.add(fl); const ce = new THREE.Mesh(new THREE.PlaneGeometry(Ws, D), mat({ color: '#efe9e2', roughness: 0.9 })); ce.rotation.x = Math.PI / 2; ce.position.set(0, H, -D / 2); scene.add(ce);
  if (!top) for (let i = 0; i < 6; i++) { const s = box(Ws / 6 + 0.01, 0.34 * (i + 1), D, stone, -Ws / 2 + (i + 0.5) * (Ws / 6), 0.17 * (i + 1), -D / 2); s.material = stone.clone(); s.material.color.offsetHSL(0, 0, (i % 2) * 0.03); scene.add(s); scene.add(box(Ws / 6 + 0.012, 0.02, D, mat({ color: '#b6ada5', roughness: 0.6 }), -Ws / 2 + (i + 0.5) * (Ws / 6), 0.34 * (i + 1), -D / 2 + 0.01)); }
  else { scene.add(box(0.9, 2.1, 0.08, new THREE.MeshPhysicalMaterial({ color: '#c8406f', roughness: 0.3, clearcoat: 0.8 }), 0, 1.05, -D + 0.04), box(1.04, 2.2, 0.06, mat({ color: '#f1ece2', roughness: 0.4 }), 0, 1.1, -D + 0.02), ball(0.035, mat({ color: '#c9a23e', metalness: 1, roughness: 0.25 }), 0.32, 1.05, -D + 0.1)); for (const y of [0.5, 1.4]) scene.add(box(0.6, 0.6, 0.02, new THREE.MeshPhysicalMaterial({ color: '#b83a64', roughness: 0.35, clearcoat: 0.8 }), 0, y, -D + 0.085)); }
  const a = w / h, cam = new THREE.PerspectiveCamera(46, a, 0.05, 30), half = Math.min(H / 2, Ws / 2 / a), fit = half / Math.tan((23 * Math.PI) / 180); cam.position.set(0, half, fit); cam.lookAt(0, half, -10);
  const c = bake(scene, cam, w, h); const url = c ? await new Promise((r) => c.toBlob((b) => r(URL.createObjectURL(b)), 'image/webp', 0.88)) : null; cache.set(key, url); return url;
}
// dressed sandstone for the outside of the building, to frame it
export const ashlar = () => canvas(120, 120, (g, w, h) => { const R = rnd(31); g.fillStyle = '#b4674c'; g.fillRect(0, 0, w, h); for (let y = 0, r = 0; y < h; y += 20, r++) for (let x = (r % 2) * -30; x < w; x += 60) { const t = 0.86 + R() * 0.2; g.fillStyle = `rgb(${180 * t | 0},${104 * t | 0},${78 * t | 0})`; g.fillRect(x + 1, y + 1, 58, 18); g.fillStyle = 'rgba(255,230,210,.18)'; g.fillRect(x + 1, y + 1, 58, 1.5); } grain(g, w, h, R, 22); }).toDataURL('image/jpeg', 0.85);
