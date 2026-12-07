// Procedural ingredient pieces. Every kit is a list of instanced meshes built from primitives,
// canvas textures and a little vertex sculpting; no models are downloaded.
import * as THREE from './vendor/three.min.js';
import { RoundedBoxGeometry, mergeGeometries } from './vendor/three.min.js';

const TAU = Math.PI * 2;
const texCache = new Map();

function canvasTex(key, size, draw) {
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  draw(g, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  texCache.set(key, t);
  return t;
}

// Seeded random so every load looks the same (stills for reels stay identical).
export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

/* ---------- slice textures ---------- */
function citrusTex(name, rind, pith, flesh, fleshHi, segs) {
  return canvasTex(name, 512, (g, S) => {
    const c = S / 2, R = S / 2;
    g.fillStyle = rind; g.beginPath(); g.arc(c, c, R, 0, TAU); g.fill();
    g.fillStyle = pith; g.beginPath(); g.arc(c, c, R * 0.9, 0, TAU); g.fill();
    const r = rng(segs * 97);
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * TAU + 0.045, a1 = ((i + 1) / segs) * TAU - 0.045;
      const grad = g.createRadialGradient(c, c, R * 0.08, c, c, R * 0.86);
      grad.addColorStop(0, fleshHi); grad.addColorStop(1, flesh);
      g.fillStyle = grad;
      g.beginPath(); g.moveTo(c + Math.cos((a0 + a1) / 2) * R * 0.1, c + Math.sin((a0 + a1) / 2) * R * 0.1);
      g.arc(c, c, R * 0.84, a0, a1); g.closePath(); g.fill();
      // juice vesicles
      for (let k = 0; k < 26; k++) {
        const a = a0 + (a1 - a0) * (0.15 + r() * 0.7), d = R * (0.2 + r() * 0.6);
        g.fillStyle = `rgba(255,255,255,${0.12 + r() * 0.18})`;
        g.beginPath(); g.ellipse(c + Math.cos(a) * d, c + Math.sin(a) * d, 3 + r() * 6, 1.5 + r() * 2.5, a, 0, TAU); g.fill();
      }
    }
    g.fillStyle = pith; g.beginPath(); g.arc(c, c, R * 0.07, 0, TAU); g.fill();
  });
}

function cucumberTex() {
  return canvasTex('cucumber', 512, (g, S) => {
    const c = S / 2, R = S / 2;
    g.fillStyle = '#1F5E1A'; g.beginPath(); g.arc(c, c, R, 0, TAU); g.fill();
    g.fillStyle = '#7DB548'; g.beginPath(); g.arc(c, c, R * 0.93, 0, TAU); g.fill();
    const grad = g.createRadialGradient(c, c, 0, c, c, R * 0.9);
    grad.addColorStop(0, '#E9F7C8'); grad.addColorStop(0.7, '#CDEB9C'); grad.addColorStop(1, '#A9D774');
    g.fillStyle = grad; g.beginPath(); g.arc(c, c, R * 0.88, 0, TAU); g.fill();
    const r = rng(11);
    for (let i = 0; i < 3; i++) {
      const a = i / 3 * TAU - Math.PI / 2;
      g.save(); g.translate(c + Math.cos(a) * R * 0.27, c + Math.sin(a) * R * 0.27); g.rotate(a);
      g.fillStyle = 'rgba(236,250,210,0.9)'; g.beginPath(); g.ellipse(0, 0, R * 0.26, R * 0.17, 0, 0, TAU); g.fill();
      for (let k = 0; k < 5; k++) {
        g.fillStyle = '#F7F1D2';
        g.beginPath(); g.ellipse((k - 2) * R * 0.085, (r() - 0.5) * R * 0.08, R * 0.04, R * 0.022, Math.PI / 2, 0, TAU); g.fill();
      }
      g.restore();
    }
  });
}

