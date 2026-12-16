// One steel bicycle, made of code. Every page uses this file: it can be dressed, painted, taken apart and pedalled.
import * as THREE from '../vendor/three.min.js';
import { PAINTS, SIZES, STARTS } from './data.js';

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const UP = V(0, 1, 0), FWD = V(0, 0, 1), TAU = Math.PI * 2;

/* ---- small geometry kit ---- */
export function merge(list) {
  let n = 0, m = 0;
  for (const g of list) { if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i)); n += g.attributes.position.count; m += g.index.count; }
  const p = new Float32Array(n * 3), q = new Float32Array(n * 3), u = new Float32Array(n * 2), ix = new Uint32Array(m); let a = 0, b = 0;
  for (const g of list) {
    p.set(g.attributes.position.array, a * 3); q.set(g.attributes.normal.array, a * 3); if (g.attributes.uv) u.set(g.attributes.uv.array, a * 2);
    const s = g.index.array; for (let i = 0; i < s.length; i++) ix[b + i] = s[i] + a; a += g.attributes.position.count; b += s.length; g.dispose();
  }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(p, 3)); o.setAttribute('normal', new THREE.BufferAttribute(q, 3)); o.setAttribute('uv', new THREE.BufferAttribute(u, 2)); o.setIndex(new THREE.BufferAttribute(ix, 1)); return o;
}
const turn = (g, from, to) => g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(from, to));
export function tube(a, b, r0, r1 = r0, seg = 20) { const d = b.clone().sub(a), g = turn(new THREE.CylinderGeometry(r1, r0, d.length(), seg, 1), UP, d.clone().normalize()), m = a.clone().add(b).multiplyScalar(0.5); return g.translate(m.x, m.y, m.z); }
export const curve = (pts, r, seg = 48, rad = 10) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5), seg, r, rad);
const ring = (R, r, a = 8, b = 28) => new THREE.TorusGeometry(R, r, a, b);
export const disc = (r, w, x = 0, y = 0, z = 0, seg = 28, r2 = r) => new THREE.CylinderGeometry(r2, r, w, seg).rotateX(Math.PI / 2).translate(x, y, z);
const lathe = (pts, seg = 96) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg).rotateX(Math.PI / 2);
const flipU = (g) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, 1 - u.getX(i), 1 - u.getY(i)); return g; };
const ball = (r, x, y, z, s = 14) => new THREE.SphereGeometry(r, s, Math.ceil(s * 0.7)).translate(x, y, z);
export function rbox(w, h, d, r = 0.02) {
  const g = new THREE.BoxGeometry(w, h, d, 6, 6, 6), p = g.attributes.position, q = g.attributes.normal, c = V(0, 0), v = V(0, 0);
  // gather the grid toward the edges so the corners are round, then push each point out by the radius
  const snap = (t, half) => { const i = Math.round((t / half + 1) * 3); return [-half, -half + r * 0.3, -half + r, 0, half - r, half - r * 0.3, half][i]; };
  for (let i = 0; i < p.count; i++) {
    v.set(snap(p.getX(i), w / 2), snap(p.getY(i), h / 2), snap(p.getZ(i), d / 2));
    c.set(clamp(v.x, -w / 2 + r, w / 2 - r), clamp(v.y, -h / 2 + r, h / 2 - r), clamp(v.z, -d / 2 + r, d / 2 - r)); const n = v.sub(c).normalize();
    p.setXYZ(i, c.x + n.x * r, c.y + n.y * r, c.z + n.z * r); q.setXYZ(i, n.x, n.y, n.z);
  }
  return g;
}

/* ---- frame geometry for one size. x is forward, y is up, +z is the side with the chain ---- */
export function frameAt(size = 'M', kind = 'diamond') {
  const s = SIZES[size] || SIZES.M, bb = V(0, 0.272), ra = V(-0.425, 0.342), fa = V(0.588 + (s.seat - 0.54) * 0.5, 0.342), sa = V(-Math.cos(1.274), Math.sin(1.274)), ha = V(-Math.cos(1.265), Math.sin(1.265)), fw = V(ha.y, -ha.x);
  const crown = fa.clone().addScaledVector(fw, -0.046).addScaledVector(ha, 0.385), hb = crown.clone().addScaledVector(ha, 0.014), ht = hb.clone().addScaledVector(ha, s.head), st = bb.clone().addScaledVector(sa, s.seat), step = kind === 'step';
  const tt0 = step ? bb.clone().addScaledVector(sa, s.seat * 0.40) : st.clone().addScaledVector(sa, -0.028), tt1 = step ? hb.clone().addScaledVector(ha, s.head * 0.78) : ht.clone().addScaledVector(ha, -0.032), dt1 = hb.clone().addScaledVector(ha, step ? 0.026 : 0.034);
  return { s, kind, bb, ra, fa, sa, ha, fw, crown, hb, ht, st, tt0, tt1, dt1, top: st.clone().addScaledVector(sa, s.post), bar: ht.clone().addScaledVector(ha, 0.052) };
}

/* ---- chain: a belt round any number of wheels, in travel order. d -1 is clockwise ---- */
export function belt(cs) {
  const n = cs.length, seg = [], tan = cs.map((c, i) => {
    const e = cs[(i + 1) % n], dx = e.x - c.x, dy = e.y - c.y, p = -c.d * c.r, q = -e.d * e.r, th = Math.atan2(dy, dx) - Math.asin(clamp((p - q) / Math.hypot(dx, dy), -1, 1)), nx = -Math.sin(th), ny = Math.cos(th);
    return { a: [c.x + nx * p, c.y + ny * p], b: [e.x + nx * q, e.y + ny * q], th };
  });
  cs.forEach((c, i) => {
    const inn = tan[(i + n - 1) % n].b, t = tan[i], a0 = Math.atan2(inn[1] - c.y, inn[0] - c.x), a1 = Math.atan2(t.a[1] - c.y, t.a[0] - c.x); let w = ((((a1 - a0) * c.d) % TAU) + TAU) % TAU; if (w > 6.1) w = 0;
    seg.push({ c, a0, L: w * c.r }, { a: t.a, th: t.th, L: Math.hypot(t.b[0] - t.a[0], t.b[1] - t.a[1]) });
  });
  const total = seg.reduce((s, q) => s + q.L, 0);
  return { total, at(s, o) {
    s = ((s % total) + total) % total;
    for (const q of seg) { if (s > q.L) { s -= q.L; continue; } if (q.c) { const a = q.a0 + q.c.d * s / q.c.r; o.x = q.c.x + Math.cos(a) * q.c.r; o.y = q.c.y + Math.sin(a) * q.c.r; o.a = a + q.c.d * Math.PI / 2; } else { o.x = q.a[0] + Math.cos(q.th) * s; o.y = q.a[1] + Math.sin(q.th) * s; o.a = q.th; } return o; }
    return o;
  } };
}
const PITCH = 0.0127, radius = (t) => PITCH / (2 * Math.sin(Math.PI / t));
function cog(teeth, w, z, hole = 0.4) {
  const r = radius(teeth), s = new THREE.Shape(), k = teeth * 6;
  for (let i = 0; i <= k; i++) { const f = i % 6, rr = r + (f < 2 || f > 4 ? -0.0030 : 0.0034), a = i / k * TAU; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr); }
  const h = new THREE.Path(); h.absarc(0, 0, r * hole, 0, TAU, true); s.holes.push(h); return new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false, curveSegments: 24 }).translate(0, 0, z - w / 2);
}

