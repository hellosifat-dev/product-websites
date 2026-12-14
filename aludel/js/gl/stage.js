// The one renderer. A page hands it a list of views each frame (a rectangle, a landscape, some bottles, maybe a spray).
import * as THREE from '../../vendor/three.min.js';
import { QUAD, LAND, BLUR, STONE, BACK, SOLIDV, GLASS, METAL, MISTV, MISTF } from './shaders.js';
import { SCENTS } from '../data.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), U = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { value: v }]));
const raw = (vs, fs, u, x = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vs, fragmentShader: fs, uniforms: U(u), ...x });
const FOV = 24, DIST = 9, SPAN = 2 * DIST * Math.tan(FOV * Math.PI / 360), TALL = 3.42; // world height of a view, and of a whole bottle
export const BASE = -1.5;
const LIFT = [0.62, 0.12, 0.74, -0.62]; // how much pale air sits in front of each landscape, so the words stay readable

// the outline of an aludel: two gourds, one on the other
const OUT = [[0, -1.5], [0.42, -1.5], [0.62, -1.495], [0.8, -1.42], [0.95, -1.24], [1.03, -0.98], [1.03, -0.72], [0.93, -0.46], [0.74, -0.24], [0.55, -0.08], [0.455, 0.06], [0.47, 0.2], [0.58, 0.36], [0.665, 0.55], [0.655, 0.76], [0.54, 0.95], [0.36, 1.1], [0.235, 1.2], [0.2, 1.28], [0.2, 1.36]];
const curve = (pts, n) => new THREE.SplineCurve(pts.map(p => new THREE.Vector2(...p))).getPoints(n).map(p => new THREE.Vector2(Math.max(0, p.x), p.y));
const lathe = (pts, n, seg) => new THREE.LatheGeometry(curve(pts, n), seg);