function beetTex() {
  return canvasTex('beet', 512, (g, S) => {
    const c = S / 2, R = S / 2;
    g.fillStyle = '#3E0619'; g.beginPath(); g.arc(c, c, R, 0, TAU); g.fill();
    const r = rng(5);
    for (let i = 0; i < 9; i++) {
      const rr = R * (0.95 - i * 0.105);
      g.fillStyle = i % 2 ? '#E0458A' : '#9B0C4B';
      g.beginPath();
      for (let k = 0; k <= 64; k++) {
        const a = k / 64 * TAU, w = 1 + 0.035 * Math.sin(a * 5 + i) + 0.02 * (r() - 0.5);
        const x = c + Math.cos(a) * rr * w, y = c + Math.sin(a) * rr * w;
        k ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.fill();
    }
  });
}

function leafTex() {
  return canvasTex('leaf', 256, (g, S) => {
    g.clearRect(0, 0, S, S);
    const grad = g.createLinearGradient(0, 0, S, 0);
    grad.addColorStop(0, '#1F8E3D'); grad.addColorStop(0.5, '#43C460'); grad.addColorStop(1, '#1F8E3D');
    g.fillStyle = grad;
    g.beginPath(); g.moveTo(S / 2, S * 0.02);
    g.bezierCurveTo(S * 0.98, S * 0.25, S * 0.86, S * 0.75, S / 2, S * 0.98);
    g.bezierCurveTo(S * 0.14, S * 0.75, S * 0.02, S * 0.25, S / 2, S * 0.02);
    g.fill();
    g.strokeStyle = 'rgba(220,255,210,0.55)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(S / 2, S * 0.06); g.lineTo(S / 2, S * 0.94); g.stroke();
    g.lineWidth = 1.6;
    for (let i = 1; i < 7; i++) {
      const y = S * (0.12 + i * 0.12);
      g.beginPath(); g.moveTo(S / 2, y); g.quadraticCurveTo(S * 0.66, y - S * 0.06, S * 0.8, y - S * 0.12); g.stroke();
      g.beginPath(); g.moveTo(S / 2, y); g.quadraticCurveTo(S * 0.34, y - S * 0.06, S * 0.2, y - S * 0.12); g.stroke();
    }
  });
}

/* ---------- geometries ---------- */
const geoCache = new Map();
const cached = (k, f) => (geoCache.has(k) ? geoCache.get(k) : (geoCache.set(k, f()), geoCache.get(k)));

const sliceGeo = () => cached('slice', () => new THREE.CylinderGeometry(1, 1, 0.16, 48, 1).rotateX(Math.PI / 2));

function cubeGeo() {
  return cached('cube', () => {
    const g = new RoundedBoxGeometry(1, 1, 1, 4, 0.17);
    const p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { // slightly hand-cut, not machined
      v.fromBufferAttribute(p, i);
      const n = 0.035 * Math.sin(v.x * 7.1 + v.y * 3.3) + 0.03 * Math.sin(v.z * 6.3 - v.y * 4.1);
      v.multiplyScalar(1 + n); p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals(); return g;
  });
}

function iceGeo() {
  return cached('ice', () => {
    const g = new RoundedBoxGeometry(1, 0.9, 0.95, 3, 0.12);
    const p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      v.multiplyScalar(1 + 0.05 * Math.sin(v.x * 5 + v.z * 3) + 0.04 * Math.cos(v.y * 6));
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals(); return g;
  });
}

function podGeo() { // cardamom pod: ribbed, tapered spindle
  return cached('pod', () => {
    const g = new THREE.SphereGeometry(0.5, 20, 14);
    const p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const a = Math.atan2(v.z, v.x), t = v.y / 0.5;
      const rib = 1 + 0.09 * Math.cos(a * 3);
      const taper = Math.pow(Math.max(0, 1 - t * t), 0.42);
      p.setXYZ(i, v.x * rib * (0.6 + 0.4 * taper), v.y * 1.9, v.z * rib * (0.6 + 0.4 * taper));
    }
    g.computeVertexNormals(); return g;
  });
}

function raspberryGeo() {
  return cached('rasp', () => {
    const parts = [], N = 46, base = new THREE.SphereGeometry(0.25, 10, 8);
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 1.7, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996;
      const d = base.clone();
      d.translate(Math.cos(a) * r * 0.78, y * 0.86, Math.sin(a) * r * 0.78);
      parts.push(d);
    }
    return mergeGeometries(parts);
  });
}