/* ---- materials shared by every bicycle on the page ---- */
let mats;
export const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
export function materials() {
  if (mats) return mats;
  const S = (color, roughness = 0.5, metalness = 0, more) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...more });
  const bump = (w, h, draw, a, b) => { const t = canvasTex(w, h, draw); t.colorSpace = THREE.NoColorSpace; t.repeat.set(a, b); t.anisotropy = 8; return t; }; let sd = 5; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  // tape laid in turns: each one climbs on to the last, with a row of punched holes
  const turns = bump(128, 128, (x, w, h) => { const im = x.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const p = (((i + j) / 128) % 1), q = p < 0.10 ? p / 0.10 : 1 - (p - 0.10) * 0.34, a = ((i - j + 256) % 16) / 16 - 0.5, b = Math.min(Math.abs(p - 0.42), Math.abs(p - 0.62), Math.abs(p - 0.82)) * 11, hole = a * a * 4 + b * b < 0.32 ? 0.5 : 0, v = 255 * Math.max(0, q * 0.9 - hole * 0.4 + Math.random() * 0.05); im.data.set([v, v, v, 255], (j * w + i) * 4); } x.putImageData(im, 0, 0); }, 26, 1);
  const knurl = bump(64, 128, (x) => { x.fillStyle = '#777'; x.fillRect(0, 0, 64, 128); x.fillStyle = '#fff'; for (const [y, h] of [[52, 5], [61, 6], [71, 5]]) x.fillRect(0, y, 64, h); for (let j = 0; j < 4; j++) for (const s of [0, 1]) { x.save(); x.translate(j * 16, s ? 84 : 44); x.transform(1, 0, s ? 0.7 : -0.7, 1, 0, 0); x.fillRect(2, s ? 0 : -32, 11, 32); x.restore(); } }, 64, 1);
  const casing = bump(64, 64, (x) => { x.fillStyle = '#888'; x.fillRect(0, 0, 64, 64); for (let i = 0; i < 64; i += 4) { x.fillStyle = `rgba(255,255,255,${0.25 + rn() * 0.2})`; x.fillRect(i, 0, 2, 64); } for (let i = 0; i < 64; i += 6) { x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(0, i, 64, 2); } }, 120, 1);
  const hide = bump(256, 256, (x) => { x.fillStyle = '#bbb'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 5200; i++) { const r = 1.2 + rn() * 2.2, a = rn() * 256, b = rn() * 256; x.fillStyle = rn() < 0.6 ? `rgba(60,60,60,${rn() * 0.5})` : `rgba(255,255,255,${rn() * 0.4})`; x.beginPath(); x.ellipse(a, b, r, r * 0.6, rn() * 3, 0, 7); x.fill(); } }, 3, 3);
  const side = (dark) => { const t = canvasTex(2048, 64, (x) => { x.fillStyle = '#fff'; x.fillRect(0, 0, 2048, 64); for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(60,30,10,${rn() * 0.10})`; x.fillRect(rn() * 2048, rn() * 64, 4 + rn() * 60, 1 + rn() * 2); } x.fillStyle = dark ? 'rgba(255,240,205,1)' : 'rgba(40,18,14,.82)'; x.font = '700 30px "Alegreya Sans", sans-serif'; x.textBaseline = 'middle'; x.fillText('OSTLER  LONG MILE', 120, 34); x.font = '500 22px "Alegreya Sans", sans-serif'; x.fillText('INFLATE TO 70 PSI', 980, 34); }); t.repeat.set(2, 1); return t; };
  const wrap = canvasTex(64, 64, (x) => { x.fillStyle = '#fff'; x.fillRect(0, 0, 64, 64); x.lineWidth = 4; for (const [c, d] of [['rgba(0,0,0,.42)', 0], ['rgba(255,255,255,.6)', 6]]) { x.strokeStyle = c; for (const o of [-64, 0, 64]) { x.beginPath(); x.moveTo(o + d, 0); x.lineTo(o + d + 64, 64); x.stroke(); } } }); wrap.repeat.set(26, 1);
  const weave = canvasTex(64, 64, (x) => { x.fillStyle = '#eee'; x.fillRect(0, 0, 64, 64); for (let i = 0; i < 64; i += 4) for (let j = 0; j < 64; j += 4) { x.fillStyle = (i + j) % 8 ? 'rgba(0,0,0,.14)' : 'rgba(255,255,255,.25)'; x.fillRect(i, j, 3, 3); } }); weave.repeat.set(5, 5);
  const grain = canvasTex(128, 32, (x) => { x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 32); for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(80,40,10,${0.05 + (i * 37 % 10) / 70})`; x.fillRect(0, i * 53 % 32, 128, 1 + i % 2); } });
  mats = { chrome: S('#f4f2f0', 0.1, 1), alloy: S('#cfcdd0', 0.26, 1), dark: S('#2a2430', 0.42, 0.5), rubber: S('#231d26', 0.86), tan: S('#cf9455', 0.78, 0, { map: side(false), bumpMap: casing, bumpScale: 0.35 }), black: S('#3a333c', 0.8, 0, { bumpMap: casing, bumpScale: 0.35 }), tread: S('#262029', 0.9, 0, { bumpMap: knurl, bumpScale: 1.6 }), brass: S('#dca748', 0.22, 1), chain: S('#b9b2a8', 0.34, 1), wood: S('#cf9f62', 0.7, 0, { map: grain }), lens: S('#fff4d8', 0.2, 0, { emissive: '#ffd98c', emissiveIntensity: 0.6 }), red: S('#b3152b', 0.3, 0, { emissive: '#e0203a', emissiveIntensity: 0.6 }), wrap, weave, turns, hide };
  return mats;
}

