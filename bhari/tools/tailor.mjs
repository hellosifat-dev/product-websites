// The tailor. Cuts flat pattern pieces, sews them, hangs the garment on a hanger and lets it fall.
// Usage: node tools/tailor.mjs [cut ...]   writes cloth/<cut>.bin, which js/cloth.js loads.
// Pattern space: metres, x to the wearer's left, y up from the neck point. World space: the same, z to the front.
import { writeFileSync, mkdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
const { min, max, abs, sqrt, sin, cos, PI, hypot, floor, ceil } = Math;
const clamp = (v, a = 0, b = 1) => max(a, min(b, v)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* ---------- the eight things we make, as cuts ---------- */
const base = { half: 0.300, hem: -0.700, shoulder: [0.246, -0.070], angle: 33, sleeve: 0.575, bicep: 0.198, wrist: 0.132, neckW: 0.092, neckF: -0.088, neckB: -0.020, bend: 0.10, fill: 0.121, ribHem: 0.86, ribCuff: 0.64 };
export const CUTS = {
  hoodie: { ...base, hood: 1 },
  shell: { ...base, hood: 1, ribHem: 0, hem: -0.725, bend: 0.22, fill: 0.110, half: 0.305 },
  crew: { ...base, collar: 'crew', neckF: -0.095, card: 0.042, wide: 0.76 },
  bomber: { ...base, collar: 'rib', hem: -0.665, bend: 0.2, neckF: -0.075, fill: 0.136 },
  jacket: { ...base, collar: 'shirt', ribHem: 0, ribCuff: 0, half: 0.312, hem: -0.715, wrist: 0.142, bend: 0.30, neckF: -0.070, fill: 0.110 },
  tee: { ...base, collar: 'crew', short: 1, ribHem: 0, ribCuff: 0, sleeve: 0.235, bicep: 0.200, wrist: 0.182, angle: 30, hem: -0.720, half: 0.292, bend: 0.11, fill: 0.077, neckF: -0.100, card: 0.026, wide: 0.66 },
};
const RIB = 0.066, BAR = 0.44;

/* ---------- outlines ---------- */
function resample(pts, h, n) {
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const T = L.at(-1), N = n || max(1, Math.round(T / h)), out = [];
  for (let k = 0, j = 1; k <= N; k++) { const d = T * k / N; while (j < L.length - 1 && L[j] < d) j++; const t = (d - L[j - 1]) / (L[j] - L[j - 1] || 1); out.push([mix(pts[j - 1][0], pts[j][0], t), mix(pts[j - 1][1], pts[j][1], t)]); }
  return out;
}
const bez = (a, b, c, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]; });
function bodyPlan(c) {
  const a = c.angle * PI / 180, d = [cos(a), -sin(a)], n = [-sin(a), -cos(a)], S = c.shoulder, W1 = [S[0] + d[0] * c.sleeve, S[1] + d[1] * c.sleeve], W2 = [W1[0] + n[0] * c.wrist, W1[1] + n[1] * c.wrist];
  const t = (c.half - S[0] - n[0] * c.bicep) / d[0], A = [c.half, S[1] + d[1] * t + n[1] * c.bicep];
  const N = [c.neckW, 0], u1 = [mix(A[0], W2[0], 0.24), mix(A[1], W2[1], 0.24)], s1 = [c.half, A[1] - 0.06];
  return { d, n, S, W1, W2, A, top: [...bez(N, [mix(N[0], S[0], 0.6), S[1] * 0.45], S, 12), ...resample([S, W1], 0.02).slice(1)], cuff: [W1, W2], under: [...resample([W2, u1], 0.02), ...bez(u1, A, s1).slice(1), ...resample([s1, [c.half, c.hem]], 0.02).slice(1)],
    front: bez([0, c.neckF], [c.neckW * 1.02, c.neckF * 0.98], N), back: bez([0, c.neckB], [c.neckW * 0.8, c.neckB], N) };
}

/* ---------- triangulate a closed outline ---------- */
function mesh2d(loop, h, jitter = 0.12) {
  const P = loop.map((p) => [...p]), nb = P.length; let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const [x, y] of P) { x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y); }
  const inside = (x, y) => { let r = false; for (let i = 0, j = nb - 1; i < nb; j = i++) { const [a, b] = loop[i], [c, d] = loop[j]; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) r = !r; } return r; };
  const near = (x, y) => { let m = 9; for (let i = 0; i < nb; i++) { const [a, b] = loop[i], [c, d] = loop[(i + 1) % nb], ux = c - a, uy = d - b, t = clamp(((x - a) * ux + (y - b) * uy) / (ux * ux + uy * uy || 1)); m = min(m, hypot(x - a - ux * t, y - b - uy * t)); } return m; };
  const rh = h * 0.866; let row = 0; for (let y = y0 + rh * 0.5; y < y1; y += rh, row++) for (let x = x0 + (row % 2) * h / 2; x < x1; x += h) { const px = x + (rnd() - 0.5) * h * jitter, py = y + (rnd() - 0.5) * h * jitter; if (inside(px, py) && near(px, py) > h * 0.58) P.push([px, py]); }
  // Bowyer-Watson, with the triangles sorted into buckets by their circles
  const M = P.length, B = 10, Q = [...P, [x0 - B, y0 - B], [x1 + B, y0 - B], [(x0 + x1) / 2, y1 + B * 2]]; let T = [];
  const circ = (a, b, c) => { const [ax, ay] = Q[a], [bx, by] = Q[b], [cx, cy] = Q[c], D = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by)), A2 = ax * ax + ay * ay, B2 = bx * bx + by * by, C2 = cx * cx + cy * cy, ux = (A2 * (by - cy) + B2 * (cy - ay) + C2 * (ay - by)) / D, uy = (A2 * (cx - bx) + B2 * (ax - cx) + C2 * (bx - ax)) / D; return { a, b, c, x: ux, y: uy, r: (ax - ux) ** 2 + (ay - uy) ** 2 }; };
  T.push(circ(M, M + 1, M + 2)); const order = [...Array(M).keys()].sort((i, j) => P[i][1] - P[j][1]), done = [];
  for (const i of order) { const [x, y] = Q[i], E = new Map(), keep = []; for (const t of T) { const dy = y - t.y; if (dy > 0 && dy * dy > t.r + 1e-9) { done.push(t); continue; } if ((x - t.x) ** 2 + dy * dy < t.r) for (const [p, q] of [[t.a, t.b], [t.b, t.c], [t.c, t.a]]) { const k = p < q ? p * 1e6 + q : q * 1e6 + p; if (E.has(k)) E.delete(k); else E.set(k, [p, q]); } else keep.push(t); } T = keep; for (const [p, q] of E.values()) T.push(circ(p, q, i)); }
  const tri = []; for (const t of [...done, ...T]) { if (max(t.a, t.b, t.c) >= M) continue; const cx = (P[t.a][0] + P[t.b][0] + P[t.c][0]) / 3, cy = (P[t.a][1] + P[t.b][1] + P[t.c][1]) / 3; if (!inside(cx, cy)) continue; const ar = (P[t.b][0] - P[t.a][0]) * (P[t.c][1] - P[t.a][1]) - (P[t.c][0] - P[t.a][0]) * (P[t.b][1] - P[t.a][1]); if (abs(ar) < 1e-9) continue; tri.push(ar > 0 ? [t.a, t.b, t.c] : [t.a, t.c, t.b]); }
  return { P, tri, nb };
}

