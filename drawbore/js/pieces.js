// Five pieces, cut the way the workshop cuts them: every part is its own solid, with its tenons on.
// A part knows the way out. open(0) is together, open(1) is all over the floor. Units are metres.
import { THREE, clamp, mix, smooth } from './world.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
let seedN = 1; const rnd = (n) => { const v = Math.sin(n * 91.17 + 4.1) * 43758.5453; return v - Math.floor(v); };

/* ---------- cutting ---------- */
/** Gives a solid its grain: ax is the way the tree grew. */
function grain(g, ax = 'x', seed = seedN++) {
  const p = g.attributes.position, o = new Float32Array(p.count * 3), a = rnd(seed) * 4, b = (rnd(seed + .3) - .5) * .19, c = (rnd(seed + .7) - .5) * .19;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = ax === 'x' ? [x, y, z] : ax === 'y' ? [y, z, x] : [z, y, x]; o[i * 3] = q[0] + a; o[i * 3 + 1] = q[1] + b; o[i * 3 + 2] = q[2] + c; }
  const m = g.attributes.normal, e = new Float32Array(p.count * 3), k = ax === 'x' ? 'getX' : ax === 'y' ? 'getY' : 'getZ', bd = rnd(seed + .9); for (let i = 0; i < p.count; i++) { e[i * 3] = bd; e[i * 3 + 2] = Math.abs(m[k](i)); }
  g.setAttribute('gp', new THREE.BufferAttribute(o, 3)); g.setAttribute('gx', new THREE.BufferAttribute(e, 3)); return g;
}
/** A box with its edges eased. n adds cuts along each side, for bending later. */
function rbox(w, h, d, r = .004, n = [1, 1, 1], seg = 2) {
  r = Math.min(r, w / 2.01, h / 2.01, d / 2.01); const N = n.map((k) => k + seg * 2), g = new THREE.BoxGeometry(1, 1, 1, ...N), p = g.attributes.position, m = g.attributes.normal, S = [w, h, d], v = [0, 0, 0], c = [0, 0, 0];
  for (let i = 0; i < p.count; i++) {
    const q = [p.getX(i), p.getY(i), p.getZ(i)]; for (let a = 0; a < 3; a++) { const k = Math.round((q[a] + .5) * N[a]), core = S[a] / 2 - r; v[a] = k < seg ? -(1 - k / seg) : k > N[a] - seg ? (k - N[a] + seg) / seg : 0; c[a] = k <= seg ? -core : k >= N[a] - seg ? core : mix(-core, core, (k - seg) / n[a]); }
    const l = Math.hypot(...v) || 1; p.setXYZ(i, c[0] + v[0] / l * r, c[1] + v[1] / l * r, c[2] + v[2] / l * r); m.setXYZ(i, v[0] / l, v[1] / l, v[2] / l);
  }
  g.deleteAttribute('uv'); return g;
}
/** Bends or tapers a solid and keeps its shading right. */
function form(g, fn) {
  const p = g.attributes.position, m = g.attributes.normal, e = 1e-4, a = V(), b = V(), c = V(), o = V(), t = V(), n = V();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); o.set(...fn(x, y, z)); a.set(...fn(x + e, y, z)).sub(o); b.set(...fn(x, y + e, z)).sub(o); c.set(...fn(x, y, z + e)).sub(o); n.set(0, 0, 0).addScaledVector(t.crossVectors(b, c), m.getX(i)).addScaledVector(t.crossVectors(c, a), m.getY(i)).addScaledVector(t.crossVectors(a, b), m.getZ(i)).normalize(); p.setXYZ(i, o.x, o.y, o.z); m.setXYZ(i, n.x, n.y, n.z); }
  return g;
}
const at = (g, x = 0, y = 0, z = 0) => g.translate(x, y, z);
function join(list) {
  let nv = 0, ni = 0; for (const g of list) { nv += g.attributes.position.count; ni += g.index.count; } const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), G = new Float32Array(nv * 3), E = new Float32Array(nv * 3), I = new Uint32Array(ni); let v = 0, k = 0;
  for (const g of list) { P.set(g.attributes.position.array, v * 3); N.set(g.attributes.normal.array, v * 3); G.set(g.attributes.gp.array, v * 3); E.set(g.attributes.gx.array, v * 3); const ix = g.index.array; for (let i = 0; i < ix.length; i++) I[k++] = ix[i] + v; v += g.attributes.position.count; }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.BufferAttribute(N, 3)); o.setAttribute('gp', new THREE.BufferAttribute(G, 3)); o.setAttribute('gx', new THREE.BufferAttribute(E, 3)); o.setIndex(new THREE.BufferAttribute(I, 1)); return o;
}
const round = (pts, n = 28) => { if (pts[0][1] > pts[pts.length - 1][1]) pts = [...pts].reverse(); const g = new THREE.LatheGeometry(pts.map((a) => new THREE.Vector2(...a)), n); g.deleteAttribute('uv'); return g; };
const peg = (len, r = .0055, ax = 'z') => { const g = grain(round([[0, len / 2 + .0012], [r * .7, len / 2 + .0008], [r, len / 2 - .0006], [r * .86, -len / 2], [0, -len / 2]], 14), 'y'); if (ax === 'z') g.rotateX(Math.PI / 2); if (ax === 'x') g.rotateZ(-Math.PI / 2); return g; };
/** Upholstery: a box that has been sat on. e near 0 is square, near 1 is a ball. */
function puff(w, h, d, e1 = .5, e2 = .25, nu = 72, nv = 28) {
  const P = [], N = [], I = [], s = (v, k) => Math.sign(v) * Math.abs(v) ** k;
  for (let j = 0; j <= nv; j++) { const f = (j / nv - .5) * Math.PI, cf = Math.cos(f), sf = Math.sin(f); for (let i = 0; i <= nu; i++) { const t = i / nu * Math.PI * 2, ct = Math.cos(t), st = Math.sin(t); P.push(w / 2 * s(cf, e1) * s(ct, e2), h / 2 * s(sf, e1), d / 2 * s(cf, e1) * s(st, e2)); const n = V(s(cf, 2 - e1) * s(ct, 2 - e2) / w, s(sf, 2 - e1) / h, s(cf, 2 - e1) * s(st, 2 - e2) / d).normalize(); N.push(n.x, n.y, n.z); } }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return grain(g, 'x');
}
/** The cord a seam is sewn round. f: how far up the side it runs. */
function cord(w, h, d, e1, e2, f, r = .0042, n = 120) {
  const s = (v, k) => Math.sign(v) * Math.abs(v) ** k, P = [], N = [], I = [], c = [], K = 8; for (let i = 0; i < n; i++) { const t = (i + .5) / n * Math.PI * 2, q = Math.cos(f) ** e1; c.push(V(w / 2 * q * s(Math.cos(t), e2), h / 2 * s(Math.sin(f), e1), d / 2 * q * s(Math.sin(t), e2))); }
  for (let i = 0; i <= n; i++) { const p = c[i % n], g = c[(i + 1) % n].clone().sub(c[(i + n - 1) % n]).normalize(), o = V(-g.z, 0, g.x); for (let j = 0; j <= K; j++) { const a = j / K * Math.PI * 2, x = -o.x * Math.cos(a), y = Math.sin(a), z = -o.z * Math.cos(a); P.push(p.x + x * r, p.y + y * r, p.z + z * r); N.push(x, y, z); if (i < n && j < K) { const u = i * (K + 1) + j, v = u + K + 1; I.push(u, u + 1, v, v, u + 1, v + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return grain(g, 'x');
}
const pad = (w, h, d, e1, e2, fs, nu, nv) => join([puff(w, h, d, e1, e2, nu, nv), ...fs.map((f) => cord(w, h, d, e1, e2, f))]);
/** A rail with a tenon on each end. len is shoulder to shoulder, ax the way it runs. */
function rail(len, h, t, ten, th, ax = 'x', tt = t * .5, r = .003) { const g = join([grain(rbox(len, h, t, r, [8, 1, 1]), 'x', seedN), grain(rbox(len + ten * 2, th, tt, .0015), 'x', seedN++)]); if (ax === 'z') g.rotateY(Math.PI / 2); return g; }
/** A wedge standing on its thin end. */
const tusk = (h = .13, w = .03, t = .016) => grain(form(rbox(w, h, t, .002, [1, 2, 1]), (x, y, z) => [x * mix(.55, 1, y / h + .5) + .5 * w * (1 - mix(.55, 1, y / h + .5)), y, z]), 'y');

export const cut = { grain, rbox, form, at, join, round, peg, puff };

/* ---------- a piece ---------- */
export class Piece {
  constructor(id, W, opt = {}) { this.id = id; this.W = W; this.root = new THREE.Group(); this.parts = []; this.u = 0; this.jv = []; seedN = id.length * 40 + 3; BUILD[id](this, { ...DEF[id], ...opt }); this.open(0); this.settleIn(); }
  /** way: a list of [direction, start, end] the part follows on its way out. */
  add(name, geo, mat, pos, way = [], o = {}) {
    const m = new THREE.Mesh(geo, this.W[mat]?.mat || this.W[mat]); m.castShadow = m.receiveShadow = true; m.position.copy(pos); if (o.rot) m.rotation.set(...o.rot); this.root.add(m);
    const p = { name, m, mat, home: pos.clone(), way: way.map(([v, a, b]) => [v, a, b]), q: m.quaternion.clone(), spin: o.spin || 0, jolt: 0, jv: 0, label: o.label, n: rnd(this.parts.length + 5) }; this.parts.push(p); return p;
  }
  /** Works out, once, how much sky every bit of every part can see while the piece stands, and paints its contact on the floor. */
  settleIn() {
    this.root.updateMatrixWorld(true); const K = 8, B = this.parts.map((p) => {
      const g = p.m.geometry, a = g.attributes.position, v = V(); g.computeBoundingBox(); const b = g.boundingBox, s = b.getSize(V()), ax = s.x > s.y && s.x > s.z ? 0 : s.y > s.z ? 1 : 2, lo = b.min.getComponent(ax), L = s.getComponent(ax), bins = Array.from({ length: K }, () => new THREE.Box3());
      for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); const t = (v.getComponent(ax) - lo) / L * K; bins[clamp(t - .02 | 0, 0, K - 1)].expandByPoint(v); bins[clamp(t + .02 | 0, 0, K - 1)].expandByPoint(v); }
      p.m.updateMatrix(); return { p, w: b.clone().applyMatrix4(p.m.matrix), box: p.mat === 'wood' && bins.every((q) => !q.isEmpty()) ? bins : [b.clone()] };
    });
    const RAYS = 12, FAR = .15, D = [], E = new THREE.Box3(), o = V(), n = V(); for (let i = 0; i < RAYS; i++) { const u = (i + .5) / RAYS, f = i * 2.39996, r = Math.sqrt(u); D.push(r * Math.cos(f), r * Math.sin(f), Math.sqrt(1 - u)); }
    for (const b of B) b.sky = b.box.map((k) => k.clone().applyMatrix4(b.p.m.matrix));
    for (const b of B) {
      if (b.p.mat === 'pin') continue; const g = b.p.m.geometry, A = g.attributes.position, m = g.attributes.normal, x = g.attributes.gx.array; E.copy(b.w).expandByScalar(FAR); const K = []; for (const q of B) if (q !== b && q.p.mat !== 'pin') for (const k of q.sky) if (k.intersectsBox(E)) K.push(k.min.x, k.min.y, k.min.z, k.max.x, k.max.y, k.max.z); const L = new Float64Array(K.length);
      for (let i = 0; i < A.count; i++) {
        o.fromBufferAttribute(A, i).applyMatrix4(b.p.m.matrix); n.fromBufferAttribute(m, i).applyQuaternion(b.p.m.quaternion); const nx = n.x, ny = n.y, nz = n.z, px = o.x + nx * .0012, py = o.y + ny * .0012, pz = o.z + nz * .0012; let c = 0; for (let k = 0; k < K.length; k += 6) if (px > K[k] - FAR && px < K[k + 3] + FAR && py > K[k + 1] - FAR && py < K[k + 4] + FAR && pz > K[k + 2] - FAR && pz < K[k + 5] + FAR) for (let j = 0; j < 6; j++) L[c++] = K[k + j]; if (!c && py > FAR) continue;
        const sg = nz < 0 ? -1 : 1, qa = -1 / (sg + nz), qb = nx * ny * qa, ax = 1 + sg * nx * nx * qa, ay = sg * qb, az = -sg * nx, bx = qb, by = sg + ny * ny * qa, bz = -ny; let s = 0;
        for (let r = 0; r < RAYS * 3; r += 3) {
          const dx = (ax * D[r] + bx * D[r + 1] + nx * D[r + 2]) || 1e-9, dy = (ay * D[r] + by * D[r + 1] + ny * D[r + 2]) || 1e-9, dz = (az * D[r] + bz * D[r + 1] + nz * D[r + 2]) || 1e-9; let h = dy < 0 ? Math.max(0, Math.min(FAR, -py / dy)) : FAR;
          for (let k = 0; k < c; k += 6) { let u = 0, w = h, p = (L[k] - px) / dx, q = (L[k + 3] - px) / dx; if (p > q) { const t = p; p = q; q = t; } if (p > u) u = p; if (q < w) w = q; if (u > w) continue; p = (L[k + 1] - py) / dy; q = (L[k + 4] - py) / dy; if (p > q) { const t = p; p = q; q = t; } if (p > u) u = p; if (q < w) w = q; if (u > w) continue; p = (L[k + 2] - pz) / dz; q = (L[k + 5] - pz) / dz; if (p > q) { const t = p; p = q; q = t; } if (p > u) u = p; if (q < w) w = q; if (u <= w) h = u; }
          s += 1 - h / FAR;
        }
        x[i * 3 + 1] = Math.min(1, s / RAYS * 1.15);
      }
    }
    const all = new THREE.Box3(); B.forEach((b) => all.union(b.w)); const pad = .14, w = all.max.x - all.min.x + pad * 2, h = all.max.z - all.min.z + pad * 2, N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), sx = N / w, sz = N / h; g.shadowOffsetX = N * 3;
    for (const b of B) { const y = b.w.min.y, k = Math.exp(-y / .045) * .8 + Math.exp(-y / .5) * .16; if (k < .03 || b.p.mat === 'pin') continue; g.shadowBlur = (.008 + y * .42) * Math.min(sx, sz) * 2; g.shadowColor = 'rgba(0,0,0,' + k + ')'; let W = b.w.max.x - b.w.min.x, H = b.w.max.z - b.w.min.z, X = b.w.min.x, Z = b.w.min.z; if (y < .06 && b.w.max.y - y > .3 && b.box.length > 1) { const q = [...b.sky].sort((m, n) => m.min.y - n.min.y)[0]; X = q.min.x; Z = q.min.z; W = q.max.x - X; H = q.max.z - Z; } g.fillRect((X - all.min.x + pad) * sx - N * 3, (Z - all.min.z + pad) * sz, W * sx, H * sz); }
    this.foot = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: '#0d0f1e', transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })); this.foot.position.set((all.min.x + all.max.x) / 2, .0012, (all.min.z + all.max.z) / 2); this.root.add(this.foot); this.shade(1);
  }
  /** How firmly it stands: 1 with everything in place, 0 in the air. */
  shade(k) { if (!this.foot) return; this.foot.material.opacity = .62 * k; this.foot.visible = k > .01; this.W.ao.value = k; }
  hole(p, w, h, d, x, y, z) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.W.dark); m.position.set(x, y, z); p.m.add(m); }
  /** u from 0, standing, to 1, in parts. */
  open(u = this.u) { this.u = u; for (const p of this.parts) { const q = p.m.position.copy(p.home); for (const [v, a, b] of p.way) q.addScaledVector(v, ease(clamp((u - a) / (b - a)))); const w = p.way[0]; if (p.jolt && w) q.addScaledVector(w[0], p.jolt / (w[0].length() || 1)); } this.root.position.y = (this.base || 0) + (this.lift || 0) * smooth(u); this.shade(1 - smooth(u * 2.6)); }
  /** A knock with the mallet: everything jumps a little and settles. */
  knock(k = 1) { for (const p of this.parts) p.jv += k * mix(.35, .8, p.n) * (p.mat === 'pin' ? 1.3 : .7); }
  settle(dt) { let b = false; for (const p of this.parts) { if (!p.jolt && !p.jv) continue; p.jv += (-p.jolt * 420 - p.jv * 17) * dt; p.jolt += p.jv * dt; if (p.jolt < 0) { p.jolt = 0; p.jv *= -.2; } if (p.jolt + Math.abs(p.jv) < .0006) p.jolt = p.jv = 0; b = true; } if (b) this.open(); return b; }
  /** Parts fall in from above and find each other. t runs 0 to 1. */
  arrive(t) { const n = this.parts.length; this.open(0); this.parts.forEach((p, i) => { const a = (p.mat === 'pin' ? .55 : i / n * .42), k = clamp((t - a) / .42), e = 1 - (1 - k) ** 3, w = p.way[p.way.length - 1]?.[0]; p.m.position.copy(p.home); p.m.position.y += (1 - e) * mix(.9, 1.7, p.n); if (w) p.m.position.addScaledVector(w, (1 - e) * .8); p.m.visible = k > 0; }); this.shade(smooth((t - .5) * 2)); if (t >= 1) { this.parts.forEach((p) => { p.m.visible = true; }); this.open(0); } }
  /** Longer or shorter without cutting new parts: the ends move, the middle stays. */
  stretch(len) {
    this.len0 ??= this.len; const d = (len - this.len0) / 2; this.len = len; for (const p of this.parts) {
      if (!['top', 'stretcher', 'shelf'].includes(p.name)) { p.x0 ??= p.home.x; p.home.x = p.x0 + Math.sign(p.x0) * d; continue; }
      const g = p.m.geometry, a = g.attributes.position, b = g.attributes.gp; p.a0 ||= [a.array.slice(), b.array.slice()]; for (let i = 0; i < a.count; i++) { const x = p.a0[0][i * 3]; if (Math.abs(x) < .02) continue; const k = x > 0 ? d : -d; a.array[i * 3] = x + k; b.array[i * 3] = p.a0[1][i * 3] + k; } a.needsUpdate = b.needsUpdate = true; g.boundingSphere = g.boundingBox = null;
    } if (this.foot) { const i = this.id === 'table' ? .8 : .12; this.foot.scale.x = (this.len - i) / (this.len0 - i); } this.open();
  }
  count() { return { parts: this.parts.filter((p) => p.mat !== 'pin').length, pins: this.parts.reduce((s, p) => s + (p.mat === 'pin' ? p.pins || 1 : 0), 0) }; }
  dispose() { this.root.removeFromParent(); this.root.traverse((m) => m.geometry?.dispose()); this.foot?.material.map.dispose(); }
}
const ease = (t) => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
const DEF = { chair: {}, stool: {}, table: { len: 2 }, shelves: { wide: .95 }, daybed: {} };
/** What each one needs of the screen: width, height, depth, and the point to look at. */
export const SIZE = { chair: [.52, .84, .52], stool: [.42, .46, .42], table: [2, .74, .88], shelves: [1.1, 1.76, .3], daybed: [2.1, .72, .86] };

