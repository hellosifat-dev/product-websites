// Procedural flying pieces for each blend: leaves, sugar, spices, lemon, petals, milk.
import * as THREE from './vendor/three.min.js';
import { RoundedBoxGeometry, mergeGeometries } from './vendor/three.min.js';

const C = h => new THREE.Color(h);

function paint(geo, fn) {
  const pos = geo.attributes.position, n = pos.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const c = fn(pos.getX(i), pos.getY(i), pos.getZ(i), i); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}
const solid = (geo, hex) => { const c = C(hex); return paint(geo, () => c); };

function noiseTexture(size = 128, seed = 1) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const g = cv.getContext('2d'); const img = g.createImageData(size, size);
  let s = seed * 9301 + 49297;
  const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < size * size; i++) { const v = 90 + rnd() * 165; img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// A leaf-like strip: u runs base to tip, v across. Options shape width, cupping, bend and twist.
function leafGeometry({ len = 1, width = 0.42, cup = 0.12, bend = 0.18, twist = 0, segU = 14, segV = 4, profile, color }) {
  const g = new THREE.PlaneGeometry(1, 1, segU, segV);
  const p = g.attributes.position;
  const prof = profile || (u => Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.96 + 0.02)), 0.8) * (1 - 0.3 * u));
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 0.5, v = p.getY(i) * 2;
    const w = width / 2 * prof(u);
    let x = (u - 0.5) * len, y = v * w;
    let z = cup * v * v * (w / (width / 2 + 1e-6)) + bend * (u - 0.5) * (u - 0.5) * len - 0.012 * Math.pow(1 - Math.abs(v), 6);
    if (twist) { const a = twist * (u - 0.5); const yy = y * Math.cos(a) - z * Math.sin(a), zz = y * Math.sin(a) + z * Math.cos(a); y = yy; z = zz; }
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  if (color) paint(g, (x, y, z, i) => color((p.getX(i) / len) + 0.5, y));
  return g;
}

function petalGeometry() {
  const g = new THREE.PlaneGeometry(1, 1, 12, 10);
  const p = g.attributes.position;
  const base = C('#F7C3CC'), mid = C('#D5566F'), edge = C('#B12B48');
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const u = p.getY(i) + 0.5, v = p.getX(i) * 2;
    const w = 0.5 * Math.sqrt(Math.max(0, 1 - Math.pow((u - 0.64) / 0.66, 2))) + 0.02;
    const x = v * w, y = (u - 0.5) * 1.0;
    const z = 0.32 * v * v * w + 0.22 * u * u * u - 0.06 * Math.sin(v * 3.1) * u;
    p.setXYZ(i, x, y, z);
    const c = base.clone().lerp(mid, Math.min(1, u * 1.6)).lerp(edge, Math.max(0, (Math.abs(v) * u - 0.45)) * 1.4);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

function cardamomGeometry() {
  const g = new THREE.SphereGeometry(0.5, 22, 16);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const th = Math.atan2(z, x);
    const r = 1 + 0.12 * Math.cos(3 * th) + 0.03 * Math.cos(22 * y);
    const pinch = 1 - 0.35 * Math.pow(Math.abs(y * 2), 2.5);
    x *= r * pinch; z *= r * pinch;
    p.setXYZ(i, x * 0.42, y * 0.9 + (y > 0.47 ? 0.04 : 0), z * 0.42);
  }
  g.computeVertexNormals();
  const a = C('#7E9A3A'), b = C('#4E6524');
  return paint(g, (x, y) => a.clone().lerp(b, Math.abs(y) * 1.6));
}

function cinnamonGeometry() {
  const pts = [], inner = [];
  const turns = Math.PI * 2 * 1.35, steps = 46;
  for (let k = 0; k <= steps; k++) {
    const a = k / steps * turns, r = 0.12 - a * 0.0062;
    pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r));
    const ri = r - 0.017; inner.push(new THREE.Vector2(Math.cos(a) * ri, Math.sin(a) * ri));
  }
  const shape = new THREE.Shape([...pts, ...inner.reverse()]);
  const g = new THREE.ExtrudeGeometry(shape, { depth: 1.25, bevelEnabled: false, curveSegments: 2, steps: 1 });
  g.center();
  g.computeVertexNormals();
  const a = C('#9A5426'), b = C('#6A3215');
  return paint(g, (x, y, z) => a.clone().lerp(b, 0.5 + 0.5 * Math.sin(z * 9 + x * 40)));
}