/* ---------- sew the pieces into one mesh ---------- */
// piece ids: 1 front, 2 back, 3 hood right (x < 0), 4 hood left, 5 collar
export function build(c, h) {
  seed = 5; const pl = bodyPlan(c), V = [], tris = [], mir = (p) => p.map(([x, y]) => [-x, y]);
  const add = (u, v, piece) => { V.push({ u, v, piece }); return V.length - 1; };
  const top = resample(pl.top, h), cuff = resample(pl.cuff, h), under = resample(pl.under, h), hem = resample([[c.half, c.hem], [-c.half, c.hem]], h);
  const fr = resample(pl.front, h * 0.9), bk = resample(pl.back, h * 0.9);
  const loopOf = (nk) => { const half = [...nk.slice(0, -1), ...top.slice(0, -1), ...cuff.slice(0, -1), ...under.slice(0, -1)]; const right = [...hem.slice(0, -1)]; const left = mir(half.slice(1)).reverse(); return [...half, ...right, [-c.half, c.hem], ...left]; };
  const tags = (nk) => { const n1 = nk.length - 1, n2 = top.length - 1, n3 = cuff.length - 1, n4 = under.length - 1, n5 = hem.length - 1, half = n1 + n2 + n3 + n4, t = []; // what each boundary point belongs to
    for (let i = 0; i < half; i++) t.push(i < n1 ? 'neck' : i <= n1 + n2 ? 'seam' : i < n1 + n2 + n3 ? 'cuff' : 'seam'); t.push('seam'); for (let i = 1; i < n5; i++) t.push('hem'); t.push('seam'); for (let i = half - 1; i >= 1; i--) t.push(t[i]); return t; };
  const seamIds = new Map(), key = (x, y) => Math.round(x * 1e5) + ',' + Math.round(y * 1e5), map = {};
  for (const [side, nk] of [[1, fr], [2, bk]]) {
    const loop = loopOf(nk), tg = tags(nk), m = mesh2d(loop, h), ids = m.P.map(([x, y], i) => { if (i < m.nb && tg[i] === 'seam') { const k = key(x, y); if (!seamIds.has(k)) seamIds.set(k, add(x, y, side)); return seamIds.get(k); } return add(x, y, side); });
    for (const t of m.tri) tris.push([ids[t[0]], side === 1 ? ids[t[1]] : ids[t[2]], side === 1 ? ids[t[2]] : ids[t[1]], side]); map[side] = { ids, tg, n: nk.length - 1, nb: m.nb, P: m.P, tri: m.tri };
  }
  // neck loop, from the centre front round the left shoulder to the centre back
  const ringL = [...Array(map[1].n + 1).keys()].map((i) => map[1].ids[i]), backL = [...Array(map[2].n).keys()].map((i) => map[2].ids[i]).reverse(); const left = [...ringL, ...backL];
  const ringR = [map[1].ids[0], ...Array.from({ length: map[1].n }, (_, i) => map[1].ids[map[1].nb - 1 - i])], backR = [...Array.from({ length: map[2].n - 1 }, (_, i) => map[2].ids[map[2].nb - 1 - i])].reverse(); const right = [...ringR, ...backR, map[2].ids[0]];
  const arc = [0]; for (let i = 1; i < left.length; i++) { const a = V[left[i - 1]], b = V[left[i]]; arc.push(arc[i - 1] + hypot(a.u - b.u, a.v - b.v)); } const len = arc.at(-1);
  if (c.hood) {
    const H = 0.395, B = len, bottom = arc.map((s) => [s, 0.012 * sin(s / len * PI)]), backc = [...bez([B, 0], [B + 0.018, 0.13], [B + 0.004, 0.215], 14), ...bez([B + 0.004, 0.215], [B - 0.008, H + 0.004], [B - 0.115, H + 0.004], 18).slice(1), ...resample([[B - 0.115, H + 0.004], [-0.012, H - 0.018]], 0.02).slice(1)];
    const seam = resample(backc, h), face = resample([[-0.012, H - 0.018], [-0.022, H * 0.5], [0, 0]], h), loop = [...bottom.slice(0, -1), ...seam.slice(0, -1), ...face.slice(0, -1)], m = mesh2d(loop, h), shared = new Map();
    for (const [side, ring] of [[4, left], [3, right]]) {
      const nBot = bottom.length - 1, nSeam = seam.length - 1;
      const ids = m.P.map(([x, y], i) => { if (i <= nBot) return ring[i]; if (i < m.nb && i <= nBot + nSeam) { if (!shared.has(i)) shared.set(i, add(x, y, side)); return shared.get(i); } return add(x, y, side); });
      // corner 0 of the face edge is the centre front of the neck, shared by both sides
      for (const t of m.tri) tris.push(side === 4 ? [ids[t[0]], ids[t[1]], ids[t[2]], side] : [ids[t[0]], ids[t[2]], ids[t[1]], side]); map[side] = { ids, P: m.P, tri: m.tri, nb: m.nb, nBot, nSeam };
    }
  }
  if (c.collar) {
    const shirt = c.collar === 'shirt', Ht = { crew: c.short ? 0.024 : 0.030, rib: 0.046, shirt: 0.104 }[c.collar], loop = [...left, ...right.slice(1, -1).reverse()], n = loop.length, rows = max(2, Math.round(Ht / h)), split = shirt, col = []; const full = split ? [...loop, loop[0]] : loop;
    let s = 0; const at = full.map((id, i) => { if (i) { const a = V[full[i - 1]], b = V[id]; s += hypot(a.u - b.u, a.v - b.v); } return s; }); if (!split) s += hypot(V[loop[n - 1]].u - V[loop[0]].u, V[loop[n - 1]].v - V[loop[0]].v);
    col.push(full); for (let j = 1; j <= rows; j++) col.push(at.map((a) => add(a, j / rows * Ht, 5))); const w = full.length;
    for (let j = 0; j < rows; j++) for (let i = 0; i < (split ? w - 1 : w); i++) { const a = col[j][i], b = col[j][(i + 1) % w], d = col[j + 1][i], e = col[j + 1][(i + 1) % w]; if ((i + j) % 2) tris.push([a, b, e, 5], [a, e, d, 5]); else tris.push([a, b, d, 5], [b, e, d, 5]); }
    map[5] = { col, at, total: s, rows, Ht, split };
  }
  return { c, h, V, tris, map, pl, left, right, len };
}

/* ---------- starting pose ---------- */
function pose(g) {
  const { c, V, map, pl, left, right, len } = g, X = new Float64Array(V.length * 3), a0 = -c.angle * PI / 180, set = (i, x, y, z) => { X[i * 3] = x; X[i * 3 + 1] = y; X[i * 3 + 2] = z; };
  V.forEach((v, i) => { if (v.piece > 2) return; const ax = abs(v.u), sleeve = ((ax - pl.S[0]) * pl.d[0] + (v.v - pl.S[1]) * pl.d[1]), off = (ax - pl.S[0]) * pl.n[0] + (v.v - pl.S[1]) * pl.n[1]; const wid = sleeve > 0.05 && ax > c.half - 0.02 ? mix(c.bicep, c.wrist, clamp(sleeve / c.sleeve)) : 9;
    const edge = wid < 9 ? max(0, min(off, wid - off)) : min(max(0, c.half - ax), 0.06); const sgn = v.piece === 1 ? 1 : -1; set(i, v.u, v.v, sgn * (0.006 + 0.052 * sqrt(clamp(edge / 0.06)) * ss(0.02, -0.08, v.v))); });
  for (const i of new Set([...left, ...right])) { const v = V[i]; X[i * 3 + 2] = v.piece === 1 ? mix(0.002, 0.065, ss(0, c.neckF, v.v)) : mix(0, -0.04, ss(0, c.neckB, v.v)); }
  if (c.hood) for (const side of [3, 4]) { const m = map[side], sg = side === 4 ? 1 : -1; m.P.forEach(([u, v], k) => { if (k <= m.nBot) return; const i = m.ids[k], seam = k < m.nb && k <= m.nBot + m.nSeam; let near = 9; for (let q = m.nBot; q <= m.nBot + m.nSeam; q++) near = min(near, hypot(u - m.P[q][0], v - m.P[q][1])); const f = clamp(u / len), x = seam ? 0 : sg * (0.012 + 0.092 * sqrt(clamp(near / 0.11)) * mix(0.75, 1, ss(0, 0.12, v))); set(i, x, v * 0.96 + (1 - f) * c.neckF * ss(0.12, 0, v) + 0.004, mix(0.085, -0.12, f)); }); }
  if (c.collar) { const m = map[5]; m.col.slice(1).forEach((row, j) => row.forEach((i, k) => { const r = m.col[0][k], v = (j + 1) / m.rows * m.Ht, rx = X[r * 3], rz = X[r * 3 + 2] - 0.01, l = hypot(rx, rz) || 1; let up = v, out = -v * 0.12; if (m.split) { if (v > 0.036) { up = 0.036 - (v - 0.036) * 0.9; out = 0.013 + (v - 0.036) * 0.35; } else out = 0.001; } const gap = m.split && (k === 0 || k === row.length - 1) ? (k === 0 ? 0.006 : -0.006) : 0; set(i, rx + rx / l * out + gap, X[r * 3 + 1] + up, X[r * 3 + 2] + rz / l * out); })); }
  return X;
}

