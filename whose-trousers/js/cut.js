// The cutting table. Every body and every garment is lofted from rings of points around a skeleton,
// so any piece can be cut again for any of the six people. There are no model files.
import * as THREE from '../vendor/three.min.js';

export const BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'aL', 'fL', 'hL', 'aR', 'fR', 'hR', 'lL', 'sL', 'tL', 'lR', 'sR', 'tR'];
const B = Object.fromEntries(BONES.map((b, i) => [b, i]));
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2, LEAN = 0.62;                       // arms are cut held away from the body
export const MAIN = [0.004, 0.612], LIMB = [0.64, 0.956];   // where the print of the body and of the limbs sits on the cloth
const PLAIN = [0.985, 0.5];

// reads [position, value, value...] stops with soft steps between them
const stops = (list, at) => {
  if (at <= list[0][0]) return list[0].slice(1);
  for (let i = 1; i < list.length; i++) if (at <= list[i][0]) { const a = list[i - 1], b = list[i], t = (at - a[0]) / (b[0] - a[0] || 1), s = t * t * (3 - 2 * t) * 0.6 + t * 0.4; return a.slice(1).map((v, k) => mix(v, b[k + 1], s)); }
  return list.at(-1).slice(1);
};

/* ---------- a body, measured ---------- */
export function measure(p) {
  const H = p.h, hip = H * (p.leg || 0.515), sh = H * (p.sh || 0.825), waist = mix(hip, sh, 0.4), chest = mix(hip, sh, 0.74), neck = sh + H * 0.036, head = neck + H * 0.026;
  const [cx, cz] = p.chest, [wx, wz, wo = 0] = p.waist, [hx, hz, ho = 0] = p.hips, sx = p.shw, al = H * 0.162 * (p.arm || 1), fl = H * 0.142 * (p.arm || 1), knee = hip * 0.53, ank = 0.075, lx = hx * 0.53;
  const tor = [
    [hip - 0.085, hx * 0.8, hz * 0.8, ho * 0.4], [hip, hx, hz, ho * 0.8], [mix(hip, waist, 0.5), mix(hx, wx, 0.45), mix(hz, wz, 0.55), mix(ho, wo, 0.6)],
    [waist, wx, wz, wo], [chest, cx, cz, wo * 0.35], [sh - 0.045, mix(cx, sx, 0.75), cz * 0.92, 0], [sh, sx * 0.86, cz * 0.72, -0.004],
    [sh + (neck - sh) * 0.55, sx * 0.56, cz * 0.56, -0.008], [neck, p.neck * 1.15, p.neck * 1.12, -0.004]];
  const b = { ...p, H, hip, sh, waist, chestY: chest, neckY: neck, headY: head, knee, ank, lx, al, fl, sx, sjx: sx * 0.9, tor: (y) => stops(tor, y) };
  b.joint = { hips: V(0, hip), spine: V(0, waist - 0.02), chest: V(0, chest - 0.05), neck: V(0, neck - 0.012), head: V(0, head) };
  for (const s of [1, -1]) {
    const k = s > 0 ? 'L' : 'R', d = V(s * Math.sin(LEAN), -Math.cos(LEAN)), a = V(s * b.sjx, sh - 0.03), f = a.clone().addScaledVector(d, al), h = f.clone().addScaledVector(d, fl);
    Object.assign(b.joint, { ['a' + k]: a, ['f' + k]: f, ['h' + k]: h, ['l' + k]: V(s * lx, hip - 0.02, ho * 0.4), ['s' + k]: V(s * lx * 1.02, knee), ['t' + k]: V(s * lx * 1.04, ank) }); b['dir' + k] = d;
  }
  return b;
}
export function bones(b) {
  const up = { spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', aL: 'chest', fL: 'aL', hL: 'fL', aR: 'chest', fR: 'aR', hR: 'fR', lL: 'hips', sL: 'lL', tL: 'sL', lR: 'hips', sR: 'lR', tR: 'sR' };
  const list = BONES.map((n) => { const x = new THREE.Bone(); x.name = n; return x; }), m = {}; BONES.forEach((n, i) => { m[n] = list[i]; });
  for (const n of BONES) { const j = b.joint[n], u = up[n]; if (u) { m[u].add(m[n]); m[n].position.copy(j).sub(b.joint[u]); } else m[n].position.copy(j); }
  m.hips.updateMatrixWorld(true); return { m, skeleton: new THREE.Skeleton(list) };
}

/* ---------- weights: which bones carry which point ---------- */
const wTorso = (b, hang = 0.74) => (p) => {
  if (p.y < b.hip) { const k = ss(b.hip + 0.02, b.hip - 0.34, p.y) * hang, s = ss(-0.1, 0.1, p.x); return [[B.hips, 1 - k], [B.lL, k * s], [B.lR, k * (1 - s)]]; }
  const a = ss(b.hip + 0.02, b.waist + 0.05, p.y), c = ss(b.waist + 0.01, b.chestY + 0.02, p.y); return [[B.hips, 1 - a], [B.spine, a * (1 - c)], [B.chest, a * c]];
};
const wArm = (s) => { const a = B['a' + s], f = B['f' + s], h = B['h' + s], c = B.chest; return (p, t) => { const e = ss(0.82, 1.18, t), k = ss(0.16, 0, t) * 0.55, w = ss(1.93, 2.12, t); return [[a, (1 - e) * (1 - k)], [c, (1 - e) * k], [f, e * (1 - w)], [h, e * w]]; }; };
const wLeg = (s) => { const a = B['l' + s], f = B['s' + s]; return (p, t) => { const e = ss(0.84, 1.16, t), k = ss(0.22, -0.02, t) * 0.75; return [[a, (1 - e) * (1 - k)], [B.hips, (1 - e) * k], [f, e]]; }; };
const only = (n) => () => [[B[n], 1]];

/* ---------- the sewing: rings of points become one skinned piece ---------- */
export class Sew {
  constructor() { this.p = []; this.n = []; this.uv = []; this.c = []; this.si = []; this.sw = []; this.hang = []; this.ix = []; }
  // rings: arrays of points, all the same length. o.w: weights. o.u, o.v, o.map: where the print sits. o.col: plain colour
  loft(rings, o) {
    const n = rings[0].length, m = rings.length, base = this.p.length / 3, cols = n + 1, nor = Array.from({ length: m * n }, () => V()), a = V(), c = V(), f = V();
    const id = (r, k) => r * n + (k % n), at = (i) => rings[(i / n) | 0][i % n], cen = rings.map((r) => { const q = V(); r.forEach((x) => q.add(x)); return q.multiplyScalar(1 / n); });
    let sign = 0;
    for (let r = 0; r < m - 1; r++) for (let k = 0; k < n; k++) for (const [i, j, l] of [[id(r, k), id(r, k + 1), id(r + 1, k)], [id(r, k + 1), id(r + 1, k + 1), id(r + 1, k)]]) {
      const A = at(i), C = at(j), D = at(l); a.subVectors(C, A); c.subVectors(D, A); f.crossVectors(a, c); nor[i].add(f); nor[j].add(f); nor[l].add(f);
      if (o.shell) sign += a.copy(A).cross(C).dot(D);                      // a thin folded sheet: the enclosed volume says which way is out
      else sign += f.dot(a.copy(A).add(C).add(D).multiplyScalar(1 / 3).sub(c.copy(cen[r]).lerp(cen[r + 1], 0.5)));
    }
    const flip = o.flip !== undefined ? o.flip : sign < 0;
    for (const r of [0, m - 1]) { const s = rings[r][0]; if (rings[r].every((q) => q.distanceToSquared(s) < 1e-9)) { const t = V(); for (let k = 0; k < n; k++) t.add(nor[id(r, k)]); for (let k = 0; k < n; k++) nor[id(r, k)].copy(t); } }
    const col = new THREE.Color(o.col || '#ffffff');
    for (let r = 0; r < m; r++) for (let k = 0; k < cols; k++) {
      const q = at(id(r, k)), N = nor[id(r, k)].clone().normalize(), t = o.t ? o.t[r] : r / (m - 1); if (flip) N.negate();
      this.p.push(q.x, q.y, q.z); this.n.push(N.x, N.y, N.z); this.c.push(col.r, col.g, col.b);
      const uv = o.col ? PLAIN : o.map ? o.map(k / n, r, q) : [mix(o.u[0], o.u[1], o.mir ? 1 - k / n : k / n), mix(o.v ? o.v[0] : 0.01, o.v ? o.v[1] : 0.99, o.vt ? o.vt[r] : r / (m - 1))]; this.uv.push(uv[0], uv[1]);
      const w = o.w(q, t).filter((x) => x[1] > 0.001).sort((x, y) => y[1] - x[1]).slice(0, 4), tot = w.reduce((s, x) => s + x[1], 0);
      for (let z = 0; z < 4; z++) { this.si.push(w[z] ? w[z][0] : 0); this.sw.push(w[z] ? w[z][1] / tot : 0); }
      this.hang.push(o.hang ? o.hang(q, t) : 0);
    }
    for (let r = 0; r < m - 1; r++) for (let k = 0; k < n; k++) { const i = base + r * cols + k, j = i + 1, l = i + cols, e = l + 1; if (flip) this.ix.push(i, l, j, j, l, e); else this.ix.push(i, j, l, j, e, l); }
    return this;
  }
  ball(c, r, o) {
    const [rx, ry, rz] = Array.isArray(r) ? r : [r, r, r], R = o.rings || 8, S = o.segs || 12, rings = [];
    for (let i = 0; i <= R; i++) { const a = (i / R) * Math.PI, y = -Math.cos(a), s = i === 0 || i === R ? 0 : Math.sin(a); rings.push(Array.from({ length: S }, (_, k) => { const t = (k / S) * TAU, q = V(-Math.sin(t) * s * rx, y * ry, -Math.cos(t) * s * rz); if (o.bend) o.bend(q, y, t); if (o.rot) q.applyEuler(o.rot); return q.add(c); })); }
    return this.loft(rings, o);
  }
  // a tube that follows a path
  tube(pts, rs, o, n = 10, flat = 1) {
    const R = [], ref = o.ref || V(0, 0, 1);
    pts.forEach((q, i) => { const t = pts[Math.min(pts.length - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(), e1 = ref.clone().addScaledVector(t, -ref.dot(t)).normalize(), e2 = t.clone().cross(e1), r = Array.isArray(rs) ? rs[i] : rs; R.push(Array.from({ length: n }, (_, j) => { const u = (j / n) * TAU; return q.clone().addScaledVector(e1, Math.cos(u) * r).addScaledVector(e2, Math.sin(u) * r * flat); })); });
    const r1 = Array.isArray(rs) ? rs.at(-1) : rs, e = pts.at(-1).clone().addScaledVector(pts.at(-1).clone().sub(pts.at(-2)).normalize(), r1 * 0.7), s = pts[0].clone(); return this.loft([R[0].map(() => s.clone()), ...R, R[0].map(() => e.clone())], o);
  }
  // a band with thickness that follows a path: collars, straps
  band(path, wide, thick, o) {
    const rings = path.map((p, i) => { const w = Array.isArray(wide) ? wide[i] : wide, t = path[Math.min(path.length - 1, i + 1)].clone().sub(path[Math.max(0, i - 1)]).normalize(), n = t.clone().cross(w).normalize().multiplyScalar(thick / 2), h = w.clone().multiplyScalar(0.5); return [p.clone().add(h).add(n), p.clone().addScaledVector(n, 1.25), p.clone().sub(h).add(n), p.clone().sub(h).sub(n), p.clone().addScaledVector(n, -1.25), p.clone().add(h).sub(n)]; });
    const cap = (r) => { const c = V(); r.forEach((q) => c.add(q)); c.multiplyScalar(1 / r.length); return r.map(() => c.clone()); }; return this.loft([cap(rings[0]), ...rings, cap(rings.at(-1))], o);
  }
  geo() {
    const g = new THREE.BufferGeometry(), F = THREE.Float32BufferAttribute; g.setAttribute('position', new F(this.p, 3)); g.setAttribute('normal', new F(this.n, 3)); g.setAttribute('uv', new F(this.uv, 2)); g.setAttribute('color', new F(this.c, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', new F(this.sw, 4)); g.setAttribute('hang', new F(this.hang, 1)); g.setIndex(this.ix); g.computeBoundingBox(); return g;
  }
}

/* ---------- shapes ---------- */
const N = 36, NL = 18;
// a round of points: u = 0 at the back, 0.5 at the front, 0.25 on the wearer's right
const round = (cx, y, cz, rx, rz, n, f) => Array.from({ length: n }, (_, k) => { const u = k / n, a = u * TAU, g = f ? f(u, y) : 1; return V(cx - Math.sin(a) * rx * g, y, cz - Math.cos(a) * rz * g); });
// the same, left open at the front and lined: along the outside first, then back along the inside
const openRound = (y, cz, rx, rz, gap, th, n, f) => {
  const out = Math.round(n * 0.56), ins = n - out, r = [], pt = (a, d) => { const g = f ? f(a / TAU, y) : 1; return V(-Math.sin(a) * (rx * g - d), y, cz + Math.cos(a) * (rz * g - d)); };
  for (let k = 0; k < out; k++) r.push(pt(mix(gap, TAU - gap, k / (out - 1)), 0)); for (let k = 0; k < ins; k++) r.push(pt(mix(TAU - gap, gap, (k + 0.35) / (ins - 0.3)), th)); return r;
};
// folds an open round flat along its own middle, to close the top and bottom edges
const foldFlat = (r, dy) => { const n = r.length, out = Math.round(n * 0.56), ins = n - out; return r.map((q, k) => { const t = k < out ? k / (out - 1) : 1 - (k - out + 0.35) / (ins - 0.3), a = r[clamp(Math.round(t * (out - 1)), 0, out - 1)], i = r[clamp(Math.round(out - 0.35 + (1 - t) * (ins - 0.3)), out, n - 1)]; return a.clone().lerp(i, 0.5).add(V(0, dy)); }); };
const across = (a, d, side, t, r, n, f) => Array.from({ length: n }, (_, k) => { const u = k / n, g = u * TAU, m = f ? f(u) : 1; return a.clone().addScaledVector(d, t).addScaledVector(side, -Math.sin(g) * r * m).add(V(0, 0, -Math.cos(g) * r * m)); });

// real clothes hang closer than drawn ones: whatever a garment adds over the bare limb is cut back to about three fifths
const ARM = [[0, 1], [0.5, 0.98], [1, 0.82], [1.4, 0.86], [2, 0.62]], LEG = [[0, 1], [0.6, 0.9], [1, 0.68], [1.4, 0.74], [2, 0.48]];
const slim = (r, j) => (r > j ? j + (r - j) * 0.6 : r);
function sleeve(S, b, s, o) {     // o.r: stops of [t, radius]; t: 0 shoulder, 1 elbow, 2 wrist
  const k = s > 0 ? 'L' : 'R', a = b.joint['a' + k], d = b['dir' + k], side = V(Math.cos(LEAN), s * Math.sin(LEAN)), end = o.to ?? 2, M = o.m || 24, R = [], T = [], VT = [];
  const L = (t) => (t <= 1 ? t * b.al : b.al + (t - 1) * b.fl), bump = (t) => 1 + (o.crease ?? 0.05) * (Math.exp(-(((t - 1) / 0.16) ** 2)) * Math.sin(t * 46) + Math.exp(-(((t - end + 0.22) / 0.2) ** 2)) * Math.sin(t * 40) * 1.2);
  const put = (y, r, t, vt, f) => { R.push(across(a, d, side, y, r, NL, f)); T.push(t); VT.push(vt); };
  put(-0.15 * b.al, 0.004, 0, 1);
  for (let i = 0; i <= M; i++) { const t = mix(-0.14, end, i / M), r = slim(stops(o.r, Math.max(0, t))[0], b.armR * stops(ARM, Math.max(0, t))[0]), q = (t < 0.1 ? Math.sqrt(1 - ((0.1 - t) / 0.4) ** 2) : 1) * mix(o.drop ?? 0.94, 1, ss(0, 0.4, t)); put(t < 0 ? t * b.al : L(t), r * q * bump(t), Math.max(0, t), 1 - i / M); }
  const r = slim(stops(o.r, end)[0], b.armR * stops(ARM, end)[0]); if (o.hem !== false) { put(L(end) - 0.002, r - 0.012, end, 0); put(L(end) - 0.04, (r - 0.014) * 0.96, end, 0); } else put(L(end) + 0.004, 0.003, end, 0);
  S.loft(R, { u: LIMB, vt: VT, mir: s < 0, t: T, w: wArm(k), col: o.col, hang: o.sq ? (p, t) => -o.sq * ss(end, end - 0.25, t) : null });
  if (o.cuff) { const [len, gr, col] = o.cuff, C = [], e = r + gr; for (const [y, q] of [[-len - 0.004, e - 0.016], [-len, e], [-len * 0.5, e * 1.015], [0, e], [0.004, e - 0.014], [-len * 0.5, e - 0.016]]) C.push(across(a, d, side, L(end) + y, q, NL, o.ribs ? (u) => 1 + 0.02 * Math.sin(u * TAU * 9) : null)); S.loft(C, { col, t: C.map(() => end), w: wArm(k), hang: o.sq && end < 1 ? () => -0.03 : null }); }
}
function leg(S, b, s, o) {        // o.r: stops of [t, radius]; t: 0 hip, 1 knee, 2 ankle
  const k = s > 0 ? 'L' : 'R', a = b.joint['l' + k], kn = b.joint['s' + k], an = b.joint['t' + k], end = o.to ?? 2, M = o.m || 24, R = [], T = [], VT = [], n = NL + 4, P = (t) => (t <= 1 ? a.clone().lerp(kn, t) : kn.clone().lerp(an, t - 1));
  const bump = (t) => 1 + (o.crease ?? 0.045) * (Math.exp(-(((t - 1) / 0.12) ** 2)) * Math.sin(t * 60) + (o.stack ?? 0.6) * Math.exp(-(((t - end + 0.14) / 0.14) ** 2)) * Math.sin(t * 54) * 1.6);
  const put = (t, r, vt) => { const c = P(t); R.push(round(c.x + s * (o.out || 0) * ss(0, 1.4, t), c.y, c.z, r, r * (o.flat || 1.06), n, (u) => bump(t) * (o.f ? o.f(s < 0 ? 1 - u : u, t) : 1))); T.push(Math.max(0, t)); VT.push(vt); };
  put(-0.12, 0.012, 1); for (let i = 0; i <= M; i++) { const t = mix(-0.06, end, i / M), r = slim(stops(o.r, Math.max(0, t))[0], b.legR * stops(LEG, Math.max(0, t))[0]); put(t, r * (t < 0.06 ? Math.sqrt(1 - ((0.06 - t) / 0.16) ** 2) : 1), 1 - i / M); }
  const r = slim(stops(o.r, end)[0], b.legR * stops(LEG, end)[0]); if (o.hem !== false) { put(end - 0.001, r - 0.014, 0); put(end - 0.08, r - 0.018, 0); } else put(end + 0.02, 0.005, 0);
  const hang = o.sq ? (p, t) => -o.sq * ss(0.05, 0.5, t) : null; S.loft(R, { u: LIMB, vt: VT, mir: s < 0, t: T, w: wLeg(k), hang, col: o.col });
  if (o.cuff) { const [len, gr, col] = o.cuff, c = P(end), e = r + gr, C = []; for (const [y, q] of [[len + 0.004, e - 0.018], [len, e], [len * 0.5, e * 1.01], [0, e], [-0.003, e - 0.016], [len * 0.5, e - 0.02]]) C.push(round(c.x + s * (o.out || 0), c.y + y, c.z, q, q * (o.flat || 1.06), n)); S.loft(C, { ...(col ? { col } : { map: (u) => [mix(LIMB[0], LIMB[1], s < 0 ? 1 - u : u), 0.05] }), t: C.map(() => end), w: wLeg(k), hang }); }
}
// the closed body of a jumper, a shirt or a set of long johns
function trunk(S, b, o) {
  const R = [], VT = [], M = o.m || 22, y0 = o.from, y1 = b.neckY, E = typeof o.ease === 'function' ? o.ease : () => o.ease;
  for (let i = 0; i <= M; i++) { const t = i / M, y = mix(y0, y1, 1 - (1 - t) ** 1.25), [rx, rz, cz] = b.tor(y), q = E(y) * mix(0.3, 1, ss(b.neckY - 0.012, b.sh, y)); R.push(round(0, y, cz, rx + q, rz + q, N)); VT.push(t); }
  const last = R.at(-1), [rx, rz, cz] = b.tor(y0), e = E(y0), add = (r, vt) => { R.unshift(r); VT.unshift(vt); };
  if (o.hem !== false) { add(round(0, y0 + 0.002, cz, rx + e - 0.014, rz + e - 0.014, N), 0); add(round(0, y0 + 0.05, cz, rx + e - 0.016, rz + e - 0.016, N), 0); } else add(round(0, y0 - 0.02, cz, 0, 0, N), 0);
  const c = V(); last.forEach((q) => c.add(q)); c.multiplyScalar(1 / N); R.push(last.map((q) => q.clone().lerp(c, 0.14).add(V(0, -0.004)))); VT.push(1); R.push(last.map((q) => q.clone().lerp(c, 0.2).add(V(0, -0.03)))); VT.push(1);
  S.loft(R, { u: MAIN, vt: VT, w: wTorso(b), col: o.col, hang: o.sq ? () => -o.sq : null });
}
function belt(S, b, y0, y1, rx, rz, cz, o) { const R = []; for (const [t, d] of [[0.02, -0.014], [0, 0], [0.5, 0.004], [1, 0], [0.98, -0.014], [0.5, -0.015]]) R.push(round(0, mix(y0, y1, t), cz, rx + d, rz + d, N, o.ribs ? (u) => 1 + 0.012 * Math.sin(u * TAU * 18) : null)); S.loft(R, o); }

/* ---------- collars ---------- */
function collar(S, b, kind, col, e = 0) {
  const nr = b.neck * 1.15 + 0.012 + e, w = only('chest'), y = b.neckY;
  if (kind === 'crew') { const R = []; for (const [dy, d] of [[-0.016, -0.004], [-0.01, 0.01], [0.004, 0.014], [0.016, 0.004], [0.012, -0.008], [-0.014, -0.012]]) R.push(round(0, y + dy, -0.004, nr + d, nr + d, N).map((q) => q.add(V(0, -0.02 * ss(-nr, nr, q.z), 0.004)))); S.loft(R, { col, w }); }
  if (kind === 'roll') { const R = [], top = b.headY + 0.012; for (const [t, d] of [[0, 0.006], [0.12, 0.016], [0.5, 0.02], [0.86, 0.018], [1, 0.008], [0.96, -0.004], [0.4, -0.004]]) R.push(round(0, mix(y - 0.02, top, t), 0.004 * t, nr + d - 0.006, nr + d - 0.004, N, (u) => 1 + 0.015 * Math.sin(u * TAU * 12))); S.loft(R, { col, w: (p) => { const k = ss(y, top, p.y) * 0.6; return [[B.chest, 1 - k], [B.neck, k]]; } }); }
  if (kind === 'shirt' || kind === 'camp') { const big = kind === 'camp' ? 1.4 : 1; for (const s of [1, -1]) { const p = [], d = []; for (let i = 0; i < 9; i++) { const t = i / 8, a = s * mix(0.2, Math.PI, t), r = nr + 0.026, len = mix(0.078, 0.042, ss(0, 0.6, t)) * big; d.push(V(-Math.sin(a) * 0.42, -1, Math.cos(a) * 0.42 + 0.15 * (1 - t)).normalize().multiplyScalar(len)); p.push(V(-Math.sin(a) * r, y + 0.006 - 0.03 * (1 - t), Math.cos(a) * r - 0.002).addScaledVector(d[i], 0.32)); } S.band(p, d, 0.009, { col, w }); } }
  if (kind === 'lapel') for (const s of [1, -1]) {          // from the top button up the edge, over the shoulder, round the neck
    const p = [], d = [], n = 15, low = b.lapelY, ce = b.coatE; for (let i = 0; i < n; i++) {
      const t = i / (n - 1), yy = mix(low, y + 0.008, Math.min(1, t / 0.58)), a = s * mix(b.lapelA ?? 0.3, Math.PI, ss(0.42, 1, t)), [rx, rz, cz] = b.tor(Math.min(yy, b.sh + 0.02)), r = 1 - ss(0.4, 0.62, t), R = nr + 0.016;
      const wl = (0.1 * Math.sin(Math.min(1, t / 0.52) * Math.PI * 0.78) * (1 - ss(0.48, 0.62, t)) + 0.07 * ss(0.46, 0.64, t) + 0.006) * (b.lapelW || 1), out = V(-Math.sin(a) * 0.75, -0.75, Math.cos(a) * 0.6), flat = V(-s, 0.3, -0.12);
      const dir = flat.lerp(out, ss(0.42, 0.66, t)).normalize().multiplyScalar(wl); d.push(dir); p.push(V(-Math.sin(a) * mix(R, rx + ce + 0.004, r), yy, mix(Math.cos(a) * R - 0.004, cz + Math.cos(a) * (rz + ce + 0.012), r)).addScaledVector(dir, 0.42)); }
    S.band(p, d, 0.012, { col, w: wTorso(b) }); }
  if (kind === 'stand') { const R = [], top = y + 0.055; for (const [t, dd] of [[0, 0.012], [0.5, 0.02], [1, 0.022]]) R.push(openRound(mix(y - 0.022, top, t), -0.002, nr + dd, nr + dd, mix(0.3, 0.42, t), 0.012, N)); S.loft([foldFlat(R[0], -0.003), ...R, foldFlat(R.at(-1), 0.004)], { col, w, shell: true }); }
  if (kind === 'hood') {
    const R = [], M = 14; for (let i = 0; i <= M; i++) { const a = (i / M) * TAU, c = Math.cos(a), s = Math.sin(a); R.push(Array.from({ length: N }, (_, k) => { const g = (k / N) * TAU, bk = 0.5 + 0.5 * Math.cos(g), fat = mix(0.026, 0.06, bk), r = nr + mix(0.034, 0.056, bk) + c * fat; return V(-Math.sin(g) * r, y - 0.012 + s * fat * mix(0.75, 1.05, bk) - mix(0.045, 0, bk), -Math.cos(g) * r - 0.014 * bk); })); } S.loft(R, { col, w });
    const P = [], R2 = b.sx * 0.56; for (let i = 0; i <= 8; i++) { const t = i / 8, yy = y - 0.005 - t * 0.22, r = R2 * Math.sqrt(Math.max(0.0001, 1 - (t * 0.985) ** 2.4)), [, rz] = b.tor(Math.min(yy, b.sh)); P.push(round(0, yy, -rz - (b.coatE || 0.03) + 0.01, r, 0.062 * (1 - t * 0.6), 20)); } S.loft(P, { col, w }); }
}

/* ---------- skin, hair and a set of long johns ---------- */
const lowHead = typeof matchMedia !== 'undefined' && matchMedia('(max-width: 760px)').matches;
// the bones under a face: sockets, brow, cheekbones, mouth and chin, pressed into the front of the head (units of the head radius)
const G2 = (x, y, sx, sy) => Math.exp(-((x / sx) ** 2) - ((y / sy) ** 2));
export const mouthY = (p) => -0.52 + (p.face.my || 0);
export function sculpt(q, h, p) {
  const X = q.x / h, Y = q.y / h, ax = Math.abs(X), front = ss(0.05, 0.55, q.z / h), my = mouthY(p);
  let D = -0.085 * G2(ax - 0.33, Y - 0.05, 0.15, 0.11) + 0.035 * G2(ax - 0.3, Y - 0.25, 0.26, 0.07) + 0.03 * G2(ax - 0.45, Y + 0.17, 0.16, 0.14) + 0.03 * G2(X, Y - 0.08, 0.07, 0.15)
    + 0.055 * G2(X, Y - my, 0.27, 0.14) - 0.012 * G2(X, Y - my, 0.22, 0.012) - 0.02 * G2(X, Y - my + 0.2, 0.2, 0.04) + 0.042 * G2(X, Y - my + 0.36, 0.17, 0.1) - 0.016 * G2(ax - 0.45, Y + 0.45, 0.14, 0.12);
  q.z += D * h * front; q.x += Math.sign(X) * h * (0.02 * G2(ax - 0.45, Y + 0.17, 0.16, 0.14) - 0.035 * G2(ax - 0.7, Y - 0.35, 0.15, 0.2)) * front;
}
// where the skin of the face is, seen from the front, before the features are pressed in
export function faceZ(p, X, Y) { const yy = Y / 1.14, jaw = p.jaw ?? 0.78, k = yy < 0 ? (-yy) ** 1.6 : 0, rx = 0.78 * mix(1, jaw, k) * (1 + (yy < 0 ? 0.1 * Math.sin(-yy * Math.PI) * (p.cheek ?? 0.6) : 0)); return Math.sqrt(Math.max(0.01, 1 - yy * yy - (X / rx) ** 2)) * 0.98 * mix(1, 0.86, k) + 0.1 * k - (yy > 0 ? 0.06 * yy : 0); }
export function skinGeo(b, p) {
  const S = new Sew(), sk = p.skin, h = b.hr, hy = b.headY + h * 1.06, hw = only('head');
  S.loft([0, 0.4, 1, 1.5].map((t) => round(0, mix(b.neckY - 0.03, b.headY + 0.03, t / 1.2), 0.002 + t * 0.004, b.neck * (1 + 0.12 * (1 - t) ** 2), b.neck * (1 + 0.1 * (1 - t) ** 2), 20)), { col: sk, w: (q) => { const k = ss(b.neckY, b.headY + 0.02, q.y); return [[B.neck, 1 - k], [B.head, k]]; } });
  const jaw = p.jaw ?? 0.78;
  S.ball(V(0, hy, 0.006), [h * 0.78, h * 1.14, h * 0.98], { col: sk, w: hw, rings: lowHead ? 30 : 44, segs: lowHead ? 40 : 60, bend: (q, y) => { if (y < 0) { const k = (-y) ** 1.6; q.x *= mix(1, jaw, k) * (1 + 0.1 * Math.sin(-y * Math.PI) * (p.cheek ?? 0.6)); q.z = q.z * mix(1, 0.86, k) + h * 0.1 * k; q.y *= p.chin ?? 1; } else q.z -= h * 0.06 * y; sculpt(q, h, p); } });
  if (p.style !== 'scarf') for (const s of [1, -1]) S.ball(V(s * h * 0.8, hy - h * 0.08, -h * 0.06), [h * 0.07, h * 0.27, h * 0.16], { col: sk, w: hw, rings: 12, segs: 16, rot: new THREE.Euler(0, -s * 0.45, s * 0.1), bend: (q, y, t) => { q.z *= 1 - 0.3 * Math.max(0, y); q.x -= s * h * 0.03 * Math.max(0, Math.cos(t)) * (1 - y * y); } });
  const [nw, nl, no] = p.nose; S.ball(V(0, hy - h * 0.2, h * 0.86), [h * nw * 0.82, h * nl * 1.05, h * no * 0.9], { col: sk, w: hw, rings: 18, segs: 22, bend: (q, y, t) => { const k = (1 - y) / 2; q.x *= mix(0.42, 1.25, k ** 1.6); q.z = q.z * mix(0.45, 1.1, k) + h * 0.06 * k; const nost = k > 0.7 ? Math.max(0, -Math.cos(t)) : 0; q.x *= 1 + 0.18 * ss(0.7, 0.95, k) * Math.abs(Math.sin(t)); q.y -= h * 0.02 * nost * ss(0.8, 1, k); } });
  for (const s of [1, -1]) hand(S, b, s, sk); return S.geo();
}
function hand(S, b, s, col) {
  const k = s > 0 ? 'L' : 'R', a = b.joint['h' + k], d = b['dir' + k], g = b.hand, fw = V(0, 0, 1), side = V(Math.cos(LEAN), s * Math.sin(LEAN)), o = { col, w: only('h' + k), ref: fw };
  const at = (l, f, q) => a.clone().addScaledVector(d, l * g).addScaledVector(fw, f * g).addScaledVector(side, q * g * s);
  S.tube([at(-0.25, 0, 0), at(0.1, 0, 0), at(0.45, 0, 0.02), at(0.85, 0, 0.03), at(1, 0, 0.02)], [0.2, 0.22, 0.34, 0.37, 0.28].map((x) => x * g), o, 12, 0.52);
  [0.27, 0.095, -0.085, -0.25].forEach((f, i) => { const L = [0.62, 0.72, 0.68, 0.5][i]; S.tube([at(0.86, f, 0.02), at(0.92 + L * 0.45, f * 1.08, -0.02), at(0.9 + L * 0.8, f * 1.04, -0.12), at(0.86 + L, f, -0.24)], [0.105, 0.1, 0.09, 0.075].map((x) => x * g), o, 8); });
  S.tube([at(0.25, 0.2, -0.02), at(0.55, 0.44, -0.06), at(0.86, 0.52, -0.12), at(1.08, 0.5, -0.16)], [0.13, 0.125, 0.1, 0.08].map((x) => x * g), o, 8);
}
export function johnsGeo(b) {
  const S = new Sew(), r = b.armR, l = b.legR; trunk(S, b, { from: b.hip - 0.06, ease: 0.002, hem: false, sq: 0.012 });
  for (const s of [1, -1]) { sleeve(S, b, s, { r: [[0, r], [0.5, r * 0.98], [1, r * 0.82], [1.4, r * 0.86], [2, r * 0.62]], crease: 0.015, sq: 0.01 }); leg(S, b, s, { r: [[0, l], [0.6, l * 0.9], [1, l * 0.68], [1.4, l * 0.74], [2, l * 0.48]], crease: 0.01, hem: false, sq: 0.02 }); foot(S, b, s, { sock: true, col: '#fffdf5', sq: 0.014 }); }
  collar(S, b, 'crew', '#fffdf5', -0.008); return S.geo();
}
// hair, whole or flattened under a hat
export function hairGeo(b, p, under) {
  const S = new Sew(), h = b.hr, c = V(0, b.headY + h * 1.06), w = only('head'), col = p.hair, o = { col, w, rings: 14, segs: 24 }, k = p.style, pos = (x, y, z) => c.clone().add(V(x * h, y * h, z * h));
  // a cap of hair whose lower edge is a line drawn round the head: f = 1 at the front, -1 at the back
  const cap = (r, line) => { const M = 12, n = 32, R = []; for (let i = 0; i <= M; i++) R.push(Array.from({ length: n }, (_, j) => { const t = (j / n) * TAU, f = -Math.cos(t), lo = line(f), a = mix(Math.asin(clamp(lo, -0.98, 0.98)), Math.PI / 2, i / M), q = Math.cos(a), g = i === 0 ? 0.9 : 1; return pos(-Math.sin(t) * q * r[0] * g, Math.sin(a) * r[1] + 0.04, -Math.cos(t) * q * r[2] * g - 0.07); })); R.at(-1).forEach((q, _, x) => q.copy(x[0])); S.loft(R, o); };
  if (k === 'bob') { cap([1.02, 1.16, 1.06], (f) => mix(-0.68, 0.36, ss(0.0, 0.42, f))); for (const s of [1, -1]) S.ball(pos(s * 0.86, -0.42, 0.02), [h * 0.26, h * 0.5, h * 0.44], o); if (!under) for (let i = 0; i < 9; i++) { const a = -2.2 + i * 0.55; S.ball(pos(Math.sin(a) * 0.78, 0.66 + 0.2 * Math.cos(i * 2.4), Math.cos(a) * 0.6 - 0.1), h * 0.38, { col, w, rings: 8, segs: 10 }); } }
  if (k === 'flattop') { cap([0.93, 1.13, 1.0], (f) => mix(-0.36, 0.46, ss(-0.5, 0.2, f))); if (!under) { const R = []; for (const [y, r] of [[0.3, 0.6], [0.42, 0.9], [0.8, 0.98], [1.3, 1.06], [1.62, 1.08], [1.72, 1.0], [1.72, 0]]) R.push(round(0, c.y + y * h, -h * 0.06, r * h * 0.9, r * h * 0.96, 30, (u) => 1 + 0.035 * Math.sin(u * TAU * 9))); S.loft(R, o); } }
  if (k === 'braid') { cap([0.96, 1.14, 1.03], (f) => mix(-0.55, 0.5, ss(-0.25, 0.35, f))); const P = [], W = [], M = 36, zf = b.tor(b.chestY)[1] + 0.075; for (let i = 0; i <= M; i++) { const t = i / M, e = ss(0, 0.42, t); P.push(V(-mix(h * 0.2, b.sx * 0.66, e) + Math.sin(t * 30) * 0.005, c.y - h * 0.5 - t * b.H * 0.3, mix(-h * 0.8, zf, ss(0.02, 0.4, t)))); W.push(h * 0.25 * (1 - t * 0.35) * (0.74 + 0.34 * Math.abs(Math.sin(t * 30))) * (t > 0.93 ? 0.8 : 1)); } S.tube(P, W, { col, w: (q, t) => { const e = ss(0.05, 0.4, t); return [[B.head, 1 - e], [B.chest, e]]; }, hang: (q, t) => t * t * 0.35 }, 12); }
  if (k === 'bald') { for (const s of [1, -1]) S.ball(pos(s * 0.8, -0.02, -0.28), [h * 0.14, h * 0.4, h * 0.42], o); S.ball(pos(0, -0.12, -0.78), [h * 0.62, h * 0.36, h * 0.24], o); for (const s of [1, -1]) { const P = [], W = []; for (let i = 0; i <= 10; i++) { const t = i / 10; P.push(pos(s * (0.02 + t * 0.6), -0.4 + 0.02 * Math.sin(t * 3) - t * t * 0.16, 1.05 - t * t * 0.34)); W.push(h * 0.17 * Math.sin(Math.PI * (0.2 + t * 0.76)) + 0.002); } S.tube(P, W, { col, w }, 10, 0.8); } }
  if (k === 'mop') { cap([0.99, 1.16, 1.08], (f) => mix(-0.4, 0.34, ss(-0.1, 0.4, f))); const n = under ? 13 : 28; for (let i = 0; i < n; i++) { const low = under || i < 15, a = low ? (i / (under ? 13 : 15)) * TAU : (i / 13) * TAU, f = Math.cos(a), r = low ? 0.94 : 0.58; if (under && f > 0.1) continue; S.ball(pos(Math.sin(a) * r, low ? mix(-0.12, 0.6, ss(-0.2, 0.9, f)) : 0.95, f * r - 0.08), [h * 0.3, h * 0.36, h * 0.28], { col, w, rings: 7, segs: 9 }); } }
  if (k === 'scarf') {     // rings run from the opening round the face to the back of the head
    const R = []; for (const [z, rx, ry, dy] of [[0.5, 0.72, 0.92, -0.1], [0.66, 0.74, 0.94, -0.1], [0.6, 0.84, 1.06, -0.06], [0.36, 0.96, 1.2, -0.02], [0.0, 1.04, 1.28, 0.02], [-0.4, 1.02, 1.22, 0.04], [-0.78, 0.82, 0.98, 0.04], [-1.02, 0.5, 0.6, 0.02], [-1.12, 0.001, 0.001, 0]]) R.push(Array.from({ length: 34 }, (_, j) => { const t = (j / 34) * TAU; return pos(Math.sin(t) * rx, Math.cos(t) * ry + dy, z - 0.05 * Math.cos(t)); })); S.loft(R, o);
    const Q = []; for (const [y, d] of [[0.085, -0.01], [0.06, 0.016], [0.02, 0.032], [-0.02, 0.046], [-0.06, 0.062], [-0.09, 0.07], [-0.1, 0.05]]) Q.push(round(0, b.neckY + y, 0.006, b.neck + 0.01 + d, b.neck + 0.01 + d, N, (u) => 1 + 0.05 * Math.sin(u * TAU * 4 + y * 60))); S.loft(Q, { col, w: (q) => { const t = ss(b.neckY - 0.06, b.headY, q.y); return [[B.chest, 1 - t], [B.head, t]]; } });
  }
  return S.geo();
}

/* ---------- feet and shoes ---------- */
function foot(S, b, s, o) {
  const k = s > 0 ? 'L' : 'R', a = b.joint['t' + k], L = b.foot * (o.sock ? 0.9 : o.long || 1.06), W = b.foot * 0.2 * (o.sock ? 0.85 : o.wide || 1.18), w = only('t' + k), sole = o.sole ?? 0, y0 = o.sock ? 0.026 : sole, turn = s * 0.14, M = 15;
  const pt = (x, y, z) => V(a.x + x * Math.cos(turn) + z * Math.sin(turn), y, a.z + z * Math.cos(turn) - x * Math.sin(turn)), z = (t) => (t - 0.27) * L;
  const plan = (t) => (t < 0.18 ? Math.sqrt(1 - (1 - t / 0.18) ** 2) * 0.84 : t > 0.74 ? Math.sqrt(Math.max(0, 1 - ((t - 0.74) / 0.26) ** 2)) * 1.11 : mix(0.84, 1.11, ss(0.18, 0.74, t)));
  const hi = o.top || ((t) => mix(0.1, 0.048, ss(0.3, 0.8, t)) * (t > 0.9 ? Math.sqrt(Math.max(0, 1 - ((t - 0.9) / 0.105) ** 2)) : 1)), R = [];
  for (let i = 0; i <= M; i++) { const t = clamp(i / M, 0.004, 0.996), ww = W * plan(t), hh = hi(t) * (b.foot / 0.27), cx = s * 0.1 * W * ss(0.4, 1, t); R.push(Array.from({ length: 14 }, (_, j) => { const u = (j / 14) * TAU, c = Math.cos(u), n = Math.sin(u); return pt(cx - Math.sign(c) * Math.abs(c) ** 0.8 * ww, y0 + (n > 0 ? n ** (o.box || 0.9) * hh : n * 0.004), z(t)); })); }
  S.loft([R[0].map(() => pt(0, y0 + 0.03, z(0))), ...R, R[0].map(() => pt(s * 0.1 * W, y0 + 0.012, z(1)))], { col: o.col, w, hang: o.sq ? () => -o.sq : null });
  if (!sole) return;
  const g = o.welt ?? 0.008, ring = (e, y) => { const r = []; for (let i = 0; i < 28; i++) { const u = (i / 28) * 2, t = clamp(u < 1 ? u : 2 - u, 0.006, 0.994), q = u < 1 ? 1 : -1; r.push(pt(s * 0.1 * W * ss(0.4, 1, t) + q * (W * plan(t) + e), y, z(t) + (t < 0.03 ? -e : t > 0.97 ? e : 0))); } return r; }, mid = (r) => { const c = V(); r.forEach((q) => c.add(q)); c.multiplyScalar(1 / r.length); return r.map(() => c.clone()); }, a1 = ring(g * 0.6, 0), a4 = ring(0, sole + 0.004);
  S.loft([mid(a1), a1, ring(g, sole * 0.4), ring(g, sole), a4, mid(a4)], { col: o.soleCol, w });
}
function shaft(S, b, s, o) {
  const k = s > 0 ? 'L' : 'R', a = b.joint['t' + k], R = [], n = 10, put = (y, r, z = 0) => R.push(round(a.x + s * 0.004, y, a.z + z, r, r * 1.08, 20)); for (let i = 0; i <= n; i++) { const t = i / n; put(mix(0.05, o.h, t), stops(o.r, t)[0], -0.012 * (1 - t)); }
  const [r] = stops(o.r, 1); put(o.h - 0.002, r - 0.012); put(o.h - 0.05, r - 0.014); S.loft(R, { col: o.col, w: (q) => { const t = ss(b.ank + 0.02, b.ank + 0.09, q.y); return [[B['t' + k], 1 - t], [B['s' + k], t]]; } });
  if (o.rim) { const C = []; for (const [y, d] of [[-0.03, -0.006], [-0.028, 0.009], [0, 0.009], [0.002, -0.01]]) C.push(round(a.x + s * 0.004, o.h + y, a.z, r + d, (r + d) * 1.08, 20)); S.loft(C, { col: o.rim, w: only('s' + k) }); }
}

/* ---------- the pieces: o is how it is cut, c is the colourway ---------- */
export const KIND = {
  top(S, b, o, c) {
    const e = o.ease ?? 0.016, from = o.tuck ? b.hip + 0.02 : mix(b.hip, b.waist, o.hem ?? 0.12), rib = o.rib ? 0.036 : 0, E = (y) => (o.tuck ? mix(0.007, e, ss(b.waist - 0.01, b.waist + 0.12, y)) : e + (o.blouse ?? 0.012) * Math.sin(ss(from, b.chestY, y) * Math.PI));
    trunk(S, b, { from: from + rib, ease: E, sq: 0.014 }); if (rib) { const [rx, rz, cz] = b.tor(from + rib); belt(S, b, from, from + rib + 0.006, rx + e - 0.001, rz + e - 0.001, cz, { col: o.rib(c), w: wTorso(b), ribs: true }); }
    if (o.sleeve !== 0) for (const s of [1, -1]) sleeve(S, b, s, { to: o.sleeve ?? 1.96, r: (o.arm || [[0, 1.3], [0.6, 1.28], [1.1, 1.16], [1.8, 1.1], [1.96, 0.86]]).map(([t, k]) => [t, b.armR * k]), cuff: o.cuff ? [0.04, 0.004, o.cuff(c)] : null, ribs: !!o.rib, sq: 0.016 });
    if (o.collar) collar(S, b, o.collar, o.collarCol(c));
  },
  coat(S, b, o, c) {
    const e = (o.ease ?? 0.04) * 0.75, y0 = o.len(b), R = [], VT = [], M = 26, n = 56, y1 = b.neckY - 0.006, out = Math.round(n * 0.56), fl = o.flare ?? 0.12, hang = (p) => ss(b.hip + 0.05, b.hip - 0.55, p.y) * (o.hang ?? 0.8);
    b.coatE = e; b.lapelY = mix(b.waist, b.chestY, o.lapel ?? 0.2); b.lapelA = o.lapelA; b.lapelW = o.lapelW;
    for (let i = 0; i <= M; i++) { const t = i / M, y = mix(y0, y1, 1 - (1 - t) ** 1.2), [rx, rz, cz] = b.tor(Math.max(y, b.hip - 0.02)), d = Math.max(0, b.hip - y), q = e * mix(0.36, 1, ss(b.neckY - 0.01, b.sh, y)) + d * fl - (o.belt ? 0.02 * Math.exp(-(((y - b.waist) / 0.05) ** 2)) : 0), [g] = stops(o.gap, (y - y0) / (y1 - y0)), dn = ss(0.02, 0.2, d), fx = Math.max(0, b.lx + Math.sqrt(b.legR * 0.1) * 1.32 - rx - q) * dn, fz = Math.max(0, Math.sqrt(b.legR * 0.1) * 1.45 - rz - q) * dn, puff = o.quilt ? 1 + 0.045 * Math.abs(Math.sin(t * Math.PI * o.quilt)) : 1; R.push(openRound(y, cz, (rx + q + fx) * puff, (rz + q + fz) * puff, g, 0.012, n, (u) => 1 + d * 0.1 * Math.sin(u * TAU * 5 + 1) * ss(0, 0.2, d))); VT.push(t); }
    R.unshift(foldFlat(R[0], -0.004)); VT.unshift(0); R.push(foldFlat(R.at(-1), 0.003)); VT.push(1);
    S.loft(R, { shell: true, map: (u, r) => { const k = Math.round(u * n) % n; return k < out ? [mix(MAIN[0], MAIN[1], k / (out - 1)), mix(0.01, 0.99, VT[r])] : [0.985, 0.04]; }, w: wTorso(b), hang });
    for (const s of [1, -1]) if (o.sleeve === 0) sleeve(S, b, s, { to: 0.22, m: 5, r: [[0, b.armR * 1.75], [0.2, b.armR * 1.7]], crease: 0 }); else sleeve(S, b, s, { to: o.sleeve ?? 1.98, r: (o.arm || [[0, 1.75], [0.5, 1.7], [1, 1.6], [2, 1.5]]).map(([t, k]) => [t, b.armR * k]), cuff: o.cuff ? [o.cuffLen || 0.05, 0.007, o.cuff(c)] : null, crease: o.crease ?? 0.04, drop: 0.8 });
    if (o.collar) collar(S, b, o.collar, o.collarCol(c), o.collarE ?? 0.016);
    if (o.belt) { const [rx, rz, cz] = b.tor(b.waist); belt(S, b, b.waist - 0.024, b.waist + 0.024, rx + e + 0.006, rz + e + 0.008, cz, { col: o.belt(c), w: wTorso(b) }); S.ball(V(0, b.waist, cz + rz + e + 0.012), [0.034, 0.032, 0.012], { col: o.beltB(c), w: wTorso(b) }); }
    for (const [a, t, r, col] of o.knobs ? o.knobs(c) : []) { const y = mix(y0, y1, t), [rx, rz, cz] = b.tor(Math.max(y, b.hip - 0.02)), q = e + Math.max(0, b.hip - y) * fl; S.ball(V(Math.sin(a) * (rx + q + 0.004), y, cz + Math.cos(a) * (rz + q + 0.004)), [r, r, r * 0.6], { col, w: wTorso(b), rings: 6, segs: 10, hang }); }
  },
  trousers(S, b, o, c) {
    const w = b.waist + (o.rise ?? 0), R = [], VT = [], M = 12, e = o.ease ?? 0.02, low = b.hip - 0.1, fit = Math.sqrt(b.legR * 0.1);
    for (let i = 0; i <= M; i++) { const t = i / M, y = mix(low, w, t), [rx, rz, cz] = b.tor(y), q = e * (1 + 0.6 * (1 - t)); R.push(round(0, y, cz, rx + q, rz + q, N, o.pleat ? (u) => 1 + 0.02 * ss(1, 0.2, t) * Math.cos((u - 0.5) * TAU * 8) * ss(0.25, 0.1, Math.abs(u - 0.5)) : null)); VT.push(t); }
    const c0 = V(0, low - 0.02), L = R.at(-1), m = V(0, w, b.tor(w)[2]); R.unshift(R[0].map((q) => q.clone().lerp(c0, 0.55).add(V(0, -0.012)))); R.unshift(R[0].map(() => c0.clone())); VT.unshift(0, 0); R.push(L.map((q) => q.clone().lerp(m, 0.1)), L.map((q) => q.clone().lerp(m, 0.12).add(V(0, -0.04)))); VT.push(1, 1); S.loft(R, { u: MAIN, vt: VT, w: wTorso(b, 0.3), hang: (p) => -0.016 * ss(b.hip - 0.02, b.hip + 0.06, p.y) });
    for (const s of [1, -1]) leg(S, b, s, { to: o.to ?? 1.96, r: o.r.map(([t, k]) => [t, k * fit]), cuff: o.cuff ? [o.cuffLen || 0.05, 0.008, o.cuffCol ? o.cuffCol(c) : null] : null, out: o.out, f: o.f, sq: 0.06, crease: o.crease, stack: o.stack });
    if (o.belt) { const [rx, rz, cz] = b.tor(w); belt(S, b, w - 0.036, w + 0.004, rx + e + 0.004, rz + e + 0.004, cz, { col: o.belt(c), w: wTorso(b) }); }
    if (!o.bib) return;
    const top = mix(b.waist, b.sh, 0.62), P = [], n = 13; for (let i = 0; i <= 8; i++) { const t = i / 8, y = mix(w - 0.02, top, t), [rx, rz, cz] = b.tor(y), hw = mix(0.95, 0.6, ss(0, 0.8, t)), q = 0.024, r = []; for (const [g, d] of [[1, 0], [-1, 0.01]]) for (let k = 0; k < n; k++) { const a = mix(hw, -hw, k / (n - 1)) * g; r.push(V(-Math.sin(a) * (rx + q - d), y, cz + Math.cos(a) * (rz + q - d))); } P.push(r); }
    S.loft([...P, P.at(-1).map((q, k, r) => q.clone().lerp(r[25 - k], 0.5).add(V(0, 0.003)))], { shell: true, map: () => [mix(LIMB[0], LIMB[1], 0.06), 0.6], w: wTorso(b) });
    for (const s of [1, -1]) { const p = []; for (let i = 0; i <= 14; i++) { const a = mix(0, Math.PI, i / 14), y = b.sh + 0.012 + Math.sin(a) * 0.02 - Math.max(0, Math.abs(Math.cos(a)) - 0.5) * 2 * (b.sh - top + 0.02), [, rz, cz] = b.tor(Math.min(y, b.sh - 0.02)); p.push(V(s * b.sx * mix(0.4, 0.46, Math.sin(a)), y, cz + Math.cos(a) * (rz + 0.026))); } S.band(p, V(s * 0.036), 0.01, { col: o.strap(c), w: wTorso(b) }); const [, rz, cz] = b.tor(top); S.ball(V(s * b.sx * 0.4, top - 0.012, cz + rz + 0.03), [0.016, 0.016, 0.008], { col: o.knob(c), w: wTorso(b), rings: 6, segs: 10 }); }
  },
  skirt(S, b, o, c) {
    const w = b.waist + (o.rise ?? 0), y0 = o.len * b.hip, R = [], VT = [], M = 22, P = o.pleats || 18, n = P * 4;
    for (let i = 0; i <= M; i++) { const t = i / M, y = mix(y0, w, t), [rx, rz, cz] = b.tor(Math.max(y, b.hip - 0.02)), q = 0.02 + Math.max(0, b.hip + 0.04 - y) * (o.flare ?? 0.2), am = mix(0.004, o.deep ?? 0.05, ss(w, b.hip - 0.2, y)); R.push(round(0, y, cz, rx + q, rz + q, n, (u) => { const f = (u * P) % 1; return 1 + am * (f < 0.75 ? f / 0.75 : (1 - f) / 0.25) * 2 - am; })); VT.push(t); }
    const lo = R[0], L = R.at(-1), m = V(0, w, b.tor(w)[2]); R.unshift(lo.map((q) => V(q.x * 0.96, q.y + 0.08, q.z * 0.96)), lo.map((q) => V(q.x * 0.96, q.y + 0.002, q.z * 0.96))); VT.unshift(0, 0); R.push(L.map((q) => q.clone().lerp(m, 0.12)), L.map((q) => q.clone().lerp(m, 0.13).add(V(0, -0.04)))); VT.push(1, 1);
    S.loft(R, { u: MAIN, vt: VT, w: wTorso(b, 0.8), hang: (p) => ss(b.hip + 0.02, b.hip - 0.6, p.y) }); if (o.belt) { const [rx, rz, cz] = b.tor(w); belt(S, b, w - 0.04, w + 0.004, rx + 0.024, rz + 0.024, cz, { col: o.belt(c), w: wTorso(b) }); }
  },
  shoes(S, b, o, c) { for (const s of [1, -1]) { const k = s > 0 ? 'L' : 'R'; foot(S, b, s, { ...o, col: o.col(c), soleCol: o.soleCol(c) }); if (o.shaft) shaft(S, b, s, { h: b.knee * o.shaft, r: o.shaftR.map(([t, v]) => [t, v * b.legR]), col: (o.shaftCol || o.col)(c), rim: o.rim ? o.rim(c) : null }); if (o.add) o.add({ S, b, s, c, a: b.joint['t' + k], V, w: only('t' + k), THREE, f: b.foot / 0.27 }); } },
  hat(S, b, o, c, p) { const h = b.hr * (p.hatR || 1), y = b.headY + b.hr * 1.06, z = -b.hr * 0.05; o.make({ S, b, c, h, V, w: only('head'), THREE, at: (x, yy, zz) => V(x * h, y + yy * h, z + zz * h), round: (yy, rx, rz, n, f, cz = 0) => round(0, y + yy * h, z + cz * h, rx * h, rz * h, n, f), TAU, ss, mix }); },
};
export function pieceGeo(b, piece, way, person) { const S = new Sew(); KIND[piece.kind](S, b, piece.cut, piece.ways[way].c, person); return S.geo(); }