function starAniseGeometry() {
  const parts = [];
  const pod = C('#6A2F14'), seed = C('#B57A3E'), hub = C('#4E220E');
  for (let k = 0; k < 8; k++) {
    const s = new THREE.SphereGeometry(0.5, 12, 8);
    s.scale(0.36, 0.12, 0.15); s.translate(0.2, 0, 0);
    // open the top of each carpel into a boat shape
    const p = s.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.02) p.setY(i, 0.02 + (p.getY(i) - 0.02) * 0.25);
    s.computeVertexNormals();
    solid(s, k % 2 ? '#6E3317' : '#5E2911');
    s.rotateY(k * Math.PI / 4 + (k % 3) * 0.04);
    parts.push(s);
    const sd = new THREE.SphereGeometry(0.045, 8, 6); sd.scale(1.4, 0.8, 1); sd.translate(0.2, 0.03, 0); solid(sd, '#B57A3E'); sd.rotateY(k * Math.PI / 4); parts.push(sd);
  }
  const h = new THREE.CylinderGeometry(0.05, 0.07, 0.09, 10); solid(h, '#4E220E'); parts.push(h);
  const g = mergeGeometries(parts.map(q => q.toNonIndexed ? (q.index ? q.toNonIndexed() : q) : q));
  g.computeVertexNormals();
  return g;
}

function cloveGeometry() {
  const parts = [];
  const stem = new THREE.CylinderGeometry(0.028, 0.016, 0.34, 8); stem.translate(0, -0.17, 0); solid(stem, '#4A2413'); parts.push(stem);
  const head = new THREE.SphereGeometry(0.058, 10, 8); head.translate(0, 0.06, 0); solid(head, '#8A5530'); parts.push(head);
  for (let k = 0; k < 4; k++) {
    const c = new THREE.ConeGeometry(0.028, 0.09, 6); c.rotateZ(0.6); c.translate(0.045, 0.02, 0); c.rotateY(k * Math.PI / 2); solid(c, '#5A2C16'); parts.push(c);
  }
  const g = mergeGeometries(parts.map(q => q.index ? q.toNonIndexed() : q));
  g.computeVertexNormals();
  return g;
}