/* ---------- hang it up and wait ---------- */
function simulate(g, X, { frames, sub = 8, bend, tune = 1, log }) {
  const { c, V, tris, h, map, pl, left, right } = g, N = V.length, P = X, O = Float64Array.from(X);
  const rest = (p, q) => Infinity;
  // lengths come from the flat pattern; ribs are cut to measure and then pull the cloth in
  const L = new Map(), opp = new Map(), ek = (a, b) => (a < b ? a * 1e6 + b : b * 1e6 + a);
  const loc = new Map(); for (const s of [1, 2, 3, 4]) if (map[s]) { const m = new Map(); map[s].ids.forEach((id, k) => m.set(id, map[s].P[k])); loc.set(s, m); }
  if (map[5]) { const m = new Map(), q = map[5]; q.col.forEach((row, j) => row.forEach((id, i) => { if (!(j === 0 && m.has(id))) m.set(id, [q.at[i], j / q.rows * q.Ht, i]); })); loc.set(5, m); }
  const cuffU = (p) => (abs(p[0]) - pl.S[0]) * pl.d[0] + (p[1] - pl.S[1]) * pl.d[1];
  let ribs = true; const metric = (s, a, b) => {
    const p = loc.get(s).get(a), q = loc.get(s).get(b); let dx = p[0] - q[0], dy = p[1] - q[1];
    if (s <= 2 && ribs) { const my = (p[1] + q[1]) / 2, m = [(p[0] + q[0]) / 2, my]; if (c.ribHem && my < c.hem + RIB) dx *= c.ribHem; else if (c.ribCuff && abs(m[0]) > c.half && cuffU(m) > c.sleeve - RIB) { const sg = m[0] > 0 ? 1 : -1, al = dx * pl.d[0] * sg + dy * pl.d[1], ac = (dx * pl.n[0] * sg + dy * pl.n[1]) * c.ribCuff; return hypot(al, ac); } }
    if (s === 5) { const T = map[5].total; if (!map[5].split && abs(dx) > T / 2) dx = T - abs(dx); const v = (p[1] + q[1]) / 2 / map[5].Ht; dx *= map[5].split ? 1 + 0.10 * ss(0.4, 1, v) : mix(1, 0.86, v); }
    return hypot(dx, dy);
  };
  for (const [a, b, d, s] of tris) for (const [p, q, r] of [[a, b, d], [b, d, a], [d, a, b]]) { const k = ek(p, q); if (!L.has(k)) { L.set(k, [p, q, metric(s, p, q), 1]); opp.set(k, [[r, s]]); } else { const e = L.get(k); e[2] = (e[2] * e[3] + metric(s, p, q)) / ++e[3]; opp.get(k).push([r, s]); } }
  ribs = false; const plain = new Map(); for (const [a, b, d, s] of tris) for (const [p, q] of [[a, b], [b, d], [d, a]]) { const k = ek(p, q); if (!plain.has(k)) plain.set(k, metric(s, p, q)); } ribs = true;
  const E = [...L].map(([k, e]) => [e[0], e[1], e[2], plain.get(k)]), Bn = [];
  for (const [k, o] of opp) if (o.length === 2) { const e = L.get(k), [[r, s], [t, s2]] = o; let d; if (s === s2) d = metric(s, r, t); else { const f = (w, x) => { const a = metric(x, e[0], e[1]), b = metric(x, e[0], w), d2 = metric(x, e[1], w), u = (a * a + b * b - d2 * d2) / (2 * a); return [u, sqrt(max(0, b * b - u * u))]; }, A = f(r, s), B = f(t, s2); d = hypot(A[0] - B[0], A[1] + B[1]); } const seamed = s !== s2; Bn.push([r, t, d, seamed ? 0.25 : 1]); }
  // shirt collars are pressed along the fold
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }; shuffle(E); shuffle(Bn);
  const ea = Int32Array.from(E, (e) => e[0]), eb = Int32Array.from(E, (e) => e[1]), el = Float64Array.from(E, (e) => e[2]), e1 = Float64Array.from(el), e0 = Float64Array.from(E, (e) => e[3]), ba = Int32Array.from(Bn, (e) => e[0]), bb = Int32Array.from(Bn, (e) => e[1]), bl = Float64Array.from(Bn, (e) => e[2]), bk = Float64Array.from(Bn, (e) => e[3]);
  const isRib = V.map((v) => (v.piece <= 2 && ((c.ribHem && v.v < c.hem + RIB) || (c.ribCuff && abs(v.u) > c.half && cuffU([v.u, v.v]) > c.sleeve - RIB)))), isHem = V.map((v) => v.piece <= 2 && ((!c.ribHem && v.v < c.hem + 0.028) || (!c.ribCuff && abs(v.u) > c.half && cuffU([v.u, v.v]) > c.sleeve - (c.short ? 0.028 : 0.06)))), stiff = V.map((v, i) => (isRib[i] ? 2.4 : isHem[i] ? 6 : v.piece === 5 ? 4 : v.piece > 2 ? 4 : 1));
  for (let i = 0; i < bk.length; i++) bk[i] = clamp(bend * bk[i] * (stiff[ba[i]] + stiff[bb[i]]) / 2, 0, 0.95);
  const nbr = Array.from({ length: N }, () => new Set()); for (const e of E) { nbr[e[0]].add(e[1]); nbr[e[1]].add(e[0]); } for (const e of Bn) { nbr[e[0]].add(e[1]); nbr[e[1]].add(e[0]); }
  const thick = min(h * 0.98, 0.0095), cell = thick, HS = 1 << 17, head = new Int32Array(HS), next = new Int32Array(N), hash = (x, y, z) => ((x * 92837111) ^ (y * 689287499) ^ (z * 283923481)) & (HS - 1);
  const collide = () => {
    head.fill(-1); for (let i = 0; i < N; i++) { const k = hash(floor(P[i * 3] / cell), floor(P[i * 3 + 1] / cell), floor(P[i * 3 + 2] / cell)); next[i] = head[k]; head[k] = i; }
    for (let i = 0; i < N; i++) { const x = floor(P[i * 3] / cell), y = floor(P[i * 3 + 1] / cell), z = floor(P[i * 3 + 2] / cell); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let d = -1; d <= 1; d++) for (let j = head[hash(x + a, y + b, z + d)]; j >= 0; j = next[j]) { if (j <= i) continue; const dx = P[j * 3] - P[i * 3], dy = P[j * 3 + 1] - P[i * 3 + 1], dz = P[j * 3 + 2] - P[i * 3 + 2], q = dx * dx + dy * dy + dz * dz; if (q >= thick * thick || q < 1e-12 || nbr[i].has(j)) continue; const l = sqrt(q), f = (thick - l) / l * 0.5; P[i * 3] -= dx * f; P[i * 3 + 1] -= dy * f; P[i * 3 + 2] -= dz * f; P[j * 3] += dx * f; P[j * 3 + 1] += dy * f; P[j * 3 + 2] += dz * f;
      for (let m = 0; m < 3; m++) { const vi = P[i * 3 + m] - O[i * 3 + m], vj = P[j * 3 + m] - O[j * 3 + m], av = (vi + vj) / 2; O[i * 3 + m] -= (av - vi) * 0.25; O[j * 3 + m] -= (av - vj) * 0.25; } } }
  };
  // the hanger: a curved beech bar with rounded ends, and for hoods a paper head
  const bar = Array.from({ length: 33 }, (_, i) => { const x = (i / 32 - 0.5) * BAR, w = abs(x); return [x, -0.022 - w * 0.22 - max(0, w - 0.14) ** 2 * 6.5, 0.012 * cos(x * 7), mix(0.011, 0.027, ss(0.09, 0.2, w))]; });
  // the shoulder seam sits on the bar; heavy cotton does not slide
  const pins = []; V.forEach((v, i) => { const ax = abs(v.u); if (v.piece !== 1 || ax < c.neckW - 1e-6 || ax > 0.185) return; const t = clamp(ax / BAR / 2); let top = null; for (const p of pl.top) if (abs(p[0] - ax) < 0.02 && abs(p[1] - v.v) < 0.004) top = p; if (!top) return; const x = v.u * 0.99, f = clamp((x / BAR + 0.5) * 32, 0, 31.999), a = floor(f), q = f - a; pins.push([i, x, mix(bar[a][1], bar[a + 1][1], q) + mix(bar[a][3], bar[a + 1][3], q) + 0.004, mix(bar[a][2], bar[a + 1][2], q)]); });
  // the crown is held, so the hood stays up and the rest of it can slump
  const crown = []; if (c.hood) { const m = map[4]; for (let k = m.nBot; k <= m.nBot + m.nSeam; k++) { const [u, v] = m.P[k]; if (v < 0.373) continue; crown.push([m.ids[k], 0.302 - 0.012 * ss(0.02, -0.02, u) - 0.03 * ss(0.08, 0.16, u), 0.104 - u * 1.02]); } }
  // a sewn collar keeps its own shape: double cloth, steamed on a form
  const neck = []; if (c.collar) { const Q = pose(g), at = new Set([...left, ...right]), low = -0.030; V.forEach((v, i) => { if (v.piece === 5 || at.has(i)) neck.push([i, Q[i * 3], Q[i * 3 + 1] + low, Q[i * 3 + 2] * 0.92 + 0.004, 0.30]); else if (v.piece <= 2 && abs(v.u) < 0.15) { const d = hypot(v.u / c.neckW, v.v / (v.piece === 1 ? c.neckF : -0.06)) - 1, k = 0.06 * ss(0.5, 0, d); if (k > 0.002) neck.push([i, Q[i * 3], Q[i * 3 + 1] + low, mix(Q[i * 3 + 2], (v.piece === 1 ? 1 : -1) * 0.055, 0.5), k]); } }); }
  const solid = () => {
    for (const [i, x, y, z, w] of neck) { const k = i * 3; P[k] = mix(P[k], x, w); P[k + 1] = mix(P[k + 1], y, w); P[k + 2] = mix(P[k + 2], z, w); for (let m = 0; m < 3; m++) O[k + m] = mix(O[k + m], P[k + m], w * 1.5); }
    for (const [i, y, z] of crown) { const k = i * 3; P[k] *= 0.8; P[k + 1] = mix(P[k + 1], y, 0.2); P[k + 2] = mix(P[k + 2], z, 0.2); for (let m = 0; m < 3; m++) O[k + m] = mix(O[k + m], P[k + m], 0.4); }
    for (const [i, x, y, z] of pins) { const k = i * 3; P[k] = mix(P[k], x, 0.5); P[k + 1] = mix(P[k + 1], y, 0.5); P[k + 2] = mix(P[k + 2], z, 0.5); O[k] = mix(O[k], P[k], 0.6); O[k + 1] = mix(O[k + 1], P[k + 1], 0.6); O[k + 2] = mix(O[k + 2], P[k + 2], 0.6); }
    for (let i = 0; i < N; i++) { const k = i * 3, x = P[k], y = P[k + 1], z = P[k + 2];
      if (abs(x) < 0.27 && y > -0.17 && y < 0.05) { const f = clamp((x / BAR + 0.5) * 32, 0, 31.999), a = floor(f), t = f - a, A = bar[a], B = bar[a + 1], cx = clamp(x, -BAR / 2, BAR / 2), cy = mix(A[1], B[1], t), cz = mix(A[2], B[2], t), r = mix(A[3], B[3], t) + 0.004, dx = x - cx, dy = y - cy, dz = z - cz, l = hypot(dx, dy, dz); if (l < r && l > 1e-9) { const s = r / l; P[k] = cx + dx * s; P[k + 1] = cy + dy * s; P[k + 2] = cz + dz * s; for (let m = 0; m < 3; m++) O[k + m] = mix(O[k + m], P[k + m], 0.55); } }
      // a flat card body, as in a shop window: the chest stays readable and the folds gather at the sides
      if (y < -0.04 && y > -0.62) { const a = mix(0.195, c.half * (c.wide || 0.80), ss(-0.05, -0.3, y)) * mix(1, 0.88, ss(-0.5, -0.62, y)), b = mix(0.028, c.card || 0.050, ss(-0.04, -0.22, y)) * mix(1, 0.75, ss(-0.45, -0.62, y)), q = ((abs(x) / a) ** 3 + (abs(z) / b) ** 3) ** (1 / 3); if (q < 1 && q > 1e-6) { const s = 1 / q; P[k] = x + x * (s - 1) * 0.3; P[k + 2] = z + z * (s - 1) * 0.6; for (let m = 0; m < 3; m++) O[k + m] = mix(O[k + m], P[k + m], 0.35); } }
      if (c.hood && y > 0.02) { const rx = 0.100, ry = 0.150, rz = z < -0.012 ? 0.142 : 0.105, dx = x / rx, dy = (y - 0.162) / ry, dz = (z + 0.012) / rz, l = hypot(dx, dy, dz); if (l < 1 && l > 1e-6) { const s = 1 / l; P[k] = x * s; P[k + 1] = 0.162 + (y - 0.162) * s; P[k + 2] = -0.012 + (z + 0.012) * s; for (let m = 0; m < 3; m++) O[k + m] = mix(O[k + m], P[k + m], 0.5); } } }
  };
  if (log) console.log(`  ${pins.length} pins`);
  const area = new Float64Array(N * 3), T = Int32Array.from(tris.flatMap((t) => t.slice(0, 3))), S = tris.map((t) => t[3]); let dt = 1 / 60 / sub; const g9 = 9.81 * dt * dt;
  for (let f = 0; f < frames; f++) {
    const u = f / frames, calm = ss(0.45, 0.95, u), fill = c.fill * 9.81 * mix(1.5, 1, ss(0, 0.3, u));
    if (h > 0.02) { const k = ss(0.1, 0.55, u); for (let i = 0; i < el.length; i++) el[i] = mix(e0[i], e1[i], k); }
    // a little air inside, so the front and back do not lie flat on each other
    area.fill(0); for (let t = 0; t < T.length; t += 3) { const a = T[t] * 3, b = T[t + 1] * 3, d = T[t + 2] * 3, x1 = P[b] - P[a], y1 = P[b + 1] - P[a + 1], z1 = P[b + 2] - P[a + 2], x2 = P[d] - P[a], y2 = P[d + 1] - P[a + 1], z2 = P[d + 2] - P[a + 2], nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2; for (const k of [a, b, d]) { area[k] += nx; area[k + 1] += ny; area[k + 2] += nz; } }
    for (let s = 0; s < sub; s++) {
      const keep = mix(0.9965, 0.972, calm) ** (8 / sub), sway = sin(f * 0.09) * 0.5 * (1 - calm), vmax = h * 0.45;
      for (let i = 0; i < N; i++) { const k = i * 3, l = hypot(area[k], area[k + 1], area[k + 2]) || 1, pr = V[i].piece > 2 ? 0.12 : isRib[i] ? 0.9 : isHem[i] ? (c.short && abs(V[i].u) > c.half ? 5 : 1.8) : abs(V[i].u) > c.half ? (c.short ? 5 : 2.2) : 1; const fx = [area[k] / l * fill * pr + sway, area[k + 1] / l * fill * pr * 0.4 - 9.81, area[k + 2] / l * fill * pr + sway * 0.6]; for (let m = 0; m < 3; m++) { const p = P[k + m], v = clamp((p - O[k + m]) * keep, -vmax, vmax); O[k + m] = p; P[k + m] = p + v + fx[m] * dt * dt; } }
      for (let r = 0; r < tune; r++) {
        for (let i = 0; i < ea.length; i++) { const a = ea[i] * 3, b = eb[i] * 3, x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2], l = sqrt(x * x + y * y + z * z) || 1e-9, q = (l - el[i]) / l * 0.5 * (l < el[i] ? 0.75 : 1); P[a] += x * q; P[a + 1] += y * q; P[a + 2] += z * q; P[b] -= x * q; P[b + 1] -= y * q; P[b + 2] -= z * q; }
        for (let i = 0; i < ba.length; i++) { const a = ba[i] * 3, b = bb[i] * 3, x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2], l = sqrt(x * x + y * y + z * z) || 1e-9; if (l >= bl[i]) continue; const q = (l - bl[i]) / l * 0.5 * bk[i]; P[a] += x * q; P[a + 1] += y * q; P[a + 2] += z * q; P[b] -= x * q; P[b + 1] -= y * q; P[b + 2] -= z * q; }
      }
      solid(); if (s % 2 === 0) collide();
    }
    if (log && f % 60 === 59) { let lo = 9, e2 = 0; for (let i = 0; i < N; i++) lo = min(lo, P[i * 3 + 1]); for (let i = 0; i < ea.length; i++) e2 += abs(hypot(P[ea[i] * 3] - P[eb[i] * 3], P[ea[i] * 3 + 1] - P[eb[i] * 3 + 1], P[ea[i] * 3 + 2] - P[eb[i] * 3 + 2]) / el[i] - 1); console.log(`  ${log} frame ${f + 1}: lowest ${lo.toFixed(3)}, stretch ${(e2 / ea.length * 100).toFixed(2)}%`); }
  }
  return P;
}

