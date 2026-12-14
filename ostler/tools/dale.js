// The dale behind the last scene, rendered once and saved to tex/. Every layer is x-parallel, so it repeats without a seam.
import { THREE, darkroom, dome, R, cvs } from './render.js';
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
export const SUN = V(0.62, 0.20, -0.75).normalize();

/* ---- sky and fells: a height field marched one column at a time ---- */
export const NOISE = `
float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p, float per){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.-15.)+10.); float a = mod(i.x, per), b = mod(i.x + 1., per); return mix(mix(h1(vec2(a, i.y)), h1(vec2(b, i.y)), f.x), mix(h1(vec2(a, i.y + 1.)), h1(vec2(b, i.y + 1.)), f.x), f.y); }
float fbm(vec2 p, float per, int n){ float s = 0., a = .5; for (int i = 0; i < 12; i++) { if (i >= n) break; s += a * vn(p, per); p = p * 2. + vec2(0., 17.3); per *= 2.; a *= .5; } return s; }
`;
const SKY = `${NOISE}
uniform vec2 R; varying vec2 v;
float cloud(vec2 q, float o){ q += vec2(fbm(q * .7 + 3., 512., 4), fbm(q * .7 + 9., 512., 4)) * .9; return fbm(q + o, 512., 9); }
void main(){
  float az = (v.x - .5) * 1.25, e = (v.y - .18) * .62;                       // radians
  vec2 s = vec2(.262, .118); float d = length((vec2(az, e) - s) * vec2(1., 1.35)), dd = length(vec2(az, e) - s);
  vec3 k = mix(vec3(1.00, .74, .42), vec3(.96, .66, .52), smoothstep(.0, .10, e)); k = mix(k, vec3(.68, .60, .70), smoothstep(.06, .24, e)); k = mix(k, vec3(.40, .48, .68), smoothstep(.17, .48, e));
  k = mix(k, k * vec3(.86, .88, 1.02), smoothstep(.1, -.6, az));
  float pers = 1. / (max(e, -.02) + .075); vec2 q = vec2(az * pers * 1.15 + 40., pers * .9);
  float n = cloud(q * vec2(.55, 1.5), 2.), n2 = cloud(q * vec2(.55, 1.5) + vec2(.10, -.16), 2.), c = smoothstep(.47, .66, n), lit = clamp((n - n2) * 8. + .5, 0., 1.);
  vec3 base = mix(vec3(.42, .38, .50), vec3(.74, .47, .46), smoothstep(.35, .0, e)), glow = mix(vec3(1.18, .80, .60), vec3(1.4, 1.02, .58), exp(-d * 5.)); vec3 cc = mix(base, glow, lit * (.55 + .5 * exp(-d * 3.)));
  k = mix(k, cc, c * .94 * smoothstep(-.005, .09, e));
  float wisps = smoothstep(.45, .85, cloud(q * vec2(.16, 2.6) + 20., 5.)); k = mix(k, mix(vec3(1.0, .80, .66), vec3(.82, .74, .82), smoothstep(.1, .4, e)), wisps * .34);
  k += vec3(1.0, .66, .30) * (.42 * exp(-d * 7.) + .5 * exp(-d * 22.)) ; k += vec3(1.3, 1.15, .8) * smoothstep(.0125, .0105, dd) * 2. + vec3(1., .8, .5) * exp(-d * 90.) * .9;
  k = 1. - exp(-k * 2.5); k = mix(vec3(dot(k, vec3(.3, .6, .1))), k, 1.12); k += (h1(gl_FragCoord.xy * .37) - .5) / 110.; gl_FragColor = vec4(k, 1.);
}`;
// k 0 far fells, 1 the near side of the valley
const FELL = `${NOISE}
uniform vec2 R; uniform float P, Z0, Z1, E0, E1, H, K; uniform vec3 L; uniform vec2 J; uniform int MODE; varying vec2 v;
float h(vec2 p){ float u = p.x / P, z = p.y; if (K < .5) { float r = 1. - abs(vn(vec2(u * 5., z / 1500. + 2.), 5.) * 2. - 1.), b = fbm(vec2(u * 9., z / 520.), 9., 9); float rise = smoothstep(900., 3900., z); return rise * (95. + 250. * r * r * .9 + 150. * b) + 46. * b - 30. + rise * 16. * (abs(fract(b * 9.) - .5)); }
  float b = fbm(vec2(u * 5., z / 190.), 5., 8), c = vn(vec2(u * 3., z / 330. + 7.), 3.); return -22. + smoothstep(110., 620., z) * (24. + 22. * c) + 22. * b + 1.2 * fbm(vec2(u * 80., z / 10.), 80., 4); }
vec3 nrm(vec2 p, float e){ return normalize(vec3(h(p - vec2(e, 0.)) - h(p + vec2(e, 0.)), 2. * e, h(p - vec2(0., e)) - h(p + vec2(0., e)))); }
// fields: cells with a wall on each edge
vec3 field(vec2 p){ float nx = K < .5 ? 16. : 6., sz = P / nx; vec2 q = vec2(p.x / P * nx, p.y / (sz * 1.35)); q.y += .4 * sin(q.x * 6.2832 / nx * 3.); vec2 i = floor(q), f = fract(q); float m = 9., id = 0.; vec2 mr, g0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), c = vec2(mod(i.x + g.x, nx), i.y + g.y), o = .5 + .36 * (vec2(h1(c + 3.), h1(c + 41.)) * 2. - 1.), r = g + o - f; float d = dot(r, r); if (d < m) { m = d; mr = r; g0 = g; id = h1(c + 7.); } }
  float w = 9.; for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 g = g0 + vec2(x, y), c = vec2(mod(i.x + g.x, nx), i.y + g.y), o = .5 + .36 * (vec2(h1(c + 3.), h1(c + 41.)) * 2. - 1.), r = g + o - f; if (dot(mr - r, mr - r) > .0001) w = min(w, dot(.5 * (mr + r), normalize(r - mr))); } return vec3(w * sz, id, 0.); }
void main(){
  vec2 uv = v + J / R; float x = uv.x * P, e = mix(E0, E1, uv.y); vec2 dir = vec2(cos(e), sin(e)); float t = Z0, dt, y; bool hit = false; float pt = t;
  for (int i = 0; i < 900; i++) { y = H + dir.y / dir.x * t; float g = h(vec2(x, t)); if (y < g) { hit = true; break; } pt = t; t += max((y - g) * .35, t * .0012); if (t > Z1) break; }
  if (!hit) { gl_FragColor = vec4(0.); return; } for (int i = 0; i < 9; i++) { float m = .5 * (pt + t); if (H + dir.y / dir.x * m < h(vec2(x, m))) t = m; else pt = m; }
  vec2 p = vec2(x, t); float y0 = h(p), ep = t * .0011; vec3 n = nrm(p, ep), N = nrm(p, ep * 9.); float sl = 1. - N.y;
  if (MODE == 1) { gl_FragColor = vec4(t / 5000., y0 / 500. + .5, sl, 1.); return; }
  float sh = 1.; vec3 q = vec3(p.x, y0 + t * .0015, p.y); float s = t * .004; for (int i = 0; i < 70; i++) { vec3 r = q + L * s; float d = r.y - h(r.xz); sh = min(sh, clamp(.5 + 24. * d / s, 0., 1.)); if (sh < .01) break; s += max(d * .8, t * .004); if (s > 1600.) break; }
  vec3 F = field(p); float hi = K < .5 ? smoothstep(60., 170., y0) : 0., f1 = fbm(vec2(p.x / P * (K < .5 ? 60. : 60.), p.y / (K < .5 ? 60. : 14.)), 60., 6), f2 = fbm(vec2(p.x / P * 500., p.y / (P / 500.) * .5), 500., 4);
  vec3 grass = mix(vec3(.070, .118, .026), vec3(.135, .165, .042), F.y); grass = mix(grass, vec3(.19, .155, .065), step(.80, F.y) * .8); grass *= .72 + .56 * f1; grass = mix(grass, vec3(.16, .14, .07), smoothstep(.5, .8, f1) * .35);
  vec3 moor = mix(vec3(.120, .092, .050), vec3(.090, .108, .046), f1); moor = mix(moor, vec3(.105, .058, .066), smoothstep(.45, .62, fbm(vec2(p.x / P * 30., p.y / 90.), 30., 5)) * .7); vec3 c = mix(grass, moor, hi); c = mix(c, vec3(.16, .15, .14), smoothstep(.22, .42, sl + (f2 - .5) * .3) * .75); c *= .72 + .56 * f2;
  float ww = K < .5 ? 2.6 : .75, wall = (1. - smoothstep(ww, ww * 1.7, F.x)) * (1. - hi * .7), wsh = (1. - smoothstep(ww * 1.5, ww * 4.5, F.x)) * (1. - hi); c = mix(c * (1. - .45 * wsh), vec3(.17, .16, .145) * (.6 + .8 * f2), wall * .85);
  float ndl = max(0., dot(n, L)), wrap = clamp(dot(N, L) * .5 + .5, 0., 1.); vec3 lit = c * ((K < .5 ? .62 : .80) * vec3(3.9, 2.35, 1.15) * ndl * sh + vec3(.40, .46, .70) * (.35 + .65 * n.y) * .85 + vec3(.55, .34, .16) * wrap * .5); lit += c * vec3(2.2, 1.7, .5) * sh * pow(wrap, 5.) * .35;
  float fog = 1. - exp(-t / (K < .5 ? 3400. : 1700.)), low = exp(-max(0., y0 + (K < .5 ? 10. : 26.)) / (K < .5 ? 42. : 12.)); float mist = low * smoothstep(K < .5 ? 700. : 160., K < .5 ? 1900. : 640., t) * (.35 + .9 * fbm(vec2(p.x / P * 12., p.y / 400.), 12., 5)); vec3 fc = mix(vec3(.60, .46, .50), vec3(1.02, .72, .46), smoothstep(-.2, .9, .5 + .5 * sin((uv.x) * 6.2832))); fc = K < .5 ? mix(vec3(.150, .135, .185), vec3(.36, .235, .200), smoothstep(-.02, .11, e)) : vec3(.235, .165, .135); fc = mix(fc, vec3(.80, .50, .27), mist * .6);
  lit = mix(lit, fc, clamp(fog + mist * .8, 0., .93)); lit = 1. - exp(-lit * 1.45); lit = pow(lit, vec3(1. / 2.2)); lit = mix(vec3(dot(lit, vec3(.3, .6, .1))), lit, 1.08); gl_FragColor = vec4(lit, 1.);
}`;
const gl = {};
export function plate(w, h, frag, uniforms, n = 1) {
  const c = document.createElement('canvas'), g = gl.r ||= new THREE.WebGLRenderer({ canvas: gl.c = c, alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: true, antialias: false }); g.setSize(w, h, false); const u = { R: { value: new THREE.Vector2(w, h) }, J: { value: new THREE.Vector2() }, ...uniforms }, m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: frag, blending: THREE.NoBlending, depthTest: false }), s = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q);
  const acc = new Float32Array(w * h * 4), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), out = cvs(w, h, () => {}), x = out.getContext('2d', { willReadFrequently: true }), T = 256;
  for (let i = 0; i < n; i++) { u.J.value.set(n > 1 ? ((i % 3) + 0.5) / 3 - 0.5 : 0, n > 1 ? (Math.floor(i / 3) + 0.5) / Math.ceil(n / 3) - 0.5 : 0); g.setScissorTest(true); g.autoClear = false; for (let a = 0; a < w; a += T) { g.setScissor(a, 0, T, h); g.render(s, cam); g.getContext().finish(); } g.setScissorTest(false); x.clearRect(0, 0, w, h); x.drawImage(gl.c, 0, 0); const d = x.getImageData(0, 0, w, h).data; for (let k = 0; k < d.length; k += 4) { const A = d[k + 3]; acc[k] += d[k] * A; acc[k + 1] += d[k + 1] * A; acc[k + 2] += d[k + 2] * A; acc[k + 3] += A; } }
  const d = x.createImageData(w, h); for (let k = 0; k < acc.length; k += 4) { const A = acc[k + 3] || 1; d.data[k] = acc[k] / A; d.data[k + 1] = acc[k + 1] / A; d.data[k + 2] = acc[k + 2] / A; d.data[k + 3] = acc[k + 3] / n; } x.putImageData(d, 0, 0); return out;
}
export const sky = (w = 2048, h = 1024) => plate(w, h, SKY, {});
export const FAR = { P: 2400, Z0: 700, Z1: 5600, E0: -0.030, E1: 0.115, H: 30, K: 0 }, MID = { P: 400, Z0: 95, Z1: 900, E0: -0.065, E1: 0.065, H: 9, K: 1 };
const uni = (o, mode) => ({ ...Object.fromEntries(['P', 'Z0', 'Z1', 'E0', 'E1', 'H', 'K'].map((k) => [k, { value: o[k] }])), L: { value: V(0.72, 0.30, 0.62).normalize() }, MODE: { value: mode } });
export const fells = (o, w = 4096, h = 490) => ({ c: plate(w, h, FELL, uni(o, 0), 6), d: plate(w, h, FELL, uni(o, 1), 1) });