function lemonTexture() {
  const s = 256, cv = document.createElement('canvas'); cv.width = cv.height = s;
  const g = cv.getContext('2d'); const c = s / 2;
  g.fillStyle = '#E7C318'; g.fillRect(0, 0, s, s);
  g.beginPath(); g.arc(c, c, c * 0.93, 0, 7); g.fillStyle = '#FFF6D8'; g.fill();
  const n = 10;
  for (let k = 0; k < n; k++) {
    const a0 = k / n * Math.PI * 2 + 0.05, a1 = (k + 1) / n * Math.PI * 2 - 0.05;
    g.beginPath(); g.moveTo(c + Math.cos((a0 + a1) / 2) * 10, c + Math.sin((a0 + a1) / 2) * 10);
    g.arc(c, c, c * 0.84, a0, a1); g.closePath();
    const gr = g.createRadialGradient(c, c, 6, c, c, c * 0.84);
    gr.addColorStop(0, '#FFF3B0'); gr.addColorStop(0.6, '#F9DB4E'); gr.addColorStop(1, '#F3C928');
    g.fillStyle = gr; g.fill();
    for (let d = 0; d < 9; d++) { const a = a0 + Math.random() * (a1 - a0), r = 20 + Math.random() * c * 0.6; g.fillStyle = 'rgba(255,250,220,.55)'; g.beginPath(); g.ellipse(c + Math.cos(a) * r, c + Math.sin(a) * r, 5, 2, a, 0, 7); g.fill(); }
  }
  g.beginPath(); g.arc(c, c, 9, 0, 7); g.fillStyle = '#FFF8E0'; g.fill();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

function dropGeometry() {
  const g = new THREE.SphereGeometry(0.5, 24, 18);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (y > 0) { const k = 1 - Math.pow(y / 0.5, 1.4) * 0.92; x *= k; z *= k; y *= 1.55; }
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
}

// Returns, per blend id, a list of piece kinds: geometry, material, count and size range.
export function buildPieceKinds(mobile) {
  const bump = noiseTexture(128, 3);
  const m = n => Math.max(4, Math.round(n * (mobile ? 0.5 : 1)));
  const vc = (o = {}) => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.55, ...o });

  const twisted = leafGeometry({
    len: 0.62, width: 0.2, cup: 0.22, bend: 0.12, twist: 4.2, segU: 16, segV: 3,
    color: u => C('#26130A').lerp(C('#5A3218'), u * 0.8).lerp(C('#E7AE4E'), Math.max(0, (u - 0.7) / 0.3))
  });
  const teaLeaf = leafGeometry({
    len: 1.0, width: 0.44, cup: 0.13, bend: 0.24, twist: 0.45, segU: 22, segV: 6,
    profile: u => Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.96 + 0.02)), 0.72) * (1 - 0.28 * u) * (1 + 0.045 * Math.sin(u * 78)),
    color: (u, y) => C('#1F5A1A').lerp(C('#6FAF3A'), Math.max(0, 1 - Math.abs(y) * 26) * 0.7 + u * 0.12)
  });
  const freshLeaf = leafGeometry({
    len: 0.9, width: 0.38, cup: 0.1, bend: 0.22, twist: 0.5,
    color: (u, y) => C('#3F8A26').lerp(C('#9BD15A'), Math.max(0, 1 - Math.abs(y) * 22) * 0.6 + u * 0.15)
  });
  const blade = leafGeometry({
    len: 2.3, width: 0.12, cup: 0.04, bend: 0.38, twist: 1.2, segU: 28, segV: 2,
    profile: u => 1 - Math.pow(u, 3) * 0.95,
    color: u => C('#E6E8A2').lerp(C('#4F8F24'), Math.min(1, u * 1.4))
  });
  const lemonTex = lemonTexture();

  return {
    gold: [
      { name: 'tealeaf', geo: teaLeaf, mat: vc({ roughness: 0.4, clearcoat: 0.7, clearcoatRoughness: 0.25, side: THREE.DoubleSide }), count: m(40), size: [0.62, 1.1] },
      { name: 'dried', geo: twisted, mat: vc({ roughness: 0.6, sheen: 0.5, sheenColor: C('#E9B45C'), side: THREE.DoubleSide }), count: m(44), size: [0.8, 1.4] },
      { name: 'sugar', geo: new RoundedBoxGeometry(0.36, 0.36, 0.36, 3, 0.035), mat: new THREE.MeshPhysicalMaterial({ color: '#D8CFC1', roughness: 0.85, bumpMap: bump, bumpScale: 2.2, sheen: 0.3, sheenColor: C('#ffffff'), clearcoat: 0.2, clearcoatRoughness: 0.5 }), count: m(20), size: [0.75, 1.2] }
    ],
    masala: [
      { name: 'cardamom', geo: cardamomGeometry(), mat: vc({ roughness: 0.6, sheen: 0.5, sheenColor: C('#D7E6A0') }), count: m(26), size: [0.5, 0.78] },
      { name: 'cinnamon', geo: cinnamonGeometry(), mat: vc({ roughness: 0.82, bumpMap: bump, bumpScale: 3 }), count: m(14), size: [0.8, 1.25] },
      { name: 'anise', geo: starAniseGeometry(), mat: vc({ roughness: 0.66, clearcoat: 0.25 }), count: m(16), size: [1.0, 1.6] },
      { name: 'clove', geo: cloveGeometry(), mat: vc({ roughness: 0.7 }), count: m(40), size: [1.1, 1.7] }
    ],
    green: [
      { name: 'blade', geo: blade, mat: vc({ roughness: 0.48, clearcoat: 0.35, side: THREE.DoubleSide }), count: m(26), size: [0.7, 1.2] },
      { name: 'lemon', geo: new THREE.CylinderGeometry(0.42, 0.42, 0.075, 40, 1), mat: [
        new THREE.MeshPhysicalMaterial({ color: '#EAC51E', roughness: 0.45, clearcoat: 0.5 }),
        new THREE.MeshPhysicalMaterial({ map: lemonTex, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.2, emissive: C('#4a3a00'), emissiveMap: lemonTex, emissiveIntensity: 0.35 }),
        new THREE.MeshPhysicalMaterial({ map: lemonTex, roughness: 0.3, clearcoat: 0.8, emissive: C('#4a3a00'), emissiveMap: lemonTex, emissiveIntensity: 0.35 })
      ], count: m(14), size: [0.75, 1.2] },
      { name: 'leaf', geo: freshLeaf, mat: vc({ roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.3, side: THREE.DoubleSide }), count: m(30), size: [0.65, 1.15] }
    ],
    rose: [
      { name: 'petal', geo: petalGeometry(), mat: vc({ roughness: 0.6, sheen: 1, sheenRoughness: 0.45, sheenColor: C('#FFC2D0'), side: THREE.DoubleSide }), count: m(72), size: [0.45, 0.95] },
      { name: 'drop', geo: dropGeometry(), mat: new THREE.MeshPhysicalMaterial({ color: '#FFF9F2', roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08, sheen: 0.4, sheenColor: C('#ffe9ee'), emissive: C('#3a2a2c'), emissiveIntensity: 0.15 }), count: m(28), size: [0.2, 0.5] }
    ]
  };
}

export { leafGeometry, noiseTexture };