/* ---------- carry a pose over to a finer cut of the same pattern ---------- */
function refine(from, X, to) {
  const Y = new Float64Array(to.V.length * 3), seen = new Uint8Array(to.V.length);
  for (const s of [1, 2, 3, 4]) { if (!to.map[s]) continue; const A = from.map[s], B = to.map[s], cs = from.h * 1.5, grid = new Map(); A.tri.forEach((t, n) => { let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const i of t) { const p = A.P[i]; x0 = min(x0, p[0]); x1 = max(x1, p[0]); y0 = min(y0, p[1]); y1 = max(y1, p[1]); } for (let a = floor(x0 / cs) - 1; a <= floor(x1 / cs) + 1; a++) for (let b = floor(y0 / cs) - 1; b <= floor(y1 / cs) + 1; b++) { const k = a * 1000 + b; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(n); } });
    B.P.forEach(([x, y], k) => { const id = B.ids[k]; if (seen[id]) return; seen[id] = 1; let best = -9, bw, bt; for (const n of grid.get(floor(x / cs) * 1000 + floor(y / cs)) || []) { const [a, b, d] = A.tri[n].map((i) => A.P[i]), D = (b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1]), w1 = ((x - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (y - a[1])) / D, w2 = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / D, w0 = 1 - w1 - w2, m = min(w0, w1, w2); if (m > best) { best = m; bw = [w0, w1, w2]; bt = A.tri[n]; } } if (!bt) throw new Error('lost a point'); for (let m = 0; m < 3; m++) Y[id * 3 + m] = bw.reduce((q, w, i) => q + w * X[A.ids[bt[i]] * 3 + m], 0); }); }
  if (to.map[5]) { const A = from.map[5], B = to.map[5], pick = (u, v) => { const fu = u * A.total, w = A.at.length; let i = 0; while (i < w - 1 && A.at[i + 1] <= fu) i++; const i2 = A.split ? min(i + 1, w - 1) : (i + 1) % w, end = i + 1 < w ? A.at[i + 1] : A.total, t = clamp((fu - A.at[i]) / (end - A.at[i] || 1)), fj = min(v * A.rows, A.rows - 1e-6), j = floor(fj), q = fj - j; return [0, 1, 2].map((m) => mix(mix(X[A.col[j][i] * 3 + m], X[A.col[j][i2] * 3 + m], t), mix(X[A.col[j + 1][i] * 3 + m], X[A.col[j + 1][i2] * 3 + m], t), q)); }; B.col.slice(1).forEach((row, j) => row.forEach((id, i) => { const p = pick(B.at[i] / B.total, (j + 1) / B.rows); for (let m = 0; m < 3; m++) Y[id * 3 + m] = p[m]; })); }
  return Y;
}