function blueberryGeo() {
  return cached('blue', () => {
    const s = new THREE.SphereGeometry(1, 28, 20); s.scale(1, 0.86, 1);
    const p = s.attributes.position;
    for (let i = 0; i < p.count; i++) { // crown dimple
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z);
      if (y > 0 && r < 0.3) p.setY(i, y - (0.3 - r) * 0.55);
    }
    s.computeVertexNormals();
    const crown = new THREE.TorusGeometry(0.2, 0.06, 6, 5); crown.rotateX(Math.PI / 2); crown.translate(0, 0.72, 0);
    return mergeGeometries([s.toNonIndexed(), crown.toNonIndexed()]);
  });
}

function leafGeo() {
  return cached('leafg', () => {
    const g = new THREE.PlaneGeometry(1, 1.6, 6, 12), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      p.setZ(i, x * x * 0.55 - y * y * 0.12 + 0.05 * Math.sin(y * 4));
    }
    g.computeVertexNormals(); return g;
  });
}

function appleGeo() { // crescent wedge with green skin on the outer rim
  return cached('apple', () => {
    const sh = new THREE.Shape(), a0 = -0.95, a1 = 0.95;
    sh.moveTo(Math.cos(a0), Math.sin(a0));
    sh.absarc(0, 0, 1, a0, a1, false);
    sh.quadraticCurveTo(0.18, 0.18, 0.28, 0);
    sh.quadraticCurveTo(0.18, -0.18, Math.cos(a0), Math.sin(a0));
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.28, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2, curveSegments: 20 });
    g.translate(-0.55, 0, -0.14);
    const p = g.attributes.position, col = new Float32Array(p.count * 3);
    const skin = new THREE.Color('#78C03A'), flesh = new THREE.Color('#F6F2CF'), tmp = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const r = Math.hypot(p.getX(i) + 0.55, p.getY(i));
      tmp.copy(flesh).lerp(skin, THREE.MathUtils.smoothstep(r, 0.9, 1.02));
      col.set([tmp.r, tmp.g, tmp.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals(); return g;
  });
}

function gingerGeo() {
  return cached('ginger', () => {
    const parts = [];
    const lobes = [[0, 0, 0, 0.62, 0.3], [0.78, 0.2, 0.04, 0.42, 0.24], [-0.7, 0.12, -0.04, 0.4, 0.26], [0.2, 0.42, 0.0, 0.18, 0.3], [-0.25, -0.3, 0.02, 0.2, 0.26]];
    for (const [x, y, z, rx, ry] of lobes) {
      const s = new THREE.IcosahedronGeometry(1, 3); s.scale(rx * 1.3, ry, rx * 0.95); s.translate(x, y, z); parts.push(s);
    }
    const g = mergeGeometries(parts), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + 0.05 * Math.sin(x * 9 + y * 5) * Math.cos(z * 7);
      p.setXYZ(i, x * n, y * n, z * n);
    }
    g.computeVertexNormals(); return g;
  });
}

function arilGeo() {
  return cached('aril', () => { const g = new THREE.IcosahedronGeometry(1, 1); g.scale(0.62, 0.62, 0.9); return g; });
}

/* ---------- materials ---------- */
const phys = o => new THREE.MeshPhysicalMaterial(o);

function sliceMats(tex, rind) {
  const face = phys({ map: tex, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.18, sheen: 0.3, sheenColor: new THREE.Color('#ffffff') });
  const side = phys({ color: rind, roughness: 0.45, clearcoat: 0.4 });
  return [side, face, face];
}

