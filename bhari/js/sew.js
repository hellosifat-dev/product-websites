// Sews a garment: a signed distance field in metres, turned into a mesh with surface nets.
// Runs in a worker (cut.js) so the page never waits for it; also works on the main thread.
// Space: x to the wearer's left, y up from the base of the neck (0) to the hem (about -0.7), z to the front.

const { min, max, abs, sqrt, sin, cos, PI, exp, floor } = Math;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const mix = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);

// small value noise for folds
const R = new Float32Array(4096); { let s = 7; for (let i = 0; i < 4096; i++) { s = (s * 16807) % 2147483647; R[i] = s / 2147483647; } }
const h3 = (x, y, z) => R[((x * 73 + y * 179 + z * 283) % 4096 + 4096) % 4096];
function noise(x, y, z) {
  const xi = floor(x), yi = floor(y), zi = floor(z); let u = x - xi, v = y - yi, w = z - zi;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const l = (a, b, t) => a + (b - a) * t;
  return l(l(l(h3(xi, yi, zi), h3(xi + 1, yi, zi), u), l(h3(xi, yi + 1, zi), h3(xi + 1, yi + 1, zi), u), v),
    l(l(h3(xi, yi, zi + 1), h3(xi + 1, yi, zi + 1), u), l(h3(xi, yi + 1, zi + 1), h3(xi + 1, yi + 1, zi + 1), u), v), w) * 2 - 1;
}

export const ARM = { sx: 0.228, sy: -0.128, ex: 0.342, ey: -0.375, wx: 0.384, wy: -0.655 };
export const SHORT = { wx: 0.335, wy: -0.305 };
export const HEM = -0.70;