const BUILD = {
  chair(P) {
    const L = .036, X = .212, Zf = .205, Zb = -.195, SH = .435, gap = .2, s = [-1, 1], xo = (k) => [V(k * gap, 0, 0), .34, .78], zo = (k) => [V(0, 0, k * gap), .5, .95], bend = (y) => -.28 * Math.max(0, y - .42) ** 1.35 - .05 * Math.max(0, .36 - y) ** 1.4;
    for (const k of s) {
      const leg = P.add('leg', grain(form(rbox(L, SH, L, .005, [1, 12, 1]), (x, y, z) => { const q = mix(.74, 1, clamp((y + SH / 2) / (SH * .7))); return [x * q, y, z * q]; }), 'y'), 'wood', V(k * X, SH / 2, Zf), [xo(k), zo(1)], { label: k > 0 ? 'Front leg' : '' });
      P.hole(leg, .016, .044, .0008, 0, .395 - SH / 2, -L / 2 - .0002); P.hole(leg, .0008, .044, .012, -k * (L / 2 + .0002), .395 - SH / 2, 0);
      const ph = .83, post = P.add('post', grain(form(rbox(L, ph, L, .005, [1, 18, 1]), (x, y, z) => { const Y = y + ph / 2, q = Y < .3 ? mix(.78, 1, Y / .3) : mix(1, .72, clamp((Y - .45) / .38)); return [x * q, y, z * q + bend(Y)]; }), 'y'), 'wood', V(k * X, ph / 2, Zb), [xo(k), zo(-1)], { label: k < 0 ? 'Back post, steamed and bent' : '' });
      P.hole(post, .016, .044, .0008, 0, .395 - ph / 2, L / 2 + .0002); P.hole(post, .0008, .044, .012, -k * (L / 2 + .0002), .395 - ph / 2, 0);
      const dz = Zf - Zb - L; P.add('side rail', rail(dz, .062, .022, .026, .04, 'z'), 'wood', V(k * X, .395, (Zf + Zb) / 2), [xo(k)], { label: k > 0 ? 'Side rail' : '' });
      P.add('side stretcher', rail(dz + .004, .026, .018, .022, .016, 'z'), 'wood', V(k * X, .16, (Zf + Zb) / 2), [xo(k)]);
      P.add('peg', peg(.05, .0055, 'z'), 'pin', V(k * X, .4, Zf - .0045), [[V(0, 0, .09), 0, .3], xo(k), zo(1)]); P.add('peg', peg(.05, .0055, 'x'), 'pin', V(k * (X - .0045), .39, Zf), [[V(k * .09, 0, 0), .04, .34], xo(k), zo(1)], { rot: [0, k > 0 ? 0 : Math.PI, 0] });
      P.add('peg', peg(.05, .0055, 'x'), 'pin', V(k * (X - .0045), .395, Zb), [[V(k * .09, 0, 0), .08, .36], xo(k), zo(-1)], { rot: [0, k > 0 ? 0 : Math.PI, 0] });
      P.add('peg', peg(.036, .005, 'z'), 'pin', V(k * X, .735, Zb + bend(.735) - .002), [[V(0, 0, .09), .1, .38], xo(k), zo(-1)]);
    }
    const dx = X * 2 - L; P.add('front rail', rail(dx, .062, .022, .026, .04), 'wood', V(0, .395, Zf), [zo(1)], {}); P.add('back rail', rail(dx, .062, .022, .026, .04), 'wood', V(0, .395, Zb), [zo(-1)]); P.add('cross stretcher', rail(X * 2 - .018, .026, .018, .012, .014), 'wood', V(0, .16, 0), []);
    const top = (h, w, c, y) => grain(form(rbox(dx + w, h, .02, .008, [20, 2, 1], 3), (x, q, z) => [x, q + (q > 0 ? .012 * Math.cos(x / dx * 2.6) : 0), z - c * (1 - (x / (dx / 2)) ** 2)]), 'x');
    P.add('back rest', top(.105, .05, .045), 'wood', V(0, .735, Zb + bend(.735)), [zo(-1), [V(0, .1, 0), .55, .95]], { label: 'Back rest' }); P.add('back slat', top(.04, .05, .04), 'wood', V(0, .6, Zb + bend(.6)), [zo(-1)]);
    P.add('seat', pad(.44, .062, .43, .62, .2, [.2]), 'cloth', V(0, .441, .004), [[V(0, .3, 0), .06, .5]], { label: 'Seat, horsehair and wool' }); P.lift = .03;
  },
  stool(P) {
    const H = .45; P.add('seat', grain(round([[0, .0075], [.06, .0085], [.12, .013], [.152, .018], [.164, .0165], [.17, .009], [.1705, 0], [.167, -.01], [.15, -.019], [.12, -.021], [0, -.021]], 56), 'x'), 'wood', V(0, H - .018, 0), [[V(0, .2, 0), .3, .9]], { label: 'Seat, dished by hand' });
    const top = .1, bot = .19, ends = []; for (let i = 0; i < 3; i++) {
      const a = i / 3 * Math.PI * 2 + Math.PI / 6, A = V(Math.cos(a) * top, H - .0045, Math.sin(a) * top), B = V(Math.cos(a) * bot, 0, Math.sin(a) * bot), d = A.clone().sub(B), n = d.length(); d.normalize(); ends.push([A, B]);
      const g = grain(round([[0, n / 2], [.0112, n / 2], [.0115, n / 2 - .05], [.0125, n / 2 - .052], [.017, n / 2 - .12], [.019, -n * .05], [.0165, -n * .3], [.0115, -n / 2 + .004], [.009, -n / 2], [0, -n / 2]].reverse(), 22), 'y'), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d), e = new THREE.Euler().setFromQuaternion(q), out = d.clone().multiplyScalar(-.16).setY(0).multiplyScalar(3);
      P.add('leg', g, 'wood', A.clone().add(B).multiplyScalar(.5), [[out, .45, 1]], { rot: [e.x, e.y, e.z], label: i === 0 ? 'Leg, turned green' : '' });
      P.add('wedge', grain(form(rbox(.0215, .034, .0042, .0006, [1, 2, 1]), (x, y, z) => [x, y, z * mix(.35, 1, y / .034 + .5)]), 'y'), 'pin', V(A.x, H - .02, A.z), [[V(0, .3, 0), 0, .4], [V(0, .12, 0), .4, .9]], { rot: [0, -a, 0], label: i === 1 ? 'Wedge, driven from above' : '' });
    }
    const p = (i, t) => ends[i][1].clone().lerp(ends[i][0], t), stick = (a, b, r, way, lab) => { const d = b.clone().sub(a), n = d.length(), g = grain(round([[0, -n / 2], [r * .62, -n / 2], [r * .8, -n / 2 + .03], [r * 1.15, 0], [r * .8, n / 2 - .03], [r * .62, n / 2], [0, n / 2]], 16), 'y'), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); P.add('stretcher', g, 'wood', a.clone().add(b).multiplyScalar(.5), way, { rot: [e.x, e.y, e.z], label: lab }); };
    stick(p(0, .34), p(1, .34), .0105, [[V(0, .02, 0), .6, 1]], 'Stretcher'); stick(p(0, .34).add(p(1, .34)).multiplyScalar(.5), p(2, .34), .0105, [[V(0, .02, 0), .6, 1]]); P.lift = .02;
  },
  table(P, { len }) {
    const H = .74, D = .88, T = .032, X = len / 2 - .4, up = (y, a, b) => [V(0, y, 0), a, b], n = 5, bd = []; P.len = len; for (let i = 0; i < n; i++) bd.push(at(grain(rbox(len, T, D / n - .0012, .0016, [10, 1, 2]), 'x'), 0, 0, (i - (n - 1) / 2) * D / n));
    P.top = P.add('top', join(bd), 'wood', V(0, H - T / 2, 0), [up(.34, .3, .85)], { label: 'Top, five boards from one tree' });
    const lx = X - .0275, sy = .36; for (const k of [-1, 1]) {
      const out = [V(k * .34, 0, 0), .5, 1]; P.add('foot', grain(form(rbox(.07, .07, .74, .006, [1, 1, 12]), (x, y, z) => [x, y > 0 ? y * mix(1, .25, smooth(clamp((Math.abs(z) - .11) / .26))) : y + .012 * smooth(clamp(1 - Math.abs(z) / .24)), z]), 'z'), 'wood', V(k * X, .035, 0), [out], { label: k > 0 ? 'Foot' : '' });
      P.add('head', grain(form(rbox(.07, .07, .74, .006, [1, 1, 12]), (x, y, z) => [x, y < 0 ? y * mix(1, .3, smooth(clamp((Math.abs(z) - .11) / .26))) : y, z]), 'z'), 'wood', V(k * X, H - T - .035, 0), [up(.12, .55, .95), out]);
      const ph = H - T - .14, post = P.add('post', join([grain(rbox(.055, ph, .2, .004, [1, 10, 1]), 'y', seedN), grain(rbox(.026, ph + .1, .13, .002), 'y', seedN++)]), 'wood', V(k * X, .07 + ph / 2, 0), [up(.05, .55, .95), out], { label: k < 0 ? 'Post' : '' }); P.hole(post, .0565, .077, .0345, 0, sy - .07 - ph / 2, 0);
      const w = P.add('tusk', tusk(.17, .036, .016), 'pin', V(k * (X + .0475), sy + .012, 0), [up(.24, 0, .32), up(.05, .55, .95), [V(k * .1, 0, 0), .5, 1]], { rot: [0, k > 0 ? 0 : Math.PI, 0], label: k > 0 ? 'Tusk. Knock this out first' : '' }); w.side = k;
      for (const z of [-.04, .04]) { P.add('peg', peg(.07, .006, 'x'), 'pin', V(k * X, .04, z), [[V(k * .12, 0, 0), .1, .4], out], { rot: [0, k > 0 ? 0 : Math.PI, 0] }); P.add('peg', peg(.07, .006, 'x'), 'pin', V(k * X, H - T - .03, z), [[V(k * .12, 0, 0), .1, .4], up(.12, .55, .95), out], { rot: [0, k > 0 ? 0 : Math.PI, 0] }); }
      for (const z of [-.26, .26]) P.add('peg', peg(.06, .008, 'y'), 'pin', V(k * X, H - .03, z), [up(.5, .04, .4)]);
    }
    P.add('stretcher', (() => { const g = join([grain(rbox(lx * 2, .12, .034, .004, [14, 1, 1]), 'x', seedN), grain(rbox(lx * 2 + .3, .074, .032, .003), 'x', seedN++)]); return g; })(), 'wood', V(0, sy, 0), [up(.05, .55, .95)], { label: 'Stretcher' }); P.lift = .02;
  },
  shelves(P, { wide }) {
    P.len = wide;
    const X = wide / 2 - .06, H = 1.76, D = .28, ys = [.16, .54, .92, 1.3, 1.64]; for (const k of [-1, 1]) {
      const s = P.add('side', grain(form(rbox(.03, H, D, .004, [1, 36, 3]), (x, y, z) => [x, y, z * mix(1, .8, smooth((y / H + .5) * 1.1)) - .014 * smooth(y / H + .5)]), 'y'), 'wood', V(k * X, H / 2, 0), [[V(k * .26, 0, 0), .4, 1]], { label: k > 0 ? 'Side, one board' : '' }); for (const y of ys) for (const z of [-.065, .065]) P.hole(s, .0308, .0272, .072, 0, y - H / 2, z);
      ys.forEach((y, i) => { for (const z of [-.065, .065]) P.add('tusk', tusk(.082, .02, .012), 'pin', V(k * (X + .0255), y + .006, z), [[V(0, .1, 0), i * .03, .3 + i * .04], [V(k * .08, 0, 0), .4, 1]], { rot: [0, k > 0 ? 0 : Math.PI, 0], label: k > 0 && i === 3 && z > 0 ? 'Twenty tusks, all the same' : '' }); });
    }
    ys.forEach((y, i) => { const w = X * 2 - .03, d = D - .02 - i * .009; P.add('shelf', join([grain(rbox(w, .026, d, .003, [12, 1, 3]), 'x', seedN), ...[-.065, .065].map((z) => at(grain(rbox(w + .18, .0255, .07, .003), 'x', seedN), 0, 0, z)), (seedN++, grain(rbox(.01, .01, .01), 'x'))]), 'wood', V(0, y, -.002), [[V(0, 0, .16 * (i % 2 ? 1 : -1)), .75, 1]], { label: i === 1 ? 'Shelf, tenons right through' : '' }); });
  },
  daybed(P) {
    const X = .95, Z = .385, RH = .27, L = .05, up = (y, a, b) => [V(0, y, 0), a, b]; for (const k of [-1, 1]) {
      const out = [V(k * .36, 0, 0), .55, 1]; for (const z of [-1, 1]) { const p = P.add('post', grain(form(rbox(L, .64, L, .007, [1, 14, 1]), (x, y, q) => { const s = mix(.7, 1, clamp((y + .32) / .24)); return [x * s, y, q * s]; }), 'y'), 'wood', V(k * X, .32, z * Z), [out]); P.hole(p, .051, .062, .0255, 0, RH - .32, 0); P.add('tusk', tusk(.12, .026, .014), 'pin', V(k * (X + .0385), RH + .012, z * Z), [up(.16, 0, .3), [V(k * .1, 0, 0), .55, 1]], { rot: [0, k > 0 ? 0 : Math.PI, 0], label: k > 0 && z > 0 ? 'Tusk' : '' }); }
      P.add('end rail', rail(Z * 2 - L, .07, .028, .02, .045, 'z'), 'wood', V(k * X, .575, 0), [out], { label: k > 0 ? 'End, one frame' : '' }); P.add('end rail', rail(Z * 2 - L, .07, .028, .02, .045, 'z'), 'wood', V(k * X, RH, 0), [out]);
      for (let i = 0; i < 6; i++) P.add('spindle', grain(rbox(.014, .26, .03, .004, [1, 6, 1]), 'y'), 'wood', V(k * X, .42, (i - 2.5) * .112), [out]);
    }
    for (const z of [-1, 1]) P.add('long rail', join([grain(rbox(X * 2 - L, .1, .03, .004, [16, 1, 1]), 'x', seedN), grain(rbox(X * 2 + L + .13, .06, .025, .003), 'x', seedN++)]), 'wood', V(0, RH, z * Z), [[V(0, 0, z * .14), .7, 1]], { label: z > 0 ? 'Long rail' : '' });
    for (let i = 0; i < 12; i++) P.add('slat', grain(rbox(.07, .014, Z * 2 - .01, .003, [1, 1, 8]), 'z'), 'wood', V((i - 5.5) * .148, RH + .057, 0), [up(.16, .3 + i * .015, .7 + i * .015)], { label: i === 3 ? 'Twelve slats' : '' });
    P.add('mattress', pad(1.84, .15, .8, .34, .12, [.62, -.62], 96, 30), 'cloth', V(0, .405, 0), [up(.42, .12, .6)], { label: 'Mattress, wool all the way down' });
    P.add('bolster', puff(.2, .19, .74, .8, .55), 'cloth', V(-.8, .55, 0), [up(.74, .02, .46)]); P.add('cushion', pad(.44, .17, .42, .95, .42, [0]), 'cloth', V(.62, .565, -.1), [up(.78, 0, .42)], { rot: [.35, .5, .62] });
  },
};