/* ---------- kits ----------
   Each entry: geometry, material, count (desktop), size range (world units), spin speed. */
export function kitSpec(name) {
  switch (name) {
    case 'mango': return [
      { geo: cubeGeo(), mat: phys({ color: '#FF8A00', roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.22, emissive: '#FF5A00', emissiveIntensity: 0.16, envMapIntensity: 0.35 }), n: 26, size: [0.34, 0.58], spin: 0.5, jitter: 0.06 },
      { geo: podGeo(), mat: phys({ color: '#6E8F35', roughness: 0.6, envMapIntensity: 0.6, sheen: 0.5, sheenColor: new THREE.Color('#D6EBA0') }), n: 14, size: [0.15, 0.22], spin: 0.9, jitter: 0.05 },
      { geo: iceGeo(), mat: phys({ color: '#FFFFFF', roughness: 0.06, metalness: 0, clearcoat: 1, transparent: true, opacity: 0.42, envMapIntensity: 2.4, depthWrite: false, ior: 1.31, specularIntensity: 1 }), n: 12, size: [0.45, 0.72], spin: 0.35, transparent: true }
    ];
    case 'beet': return [
      { geo: raspberryGeo(), mat: phys({ color: '#D0124A', roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.2, sheen: 0.5, sheenColor: new THREE.Color('#FF7A9A'), emissive: '#5A0018', emissiveIntensity: 0.2 }), n: 14, size: [0.3, 0.44], spin: 0.6, jitter: 0.05 },
      { geo: blueberryGeo(), mat: phys({ color: '#2B3270', roughness: 0.55, sheen: 1, sheenRoughness: 0.5, sheenColor: new THREE.Color('#A3ACE0'), clearcoat: 0.2 }), n: 14, size: [0.22, 0.32], spin: 0.7, jitter: 0.04 },
      { geo: sliceGeo(), mat: sliceMats(beetTex(), '#3E0619'), n: 10, size: [0.55, 0.85], spin: 0.4 },
      { geo: leafGeo(), mat: phys({ map: leafTex(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.45, sheen: 0.6, sheenColor: new THREE.Color('#BFFFC6') }), n: 14, size: [0.42, 0.62], spin: 0.8 }
    ];
    case 'green': return [
      { geo: sliceGeo(), mat: sliceMats(cucumberTex(), '#1F5E1A'), n: 14, size: [0.55, 0.8], spin: 0.4 },
      { geo: appleGeo(), mat: phys({ vertexColors: true, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.2 }), n: 10, size: [0.55, 0.78], spin: 0.5 },
      { geo: sliceGeo(), mat: sliceMats(citrusTex('lime', '#2E8C24', '#EEF7CF', '#A6D33A', '#E2F59A', 9), '#2E8C24'), n: 10, size: [0.48, 0.7], spin: 0.45 },
      { geo: gingerGeo(), mat: phys({ color: '#C99A5B', roughness: 0.78, sheen: 0.5, sheenColor: new THREE.Color('#FFE9C2') }), n: 8, size: [0.36, 0.5], spin: 0.4, jitter: 0.05 }
    ];
    case 'citrus': return [
      { geo: sliceGeo(), mat: sliceMats(citrusTex('orange', '#F06A0C', '#FFE9C9', '#FF8C16', '#FFC15A', 10), '#F06A0C'), n: 12, size: [0.6, 0.9], spin: 0.4 },
      { geo: sliceGeo(), mat: sliceMats(citrusTex('lemon', '#F5C800', '#FFF7D6', '#FFE04A', '#FFF3A6', 9), '#F2C200'), n: 10, size: [0.5, 0.75], spin: 0.45 },
      { geo: arilGeo(), mat: phys({ color: '#C4002E', roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05, emissive: '#5C0012', emissiveIntensity: 0.35, flatShading: true }), n: 34, size: [0.13, 0.2], spin: 1.1, jitter: 0.05 }
    ];
  }
  return [];
}