function ellipsoid(x, y, z, a, b, c) {
  const k0 = sqrt((x / a) ** 2 + (y / b) ** 2 + (z / c) ** 2);
  const k1 = sqrt((x / (a * a)) ** 2 + (y / (b * b)) ** 2 + (z / (c * c)) ** 2);
  return k1 < 1e-6 ? -min(a, b, c) : k0 * (k0 - 1) / k1;
}
// distance to a bent sleeve, flattened in z
let sleeveT = 0, inside = 0;
function sleeve(ax, y, z, o) {
  const A = ARM, wx = o.short ? SHORT.wx : A.wx, wy = o.short ? SHORT.wy : A.wy;
  const seg = (x1, y1, x2, y2) => { const dx = x2 - x1, dy = y2 - y1; const h = clamp(((ax - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy), 0, 1); return [h, ax - x1 - dx * h, y - y1 - dy * h]; };
  let t, rx, ry, over = 0;
  if (o.short) { const s = seg(A.sx, A.sy, wx, wy); t = s[0]; rx = s[1]; ry = s[2]; const l = sqrt((wx - A.sx) ** 2 + (wy - A.sy) ** 2); over = ((ax - wx) * (wx - A.sx) + (y - wy) * (wy - A.sy)) / l; }
  else {
    const s1 = seg(A.sx, A.sy, A.ex, A.ey), s2 = seg(A.ex, A.ey, A.wx, A.wy);
    const d1 = s1[1] ** 2 + s1[2] ** 2, d2 = s2[1] ** 2 + s2[2] ** 2;
    if (d1 < d2) { t = s1[0] * 0.5; rx = s1[1]; ry = s1[2]; } else { t = 0.5 + s2[0] * 0.5; rx = s2[1]; ry = s2[2]; }
    const l = sqrt((A.wx - A.ex) ** 2 + (A.wy - A.ey) ** 2); over = ((ax - A.wx) * (A.wx - A.ex) + (y - A.wy) * (A.wy - A.ey)) / l;
  }
  sleeveT = t;
  let r;
  if (o.short) r = mix(0.088, 0.100, t);
  else {
    r = mix(0.089, 0.066, t);
    if (o.cuff) { r += 0.009 * exp(-((t - 0.80) ** 2) / 0.004); r = mix(r, 0.045, ss(0.865, 0.895, t)); }
    else r = mix(r, 0.062, t);
  }
  const zz = z / mix(0.78, 0.86, t);
  return [sqrt(rx * rx + ry * ry + zz * zz) - r, over];
}

// o: hood, collar 'crew'|'rib'|'shirt', cuff, hem (rib), short, pocket 'kangaroo'|'patch'|'flap', zip, placket, buttons
export function makeField(o, res = 0.0105) {
  const T = max(0.021, res * 2.1), L2 = max(0.0125, res * 1.05); // cloth thickness at the openings, never thinner than the grid can hold
  return function field(x, y, z) {
    const ax = abs(x);
    // folds: long drape lines, armpit drags, bounce above the rib. Not mirrored, so it looks worn and not stamped.
    const n1 = noise(x * 5 + 3, y * 2.2, z * 5), n2 = noise(x * 11, y * 5 + 9, z * 11 + 4);
    let fold = 0;
    if (y < 0.02) {
      const low = ss(-0.12, -0.5, y);
      fold += sin(x * 34 + n1 * 5 + (z > 0 ? 0 : 2)) * 0.0045 * low;
      const pit = exp(-(((ax - 0.2) / 0.11) ** 2) - (((y + 0.27) / 0.15) ** 2));
      fold += sin((ax * 0.75 - y) * 62 + n1 * 4) * 0.0062 * pit;
      if (o.hem) fold += sin(y * 60 + n1 * 6 + x * 5) * 0.0058 * ss(-0.47, -0.585, y) * ss(-0.64, -0.60, y);
      fold += n2 * 0.0035 + n1 * 0.004;
    } else fold += n2 * 0.003 + sin(x * 20 + y * 30 + n1 * 5) * 0.0022 * ss(0.0, 0.1, y);
    fold *= o.fold ?? 1;

    // torso
    const hemK = o.hem ? ss(-0.615, -0.655, y) : 0;
    const blouse = o.hem ? exp(-((y + 0.585) ** 2) / 0.0016) : 0;
    const a = mix(mix(0.262, 0.272, ss(-0.1, -0.45, y)), 0.238, hemK) + 0.008 * blouse + (o.boxy ? 0.012 : 0);
    const b = mix(mix(0.072, 0.098, ss(0.0, -0.3, y)), 0.082, hemK) + 0.006 * blouse;
    const q = ((x / a) ** 2) ** 1.35 + ((z / b) ** 2) ** 1.35;
    const k = q ** (1 / 2.7);
    let body = (k - 1) * (k > 0.001 ? min(a, sqrt(x * x + z * z) / k) : b);
    const slope = 0.014 - 0.034 * ss(0.07, 0.14, ax) - max(ax - 0.09, 0) * 0.30;
    body = smax(body, ((y - slope) + abs(z) * 0.35) * 0.93, 0.05);
    // sleeves
    let [sd, over] = sleeve(ax, y, z, o); const st = sleeveT; sd = smax(sd, (over - 0.002) * (o.short ? 1 : 0.95), 0.014);
    let sfold = 0;
    if (!o.short) {
      const el = exp(-(((st - 0.47) / 0.13) ** 2)), low = exp(-(((st - 0.76) / 0.1) ** 2));
      sfold = (sin(y * 78 + ax * 30 + n1 * 5) * 0.0060 * el + sin(y * 104 + z * 14 + n1 * 5) * 0.0066 * low) * (o.fold ?? 1);
    }
    let d = smin(body + fold, sd + sfold + fold * 0.4, 0.06);
    d = smax(d, HEM - y, 0.014);

    // pockets stand proud of the cloth, on the front only
    if (o.pocket && z > 0) {
      let pk = 1;
      if (o.pocket === 'kangaroo') pk = max(y + 0.385, -0.600 - y, ax - mix(0.175, 0.105, ss(-0.53, -0.385, y)), o.zip ? 0.018 - ax : -1);
      else if (o.pocket === 'patch') pk = min(max(abs(ax - 0.138) - 0.078, abs(y + 0.515) - 0.092), x > 0 ? max(abs(x - 0.125) - 0.058, abs(y + 0.215) - 0.066) : 1);
      else if (o.pocket === 'flap') pk = min(max(abs(ax - 0.12) - 0.062, abs(y + 0.27) - 0.026), max(abs(ax - 0.135) - 0.074, abs(y + 0.50) - 0.026));
      if (pk < 0.02) d -= 0.0085 * ss(0.004, -0.006, pk);
    }
    if (o.placket && z > 0 && y < 0) d -= 0.006 * ss(0.026, 0.02, abs(x - 0.004)) * ss(0.02, -0.03, y);

    // hollow the inside: hem, cuffs, neck
    let inner = smin(body + fold + T, sd + sfold + T, 0.03);
    inner = max(inner, min(y + (o.hem ? 0.60 : 0.63), ax > 0.31 ? -(over + 0.055) : 1, -0.06 - y));
    d = smax(d, -inner, 0.010); inside = inner < 0.005 ? 1 : 0;

    if (o.hood) {
      const hz = z + 0.018, hy = y - 0.115, lean = hz + hy * 0.16;
      const droop = sin(y * 46 + n1 * 5 + z * 18) * 0.0042 * ss(0.2, 0.02, y) + sin(x * 40 + n1 * 4) * 0.002;
      const shell = ellipsoid(x, hy, lean, 0.136, 0.184, 0.142) + droop + fold * 0.4;
      const hollow = ellipsoid(x, hy + 0.004, lean, 0.117, 0.167, 0.119) + droop;
      const mouth = ellipsoid(x, y - 0.112, z - 0.135, 0.088, 0.150, 0.135);
      let hood = max(shell, -hollow);
      hood = smin(hood, max(abs(mouth) - 0.0125, abs(shell + 0.008) - 0.013), 0.008);
      hood = max(hood, -mouth - 0.010, -0.055 - y);
      if (hollow < 0.004) inside = 1;
      d = max(d, -ellipsoid(x, y - 0.03, z - 0.012, 0.092, 0.085, 0.066));
      d = smin(d, hood, 0.04);
    } else {
      const cy = 0.004 - z * (o.collar === 'shirt' ? 0.42 : 0.36);
      const ring = (sqrt((x / 0.088) ** 2 + ((z + 0.004) / 0.068) ** 2) - 1) * 0.072;
      d = max(d, -max(ring, -(y + 0.075)));
      if (o.collar === 'shirt') {
        const gap = z > 0 ? 0.004 + z * 0.10 - ax : -1;
        const stand = max(abs(ring - 0.002) - L2, abs(y - cy - 0.012) - 0.030, gap);
        const leafY = y - cy - 0.032;
        const leaf = smax(smax(abs(ring - 0.012 + leafY * 0.42) - L2, max(leafY, -leafY - 0.060 - (z > 0 ? ss(0.02, 0.09, z) * 0.028 : 0)), 0.014), gap, 0.012);
        d = smin(d, smin(stand, leaf, 0.010), 0.012);
      } else {
        const h = o.collar === 'rib' ? 0.026 : 0.014;
        d = smin(d, max(abs(ring + (y - cy) * 0.25 + 0.001) - max(0.011, res * 0.95), abs(y - cy) - h, o.zip && z > 0 ? 0.004 - ax : -1), 0.010);
      }
    }
    return d;
  };
}

// surface nets
export function sew(o, res = 0.0105) {
  const f = makeField(o, res);
  const bx = 0.505, y0 = -0.735, y1 = o.hood ? 0.335 : 0.075, bz = 0.195;
  const nx = Math.ceil(2 * bx / res) + 1, ny = Math.ceil((y1 - y0) / res) + 1, nz = Math.ceil(2 * bz / res) + 1;
  const g = new Float32Array(nx * ny * nz); let i = 0;
  // coarse pass: skip cells far from the surface
  const C = 4, cx = Math.ceil(nx / C) + 1, cyN = Math.ceil(ny / C) + 1, cz = Math.ceil(nz / C) + 1;
  const far = new Float32Array(cx * cyN * cz);
  for (let c = 0, k = 0; k < cz; k++) for (let j = 0; j < cyN; j++) for (let ii = 0; ii < cx; ii++, c++) far[c] = f(-bx + (ii * C + 1.5) * res, y0 + (j * C + 1.5) * res, -bz + (k * C + 1.5) * res);
  const skip = res * C * 1.9;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let ii = 0; ii < nx; ii++, i++) {
    const c = far[(ii / C | 0) + cx * ((j / C | 0) + cyN * (k / C | 0))];
    g[i] = abs(c) > skip ? c : f(-bx + ii * res, y0 + j * res, -bz + k * res);
  }
  const idx = new Int32Array(nx * ny * nz).fill(-1), P = [], Q = [];
  const sx = 1, sy = nx, sz = nx * ny;
  const E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
  const off = [0, sx, sy, sx + sy, sz, sx + sz, sy + sz, sx + sy + sz];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let ii = 0; ii < nx - 1; ii++) {
    const b0 = ii + nx * (j + ny * k); let m = 0;
    for (let c = 0; c < 8; c++) if (g[b0 + off[c]] < 0) m |= 1 << c;
    if (m === 0 || m === 255) continue;
    let px = 0, py = 0, pz = 0, n = 0;
    for (const [a, b] of E) {
      const ia = m >> a & 1, ib = m >> b & 1; if (ia === ib) continue;
      const ga = g[b0 + off[a]], gb = g[b0 + off[b]], t = ga / (ga - gb);
      px += mix(a & 1, b & 1, t); py += mix(a >> 1 & 1, b >> 1 & 1, t); pz += mix(a >> 2 & 1, b >> 2 & 1, t); n++;
    }
    idx[b0] = P.length / 3;
    P.push(-bx + (ii + px / n) * res, y0 + (j + py / n) * res, -bz + (k + pz / n) * res);
  }
  const quad = (a, b, c, d, flip) => { if (flip) Q.push(a, b, c, a, c, d); else Q.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let ii = 1; ii < nx - 1; ii++) {
    const b0 = ii + nx * (j + ny * k), s = g[b0] < 0;
    if (s !== g[b0 + sx] < 0) quad(idx[b0], idx[b0 - sy], idx[b0 - sy - sz], idx[b0 - sz], s);
    if (s !== g[b0 + sy] < 0) quad(idx[b0], idx[b0 - sz], idx[b0 - sz - sx], idx[b0 - sx], s);
    if (s !== g[b0 + sz] < 0) quad(idx[b0], idx[b0 - sx], idx[b0 - sx - sy], idx[b0 - sy], s);
  }
  const N = P.length / 3, pos = new Float32Array(P), nor = new Float32Array(N * 3), ao = new Float32Array(N), kind = new Float32Array(N);
  const e = 0.004;
  for (let v = 0; v < N; v++) {
    let x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2];
    const d0 = f(x, y, z); kind[v] = inside;
    let a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e);
    const l = Math.hypot(a, b, c) || 1; a /= l; b /= l; c /= l;
    const s = clamp(d0, -res * 0.6, res * 0.6) * 0.8; // pull onto the surface
    pos[v * 3] = x -= a * s; pos[v * 3 + 1] = y -= b * s; pos[v * 3 + 2] = z -= c * s;
    nor[v * 3] = a; nor[v * 3 + 1] = b; nor[v * 3 + 2] = c;
    let o1 = 0, w = 1; for (const h of [0.014, 0.034, 0.07]) { o1 += w * max(0, h - f(x + a * h, y + b * h, z + c * h)) / h; w *= 0.6; }
    ao[v] = clamp(1 - o1 * 0.62, 0.08, 1);
  }

  // the small parts: cords, buttons, zip pull. kind: 0 cloth, 1 lining, 2 cord, 3 metal, 4 button
  const X = { p: [], n: [], a: [], k: [], i: [] };
  const front = (x, y) => { let z = bz; for (let s = 0; s < 80; s++) { const d = f(x, y, z); if (d < 0.0008) break; z -= max(0.0008, d * 0.6); if (z < -0.05) return 0.06; } return z; };
  const tube = (pts, r, kd, seg = 7, cap = 0) => {
    const base = N + X.p.length / 3;
    pts.forEach((p, i) => {
      const q0 = pts[max(0, i - 1)], q1 = pts[min(pts.length - 1, i + 1)];
      let tx = q1[0] - q0[0], ty = q1[1] - q0[1], tz = q1[2] - q0[2]; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
      let ux = tz, uy = 0, uz = -tx; if (abs(ty) > 0.9) { ux = 1 - tx * tx; uy = -tx * ty; uz = -tx * tz; } const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul;
      const vx = ty * uz - tz * uy, vy = tz * ux - tx * uz, vz = tx * uy - ty * ux;
      const rr = r * (cap && (i === 0 || i === pts.length - 1) ? 0.5 : 1);
      for (let j = 0; j < seg; j++) { const a = j / seg * 2 * PI, c = cos(a), s = sin(a); const nx = ux * c + vx * s, ny = uy * c + vy * s, nz = uz * c + vz * s; X.p.push(p[0] + nx * rr, p[1] + ny * rr, p[2] + nz * rr); X.n.push(nx, ny, nz); X.a.push(0.9); X.k.push(kd); }
      if (i) for (let j = 0; j < seg; j++) { const a = base + (i - 1) * seg + j, b = base + (i - 1) * seg + (j + 1) % seg; X.i.push(a, b, a + seg, b, b + seg, a + seg); }
    });
  };
  const disc = (x, y, z, r, h, kd) => {
    const base = N + X.p.length / 3, S = 14; X.p.push(x, y, z + h * 0.7); X.n.push(0, 0, 1); X.a.push(1); X.k.push(kd);
    for (const [rr, zz, nz] of [[0.72, h * 0.7, 0.9], [0.8, h, 0.8], [1, h * 0.7, 0.4], [1, 0, 0]]) for (let j = 0; j < S; j++) { const a = j / S * 2 * PI; X.p.push(x + cos(a) * r * rr, y + sin(a) * r * rr, z + zz); const k = sqrt(1 - nz * nz); X.n.push(cos(a) * k, sin(a) * k, nz); X.a.push(0.95); X.k.push(kd); }
    for (let j = 0; j < S; j++) { const b = (j + 1) % S; X.i.push(base, base + 1 + j, base + 1 + b); for (let q = 0; q < 3; q++) { const a0 = base + 1 + q * S; X.i.push(a0 + j, a0 + S + j, a0 + b, a0 + b, a0 + S + j, a0 + S + b); } }
  };
  if (o.hood) for (const s of [-1, 1]) {
    const L = s < 0 ? 0.235 : 0.215, pts = [], x0 = 0.036 * s;
    for (let i = 0; i <= 14; i++) { const t = i / 14, y = -0.028 - t * L, x = x0 * (1 + 0.25 * sin(t * 3)) + s * 0.004 * sin(t * 7); pts.push([x, y, front(x, y) + (i === 0 ? -0.004 : 0.0052)]); }
    tube(pts, 0.0042, 2, 8);
    const e = pts[14], m = pts[13]; tube([[e[0], e[1] + 0.016, m[2]], [e[0], e[1] - 0.001, e[2]], [e[0], e[1] - 0.004, e[2]]], 0.0056, 3, 8, 1);
    disc(x0, -0.026, front(x0, -0.026) - 0.001, 0.0085, 0.0028, 3);
  }
  if (o.buttons) for (let i = 0; i < 6; i++) { const y = -0.04 - i * 0.108; disc(0.004, y, front(0.004, y) - 0.001, 0.0105, 0.0042, 4); }
  if (o.pocket === 'flap') for (const s of [-1, 1]) for (const [x, y] of [[0.12, -0.283], [0.135, -0.513]]) disc(x * s, y, front(x * s, y) - 0.001, 0.0085, 0.0034, o.buttons ? 4 : 3);
  if (o.zip) { const y = o.hood ? -0.06 : -0.02, z = front(0, y); disc(0, y, z - 0.001, 0.007, 0.006, 3); tube([[0, y - 0.004, z + 0.006], [0.001, y - 0.03, front(0, y - 0.03) + 0.005], [0.001, y - 0.038, front(0, y - 0.038) + 0.005]], 0.0036, 3, 6, 1); }
  const join = (A, b, T2) => { const r = new T2(A.length + b.length); r.set(A); r.set(b, A.length); return r; };
  const tot = N + X.p.length / 3;
  return { pos: join(pos, X.p, Float32Array), nor: join(nor, X.n, Float32Array), ao: join(ao, X.a, Float32Array), kind: join(kind, X.k, Float32Array), index: join(Q, X.i, tot > 65535 ? Uint32Array : Uint16Array) };
}