/* ---- trees: a trunk that forks, and leaves on the ends ---- */
export function tree(seed, { size = 9, wide = 1, leaf = '#5d6a24', low = 0.16, n = 20, leaves = 70000 } = {}) {
  const r = R(seed * 7919 + 13), g = new THREE.Group(), q = new THREE.Quaternion(), bark = new THREE.MeshStandardMaterial({ color: '#4a4036', roughness: 1 }), up = V(0, 1), lobes = [];
  const limb = (a, b, r0, r1) => { const mid = a.clone().lerp(b, 0.5).add(V((r() - 0.5) * 0.06, 0.02, (r() - 0.5) * 0.06).multiplyScalar(size)), m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, b), 10, r0, 7), bark), p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const t = Math.floor(i / 8) / 10, c = new THREE.QuadraticBezierCurve3(a, mid, b).getPoint(t), v = V(0, 0).fromBufferAttribute(p, i).sub(c).multiplyScalar(lerp(1, r1 / r0, t)).add(c); p.setXYZ(i, v.x, v.y, v.z); } m.geometry.computeVertexNormals(); m.castShadow = m.receiveShadow = true; g.add(m); return mid; };
  const fork = V((r() - 0.5) * 0.05, low + 0.12).multiplyScalar(size); limb(V(0, -0.2), fork, size * 0.036, size * 0.026);
  for (let i = 0; i < n; i++) { const y = (i + 0.5) / n, a = i * 2.4 + r(), R0 = Math.sin(Math.pow(lerp(0.10, 0.93, y), 0.72) * Math.PI) * 0.36 * wide * (0.8 + r() * 0.35), c = V(Math.cos(a) * R0, lerp(low + 0.10, 0.88, y) + (r() - 0.5) * 0.05, Math.sin(a) * R0).multiplyScalar(size), k = size * (0.10 + r() * 0.075) * (1.15 - y * 0.35); lobes.push([c, k]); limb(fork.clone().lerp(V(0, size * 0.6), y * 0.6), c, size * 0.0065, size * 0.002); }
  for (let i = 0; i < 5; i++) lobes.push([V((r() - 0.5) * 0.22 * wide, low + 0.2 + i * 0.11, (r() - 0.5) * 0.2).multiplyScalar(size), size * 0.15]);
  for (let i = 0; i < n * 2; i++) { const [c, k] = lobes[Math.floor(r() * n)], d = V(r() - 0.5, r() - 0.35, r() - 0.5).normalize(); lobes.push([c.clone().addScaledVector(d, k * 0.95), k * (0.35 + r() * 0.35)]); }
  const lg = new THREE.PlaneGeometry(1, 0.55, 2, 2), p = lg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setXYZ(i, x, y * (1 - Math.abs(x) * 1.5), Math.abs(y) * 0.5); } lg.computeVertexNormals(); const im = new THREE.InstancedMesh(lg, new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.75, side: THREE.DoubleSide, emissive: '#39400f', emissiveIntensity: 0.13 }), leaves), o = new THREE.Object3D(), a = new THREE.Color(leaf), b = new THREE.Color('#a7922f'), c = new THREE.Color(), W = lobes.map(([, k]) => k * k), T = W.reduce((x, y) => x + y); let j = 0, acc = W[0] / T;
  for (let i = 0; i < leaves; i++) { while (i / leaves > acc && j < lobes.length - 1) acc += W[++j] / T; const [e, k] = lobes[j], d = V(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), u = Math.pow(r(), 0.32) * (1 + (r() - 0.5) * 0.22); o.position.copy(e).addScaledVector(d, k * u); o.position.y -= k * 0.15 * (1 - d.y); o.rotation.set(r() * 6, r() * 6, r() * 6); o.scale.setScalar(size * (0.008 + r() * 0.007)); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.copy(a).lerp(b, r() * r() * 0.5).multiplyScalar(0.6 + r() * 0.7)); }
  im.castShadow = im.receiveShadow = true; im.frustumCulled = false; g.add(im); let h = 0, w = 0; for (const [c, k] of lobes) { h = Math.max(h, c.y + k * 1.15); w = Math.max(w, Math.abs(c.x) + k * 1.15); } g.userData = { h, w }; return g;
}
const DAWN = (n, sun = 5.2) => dome(n, '#a9b6dc', '#c79a7c', 7, { dir: SUN, color: '#ffb56a', power: sun, n: 26, soft: 0.10 });
// a picture of one tree on its own
export function sprite(t, H = 512) { const { h, w } = t.userData, W = Math.ceil(H * (w * 2) / (h + 0.2)), s = new THREE.Scene(); s.add(t); const cam = new THREE.OrthographicCamera(-w, w, h, -0.2, 0.1, 200); cam.position.set(0, 0, 60); const d = darkroom(W, H); d.shoot(s, cam, DAWN(54, 7), { box: { c: V(0, h / 2), r: Math.max(h, w) * 0.8 }, ex: 1.05, size: 2048 }); const c = cvs(W, H, (x) => x.drawImage(d.c, 0, 0)); d.c.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext(); return c; }
// set trees out on a layer, furthest first, each with the air in front of it
export function plant(layer, o, sprites, list) {
  const { c, d } = layer, W = c.width, H = c.height, x = c.getContext('2d'), D = d.getContext('2d').getImageData(0, 0, W, H).data, ppm = W / o.P, ez = (px, py) => D[(py * W + (px % W)) * 4] / 255 * 5000;
  const spots = []; for (const t of list) { const px = Math.floor(t.x * W); let best = -1, e = 1e9; for (let y = 0; y < H; y++) { const k = (y * W + px) * 4; if (!D[k + 3]) continue; const z = D[k] / 255 * 5000, q = Math.abs(z - t.z); if (q < e) { e = q; best = y; } } if (best > 0) spots.push({ ...t, px, y: best, z: t.z }); } spots.sort((a, b) => b.z - a.z); void ez;
  const tmp = cvs(8, 8, () => {}), q = tmp.getContext('2d'); for (const s of spots) { const im = sprites[s.k], vh = s.h / s.z / (o.E1 - o.E0) * H, vw = vh * im.width / im.height, fog = 1 - Math.exp(-s.z / (o.K ? 1700 : 3000)); tmp.width = Math.max(2, Math.ceil(vw)); tmp.height = Math.max(2, Math.ceil(vh)); q.imageSmoothingQuality = 'high'; q.drawImage(im, 0, 0, tmp.width, tmp.height); q.globalCompositeOperation = 'source-atop'; q.fillStyle = `rgba(${o.K ? "112,88,76" : "104,86,96"},${(fog * 0.8 + (s.mist || 0)).toFixed(3)})`; q.fillRect(0, 0, tmp.width, tmp.height); q.globalCompositeOperation = 'source-over';
    for (const k of [-W, 0, W]) { const a = s.px + k; x.fillStyle = `rgba(20,24,18,${0.34 * (1 - fog)})`; x.beginPath(); x.ellipse(a - vw * 0.16, s.y, vw * 0.42, Math.max(1, vh * 0.035), 0, 0, 7); x.save(); x.globalCompositeOperation = 'source-atop'; x.fill(); x.restore(); x.drawImage(tmp, a - vw / 2, s.y - vh + vh * 0.02); } }
  return c;
}
void clamp; void lerp; 