/* paint: a front that walks along the bicycle, new colour behind it, old colour ahead */
function paintMat() {
  const m = new THREE.MeshPhysicalMaterial({ color: '#fff', roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.07 }), u = { uA: { value: new THREE.Color('#888') }, uB: { value: new THREE.Color('#888') }, uS: { value: 9 }, uMA: { value: 0 }, uMB: { value: 0 }, uHot: { value: new THREE.Vector4(0, 0, 0, 0) } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; attribute vec3 aRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = aRest;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; uniform vec3 uA, uB; uniform float uS, uMA, uMB; uniform vec4 uHot;')
      .replace('#include <color_fragment>', 'float edge = vO.x + vO.y * 0.25 + sin(vO.y * 34.0 + vO.z * 50.0) * 0.008; float pk = smoothstep(uS + 0.02, uS - 0.02, edge); diffuseColor.rgb = mix(uA, uB, pk); float wet = smoothstep(0.12, 0.0, abs(edge - uS + 0.08)); float bare = mix(uMA, uMB, pk);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(roughness, 0.30, bare), 0.06, wet);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = bare;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat hot = uHot.w * exp(-dot(vO - uHot.xyz, vO - uHot.xyz) / 0.0016); totalEmissiveRadiance += vec3(5.0, 1.25, 0.18) * hot * hot + vec3(0.9, 0.10, 0.02) * hot;');
  };
  m.userData.u = u; return m;
}
const FACE = '"Grenze Gotisch"';
function decal(text, color, w = 1024, h = 160, weight = 700) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; let f = h * 0.9; const font = () => { x.font = `${weight} ${f}px ${FACE}, serif`; }; font();
  const tw = x.measureText(text).width; if (tw > w * 0.94) { f *= w * 0.94 / tw; font(); } x.fillStyle = color; x.fillText(text, w / 2, h * 0.5); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// transfer lettering laid round a tube, readable from the given side