/* ---------- finishing: edges, pockets, hardware, how deep each point sits ---------- */
const EX = { hoodie: { pocket: 'kangaroo', cords: 1 }, zip: { pocket: 'kangaroo', cords: 1, zip: 1 }, shell: { pocket: 'flap', cords: 1, zip: 1 }, crew: {}, bomber: { pocket: 'flap', zip: 1, snaps: 1 }, jacket: { pocket: 'patch', placket: 1 }, tee: {} };
CUTS.zip = { ...CUTS.hoodie };
function finish(name, g, X0) {
  const { V, tris, map, c, pl, h } = g, N = V.length, X = Float64Array.from(X0), o = EX[name];
  const nb = Array.from({ length: N }, () => new Set()); for (const [a, b, d] of tris) { nb[a].add(b).add(d); nb[b].add(a).add(d); nb[d].add(a).add(b); }
  { const n = new Map(); for (const [a, b, d] of tris) for (const [p, q] of [[a, b], [b, d], [d, a]]) { const k = p < q ? p * 1e6 + q : q * 1e6 + p; n.set(k, (n.get(k) || 0) + 1); } const own = new Map(); for (const [k, v] of n) if (v === 1) { const p = floor(k / 1e6), q = k % 1e6; for (const [x, y] of [[p, q], [q, p]]) { if (!own.has(x)) own.set(x, new Set()); own.get(x).add(y); } } for (const [i, set] of own) nb[i] = set; }
  for (const k of [0.5, -0.52, 0.5, -0.52, 0.5, -0.52, 0.35]) { const Y = Float64Array.from(X); for (let i = 0; i < N; i++) { const s = [0, 0, 0]; for (const j of nb[i]) for (let m = 0; m < 3; m++) s[m] += X[j * 3 + m]; for (let m = 0; m < 3; m++) Y[i * 3 + m] = X[i * 3 + m] + (s[m] / nb[i].size - X[i * 3 + m]) * k * 0.8; } X.set(Y); }
  const nor = new Float64Array(N * 3); for (const [a, b, d] of tris) { const x1 = X[b * 3] - X[a * 3], y1 = X[b * 3 + 1] - X[a * 3 + 1], z1 = X[b * 3 + 2] - X[a * 3 + 2], x2 = X[d * 3] - X[a * 3], y2 = X[d * 3 + 1] - X[a * 3 + 1], z2 = X[d * 3 + 2] - X[a * 3 + 2], q = [y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2]; for (const i of [a, b, d]) for (let m = 0; m < 3; m++) nor[i * 3 + m] += q[m]; }
  for (let i = 0; i < N; i++) { const l = hypot(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]) || 1; for (let m = 0; m < 3; m++) nor[i * 3 + m] /= l; }
  // flat position of a point inside one piece
  const loc = new Map(); for (const s of [1, 2, 3, 4]) if (map[s]) { const m = new Map(); map[s].ids.forEach((id, k) => { if (!m.has(id)) m.set(id, map[s].P[k]); }); loc.set(s, m); }
  if (map[5]) { const q = map[5], m = new Map(); q.col.forEach((row, j) => row.forEach((id, i) => { if (!m.has(id)) m.set(id, [q.at[i], j / q.rows * q.Ht]); })); loc.set(5, m); }
  const M = { p: [], n: [], t: [], k: [], a: [], b: [], w: [], i: [] };
  const push = (p, n, t, kind, piece, a = 1, b = 1, w = 0.5) => { M.p.push(...p); M.n.push(...n); M.t.push(...t); M.k.push(kind * 8 + piece); M.a.push(a); M.b.push(b); M.w.push(w); return M.k.length - 1; };
  const face = (a, b, d) => { const P = (i, m) => M.p[i * 3 + m], x1 = P(b, 0) - P(a, 0), y1 = P(b, 1) - P(a, 1), z1 = P(b, 2) - P(a, 2), x2 = P(d, 0) - P(a, 0), y2 = P(d, 1) - P(a, 1), z2 = P(d, 2) - P(a, 2), q = [y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2]; let s = 0; for (let m = 0; m < 3; m++) s += q[m] * (M.n[a * 3 + m] + M.n[b * 3 + m] + M.n[d * 3 + m]); if (s >= 0) M.i.push(a, b, d); else M.i.push(a, d, b); };
  const at = (i) => [X[i * 3], X[i * 3 + 1], X[i * 3 + 2]], na = (i) => [nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]];
  // rays, for the soft shadows inside folds
  const G = 0.02, cells = new Map(), ck = (x, y, z) => (x + 60) * 40000 + (y + 80) * 200 + z + 60;
  tris.forEach((t, n) => { const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const i of t.slice(0, 3)) for (let m = 0; m < 3; m++) { lo[m] = min(lo[m], X[i * 3 + m]); hi[m] = max(hi[m], X[i * 3 + m]); } for (let x = floor(lo[0] / G); x <= floor(hi[0] / G); x++) for (let y = floor(lo[1] / G); y <= floor(hi[1] / G); y++) for (let z = floor(lo[2] / G); z <= floor(hi[2] / G); z++) { const k = ck(x, y, z); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(n); } });
  const ray = (p, d, far) => { let best = far; const q = p.map((v) => floor(v / G)), st = d.map(Math.sign), tm = d.map((v, m) => (v ? ((v > 0 ? q[m] + 1 : q[m]) * G - p[m]) / v : 1e9)), td = d.map((v) => (v ? G / abs(v) : 1e9)); let t0 = 0; while (t0 < best) { const L = cells.get(ck(...q)); if (L) for (const n of L) { const [a, b, e] = tris[n], ax = X[a * 3], ay = X[a * 3 + 1], az = X[a * 3 + 2], e1x = X[b * 3] - ax, e1y = X[b * 3 + 1] - ay, e1z = X[b * 3 + 2] - az, e2x = X[e * 3] - ax, e2y = X[e * 3 + 1] - ay, e2z = X[e * 3 + 2] - az, hx = d[1] * e2z - d[2] * e2y, hy = d[2] * e2x - d[0] * e2z, hz = d[0] * e2y - d[1] * e2x, det = e1x * hx + e1y * hy + e1z * hz; if (abs(det) < 1e-14) continue; const f = 1 / det, sx = p[0] - ax, sy = p[1] - ay, sz = p[2] - az, u = f * (sx * hx + sy * hy + sz * hz); if (u < 0 || u > 1) continue; const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = f * (d[0] * qx + d[1] * qy + d[2] * qz); if (v < 0 || u + v > 1) continue; const t = f * (e2x * qx + e2y * qy + e2z * qz); if (t > 1e-5 && t < best) best = t; } const m = tm[0] < tm[1] ? (tm[0] < tm[2] ? 0 : 2) : tm[1] < tm[2] ? 1 : 2; t0 = tm[m]; tm[m] += td[m]; q[m] += st[m]; } return best; };
  const dirs = Array.from({ length: 40 }, (_, i) => { const u = (i + 0.5) / 40, a = i * 2.39996, r = sqrt(u); return [r * cos(a), r * sin(a), sqrt(1 - u)]; });
  const open = (p, n) => { const u = abs(n[1]) < 0.9 ? [n[2], 0, -n[0]] : [0, n[2], -n[1]], l = hypot(...u), ux = u.map((v) => v / l), v = [n[1] * ux[2] - n[2] * ux[1], n[2] * ux[0] - n[0] * ux[2], n[0] * ux[1] - n[1] * ux[0]], s = p.map((q, m) => q + n[m] * 0.003); let sum = 0; for (const d of dirs) { const w = [0, 1, 2].map((m) => ux[m] * d[0] + v[m] * d[1] + n[m] * d[2]), t = ray(s, w, 0.22); sum += t >= 0.22 ? 1 : (t / 0.22) ** 0.7 * 0.8; } return sum / dirs.length; };
  const A = [], Bk = [], W = []; for (let i = 0; i < N; i++) { A.push(open(at(i), na(i))); Bk.push(open(at(i), na(i).map((v) => -v))); const m = [0, 0, 0]; for (const j of nb[i]) for (let q = 0; q < 3; q++) m[q] += X[j * 3 + q] / nb[i].size; W.push(clamp(0.5 + ((X[i * 3] - m[0]) * nor[i * 3] + (X[i * 3 + 1] - m[1]) * nor[i * 3 + 1] + (X[i * 3 + 2] - m[2]) * nor[i * 3 + 2]) / h * 4)); }
  // the cloth itself
  const ids = new Map(), vert = (i, s) => { const k = i * 8 + s; if (!ids.has(k)) ids.set(k, push(at(i), na(i), loc.get(s).get(i), 0, s, A[i], Bk[i], W[i])); return ids.get(k); };
  for (const [a, b, d, s] of tris) M.i.push(vert(a, s), vert(b, s), vert(d, s));
  // every raw edge is turned in and gets a thickness
  const edge = new Map(); for (const [a, b, d, s] of tris) for (const [p, q, r] of [[a, b, d], [b, d, a], [d, a, b]]) { const k = p < q ? p * 1e6 + q : q * 1e6 + p; edge.set(k, edge.has(k) ? null : [p, q, r, s]); }
  const R = c.short ? 0.0014 : 0.0026, out = new Map(); for (const e of edge.values()) { if (!e) continue; const [p, q, r] = e, P = at(p), Q = at(q), O = at(r), t = [0, 1, 2].map((m) => Q[m] - P[m]), l = hypot(...t), T = t.map((v) => v / l), w = [0, 1, 2].map((m) => P[m] - O[m]), dt = w[0] * T[0] + w[1] * T[1] + w[2] * T[2], b = w.map((v, m) => v - T[m] * dt); for (const i of [p, q]) { if (!out.has(i)) out.set(i, [0, 0, 0]); const s = out.get(i); for (let m = 0; m < 3; m++) s[m] += b[m]; } }
  const rim = new Map(), rimOf = (i, s) => { const k = i * 8 + s; if (rim.has(k)) return rim.get(k); const b = out.get(i), n = na(i), l = hypot(...b) || 1, bb = b.map((v) => v / l), p = at(i), t = loc.get(s).get(i), row = []; for (let j = 0; j <= 6; j++) { const f = j / 6 * PI; row.push(push(p.map((v, m) => v + bb[m] * R * sin(f) + n[m] * R * (cos(f) - 1)), n.map((v, m) => v * cos(f) + bb[m] * sin(f)), t, 0, s, j < 4 ? A[i] : Bk[i], Bk[i], 0.72)); } row.push(push(p.map((v, m) => v - bb[m] * 0.009 - n[m] * R * 1.4), n.map((v) => -v), t, 0, s, Bk[i] * 0.8, Bk[i], 0.5)); rim.set(k, row); return row; };
  for (const e of edge.values()) if (e) { const a = rimOf(e[0], e[3]), b = rimOf(e[1], e[3]); for (let j = 0; j < a.length - 1; j++) { face(a[j], b[j], b[j + 1]); face(a[j], b[j + 1], a[j + 1]); } }
  // a point on the hung cloth, from its place on the flat pattern
  const surf = (s, x, y) => { let best = -9, r; const q = map[s]; for (const t of q.tri) { const [a, b, d] = t.map((i) => q.P[i]); if (abs(a[0] - x) > h * 3 || abs(a[1] - y) > h * 3) continue; const D = (b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1]), w1 = ((x - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (y - a[1])) / D, w2 = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / D, w = [1 - w1 - w2, w1, w2], m = min(...w); if (m > best) { best = m; r = [w, t.map((i) => q.ids[i])]; } } const [w, I] = r, sum = (f) => w.reduce((v, k, i) => v + k * f(I[i]), 0), n = [0, 1, 2].map((m) => sum((i) => nor[i * 3 + m])), l = hypot(...n); return { p: [0, 1, 2].map((m) => sum((i) => X[i * 3 + m])), n: n.map((v) => v / l), a: sum((i) => A[i]), b: sum((i) => Bk[i]), w: sum((i) => W[i]) }; };
  // a second layer sewn on top: outline in pattern space, and how far it stands off
  const patch = (loop, off, hh = 0.008) => { const L = resample([...loop, loop[0]], hh).slice(0, -1), m = mesh2d(L, hh), dist = (x, y) => { let d = 9; for (let i = 0; i < loop.length; i++) { const [a, b] = loop[i], [e, f] = loop[(i + 1) % loop.length], ux = e - a, uy = f - b, t = clamp(((x - a) * ux + (y - b) * uy) / (ux * ux + uy * uy)); d = min(d, hypot(x - a - ux * t, y - b - uy * t)); } return d; };
    const H = m.P.map(([x, y]) => off(x, y, dist(x, y))), S = m.P.map(([x, y], k) => { const s = surf(1, x, y); return { ...s, q: s.p.map((v, j) => v + s.n[j] * H[k]) }; }), nn = m.P.map(() => [0, 0, 0]); for (const t of m.tri) { const [a, b, d] = t.map((i) => S[i].q), u = [0, 1, 2].map((j) => b[j] - a[j]), v = [0, 1, 2].map((j) => d[j] - a[j]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const i of t) for (let j = 0; j < 3; j++) nn[i][j] += n[j]; }
    const id = S.map((s, k) => { const l = hypot(...nn[k]) || 1; return push(s.q, nn[k].map((v) => v / l), m.P[k], 0, 1, s.a, s.b, s.w); }); for (const t of m.tri) face(...t.map((i) => id[i]));
    const cx = loop.reduce((v, p) => v + p[0], 0) / loop.length, cy = loop.reduce((v, p) => v + p[1], 0) / loop.length; for (let i = 0; i < m.nb; i++) { const j = (i + 1) % m.nb, ring = [i, j].map((k) => { const s = S[k], u = [m.P[k][0] - cx, m.P[k][1] - cy], l = hypot(...u), e = [u[0] / l, u[1] / l, 0]; return [push(s.q, s.n.map((v, q) => v * 0.6 + e[q] * 0.8), m.P[k], 0, 1, s.a, s.b, 0.75), push(s.p.map((v, q) => v - s.n[q] * 0.003 + e[q] * 0.0012), s.n.map((v, q) => v * 0.2 + e[q]), m.P[k], 0, 1, s.a * 0.35, s.b, 0.3)]; }); face(ring[0][0], ring[1][0], ring[1][1]); face(ring[0][0], ring[1][1], ring[0][1]); } };
  const seamY = c.ribHem ? c.hem + RIB : c.hem, box = (x, y, w, t) => [[x - w, y - t], [x + w, y - t], [x + w, y + t], [x - w, y + t]];
  if (o.pocket === 'kangaroo') { const slant = (ax, y) => { const t = clamp((y + 0.545) / 0.145); return hypot(ax - mix(0.175, 0.105, t), y - mix(-0.545, -0.400, t)); }, off = (x, y, d) => 0.0022 + 0.0030 * ss(0, 0.02, d) + 0.0085 * exp2(slant(abs(x), y) / 0.022) * ss(0.0, 0.03, abs(y + 0.4725) < 0.0725 ? 0.0725 - abs(y + 0.4725) : 0);
    if (o.zip) for (const s of [-1, 1]) { const L = [[0.014, seamY], [0.175, seamY], [0.175, -0.545], [0.105, -0.400], [0.014, -0.400]].map(([x, y]) => [x * s, y]); patch(s > 0 ? L : L.reverse(), off); } else patch([[-0.175, seamY], [0.175, seamY], [0.175, -0.545], [0.105, -0.400], [-0.105, -0.400], [-0.175, -0.545]], off); }
  if (o.pocket === 'patch') { for (const [x, y, w, t] of [[0.145, -0.525, 0.080, 0.095], [-0.145, -0.525, 0.080, 0.095], [0.135, -0.225, 0.058, 0.066]]) patch(box(x, y, w, t), (a, b, d) => 0.0034 + 0.0034 * ss(0, 0.02, d) + 0.006 * exp2((y + t - b) / 0.02) * ss(0, 0.03, w - abs(a - x))); }
  if (o.pocket === 'flap') for (const s of [-1, 1]) for (const [x, y, w, t] of [[0.130, -0.255, 0.060, 0.027], [0.140, -0.470, 0.072, 0.029]]) patch(box(x * s, y, w, t), (a, b, d) => 0.0026 + 0.0018 * ss(0, 0.012, d) + 0.006 * ss(y, y - t, b));
  if (o.placket) patch([[-0.020, c.hem + 0.002], [0.028, c.hem + 0.002], [0.028, c.neckF - 0.024], [-0.020, c.neckF - 0.024]], (a, b, d) => 0.0034 + 0.0014 * ss(0, 0.008, d));
  if (o.zip) patch([[-0.0075, c.hem + 0.002], [0.0075, c.hem + 0.002], [0.0075, c.neckF], [-0.0075, c.neckF]], (a) => 0.0010 + 0.0034 * ss(0.0062, 0.0040, abs(a)), 0.005);
  // hardware
  const frame = (n) => { const u = abs(n[1]) < 0.95 ? [n[2], 0, -n[0]] : [1, 0, 0], l = hypot(...u), a = u.map((v) => v / l); return [a, [n[1] * a[2] - n[2] * a[1], n[2] * a[0] - n[0] * a[2], n[0] * a[1] - n[1] * a[0]]]; };
  const disc = (s, r, t, kind, lift) => { const [u, v] = frame(s.n), S = 18, P = (a, rr, z) => s.p.map((q, m) => q + (u[m] * cos(a) + v[m] * sin(a)) * rr + s.n[m] * (z + lift)), mid = push(P(0, 0, t * 0.65), s.n, [0, 0], kind, 1); let prev; for (const [rr, z, nz] of [[0.70, t * 0.65, 0.9], [0.80, t, 0.85], [1, t * 0.7, 0.4], [1, -0.002, 0]]) { const row = Array.from({ length: S }, (_, j) => { const a = j / S * 2 * PI, k = sqrt(1 - nz * nz); return push(P(a, rr * r, z), s.n.map((q, m) => q * nz + (u[m] * cos(a) + v[m] * sin(a)) * k), [0, 0], kind, 1, 0.95, 1); }); for (let j = 0; j < S; j++) { const b = (j + 1) % S; if (prev) { face(prev[j], prev[b], row[b]); face(prev[j], row[b], row[j]); } else face(mid, row[j], row[b]); } prev = row; } };
  const tube = (pts, rad, kind, seg = 8) => { let prev, d0 = 0; pts.forEach((p, i) => { const a = pts[max(0, i - 1)], b = pts[min(pts.length - 1, i + 1)], t = [0, 1, 2].map((m) => b[m] - a[m]), l = hypot(...t), [u, v] = frame(t.map((q) => q / l)); if (i) d0 += hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2]); const r = typeof rad === 'function' ? rad(i) : rad, row = Array.from({ length: seg }, (_, j) => { const f = j / seg * 2 * PI, n = [0, 1, 2].map((m) => u[m] * cos(f) + v[m] * sin(f)); return push(p.map((q, m) => q + n[m] * r), n, [j / seg, d0], kind, 1, 0.9, 1); }); if (prev) for (let j = 0; j < seg; j++) { const b2 = (j + 1) % seg; face(prev[j], prev[b2], row[b2]); face(prev[j], row[b2], row[j]); } prev = row; }); };
  if (o.placket) { const n = 6; for (let i = 0; i < n; i++) disc(surf(1, 0.004, mix(c.neckF - 0.046, c.hem + 0.085, i / (n - 1))), 0.0100, 0.0036, 4, 0.0038); }
  if (o.pocket === 'flap') for (const s of [-1, 1]) for (const [x, y] of [[0.130, -0.270], [0.140, -0.487]]) disc(surf(1, x * s, y), 0.0070, 0.0026, 3, 0.0085);
  const front = (x, y) => 0.4 - ray([x, y, 0.4], [1e-9, 1e-9, -1], 0.8);
  if (o.cords) for (const s of [3, 4]) { const sg = s === 4 ? 1 : -1, e = surf(s, 0.020, 0.040), L = s === 3 ? 0.188 : 0.168; disc(e, 0.0062, 0.0016, 3, 0.0004); const pts = [e.p.map((v, m) => v - e.n[m] * 0.004), e.p.map((v, m) => v + e.n[m] * 0.004)], x0 = e.p[0]; let zz = e.p[2] + 0.004; for (let i = 1; i <= 34; i++) { const t = i / 34, x = x0 + sg * (0.012 * t + 0.005 * sin(t * 7 + s)), y = e.p[1] - t * L; const z = max(front(x, y), front(x + 0.004, y), front(x - 0.004, y)) + 0.0036; zz = max(z, zz - 0.004); pts.push([x, y, zz]); }
    tube(pts, 0.0030, 2); const a = pts.at(-1); tube([0, 0.002, 0.020, 0.022].map((q) => [a[0], a[1] - q + 0.002, a[2]]), (i) => [0.0030, 0.0037, 0.0037, 0.0022][i], 3); }
  if (o.zip) { const y = c.neckF - 0.012, s = surf(1, 0, y); disc(s, 0.0060, 0.0040, 3, 0.0040); tube([0.004, 0.016, 0.030, 0.036].map((q) => { const t = surf(1, 0, y - q); return t.p.map((v, m) => v + t.n[m] * 0.0082); }), (i) => [0.0018, 0.0030, 0.0034, 0.0014][i], 3); }
  return { ...M, info: { S: pl.S, d: pl.d, A: pl.A, half: c.half, hem: c.hem, sleeve: c.sleeve, ribHem: c.ribHem ? 1 : 0, ribCuff: c.ribCuff ? 1 : 0, collar: map[5] ? map[5].Ht : 0, neckF: c.neckF } };
}
const exp2 = (x) => Math.exp(-x * x);