/** The mallet. Its face points down the x axis. */
export function mallet(W) {
  const g = new THREE.Group(), a = new THREE.Mesh(grain(form(rbox(.15, .115, .085, .006, [1, 1, 1]), (x, y, z) => [x * mix(1.12, .92, y / .115 + .5), y, z]), 'x'), W.wood.mat), b = new THREE.Mesh(grain(form(rbox(.03, .34, .024, .008, [1, 4, 1]), (x, y, z) => [x * mix(.86, 1.15, y / .34 + .5), y, z]), 'y'), W.wood.mat); b.position.y = -.17; a.castShadow = b.castShadow = true; g.add(a, b); return g;
}
/** Stacks every part of a piece flat, biggest at the bottom. Returns the height of the pile and where each part lies. */
export function flatPack(P) {
  const L = P.parts.map((p) => { p.m.geometry.boundingBox || p.m.geometry.computeBoundingBox(); const s = p.m.geometry.boundingBox.getSize(V()), c = p.m.geometry.boundingBox.getCenter(V()); return { p, s, c, d: [s.x, s.y, s.z] }; }); const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1), ax = [X, Y, Z];
  L.forEach((q) => { const o = [0, 1, 2].sort((a, b) => q.d[b] - q.d[a]); q.len = q.d[o[0]]; q.wid = q.d[o[1]]; q.thk = q.d[o[2]]; const m = new THREE.Matrix4().makeBasis(ax[o[0]], ax[o[1]], ax[o[2]]); const r = new THREE.Matrix4().makeBasis(X, Z, Y); if (m.determinant() * r.determinant() < 0) r.makeBasis(X.clone().negate(), Z, Y); q.rot = new THREE.Quaternion().setFromRotationMatrix(r.multiply(m.clone().transpose())); });
  L.sort((a, b) => b.len * b.wid - a.len * a.wid); let y = 0, z = 0, row = 0; const W = Math.max(.42, L[0].wid); const out = new Map();
  for (const q of L) { if (z + q.wid > W + .001) { y += row + .002; z = 0; row = 0; } q.pos = V(0, y + q.thk / 2, -W / 2 + z + q.wid / 2); z += q.wid + .008; row = Math.max(row, q.thk); out.set(q.p, { pos: q.pos.sub(q.c.clone().applyQuaternion(q.rot)), q: q.rot }); }
  return { map: out, h: y + row, w: L[0].len, d: W };
}