function transfer(a, b, r, side, t0, t1, arc = 1.5) {
  const n = 26, m = 8, pos = [], nor = [], uv = [], ix = [], d = b.clone().sub(a), L = d.clone().normalize(), out = V(0, 0, side), up = V(-L.y, L.x); if (L.x < 0) up.negate(); if (Math.abs(L.x) < 0.5) up.set(L.y, -L.x).multiplyScalar(-1);
  const right = L.clone().cross(up).z > 0 === side > 0;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
    const w = (j / m - 0.5) * arc, q = out.clone().multiplyScalar(Math.cos(w)).addScaledVector(up, Math.sin(w)), p = a.clone().addScaledVector(d, lerp(t0, t1, i / n)).addScaledVector(q, r + 0.0005); pos.push(p.x, p.y, p.z); nor.push(q.x, q.y, q.z); uv.push(right ? i / n : 1 - i / n, j / m);
    if (i < n && j < m) { const k = i * (m + 1) + j; if (right) ix.push(k, k + m + 1, k + 1, k + 1, k + m + 1, k + m + 2); else ix.push(k, k + 1, k + m + 1, k + 1, k + m + 2, k + m + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
}
// a mudguard blade, curved across and along, with two faces
function guard(c, a0, a1, w) {
  const R = 0.360, n = 60, m = 8, sides = [1, -1].map((f) => {
    const p = [], q = [], ix = []; for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); for (let j = 0; j <= m; j++) { const t = (j / m - 0.5) * 2, r = R - t * t * 0.012 - (f < 0 ? 0.0012 : 0), k = 1 / Math.hypot(1, t); p.push(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r, t * w / 2); q.push(Math.cos(a) * k * f, Math.sin(a) * k * f, t * k * f); if (i < n && j < m) { const s = i * (m + 1) + j; if (f > 0) ix.push(s, s + m + 1, s + 1, s + 1, s + m + 1, s + m + 2); else ix.push(s, s + 1, s + m + 1, s + 1, s + m + 2, s + m + 1); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3)); g.setIndex(ix); return g;
  }); return merge(sides);
}

/* how far each part floats when the bicycle is taken apart */
const AWAY = { wheelR: [-0.50, 0.02, 0], wheelF: [0.56, 0.02, 0], fork: [0.24, -0.06, 0], bars: [0.14, 0.30, 0], saddle: [-0.10, 0.28, 0], crank: [0.06, -0.16, 0.26], crankL: [0.02, -0.16, -0.30], chain: [-0.06, -0.06, 0.48], mech: [-0.22, -0.10, 0.36], brakes: [-0.04, 0.2, 0], guardR: [-0.42, 0.28, 0], guardF: [0.66, 0.25, 0], rack: [-0.46, 0.36, 0], bags: [-0.66, 0.16, 0.2], crate: [0.6, 0.5, 0], lamp: [0.5, 0.36, 0], bottle: [0.1, 0.14, 0.2], cables: [0.20, 0.34, 0.12],
  TT: [0.02, 0.10, 0], DT: [0.05, -0.07, 0], ST: [-0.06, 0, 0], HT: [0.12, 0.02, 0], BB: [0, -0.11, 0], CS: [-0.13, -0.06, 0], SS: [-0.15, 0.06, 0] };
const TUBES = ['TT', 'DT', 'ST', 'HT', 'BB', 'CS', 'SS'], HIDE = { tan: '#a9622f', black: '#241f26', oxblood: '#5e1a22', cream: '#e6d5b4' };
const LIGHT_ROAD = [34, 30, 26, 23, 20, 17, 15, 13, 11];

export function createBike(cfg0 = STARTS[0].cfg) {
  const M = materials(), root = new THREE.Group(), body = new THREE.Group(), front = new THREE.Group(); root.add(body); body.add(front);
  const paint = paintMat(), lugP = paintMat(), std = (o) => new THREE.MeshStandardMaterial(o), leather = std({ color: HIDE.tan, roughness: 0.46, bumpMap: M.hide, bumpScale: 0.5 }), tape = std({ color: HIDE.tan, roughness: 0.72, map: M.wrap, bumpMap: M.turns, bumpScale: 2.2 }), cloth = std({ color: '#93844f', roughness: 0.92, map: M.weave });
  const word = std({ transparent: true, roughness: 0.35, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), nameM = word.clone();
  const parts = {}, pop = {}, link = { m: null, n: 0, b: null, p: PITCH, zc: 0.048, o: { x: 0, y: 0, a: 0 } };
  const st = { cfg: { ...cfg0 }, F: null, pedal: 0.35, roll: 0, steer: 0, apart: 0, bare: 0, tubes: 0, gear: 5, gearNow: 5, sweep: 9, ring: 46, cogs: LIGHT_ROAD, dirty: 1, seen: null, word: true, spread: V(1, 1, 1) };
  let spinR, spinF, crank, crankL, pedR, pedL, cage, mechBody, jock = [];

  /* put layers of [geometry, material] into as few meshes as possible */
  function fill(layers, parent, off) {
    const by = new Map(); for (const [g, m] of layers) { if (!by.has(m)) by.set(m, []); by.get(m).push(g); }
    for (const [m, list] of by) { const g = merge(list); if (m === paint || m === lugP) g.setAttribute('aRest', new THREE.BufferAttribute(g.attributes.position.array.slice(), 3)); if (off) g.translate(-off.x, -off.y, -off.z); const o = new THREE.Mesh(g, m); o.castShadow = m !== word && m !== nameM; o.receiveShadow = true; parent.add(o); }
    return parent;
  }
  function part(name, layers, parent = body, off = null) { const g = new THREE.Group(); g.name = name; fill(layers, g, off); g.userData = { away: V(...AWAY[name]), tube: TUBES.includes(name), home: V(0, 0) }; parent.add(g); parts[name] = g; return g; }
  const drop = (...names) => { for (const n of names) { const g = parts[n]; if (!g) continue; g.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); }); g.removeFromParent(); delete parts[n]; } };

  function wheel(name, c, w, rear) {
    const R = 0.342, r = w / 2, rr = R - r, g = new THREE.Group(), spin = new THREE.Group(), side = st.cfg.wall === 'tan' ? M.tan : M.black; g.name = name; g.add(spin);
    const prof = (a0, a1, n, k) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return [rr + Math.cos(a) * r * k, Math.sin(a) * r * k]; }), in0 = rr - r * 0.6, inner = in0 - 0.013, fl = rear ? 0.030 : 0.024, hz = 0.026, L = [];
    L.push([lathe(prof(-1.05, 1.05, 14, 1)), M.tread], [lathe(prof(1, 2.55, 8, 0.985)), side], [flipU(lathe(prof(-2.55, -1, 8, 0.985))), side], [lathe([[in0 - 0.016, -0.001], [in0 - 0.010, -0.0095], [rr - r * 0.5, -0.0105], [rr - r * 0.5, 0.0105], [in0 - 0.010, 0.0095], [in0 - 0.016, 0.001]]), M.alloy]);
    for (let i = 0; i < 32; i++) { const a = i / 32 * TAU, s = i % 2 ? 1 : -1, h = a + ((i >> 1) % 2 ? 1 : -1) * 1.05; L.push([tube(V(Math.cos(h) * fl, Math.sin(h) * fl, s * hz), V(Math.cos(a) * inner, Math.sin(a) * inner, s * 0.002), 0.0010, 0.0010, 4), M.chrome]); }
    L.push([disc(0.013, 0.09), M.alloy], [disc(fl + 0.004, 0.004, 0, 0, hz), M.alloy], [disc(fl + 0.004, 0.004, 0, 0, -hz), M.alloy], [tube(V(0, 0, -0.065), V(0, 0, 0.065), 0.0048), M.chrome], [tube(V(inner + 0.002, 0), V(inner - 0.034, 0), 0.0026), M.brass]); if (st.cfg.gears === 'hub' && rear) L.push([disc(0.041, 0.052), M.alloy]);
    fill(L, spin); g.userData = { away: V(...AWAY[name]), home: c.clone().sub(rear ? V(0, 0) : st.F.crown) }; (rear ? body : front).add(g); parts[name] = g; return spin;
  }

  function frame() {
    const F = st.F = frameAt(st.cfg.size, st.cfg.frame), { bb, ra, sa, ha, hb, ht, tt0, tt1, dt1 } = F, top = F.st, P = paint, G = lugP, step = F.kind === 'step', R1 = 0.0143, R2 = 0.0159, along = (a, d, s) => a.clone().addScaledVector(d, s);
    // a lug: a sleeve, a taper, and a fine brass line where it ends
    const lug = (a, b, r, len, from = 0) => { const d = b.clone().sub(a).normalize(), p = along(a, d, from), q = along(p, d, len), e = along(q, d, len * 0.5); return [[tube(p, q, r + 0.0030, r + 0.0022, 24), G], [tube(q, e, r + 0.0022, r + 0.0001, 24), G], [turn(ring(r + 0.0024, 0.0009, 6), FWD, d).translate(q.x, q.y, q.z), M.brass]]; };
    part('TT', [[tube(tt0, tt1, R1, R1, 24), P], ...lug(tt0, tt1, R1, 0.030, 0.010), ...lug(tt1, tt0, R1, 0.030, 0.012)]);
    part('DT', [[tube(bb, dt1, R2, R2, 24), P], ...lug(bb, dt1, R2, 0.032, 0.016), ...lug(dt1, bb, R2, 0.034, 0.013), [transfer(bb, dt1, R2, 1, 0.22, 0.80, 2), word], [transfer(bb, dt1, R2, -1, 0.22, 0.80, 2), word]]);
    part('ST', [[tube(bb, top, R1, R1, 24), P], ...lug(top, bb, 0.0146, 0.040), [tube(along(top, sa, -0.016), along(top, sa, 0.002), 0.0176, 0.0176, 24), G], [disc(0.0042, 0.044, top.x - 0.015, top.y - 0.011), M.chrome], ...(step ? lug(along(tt0, sa, 0.024), along(tt0, sa, -0.2), R1, 0.046) : []), [transfer(bb, top, R1, 1, step ? 0.55 : 0.50, 0.86, 1.7), nameM]]);
    const badge = new THREE.CircleGeometry(0.016, 24).scale(0.78, 1.15, 1).rotateY(Math.PI / 2).rotateZ(1.265 - Math.PI / 2 + 0.001), bp = along(hb.clone().lerp(ht, 0.52), F.fw, 0.0187); badge.rotateZ(0).translate(bp.x, bp.y, 0);
    part('HT', [[tube(hb, ht, 0.0182, 0.0182, 28), G], [tube(hb, along(hb, ha, 0.010), 0.0204, 0.0204, 28), G], [tube(along(ht, ha, -0.010), ht, 0.0204, 0.0204, 28), G], [badge, M.brass], [tube(ht, along(ht, ha, 0.012), 0.0186, 0.0172, 28), M.chrome], [tube(along(ht, ha, 0.013), along(ht, ha, 0.022), 0.0172, 0.0160, 6), M.chrome]]);
    part('BB', [[disc(0.0205, 0.068, bb.x, bb.y), G], [disc(0.0180, 0.074, bb.x, bb.y), M.alloy]]);
    const cs = [], ss = [], mid = (a, t, z) => a.clone().lerp(ra, t).setZ(z);
    for (const s of [-1, 1]) {
      const tip = ra.clone().setZ(s * 0.063); cs.push([curve([mid(bb, 0.02, s * 0.025), mid(bb, 0.22, s * 0.035), mid(bb, 0.6, s * 0.054), tip.clone().add(V(0.020, -0.002))], 0.0092, 24, 12), P], [tube(mid(bb, 0, s * 0.022), mid(bb, 0.10, s * 0.030), 0.0122, 0.0098, 16), G]);
      ss.push([curve([along(top, sa, -0.018).setZ(s * 0.017), mid(top, 0.30, s * 0.033), tip.clone().add(V(0.006, 0.024))], 0.0074, 24, 12), P], [ball(0.0078, top.x - 0.004, top.y - 0.008, s * 0.0185), G], [rbox(0.040, 0.030, 0.006, 0.0028).translate(ra.x + 0.006, ra.y + 0.004, s * 0.063), M.chrome]);
    }
    ss.push([tube(mid(top, 0.24, -0.028), mid(top, 0.24, 0.028), 0.0058), P]); part('CS', cs); part('SS', ss);
    front.position.copy(F.crown); const L = [], o = F.crown, ax = (d, f = 0, z = 0) => along(o, ha, d).addScaledVector(F.fw, f).setZ(z);
    for (const s of [-1, 1]) L.push([curve([ax(-0.004, 0, s * 0.031), ax(-0.12, 0.001, s * 0.043), ax(-0.25, 0.006, s * 0.048), ax(-0.345, 0.026, s * 0.049), ax(-0.379, 0.044, s * 0.049)], 0.0108, 40, 14), P], [rbox(0.018, 0.026, 0.006, 0.0028).translate(F.fa.x, F.fa.y, s * 0.050), M.chrome], [tube(ax(0.002, 0, s * 0.031), ax(-0.05, 0, s * 0.036), 0.0138, 0.0110, 18), G]);
    L.push([rbox(0.036, 0.026, 0.078, 0.010).rotateZ(Math.PI / 2 - 1.265).translate(o.x, o.y, 0), G], [tube(ax(0.010), ax(0.016), 0.0190, 0.0190, 28), M.chrome]); part('fork', L, front, o);
  }

  const make = {
    wheels() { drop('wheelR', 'wheelF'); const w = { slim: 0.028, all: 0.038, balloon: 0.050 }[st.cfg.tyre]; spinR = wheel('wheelR', st.F.ra, w, true); spinF = wheel('wheelF', st.F.fa, w, false); },

    bars() {
      drop('bars', 'cables', 'lamp'); const F = st.F, o = F.crown, k = st.cfg.bars, up = k === 'swept', c = F.bar.clone().addScaledVector(F.fw, up ? 0.055 : 0.088).add(V(0, up ? 0.035 : 0.004)), stem = F.bar.clone().addScaledVector(F.ha, up ? 0.030 : 0.008), L = [], ends = [];
      L.push([tube(F.ht.clone().addScaledVector(F.ha, 0.018), stem, 0.0111, 0.0111, 18), M.chrome], [tube(stem.clone().addScaledVector(F.ha, -0.006), c, 0.0125, 0.0115, 18), M.chrome], [disc(0.0165, 0.042, c.x, c.y), M.chrome], [ball(0.0122, stem.x, stem.y, 0), M.chrome]);
      for (const s of [-1, 1]) {
        const P3 = (x, y, z) => V(c.x + x, c.y + y, z * s);
        if (k === 'drop') {
          const q = [P3(0, 0, 0), P3(0, 0, 0.10), P3(0.002, 0.001, 0.17), P3(0.022, 0.002, 0.199), P3(0.062, -0.004, 0.207), P3(0.092, -0.034, 0.209), P3(0.088, -0.082, 0.211), P3(0.052, -0.118, 0.213), P3(0.006, -0.126, 0.215), P3(-0.030, -0.127, 0.216)], h = P3(0.074, 0.010, 0.208);
          L.push([curve(q.slice(0, 3), 0.0125, 14, 14), M.chrome], [curve(q.slice(1), 0.0158, 70, 14), tape], [ball(0.0152, q[9].x, q[9].y, q[9].z), M.brass], [rbox(0.060, 0.034, 0.026, 0.012).rotateZ(0.35).translate(h.x + 0.010, h.y + 0.002, h.z), leather]);
          L.push([curve([h.clone().add(V(0.034, 0.012)), h.clone().add(V(0.052, -0.022)), h.clone().add(V(0.046, -0.066, s * 0.006)), h.clone().add(V(0.052, -0.098, s * 0.012))], 0.0046, 20, 8), M.chrome]); ends.push(P3(0.01, -0.004, 0.12));
        } else if (k === 'flat') {
          const m = P3(-0.004, 0, 0.14), e = P3(-0.042, 0.006, 0.315), f = m.clone().lerp(e, 0.36); L.push([curve([P3(0, 0, 0), m, f, e], 0.0115, 24, 12), M.dark], [tube(m.clone().lerp(e, 0.34), e, 0.0165, 0.0165, 18), tape], [disc(0.0168, 0.004, e.x, e.y, e.z), M.brass]);
          L.push([curve([f.clone().add(V(0.016, -0.004)), f.clone().add(V(0.048, -0.016, s * 0.012)), f.clone().add(V(0.034, -0.016, s * 0.095))], 0.0042, 16, 8), M.chrome]); ends.push(f.clone().add(V(0.02, -0.004)));
        } else {
          const q = [P3(0, 0, 0), P3(0.012, 0.004, 0.06), P3(0.034, 0.018, 0.14), P3(0.004, 0.028, 0.222), P3(-0.070, 0.018, 0.262), P3(-0.172, 0, 0.276)]; L.push([curve(q, 0.0112, 44, 12), M.chrome], [tube(q[4].clone().lerp(q[5], 0.12), q[5], 0.0162, 0.0150, 18), tape]);
          L.push([curve([q[4].clone().add(V(0.014, -0.016, -s * 0.004)), q[4].clone().add(V(-0.04, -0.034, s * 0.002)), q[5].clone().add(V(0.046, -0.038, s * 0.004))], 0.0040, 16, 8), M.chrome]); ends.push(q[4].clone().add(V(0.018, -0.014)));
        }
      }
      const bx = c.x + (up ? 0.020 : 0), by = c.y + (up ? 0.022 : 0.016); L.push([new THREE.SphereGeometry(0.0195, 22, 10, 0, TAU, 0, 1.6).translate(bx, by, -0.072), M.brass], [ball(0.0036, bx, by + 0.021, -0.072, 8), M.chrome]); part('bars', L, front, o);
      const [l, r] = ends, at = (p, x, y, z) => p.clone().add(V(x, y, z)); part('cables', [[curve([r, at(r, 0.07, 0.02, -0.04), at(F.ht, 0.076, -0.03, 0.034), at(F.hb, 0.034, 0, 0.012), at(F.crown, 0.03, -0.02, 0)], 0.0026, 34, 6), M.dark], [curve([l, at(l, 0.075, 0.016, 0.05), at(F.ht, 0.066, -0.04, -0.028), at(F.dt1, 0.020, -0.028, -0.024), at(F.dt1.clone().lerp(F.bb, 0.16), 0, -0.012, -0.015)], 0.0026, 34, 6), M.dark]], front, o);
      if (st.cfg.lamp) { const a = at(F.crown, 0.052, 0.030, 0), face = (g, x) => g.rotateY(Math.PI / 2).translate(a.x + x, a.y, 0); part('lamp', [[face(disc(0.018, 0.044, 0, 0, 0, 28, 0.026), 0.022), M.chrome], [face(disc(0.0235, 0.004), 0.045), M.lens], [face(ring(0.0245, 0.0025), 0.045), M.brass], [curve([at(F.crown, 0.016, 0, 0), at(F.crown, 0.034, 0.004, 0), at(a, 0.014, -0.016, 0)], 0.0042, 10, 8), M.chrome]], front, o); }
    },

    saddle() {
      drop('saddle'); const F = st.F, t = F.top, L = [], n = 34, m = 20, p = [], ix = [], sport = st.cfg.bars === 'drop', k = sport ? 0.92 : 1.12, y = t.y + 0.040, x0 = t.x + 0.004;
      const wide = (u) => 0.018 + 0.056 * Math.pow(clamp((u - 0.36) / 0.64), 1.35) * (1 - Math.pow(clamp((u - 0.86) / 0.14), 3) * 0.42) + 0.004 * u;
      for (let i = 0; i <= n; i++) {
        const u = i / n, e = Math.sqrt(clamp(Math.min(u, 1 - u) * 14)), w = wide(u) * Math.max(0.05, e) * k, x = 0.148 - u * 0.278, top = 0.004 * Math.cos(u * 5.2) + 0.006 * u * u - (1 - e) * 0.008, skirt = 0.030 * (0.5 + 0.5 * Math.abs(Math.sin(u * 3.1))) * Math.max(0.25, e);
        for (let j = 0; j <= m; j++) { const a = j / m * TAU, c = Math.cos(a), s = Math.sin(a); p.push(x0 + x, y + top + (s > 0 ? s * 0.010 : s * skirt), c * w * (s < 0 ? 1 + s * 0.16 : 1)); if (i < n && j < m) { const q = i * (m + 1) + j; ix.push(q, q + 1, q + m + 1, q + 1, q + m + 2, q + m + 1); } }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: p.length / 3 * 2 }, (_, i) => (i % 2 ? p[(i >> 1) * 3 + 2] : p[(i >> 1) * 3]) * 5.5), 2)); g.setIndex(ix); g.computeVertexNormals(); L.push([g, leather]);
      for (const s of [-1, 1]) {
        L.push([curve([V(x0 + 0.120, y - 0.012, s * 0.008), V(x0 + 0.070, y - 0.034, s * 0.020), V(x0 - 0.030, y - 0.036, s * 0.022), V(x0 - 0.100, y - 0.010, s * 0.044)], 0.0034, 24, 8), M.chrome]); for (const z of [0.022, 0.045, 0.062]) L.push([ball(0.0042, x0 - 0.112 + (z > 0.05 ? 0.012 : 0), y + 0.011 - (z > 0.05 ? 0.005 : 0), s * z * (sport ? 0.88 : 1.02), 8), M.brass]);
        if (st.cfg.bars === 'swept') L.push([curve(Array.from({ length: 26 }, (_, i) => V(x0 - 0.086 + Math.cos(i * 1.3) * 0.015, y - 0.058 + i * 0.0018, s * 0.040 + Math.sin(i * 1.3) * 0.015)), 0.0026, 90, 6), M.chrome]);
      }
      L.push([tube(F.st.clone().addScaledVector(F.sa, -0.04), t, 0.0136, 0.0136, 20), M.alloy], [rbox(0.046, 0.016, 0.040, 0.006).translate(t.x, t.y + 0.004, 0), M.alloy]); part('saddle', L);
    },

    drive() {
      drop('crank', 'crankL', 'chain', 'mech'); const F = st.F, gz = 0.048, kind = st.cfg.gears, der = kind === 'derail', T = st.ring = der ? 46 : kind === 'hub' ? 42 : 44, R = radius(T); st.cogs = der ? LIGHT_ROAD : [kind === 'hub' ? 19 : 17];
      const arm = (z) => [[rbox(0.172, 0.022, 0.011, 0.005).translate(0.080, 0, z), M.alloy], [disc(0.0155, 0.018, 0, 0, z - Math.sign(z) * 0.004), M.alloy], [disc(0.0075, 0.004, 0, 0, z + Math.sign(z) * 0.007), M.brass]];
      const pedal = (z) => { const s = Math.sign(z), L = [[tube(V(0, 0, -s * 0.008), V(0, 0, s * 0.096), 0.0056), M.chrome]]; for (const d of [0.026, 0.090]) L.push([rbox(0.076, 0.006, 0.007, 0.002).translate(0, 0, s * d), M.alloy]); for (const x of [-0.035, 0.035]) L.push([rbox(0.007, 0.018, 0.070, 0.003).translate(x, 0, s * 0.058), M.alloy]); const g = fill(L, new THREE.Group()); g.position.set(0.162, 0, z); return g; };
      const sp = []; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.3, x = Math.cos(a) * R, y = Math.sin(a) * R; sp.push([tube(V(0, 0, gz + 0.002), V(x * 0.84, y * 0.84, gz), 0.0075, 0.0055, 10), M.alloy], [disc(0.0055, 0.009, x * 0.85, y * 0.85, gz), M.brass]); }
      crank = fill([[cog(T, 0.0032, gz, 0.80), M.alloy], ...sp, ...arm(0.066)], new THREE.Group()); crank.position.copy(F.bb); pedR = pedal(0.072); crank.add(pedR); part('crank', []).add(crank);
      crankL = new THREE.Group(); crankL.position.copy(F.bb); const o = fill(arm(-0.066), new THREE.Group()); o.rotation.z = Math.PI; pedL = pedal(-0.072); o.add(pedL); crankL.add(o); part('crankL', []).add(crankL);
      for (const q of spinR.children.filter((c) => c.userData.cogs)) { q.geometry.dispose(); q.removeFromParent(); } const cm = new THREE.Mesh(merge(st.cogs.map((t, i) => cog(t, 0.0018, der ? 0.032 + i * 0.0036 : gz, 0.36))), M.chain); cm.userData.cogs = true; cm.castShadow = true; spinR.add(cm);
      const mech = part('mech', []); jock = []; if (der) { for (let i = 0; i < 2; i++) { const j = new THREE.Mesh(merge([cog(11, 0.003, 0, 0.3), disc(0.006, 0.006)]), M.dark); mech.add(j); jock.push(j); } cage = new THREE.Mesh(merge([0.006, -0.006].map((z) => rbox(0.018, 0.104, 0.003, 0.0014).translate(0, 0, z))), M.alloy); mechBody = new THREE.Mesh(rbox(0.030, 0.056, 0.020, 0.007), M.alloy); cage.castShadow = mechBody.castShadow = true; mech.add(cage, mechBody); }
      const lg = merge([new THREE.BoxGeometry(0.0118, 0.0070, 0.0010).translate(0, 0, 0.0027), new THREE.BoxGeometry(0.0118, 0.0070, 0.0010).translate(0, 0, -0.0027), disc(0.0036, 0.0046, 0.0032, 0, 0, 6)]); link.m = new THREE.InstancedMesh(lg, M.chain, 160); link.m.castShadow = true; link.m.frustumCulled = false; part('chain', []).add(link.m); st.gear = st.gearNow = Math.min(st.gear, st.cogs.length - 1); st.dirty = 1;
    },

    extras() {
      drop('guardR', 'guardF', 'rack', 'bags', 'crate', 'bottle', 'brakes'); const F = st.F, c = st.cfg, o = F.crown, w = { slim: 0.040, all: 0.050, balloon: 0.062 }[c.tyre], both = [-1, 1];
      const strut = (q, a) => both.map((s) => [tube(V(q.x, q.y + 0.006, s * 0.056), V(q.x + Math.cos(a) * 0.356, q.y + Math.sin(a) * 0.356, s * w / 2), 0.0016, 0.0016, 6), M.chrome]);
      if (c.guards) { part('guardR', [[guard(F.ra, 0.25, Math.PI * 1.06, w), paint], ...strut(F.ra, 2.5), ...strut(F.ra, 3.2)]); part('guardF', [[guard(F.fa, 0.9, Math.PI * 1.10, w), paint], ...strut(F.fa, 2.9)], front, o); }
      const b0 = F.st.clone().lerp(F.ra, 0.255), B = []; for (const s of both) B.push([curve([b0.clone().setZ(0).add(V(-0.016, 0.012)), b0.clone().add(V(-0.018, 0.004, s * 0.030)), b0.clone().add(V(-0.018, -0.030, s * 0.028))], 0.0062, 16, 8), M.chrome], [rbox(0.034, 0.009, 0.008, 0.003).translate(b0.x - 0.016, b0.y - 0.034, s * 0.018), M.rubber]); part('brakes', B);
      if (c.bags === 'panniers') {
        const y = F.ra.y + 0.385, x = F.ra.x, r = 0.0048, L = [], bar = (a, b) => [tube(a, b, r * 0.9, r * 0.9, 8), M.chrome]; for (const s of both) { L.push([curve([V(F.st.x - 0.075, y, s * 0.02), V(x + 0.15, y, s * 0.055), V(x - 0.17, y, s * 0.058), V(x - 0.185, y, s * 0.03)], r, 24, 8), M.chrome]); for (const d of [0.06, -0.04, -0.13]) L.push(bar(V(x + 0.004, F.ra.y + 0.018, s * 0.066), V(x + d, y, s * 0.057))); }
        for (const d of [0.12, 0.03, -0.06, -0.15]) L.push(bar(V(x + d, y, -0.056), V(x + d, y, 0.056))); L.push([disc(0.014, 0.006).rotateY(Math.PI / 2).translate(x - 0.192, y - 0.004, 0), M.red]); part('rack', L);
        const G = [], px = x - 0.02, py = F.ra.y + 0.20; for (const s of both) { G.push([rbox(0.30, 0.32, 0.115, 0.034).translate(px, py, s * 0.128), cloth], [rbox(0.312, 0.13, 0.124, 0.032).translate(px, py + 0.112, s * 0.130), leather]); for (const d of [-0.085, 0.085]) G.push([rbox(0.016, 0.20, 0.005, 0.0024).translate(px + d, py - 0.02, s * 0.190), leather], [rbox(0.020, 0.014, 0.007, 0.003).translate(px + d, py - 0.08, s * 0.191), M.brass]); } part('bags', G);
      } else if (c.bags === 'bar') {
        const b = F.bar.clone().addScaledVector(F.fw, 0.185).add(V(0, -0.075)), L = [[rbox(0.135, 0.165, 0.24, 0.040).translate(b.x, b.y, 0), cloth], [rbox(0.146, 0.060, 0.248, 0.028).translate(b.x, b.y + 0.064, 0), leather]]; for (const z of [-0.07, 0.07]) L.push([rbox(0.005, 0.13, 0.016, 0.0024).translate(b.x + 0.070, b.y + 0.004, z), leather], [rbox(0.007, 0.014, 0.020, 0.003).translate(b.x + 0.072, b.y - 0.036, z), M.brass]); part('bags', L, front, o).userData.away.set(0.42, 0.46, 0);
      } else if (c.bags === 'crate') {
        const b = F.fa.clone().add(V(-0.012, 0.385)), L = [], W = 0.36, D = 0.42; for (let i = 0; i < 3; i++) for (const s of both) { const y = b.y + 0.030 + i * 0.062; L.push([rbox(W, 0.046, 0.010, 0.003).translate(b.x, y, s * D / 2), M.wood], [rbox(0.010, 0.046, D, 0.003).translate(b.x + s * W / 2, y, 0), M.wood]); } for (let i = 0; i < 6; i++) L.push([rbox(W, 0.008, 0.052, 0.003).translate(b.x, b.y, (i - 2.5) * 0.068), M.wood]);
        for (const s of both) { for (const t of both) L.push([rbox(0.018, 0.19, 0.018, 0.004).translate(b.x + s * (W / 2 - 0.010), b.y + 0.088, t * (D / 2 - 0.012)), M.wood]); for (const d of [0.06, -0.09]) L.push([tube(V(F.fa.x, F.fa.y, s * 0.056), V(b.x + d, b.y, s * 0.075), 0.005, 0.005, 8), M.chrome]); } part('crate', L, front, o);
      }
      if (c.frame === 'diamond') { const d = F.dt1.clone().sub(F.bb).normalize(), a = F.bb.clone().lerp(F.dt1, 0.34).add(V(-d.y, d.x).multiplyScalar(0.056)), q = (t) => a.clone().addScaledVector(d, t); part('bottle', [[tube(a, q(0.165), 0.0345, 0.0345, 26), M.alloy], [tube(q(0.165), q(0.183), 0.0345, 0.020, 26), M.alloy], [tube(q(0.183), q(0.209), 0.019, 0.015, 18), M.dark], ...[0.03, 0.10].map((t) => [turn(ring(0.0365, 0.0026), FWD, d).translate(q(t).x, q(t).y, 0), M.brass])]); }
    },
  };

  function letters() { const ink = PAINTS[st.cfg.paint].ink; word.map?.dispose(); word.map = decal('Ostler', ink); nameM.map?.dispose(); nameM.map = decal(st.cfg.name || ' ', ink, 1024, 190, 600); nameM.visible = !!st.cfg.name; word.needsUpdate = nameM.needsUpdate = true; }
  function hide() { leather.color.set(HIDE[st.cfg.saddle]); tape.color.set(st.cfg.saddle === 'cream' ? '#f3e6cc' : st.cfg.saddle === 'tan' ? '#b87038' : HIDE[st.cfg.saddle]); }
  function colours(instant) {
    for (const [m, v] of [[paint, PAINTS[st.cfg.paint]], [lugP, PAINTS[st.cfg.lug]]]) { const u = m.userData.u; if (instant) { u.uA.value.set(v.hex); u.uB.value.set(v.hex); u.uMA.value = u.uMB.value = v.metal || 0; u.uS.value = 9; } else { u.uA.value.copy(u.uB.value); u.uMA.value = u.uMB.value; u.uB.value.set(v.hex); u.uMB.value = v.metal || 0; u.uS.value = st.sweep = -0.9; } }
  }
  function build() { drop(...Object.keys(parts)); frame(); make.wheels(); make.drive(); make.bars(); make.saddle(); make.extras(); colours(true); hide(); letters(); st.sweep = 9; pose(); }

  /* change only what changed; new parts drop into place */
  function set(next, { instant = false } = {}) {
    const a = st.cfg, b = st.cfg = { ...a, ...next }, d = (...k) => k.some((x) => a[x] !== b[x]), old = new Set(Object.values(parts));
    if (d('size', 'frame')) { build(); if (!instant) for (const k of Object.keys(parts)) if (!parts[k].userData.tube) pop[k] = 0.4 + Math.random() * 0.4; return; }
    if (d('tyre', 'wall', 'gears')) { make.wheels(); make.drive(); } if (d('bars', 'lamp')) make.bars(); if (d('bars')) make.saddle(); if (d('tyre', 'guards', 'bags', 'bars')) make.extras();
    if (d('paint', 'lug')) colours(instant); if (d('saddle')) hide(); if (d('name', 'paint')) letters(); if (!instant) for (const [k, g] of Object.entries(parts)) if (!old.has(g)) pop[k] = 1; pose();
  }

  const q4 = new THREE.Matrix4(), eu = new THREE.Euler(), qt = new THREE.Quaternion(), one = V(1, 1, 1), pv = V(0, 0);
  function chain() {
    const F = st.F, der = st.cfg.gears === 'derail', g = st.gearNow, i = Math.floor(g), T = lerp(st.cogs[i], st.cogs[Math.min(st.cogs.length - 1, i + 1)], g - i), r2 = radius(T), zc = der ? 0.032 + g * 0.0036 : 0.048, cs = [{ x: F.bb.x, y: F.bb.y, r: radius(st.ring), d: -1 }];
    if (der) { const x = F.ra.x + 0.012, y = F.ra.y - r2 - 0.026, lx = x + 0.034 - (34 - T) * 0.0012, ly = y - 0.056, r = radius(11); cs.push({ x: lx, y: ly, r, d: -1 }, { x, y, r, d: 1 }); jock[0].position.set(x, y, zc); jock[1].position.set(lx, ly, zc); cage.position.set((x + lx) / 2, (y + ly) / 2, zc); cage.rotation.z = Math.atan2(y - ly, x - lx) - Math.PI / 2; mechBody.position.set(F.ra.x + 0.006, (F.ra.y + y) / 2 - 0.008, zc + 0.020); mechBody.scale.y = clamp((F.ra.y - y) / 0.058, 0.6, 1.9); }
    cs.push({ x: F.ra.x, y: F.ra.y, r: r2, d: -1 }); link.b = belt(cs); link.zc = zc; link.n = Math.min(160, Math.round(link.b.total / PITCH)); link.p = link.b.total / link.n; link.m.count = link.n;
  }
  function links() { const F = st.F, o = link.o, s0 = st.pedal * radius(st.ring); for (let i = 0; i < link.n; i++) { link.b.at(i * link.p + s0, o); pv.set(o.x, o.y, lerp(link.zc, 0.048, clamp((o.x - F.ra.x - 0.03) / (F.bb.x - F.ra.x - 0.10)))); q4.compose(pv, qt.setFromEuler(eu.set(0, 0, o.a)), one); link.m.setMatrixAt(i, q4); } link.m.instanceMatrix.needsUpdate = true; }

  const ease = (t) => { const k = clamp(t); return k * k * (3 - 2 * k); };
  function pose() {
    if (!st.F) return; if (st.dirty || st.gearNow !== st.seen) { chain(); st.dirty = 0; st.seen = st.gearNow; links(); st.lp = st.pedal; } else if (st.lp !== st.pedal) { links(); st.lp = st.pedal; }
    crank.rotation.z = crankL.rotation.z = -st.pedal; pedR.rotation.z = st.pedal + 0.05; pedL.rotation.z = st.pedal - Math.PI + 0.05; spinR.rotation.z = spinF.rotation.z = -st.roll; for (const j of jock) j.rotation.z = st.pedal * 4; front.quaternion.setFromAxisAngle(st.F.ha, st.steer);
    let i = 0; for (const [k, g] of Object.entries(parts)) { const u = g.userData, lag = (i++ % 6) * 0.05, p = pop[k] || 0, a = u.tube ? ease(st.tubes) : ease(st.apart * 1.25 - lag) + ease(st.bare * 1.25 - lag) * 2.6; g.position.copy(u.away).multiply(st.spread).multiplyScalar(a).add(u.home); u.out = (u.out || 0) + ((u.poke || 0) - (u.out || 0)) * 0.16; if (u.out > 0.002) g.position.z += u.out * 0.16; if (p) g.position.y += p * p * 0.5; g.scale.setScalar(p ? 1 - 0.25 * p * p : 1); g.visible = u.tube || st.bare < 0.97; } word.visible = st.word !== false;
  }
  const settle = () => { for (const m of [paint, lugP]) { const u = m.userData.u; u.uA.value.copy(u.uB.value); u.uMA.value = u.uMB.value; u.uS.value = 9; } st.sweep = 9; };
  function tick(dt) {
    if (st.gearNow !== st.gear) { st.gearNow += (st.gear - st.gearNow) * (1 - Math.exp(-dt * 7)); if (Math.abs(st.gear - st.gearNow) < 0.004) st.gearNow = st.gear; }
    for (const k of Object.keys(pop)) { pop[k] = Math.max(0, pop[k] - dt * 2.4); if (!pop[k] || !parts[k]) delete pop[k]; }
    if (st.sweep < 1.3) { st.sweep += dt * 1.6; paint.userData.u.uS.value = lugP.userData.u.uS.value = st.sweep; if (st.sweep >= 1.3) settle(); } pose();
  }
  build();
  return { root, body, front, parts, st, paint, lugP, set, tick, pose, build, letters, get F() { return st.F; }, ratio: () => st.ring / st.cogs[Math.round(st.gear)], ride(m) { st.roll += m / 0.342; }, busy: () => Object.keys(pop).length > 0 || st.sweep < 1.3 || st.gear !== st.gearNow, word, still() { for (const k of Object.keys(pop)) delete pop[k]; st.gearNow = st.gear; settle(); pose(); } };
}