/* ---------- pack ---------- */
// Points are put in the order the triangles need them and stored as differences, high and low bytes apart, so gzip finds little left to say.
function pack(m) {
  const n = m.k.length, T = m.i.length / 3; if (n > 65535) throw new Error('too many points');
  const part = (v) => { let r = 0; for (let b = 0; b < 10; b++) r |= ((v >> b) & 1) << (b * 2); return r; }, q10 = (v) => max(0, min(1023, Math.round((v + 0.8) * 640)));
  const key = Array.from({ length: T }, (_, t) => { const a = m.i[t * 3], b = m.i[t * 3 + 1], d = m.i[t * 3 + 2], c = (o) => (m.t[a * 2 + o] + m.t[b * 2 + o] + m.t[d * 2 + o]) / 3; return m.k[a] * 1048576 + part(q10(c(0))) + 2 * part(q10(c(1))); }), order = [...key.keys()].sort((a, b) => key[a] - key[b]);
  const to = new Int32Array(n).fill(-1), from = [], code = new Uint16Array(T * 3); let w = 0; for (const t of order) for (let j = 0; j < 3; j++) { const v = m.i[t * 3 + j]; if (to[v] < 0) { to[v] = from.length; from.push(v); } code[w] = from.length - 1 - to[v]; w++; }
  // a code of 0 means the newest point; a new point is told apart by where the count stands, so it is kept as its own bit
  let hi = -1; const fresh = new Uint8Array(T * 3); w = 0; for (const t of order) for (let j = 0; j < 3; j++) { const id = to[m.i[t * 3 + j]]; if (id > hi) { hi = id; fresh[w] = 1; } w++; } for (let i = 0; i < code.length; i++) code[i] = fresh[i] ? 0 : code[i] + 1;
  const N = from.length, planes = [], words = (get) => { const a = new Uint8Array(N * 2); let p = 0; from.forEach((v, i) => { const x = Math.round(get(v) * 32767 / 4), d = x - p; p = x; const z = ((d << 1) ^ (d >> 31)) & 65535; a[i] = z >> 8; a[N + i] = z & 255; }); planes.push(a); }, bytes = (get) => { const a = new Uint8Array(N); let p = 0; from.forEach((v, i) => { const x = get(v) & 255; a[i] = x - p; p = x; }); planes.push(a); };
  for (let a = 0; a < 3; a++) words((v) => m.p[v * 3 + a]); for (let a = 0; a < 2; a++) words((v) => m.t[v * 2 + a]); for (let a = 0; a < 3; a++) bytes((v) => Math.round(clamp(m.n[v * 3 + a], -1, 1) * 63) * 2); bytes((v) => m.k[v]); for (const s of [m.a, m.b, m.w]) bytes((v) => Math.round(clamp(s[v]) * 63) * 4);
  const C = new Uint8Array(code.length * 2); code.forEach((v, i) => { C[i] = v >> 8; C[code.length + i] = v & 255; }); planes.push(C);
  const hd = Buffer.from(JSON.stringify({ n: N, i: code.length, ...m.info })), L = Buffer.alloc(4); L.writeUInt32LE(hd.length); return gzipSync(Buffer.concat([L, hd, ...planes.map((p) => Buffer.from(p.buffer))]), { level: 9 });
}