function profileTexture() {
  const c = curve(OUT, 900), n = 512, d = new Uint16Array(n * 4);
  for (let i = 0; i < n; i++) { const y = (i + 0.5) / n * 3.2 - 1.6; let r = 0; if (y >= BASE) { let j = 1; while (j < c.length - 1 && c[j].y < y) j++; const a = c[j - 1], b = c[j], t = b.y > a.y ? clamp((y - a.y) / (b.y - a.y)) : 1; r = a.x + (b.x - a.x) * t; if (y < -1.494) r = Math.max(r, 0.6); } d[i * 4] = THREE.DataUtils.toHalfFloat(r); d[i * 4 + 3] = 15360; }
  const t = new THREE.DataTexture(d, n, 1, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
function noiseTexture(n = 48) {
  const d = new Uint8Array(n * n * n), out = new Float32Array(n * n * n); let lo = 9, hi = -9, seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const [g, a] of [[4, 0.55], [8, 0.3], [16, 0.15]]) {
    const L = Float32Array.from({ length: g * g * g }, rnd), ax = Array.from({ length: n }, (_, i) => { const f = i / n * g, k = Math.floor(f), t = f - k; return [k % g, (k + 1) % g, t * t * (3 - 2 * t)]; });
    for (let z = 0, o = 0; z < n; z++) { const [z0, z1, tz] = ax[z]; for (let y = 0; y < n; y++) { const [y0, y1, ty] = ax[y], A = (z0 * g + y0) * g, B = (z0 * g + y1) * g, C = (z1 * g + y0) * g, D = (z1 * g + y1) * g; for (let x = 0; x < n; x++, o++) { const [x0, x1, tx] = ax[x], m = (p, q, t) => p + (q - p) * t; out[o] += a * m(m(m(L[A + x0], L[A + x1], tx), m(L[B + x0], L[B + x1], tx), ty), m(m(L[C + x0], L[C + x1], tx), m(L[D + x0], L[D + x1], tx), ty), tz); } } }
  }
  for (const v of out) { if (v < lo) lo = v; if (v > hi) hi = v; } for (let i = 0; i < d.length; i++) d[i] = (out[i] - lo) / (hi - lo) * 255;
  const t = new THREE.Data3DTexture(d, n, n, n); t.format = THREE.RedFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
function labelTexture(lines, small) {
  const c = document.createElement('canvas'); c.width = 1400; c.height = 800; const x = c.getContext('2d'); x.scale(2, 2); x.fillStyle = '#000'; x.fillRect(0, 0, 700, 400); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  const one = lines.length < 2; let px = one ? 130 : 138; x.font = `600 ${px}px "Grenze Gotisch"`; const wide = Math.max(...lines.map(l => x.measureText(l).width)); if (wide > 560) { px *= 560 / wide; x.font = `600 ${px}px "Grenze Gotisch"`; }
  lines.forEach((l, i) => x.fillText(l, 350, (one ? 220 : 150) + i * px * 0.86)); x.font = '500 31px "Alegreya Sans"'; x.fillText(small, 350, 356);
  x.fillRect(250, 305, 200, 2.5); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t;
}

// what one bottle is doing right now
export class Flask {
  constructor(look) { this.sx = 0; this.sz = 0; this.vx = 0; this.vz = 0; this.stir = 0; this.clock = Math.random() * 40; this.press = 0; this.cloud = 0; this.print = 1; this.lines = ['Aludel']; this.small = 'Évora, 50 ml'; this.set(look); this.cur = structuredClone(this.goal); }
  set(look) { const { w, lite, deep, glow, thick, level } = look; this.goal = { w, lite, deep, glow, thick, level: level ?? this.goal?.level ?? 0.6 }; if (look.lines) this.lines = look.lines; return this; }
  push(ax, az = 0) { this.vx += ax; this.vz += az; this.stir = Math.min(1.6, this.stir + Math.abs(ax) * 0.12 + Math.abs(az) * 0.12); }
  step(dt, ease = 3) {
    const slow = this.cur.w[1], k = 46 - 26 * slow, c = 2.2 + 5 * slow, d = Math.min(dt, 0.033);
    this.vx += (-k * this.sx - c * this.vx) * d; this.vz += (-k * this.sz - c * this.vz) * d; this.sx = clamp(this.sx + this.vx * d, -0.75, 0.75); this.sz = clamp(this.sz + this.vz * d, -0.5, 0.5);
    this.stir = Math.max(0, this.stir - dt * 0.6 * (0.4 + this.stir)); this.clock += dt * (1 + this.stir * 2.6); this.press += (0 - this.press) * Math.min(1, dt * 9);
    const t = Math.min(1, dt * ease), m = (a, b) => a + (b - a) * t, g = this.goal, q = this.cur; for (const n of ['w', 'lite', 'deep', 'glow']) q[n] = q[n].map((v, i) => m(v, g[n][i])); q.thick = m(q.thick, g.thick); q.level = m(q.level, g.level);
  }
  get busy() { return Math.abs(this.vx) + Math.abs(this.vz) > 0.01; }
}

export class Stage {
  constructor(canvas, { mobile = false } = {}) {
    Object.assign(this, { canvas, mobile, q: 1, slow: 0, good: 0, envs: [], labels: new Map(), words: new Map() });
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false }); r.autoClear = false; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.setClearColor(0x1F1838, 1);
    this.cam = new THREE.PerspectiveCamera(FOV, 1, 1, 30); this.cam.position.z = DIST; this.flat = new THREE.Camera();
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.quad);
    const V3 = () => new THREE.Vector3(), seg = mobile ? 72 : 120, env = { eA: null, eB: null, bA: null, bB: null, mx: 0, lod: 1 };
    this.back = raw(QUAD, BACK, { stn: null, prof: profileTexture(), bA: null, bB: null, mx: 0, asp: 1, tasp: 1.6, pan: 0, sill: 0, time: 0, sh: [0, 1, 2, 3].map(() => new THREE.Vector4()), sc: [0, 1, 2, 3].map(V3), stA: V3(), stB: V3(), lift: new THREE.Vector2() }, { depthTest: false, depthWrite: false });
    this.glass = raw(SOLIDV, GLASS, { ...env, cam: V3(), rot: new THREE.Matrix3(), prof: profileTexture(), label: null, nz: noiseTexture(), time: 0, level: 0, cloud: 0, print: 0, thick: 1, steps: mobile ? 14 : 30, w: new THREE.Vector4(), surf: V3(), lite: V3(), deep: V3(), glow: V3(), pr: V3() });
    this.metal = raw(SOLIDV, METAL, { ...env, cam: V3(), rot: new THREE.Matrix3(), tint: new THREE.Vector3(1.0, 0.86, 0.62) });
    const g = this.group = new THREE.Group(); this.body = new THREE.Mesh(lathe(OUT, mobile ? 70 : 110, seg), this.glass);
    const collar = this.collar = new THREE.Mesh(lathe([[0.2, 1.27], [0.262, 1.275], [0.272, 1.31], [0.272, 1.5], [0.255, 1.535], [0.1, 1.54], [0.09, 1.54]], 40, 64), this.metal);
    this.cap = new THREE.Mesh(lathe([[0.085, 1.5], [0.085, 1.61], [0.19, 1.625], [0.225, 1.67], [0.225, 1.8], [0.2, 1.87], [0.12, 1.905], [0, 1.915]], 44, 64), this.metal);
    this.cap.add(this.hole = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 8), raw(SOLIDV, 'precision highp float;out vec4 o;void main(){o=vec4(.12,.09,.12,1.);}', {}))); this.hole.position.set(0, 1.74, 0.222);
    g.add(this.body, collar, this.cap); this.gs = new THREE.Scene(); this.gs.add(g); for (const m of [this.body, collar, this.cap, this.hole]) m.frustumCulled = false;
    this.mist = raw(MISTV, MISTF, { age: 0, m: 0, time: 0, size: 2, dpr: 1, loose: 0, vw: 1, box: new THREE.Vector4(), noz: new THREE.Vector2(), asp: new THREE.Vector2(1, 1), ca: V3(), cb: V3(), fade: 1 }, { transparent: true, depthTest: false, depthWrite: false });
    this.pts = new THREE.Points(new THREE.BufferGeometry(), this.mist); this.pts.frustumCulled = false; this.ps = new THREE.Scene(); this.ps.add(this.pts);
    this.inv = new THREE.Matrix4(); this.m4 = new THREE.Matrix4(); this.v = V3(); this.resize();
  }
  async ready(first = 0) {
    await Promise.all([document.fonts.load('600 80px "Grenze Gotisch"'), document.fonts.load('500 30px "Alegreya Sans"')]).catch(() => {});
    this.slab(); this.env(first); this.body.material.uniforms.label.value = this.label(['Aludel'], '');
    if (this.r.compileAsync) await this.r.compileAsync(this.gs, this.cam).catch(() => {});
  }
  // the slab is drawn once, then read like any picture
  slab() {
    const n = this.mobile ? 512 : 1024, t = new THREE.WebGLRenderTarget(n, n, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8 });
    this.r.setPixelRatio(1); const m = raw(QUAD, STONE, {}, { depthTest: false }); this.pass(m, t); m.dispose(); this.r.setPixelRatio(this.dpr); this.r.setSize(this.W, this.H, false); this.back.uniforms.stn.value = t.texture;
  }
  resize(w = innerWidth, h = innerHeight) { this.W = w; this.H = h; this.dpr = Math.min(devicePixelRatio || 1, this.mobile ? 1.5 : 1.75) * this.q; this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); }
  pass(mat, target) { const r = this.r, q = this.quad; q.material = mat; r.setRenderTarget(target); r.setScissorTest(false); if (target) r.setViewport(0, 0, target.width, target.height); r.render(this.qs, this.flat); r.setRenderTarget(null); }
  env(i) {
    if (this.envs[i]) return this.envs[i];
    const T = (w, h, mip) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: mip, minFilter: mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.MirroredRepeatWrapping, wrapT: THREE.MirroredRepeatWrapping });
    this.r.setPixelRatio(1); const k = this.mobile ? 0.75 : 1, e = T(1280 * k, 800 * k, true), tmp = T(720 * k, 450 * k, false), b = T(720 * k, 450 * k, false);
    const a = this.land ||= raw(QUAD, LAND, { k: 0, asp: 1.6 }, { depthTest: false }), l = this.blur ||= raw(QUAD, BLUR, { a: null, r: 0.03, asp: 1.6 }, { depthTest: false });
    a.uniforms.k.value = i; a.uniformsNeedUpdate = true; this.pass(a, e); l.uniforms.a.value = e.texture; l.uniforms.r.value = 0.034; l.uniformsNeedUpdate = true; this.pass(l, tmp); l.uniforms.a.value = tmp.texture; l.uniforms.r.value = 0.017; l.uniformsNeedUpdate = true; this.pass(l, b); l.uniforms.a.value = b.texture; l.uniforms.r.value = 0.009; l.uniformsNeedUpdate = true; this.pass(l, tmp); l.uniforms.a.value = tmp.texture; l.uniforms.r.value = 0.005; l.uniformsNeedUpdate = true; this.pass(l, b);
    tmp.dispose(); this.r.setPixelRatio(this.dpr); this.r.setSize(this.W, this.H, false); return this.envs[i] = { e: e.texture, b: b.texture };
  }
  label(lines, small) { const k = lines.join('|') + small; if (!this.labels.has(k)) { if (this.labels.size > 14) { const [o, t] = this.labels.entries().next().value; t.dispose(); this.labels.delete(o); } this.labels.set(k, labelTexture(lines, small)); } return this.labels.get(k); }
  // sets = three lists of lines; the grains know their place in each
  script(key, sets, { align = 'center', font = 600 } = {}) {
    if (this.words.has(key)) return this.words.get(key);
    const n = this.mobile ? 7000 : 15000, g = new THREE.BufferGeometry(), c = document.createElement('canvas'), W = c.width = 900, Hh = c.height = 450, x = c.getContext('2d', { willReadFrequently: true });
    sets.forEach((lines, k) => {
      x.clearRect(0, 0, W, Hh); x.textAlign = align; x.textBaseline = 'middle'; let px = 210; const f = () => { x.font = `${font} ${px}px "Grenze Gotisch"`; }; f(); const wide = Math.max(...lines.map(l => x.measureText(l).width)); px = Math.min(px * (W - 20) / wide, Hh / (lines.length * 0.92) * 0.98, 300); f();
      lines.forEach((l, i) => x.fillText(l, align === 'left' ? 8 : W / 2, Hh / 2 + (i - (lines.length - 1) / 2) * px * 0.88));
      const d = x.getImageData(0, 0, W, Hh).data, on = []; for (let yy = 0; yy < Hh; yy += 2) for (let xx = 0; xx < W; xx += 2) if (d[(yy * W + xx) * 4 + 3] > 120) on.push(xx, yy);
      const a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const j = (Math.random() * on.length / 2 | 0) * 2; a[i * 2] = (on[j] + Math.random() * 2) / W - 0.5; a[i * 2 + 1] = 0.5 - (on[j + 1] + Math.random() * 2) / Hh; } g.setAttribute('a' + k, new THREE.BufferAttribute(a, 2));
    });
    g.setAttribute('s', new THREE.BufferAttribute(Float32Array.from({ length: n * 4 }, Math.random), 4)); g.setAttribute('position', g.getAttribute('a0')); g.drawRange.count = n; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 9); this.words.set(key, g); return g;
  }
  render(views, time) {
    const r = this.r, dpr = this.dpr; r.setRenderTarget(null); r.setScissorTest(true);
    for (const v of views) {
      let [x, y, w, h] = v.rect; const pad = v.pad || 0; if (y > this.H || y + h < 0 || x > this.W || x + w < 0) continue;
      const sy = Math.max(0, y - pad), ey = Math.min(this.H, y + h + pad), sx = Math.max(0, x), ex = Math.min(this.W, x + w); r.setScissor(sx, this.H - ey, ex - sx, ey - sy); r.setViewport(x, this.H - y - h, w, h); r.clearDepth();
      const A = this.env(v.env[0]), B = this.env(v.env[1]), mx = clamp(v.env[2]), b = this.back.uniforms; b.bA.value = A.b; b.bB.value = B.b; b.mx.value = mx; b.asp.value = w / h; b.pan.value = v.pan || 0; b.sill.value = v.sill || 0; b.time.value = time % 60; b.stA.value.set(...SCENTS[v.env[0]].stone); b.stB.value.set(...SCENTS[v.env[1]].stone); b.lift.value.set(LIFT[v.env[0]], LIFT[v.env[1]]);
      for (let i = 0; i < 4; i++) { const f = v.flasks?.[i], s = b.sh.value[i]; if (!f || f.hide) { s.set(0, 0, 0, 0); continue; } s.set(f.x / w, 1 - f.y / h, f.h / h * 0.32 * (f.lift ? 1 + f.lift : 1), 0); const q = f.st.cur, e = q.level * (1 - (f.lift || 0)); b.sc.value[i].set(q.lite[0] * e, q.lite[1] * e, q.lite[2] * e); }
      this.back.uniformsNeedUpdate = true; this.quad.material = this.back; r.render(this.qs, this.flat);
      this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
      for (const f of v.flasks || []) if (!f.hide) this.bottle(f, v, A, B, mx);
      if (v.mist && v.mist.age > 0) {
        const m = v.mist, u = this.mist.uniforms; this.pts.geometry = m.geo; u.age.value = m.age; u.m.value = m.m; u.time.value = time % 600; u.size.value = m.size || (this.mobile ? 2.1 : 2.4); u.dpr.value = dpr; u.loose.value = m.loose || 0; u.fade.value = m.fade ?? 1; u.asp.value.set(w / h, 1);
        u.box.value.set((m.box[0] + m.box[2] / 2) / w * 2 - 1, 1 - (m.box[1] + m.box[3] / 2) / h * 2, m.box[2] / w * 2, m.box[3] / h * 2); u.noz.value.set(m.noz[0] / w * 2 - 1, 1 - m.noz[1] / h * 2); u.ca.value.set(...m.ca); u.cb.value.set(...m.cb); this.mist.uniformsNeedUpdate = true; r.render(this.ps, this.flat);
      }
    }
    r.setScissorTest(false);
  }
  bottle(f, v, A, B, mx) {
    const [, , w, h] = v.rect, g = this.group, k = SPAN / h, s = f.h * k / TALL, st = f.st, c = st.cur;
    g.scale.setScalar(s); g.rotation.set(f.rx || 0, f.ry || 0, f.rz || 0, 'ZXY'); g.position.set((f.x - w / 2) * k, (h / 2 - f.y) * k - BASE * s, 0);
    if (f.rz || f.rx) { const p = this.v.set(0, BASE * s, 0).applyEuler(g.rotation); g.position.x -= p.x; g.position.y += BASE * s - p.y; }
    this.cap.position.y = -0.075 * st.press; this.cap.visible = this.collar.visible = !f.open; g.updateMatrixWorld(true);
    const inv = this.inv.copy(g.matrixWorld).invert(), gl = this.glass.uniforms, me = this.metal.uniforms, lod = Math.max(0, Math.log2(1280 / (f.h * 0.62 * this.dpr)) + 0.35);
    for (const u of [gl, me]) { u.cam.value.copy(this.cam.position).applyMatrix4(inv); u.rot.value.setFromMatrix4(this.m4.extractRotation(g.matrixWorld)); u.eA.value = A.e; u.eB.value = B.e; u.bA.value = A.b; u.bB.value = B.b; u.mx.value = mx; u.lod.value = lod; }
    const up = this.v.set(st.sx, 1, st.sz).normalize().applyMatrix4(this.m4.extractRotation(inv)); gl.surf.value.copy(up);
    gl.time.value = st.clock % 900; gl.level.value = -1.42 + c.level * 2.45; gl.cloud.value = st.cloud; gl.thick.value = c.thick; gl.w.value.set(...c.w); gl.lite.value.set(...c.lite); gl.deep.value.set(...c.deep); gl.glow.value.set(...c.glow); gl.pr.value.set(clamp(st.stir * 1.5, 0, 2), st.stir, 0); gl.print.value = st.print; gl.label.value = this.label(st.lines, st.small);
    this.glass.uniformsNeedUpdate = this.metal.uniformsNeedUpdate = true; this.r.render(this.gs, this.cam);
  }
  // steps the resolution down when frames are slow, and back up when there is room
  tune(ms) { this.slow = ms > 21 ? this.slow + 1 : Math.max(0, this.slow - 2); this.good = ms < 12 ? this.good + 1 : 0; if (this.slow > 24 && this.q > 0.5) { this.q = Math.max(0.5, this.q - 0.15); this.slow = 0; this.resize(this.W, this.H); } else if (this.good > 900 && this.q < 1) { this.q = Math.min(1, this.q + 0.1); this.good = 0; this.resize(this.W, this.H); } }
}