/* ---------- run ---------- */
export function hang(name, { log = true, levels = [[0.022, 300], [0.013, 260], [0.0098, 200]] } = {}) {
  const c = CUTS[name]; let g, X; for (const [h, frames] of levels) { const t0 = Date.now(), q = build(c, h); X = g ? refine(g, X, q) : pose(q); g = q; X = simulate(g, X, { frames, sub: h < 0.012 ? 18 : h < 0.015 ? 14 : 8, bend: clamp(c.bend * (h > 0.02 ? 0.35 : h > 0.012 ? 0.7 : 1.1)), log: log && `${name} ${(h * 1000).toFixed(0)}mm` }); if (log) console.log(`${name}: ${g.V.length} points, ${((Date.now() - t0) / 1000).toFixed(0)} s`); }
  return { g, X };
}
if (process.argv[1]?.endsWith('tailor.mjs')) {
  const dir = new URL('../cloth/', import.meta.url); mkdirSync(dir, { recursive: true }); const ask = process.argv.slice(2), names = ask.length ? ask : ['hoodie', 'shell', 'crew', 'bomber', 'jacket', 'tee'];
  for (const n of names) { const { g, X } = hang(n); for (const k of n === 'hoodie' ? ['hoodie', 'zip'] : [n]) { const f = finish(k, g, X), b = pack(f); writeFileSync(new URL(k + '.cloth', dir), b); console.log(`${k}.cloth: ${f.k.length} points, ${f.i.length / 3} triangles, ${(b.length / 1024).toFixed(0)} KB`); } }
}
