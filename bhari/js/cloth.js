// One garment on one hanger: the sewn mesh, its cloth, its swing.
// A small sheet of particles (7 x 9) is simulated; the detailed mesh is bent by that sheet in the vertex shader.
import * as THREE from '../vendor/three.min.js';
import { ARM, SHORT } from './sew.js';

const NX = 7, NY = 9, W = 0.98, H = 0.74;           // particles, and the size of the sheet in metres
const UX = 19, UY = 25;                              // the same sheet, smoothed for the shader
const DX = W / (NX - 1), DY = H / (NY - 1);

/* ---------- meshes are sewn once per pattern ---------- */
const cache = new Map(), waiting = new Map(), team = []; let seq = 0;
export function pattern(o, res) {
  const key = JSON.stringify([o, res]);
  if (cache.has(key)) return cache.get(key);
  const p = new Promise((ok) => {
    const done = (m) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.nor, 3));
      g.setAttribute('aAo', new THREE.BufferAttribute(m.ao, 1)); g.setAttribute('aKind', new THREE.BufferAttribute(m.kind, 1));
      g.setIndex(new THREE.BufferAttribute(m.index, 1)); ok(g);
    };
    const here = () => import('./sew.js').then((s) => done(s.sew(o, res)));
    try {
      const size = Math.min(3, Math.max(1, (navigator.hardwareConcurrency || 4) - 1));
      if (team.length < size) {
        const w = new Worker(new URL('./cut.js', import.meta.url), { type: 'module' }); team.push(w);
        w.onmessage = (e) => { const f = waiting.get(e.data.id); waiting.delete(e.data.id); if (f) f(e.data.m); };
        w.onerror = () => { const all = [...waiting.values()]; waiting.clear(); all.forEach((f) => f(null)); };
      }
      const worker = team[seq % team.length];
      const id = ++seq; waiting.set(id, (m) => (m ? done(m) : here())); worker.postMessage({ id, o, res });
    } catch (err) { here(); }
  });
  cache.set(key, p); return p;
}

/* ---------- fabric ---------- */
let fuzz;
export function noiseTexture() {
  if (fuzz) return fuzz;
  const S = 256, d = new Uint8Array(S * S * 4); let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const a = new Float32Array(S * S); for (let i = 0; i < S * S; i++) a[i] = r();
  const blur = (src, n) => {
    let x = src;
    for (let k = 0; k < n; k++) { const o = new Float32Array(S * S); for (let y = 0; y < S; y++) for (let i = 0; i < S; i++) o[y * S + i] = (x[y * S + i] * 2 + x[y * S + (i + 1) % S] + x[y * S + (i + S - 1) % S] + x[((y + 1) % S) * S + i] + x[((y + S - 1) % S) * S + i]) / 6; x = o; }
    let lo = 9, hi = -9; for (const v of x) { lo = Math.min(lo, v); hi = Math.max(hi, v); } return x.map((v) => (v - lo) / (hi - lo));
  };
  const b1 = blur(a, 2), b2 = blur(a, 24), b3 = blur(a, 90);
  for (let i = 0; i < S * S; i++) { d[i * 4] = b1[i] * 255; d[i * 4 + 1] = b2[i] * 255; d[i * 4 + 2] = b3[i] * 255; d[i * 4 + 3] = 255; }
  fuzz = new THREE.DataTexture(d, S, S); fuzz.wrapS = fuzz.wrapT = THREE.RepeatWrapping; fuzz.magFilter = THREE.LinearFilter; fuzz.minFilter = THREE.LinearMipmapLinearFilter; fuzz.generateMipmaps = true; fuzz.anisotropy = 4; fuzz.needsUpdate = true;
  return fuzz;
}

const VERT = `
attribute float aAo; attribute float aKind;
uniform sampler2D uSheet; uniform float uFit; uniform float uNod;
varying vec3 vR; varying vec3 vRN; varying float vAo; varying float vKind;
vec3 shp(vec2 u){ return texture2D(uSheet, (u * vec2(${UX - 1}.0, ${UY - 1}.0) + 0.5) / vec2(${UX}.0, ${UY}.0)).xyz; }
void bend(vec3 p, vec3 n, out vec3 P, out vec3 Nn){
  if (p.y > -0.02) { float a = uNod * smoothstep(-0.02, 0.2, p.y); float c = cos(a), s = sin(a); p.yz = vec2(p.y * c - p.z * s, p.y * s + p.z * c); n.yz = vec2(n.y * c - n.z * s, n.y * s + n.z * c); }
  vec2 u = vec2(p.x / ${W} + 0.5, -p.y / ${H}); vec2 q = clamp(u, 0.0, 1.0); vec2 e = vec2(0.045);
  vec2 a0 = max(q - vec2(e.x, 0.0), 0.0), a1 = min(q + vec2(e.x, 0.0), 1.0), b0 = max(q - vec2(0.0, e.y), 0.0), b1 = min(q + vec2(0.0, e.y), 1.0);
  vec3 Tu = (shp(a1) - shp(a0)) / ((a1.x - a0.x) * ${W}); vec3 Tv = (shp(b0) - shp(b1)) / ((b1.y - b0.y) * ${H});
  vec3 No = normalize(cross(Tu, Tv));
  P = shp(q) + No * p.z * uFit + Tv * (q.y - u.y) * ${H} + Tu * (u.x - q.x) * ${W};
  Nn = normalize(normalize(Tu) * n.x + normalize(Tv) * n.y + No * n.z);
}`;

const FRAG = `
varying vec3 vR; varying vec3 vRN; varying float vAo; varying float vKind;
uniform vec3 uBody, uBody2, uTrim, uSleeve, uLining, uCord, uInk, uInkB; uniform float uDye, uWet, uFuzzy, uGlow, uRev, uInkOn;
uniform sampler2D uFz, uFront, uBack; uniform vec4 uRectF, uRectB, uCutA, uCutB; uniform vec2 uHasP;
float gBump; float gMetal; float gRough; float gPrint;
float groove(float d){ float w = fwidth(d) + 0.0011; return 1.0 - smoothstep(0.0, w, abs(d)); }
float stitch(float d, float along){ float w = fwidth(d) * 0.75 + 0.0007; float l = 1.0 - smoothstep(w * 0.5, w * 1.5, abs(abs(d) - 0.0058)); float f = fwidth(along) * 220.0; float dash = smoothstep(0.25 - f, 0.25 + f, abs(fract(along * 220.0) - 0.5) * 1.6); return l * mix(dash, 0.6, clamp(f * 2.0, 0.0, 1.0)); }
void cloth(inout vec3 col){
  vec3 p = vR; float ax = abs(p.x); bool fr = vRN.z > 0.0; vec2 q = fr ? p.xy : vec2(-p.x, p.y);
  float fz = texture2D(uFz, vec2(p.x + p.z * 0.7, p.y) * 9.0).r, fz2 = texture2D(uFz, vec2(p.x - p.z * 0.6, p.y) * 2.3 + 0.3).g, mel = texture2D(uFz, vec2(p.x + p.z, p.y) * 0.8).b;
  // dye climbs from the hem
  float climb = mix(-0.86, 0.5, uDye) + (fz2 - 0.5) * 0.10; vec3 base = mix(uBody, uBody2, smoothstep(climb + 0.012, climb - 0.012, p.y));
  float wetline = smoothstep(climb - 0.10, climb, p.y) * smoothstep(climb + 0.012, climb, p.y) * step(0.0005, uDye) * step(uDye, 0.999);
  base *= 1.0 - wetline * 0.45; col = base;
  gMetal = 0.0; gRough = 0.93; gBump = (fz - 0.5) * 0.00055 + (fz2 - 0.5) * 0.0012; gPrint = 0.0;
  vec2 B = uCutA.zw, C = uCutB.xy; float hasCuff = uCutB.z, hasHem = uCutB.w;
  float hole = ax - mix(0.196, 0.250, smoothstep(-0.05, -0.30, p.y)) - 0.004 * smoothstep(-0.30, -0.4, p.y);
  col = mix(col, uSleeve.x < -0.5 ? base : uSleeve, smoothstep(-0.0008, 0.0008, hole) * step(p.y, 0.0));
  float armv = step(-0.290, p.y) * step(p.y, -0.01);
  float g = groove(hole) * armv, st = stitch(hole, p.y) * armv * 0.6, rib = 0.0;
  vec2 d = normalize(C - B); float al = dot(vec2(ax, p.y) - B, d) / length(C - B); float ac = dot(vec2(ax, p.y) - B, vec2(-d.y, d.x));
  if (hasCuff > 0.5 && ax > 0.27) { float e = al - 0.775; rib = max(rib, smoothstep(-0.004, 0.004, e)); g = max(g, groove(e * 0.26)); if (e > 0.0) gBump += 0.0016 * sin((ac + p.z * 1.2) * 900.0) * smoothstep(0.0, 0.03, e); }
  if (hasHem > 0.5 && ax < 0.275 && p.y < -0.5) { float e = -0.632 - p.y; rib = max(rib, smoothstep(-0.001, 0.001, e)); g = max(g, groove(e)); st = max(st, stitch(e + 0.008, p.x) * 0.7); if (e > 0.0) gBump += 0.0018 * sin((p.x + p.z * 0.35 * sign(p.x)) * 800.0); }
  if (hasHem < 0.5 && p.y < -0.5 && ax < 0.28) st = max(st, stitch(p.y + 0.678, p.x) * 0.9);
  if (hasCuff < 0.5 && ax > 0.25) st = max(st, stitch((al - 0.9) * 0.2, p.x) * 0.8 * step(0.5, al));
  #ifdef RIBNECK
    if (p.y > -0.045 && ax < 0.12 && length(p.xz) < 0.115) { float e = length(vec2(p.x / 0.088, (p.z + 0.004) / 0.068)); float k = smoothstep(1.16, 1.13, e); rib = max(rib, k); if (k > 0.5) gBump += 0.0014 * sin(atan(p.x, p.z) * 110.0); g = max(g, groove((e - 1.15) * 0.07)); }
  #endif
  col = mix(col, uTrim.x < -0.5 ? col * 0.93 : uTrim, rib);
  float o = 1.0;
  #ifdef KANGA
    if (fr && p.y < -0.36 && p.y > -0.61) o = max(ax - mix(0.175, 0.105, smoothstep(-0.53, -0.385, p.y)), p.y + 0.385);
  #endif
  #ifdef PATCH
    if (fr) o = min(max(abs(ax - 0.138) - 0.078, abs(p.y + 0.515) - 0.092), p.x > 0.0 ? max(abs(p.x - 0.125) - 0.058, abs(p.y + 0.215) - 0.066) : 1.0);
  #endif
  #ifdef FLAP
    if (fr) o = min(max(abs(ax - 0.12) - 0.062, abs(p.y + 0.27) - 0.026), max(abs(ax - 0.135) - 0.074, abs(p.y + 0.50) - 0.026));
  #endif
  if (o < 0.1) { g = max(g, groove(o) * 0.85); st = max(st, stitch(o + 0.009, p.x + p.y) * step(o, 0.0) * 0.9); col *= 1.0 - 0.32 * smoothstep(0.016, 0.0, o) * step(0.0, o); }
  #ifdef PLACKET
    if (fr && p.y < 0.03) { float e = abs(p.x - 0.004) - 0.023; g = max(g, groove(p.x - 0.027)); st = max(st, stitch(e + 0.007, p.y) * step(e, 0.0)); }
  #endif
  #ifdef ZIPPED
    if (fr && p.y < 0.07 && ax < 0.03 && p.z > 0.03) { float m = smoothstep(0.0056, 0.0048, ax); float te = step(0.5, fract(p.y * 190.0 + step(0.0, p.x) * 0.5)) * step(ax, 0.0040); col = mix(col, mix(vec3(0.03), vec3(0.72, 0.70, 0.66), te), m); gMetal = m * te * 0.9; gRough = mix(gRough, 0.35, m * te); st = max(st, stitch(ax - 0.0135, p.y) * 0.8); g = max(g, groove(ax - 0.0065)); gBump += m * te * 0.0012; }
  #endif
  if (p.y > -0.12 && ax < 0.2 && ax > 0.09) g = max(g, groove(p.z + 0.004) * 0.6);
  #ifdef HOODED
    if (p.y > 0.0) { g = max(g, groove(p.x) * step(p.z, 0.07) * 0.7); st = max(st, stitch(p.x, p.y) * step(p.z, 0.06) * 0.5); }
    g = max(g, groove(p.y + 0.030 - p.z * 0.1) * step(ax, 0.12) * 0.8);
  #endif
  col *= 0.90 + 0.16 * mel; col *= 0.93 + 0.14 * fz;
  // screen print
  float inkA = 0.0; vec3 inkC = uInk;
  if (fr && uHasP.x > 0.5) { vec2 t = (p.xy - uRectF.xy) / uRectF.zw + 0.5; if (t.x > 0.0 && t.x < 1.0 && t.y > 0.0 && t.y < 1.0) inkA = texture2D(uFront, t).a; }
  if (!fr && uHasP.y > 0.5) { vec2 t = (q - uRectB.xy) / uRectB.zw + 0.5; if (t.x > 0.0 && t.x < 1.0 && t.y > 0.0 && t.y < 1.0) { inkA = texture2D(uBack, t).a * smoothstep(t.x - 0.012, t.x + 0.012, uRev * 1.06 - 0.02 + (fz - 0.5) * 0.02); inkC = uInkB; } }
  inkA *= uInkOn * (0.93 + 0.07 * smoothstep(0.3, 0.45, fz));
  if (vKind < 0.5) { col = mix(col, inkC * (0.96 + 0.08 * fz), inkA); gPrint = inkA; gRough = mix(gRough, 0.62, inkA); gBump = mix(gBump, gBump * 0.45 + 0.0005, inkA); }
  col *= 1.0 - g * 0.5; gBump -= g * 0.0016; col = mix(col, col * 1.35 + 0.035, st * 0.75); gBump += st * 0.0007;
  if (vKind > 0.5) {
    gPrint = 0.0;
    if (vKind < 1.5) { col = uLining * (0.86 + 0.2 * fz); gBump = (fz - 0.5) * 0.0016; }
    else if (vKind < 2.5) { col = uCord * (0.8 + 0.3 * step(0.5, fract(p.y * 160.0 + p.x * 160.0))); gBump = 0.0; }
    else if (vKind < 3.5) { col = vec3(0.78, 0.74, 0.68); gMetal = 1.0; gRough = 0.32; gBump = 0.0; }
    else { col = vec3(0.20, 0.12, 0.07) * (0.7 + 0.7 * fz2); gRough = 0.4; gBump = 0.0; }
  }
  col *= 1.0 - uWet * 0.52; gRough = mix(gRough, 0.42, uWet * (1.0 - gMetal));
}
vec3 bumpN(vec3 N, vec3 vp, float h, float face){ vec2 dh = vec2(dFdx(h), dFdy(h)); vec3 sx = dFdx(vp), sy = dFdy(vp); vec3 r1 = cross(sy, N), r2 = cross(N, sx); float det = dot(sx, r1) * face; vec3 gr = sign(det) * (dh.x * r1 + dh.y * r2); return normalize(abs(det) * N - gr); }
`;

const rgb = (hex) => new THREE.Color(hex);
const none = () => new THREE.Vector3(-1, 0, 0);
const blank = new THREE.DataTexture(new Uint8Array(4), 1, 1); blank.needsUpdate = true;

export class Garment {
  // spec: { cut: {sew options}, body, sleeve, trim, lining, cord, gsm }
  constructor(spec, { res = 0.0105, shadows = true } = {}) {
    this.spec = spec; this.group = new THREE.Group(); this.ready = false;
    this.roll = this.vr = this.pitch = this.vp = this.yaw = this.vy = this.yawTo = this.nod = this.vn = 0;
    this.pivot = new THREE.Vector3(); this.lastP = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.size = 1; this.gsm = spec.gsm || 450;
    this.hook = spec.cut.hood ? 0.43 : 0.20; this.wind = new THREE.Vector3(); this.free = false;
    const n = NX * NY; this.p = new Float32Array(n * 3); this.q = new Float32Array(n * 3); this.goal = new Float32Array(n * 3);
    this.sheet = new Float32Array(UX * UY * 4);
    this.tex = new THREE.DataTexture(this.sheet, UX, UY, THREE.RGBAFormat, THREE.FloatType); this.tex.magFilter = this.tex.minFilter = THREE.LinearFilter;
    const c = spec.cut;
    this.u = {
      uSheet: { value: this.tex }, uFit: { value: 1 }, uNod: { value: 0 }, uFz: { value: noiseTexture() },
      uBody: { value: rgb(spec.body) }, uBody2: { value: rgb(spec.body) }, uDye: { value: 0 }, uTrim: { value: spec.trim ? rgb(spec.trim) : none() }, uSleeve: { value: spec.sleeve ? rgb(spec.sleeve) : none() },
      uLining: { value: rgb(spec.lining || spec.body) }, uCord: { value: rgb(spec.cord || '#f1ece0') }, uInk: { value: rgb('#fff') }, uInkB: { value: rgb('#fff') },
      uWet: { value: 0 }, uFuzzy: { value: c.shell ? 0.05 : 0.42 }, uGlow: { value: 0 }, uRev: { value: 1 }, uInkOn: { value: 1 },
      uFront: { value: blank }, uBack: { value: blank }, uHasP: { value: new THREE.Vector2() }, uRectF: { value: new THREE.Vector4(0, -0.2, 0.28, 0.14) }, uRectB: { value: new THREE.Vector4(0, -0.31, 0.38, 0.40) },
      uCutA: { value: new THREE.Vector4(ARM.sx, ARM.sy, c.short ? ARM.sx : ARM.ex, c.short ? ARM.sy : ARM.ey) }, uCutB: { value: new THREE.Vector4(c.short ? SHORT.wx : ARM.wx, c.short ? SHORT.wy : ARM.wy, c.cuff ? 1 : 0, c.hem ? 1 : 0) },
    };
    this.mat = this.#material(); this.depth = this.#depth();
    this.hanger = hanger(this.hook); this.group.add(this.hanger);
    this.hanger.traverse((o) => { if (o.isMesh) { o.castShadow = shadows; o.receiveShadow = shadows; } });
    this.rest();
    this.done = pattern(c, res).then((g) => {
      const m = this.mesh = new THREE.Mesh(g, this.mat); m.frustumCulled = false; m.castShadow = m.receiveShadow = shadows; m.customDepthMaterial = this.depth;
      this.group.add(m); this.ready = true; return this;
    });
  }
  #material() {
    const c = this.spec.cut, D = {}; if (c.hood) D.HOODED = 1; if (c.zip) D.ZIPPED = 1; if (c.pocket === 'kangaroo') D.KANGA = 1; if (c.pocket === 'patch') D.PATCH = 1; if (c.pocket === 'flap') D.FLAP = 1; if (c.placket) D.PLACKET = 1; if (c.collar === 'crew' || c.collar === 'rib') D.RIBNECK = 1;
    const m = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0 }); m.defines = { ...m.defines, ...D };
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT)
        .replace('#include <beginnormal_vertex>', 'vec3 bP; vec3 objectNormal; bend(position, normal, bP, objectNormal); vR = position; vRN = normal; vAo = aAo; vKind = aKind;')
        .replace('#include <begin_vertex>', 'vec3 transformed = bP;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG)
        .replace('#include <map_fragment>', 'vec3 cc; cloth(cc); diffuseColor.rgb = cc;')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gMetal;')
        .replace('#include <normal_fragment_maps>', 'normal = bumpN(normal, -vViewPosition, gBump, faceDirection);')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += uInkB * gPrint * uGlow;')
        .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= vAo * vAo; reflectedLight.directDiffuse *= mix(0.55, 1.0, vAo); reflectedLight.indirectSpecular *= vAo;')
        .replace('#include <opaque_fragment>', 'float rim = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0); outgoingLight += rim * uFuzzy * (1.0 - gMetal) * (1.0 - uWet) * (reflectedLight.indirectDiffuse + reflectedLight.directDiffuse) * vAo * 2.0;\n#include <opaque_fragment>');
    };
    m.customProgramCacheKey = () => 'cloth' + JSON.stringify(D);
    return m;
  }
  #depth() {
    const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uSheet: this.u.uSheet, uFit: this.u.uFit, uNod: this.u.uNod }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT).replace('#include <begin_vertex>', 'vec3 transformed; vec3 bN; bend(position, vec3(0.0, 0.0, 1.0), transformed, bN); vAo = aAo; vKind = aKind; vR = position; vRN = bN;'); };
    m.customProgramCacheKey = () => 'clothdepth';
    return m;
  }
  /* look */
  paint({ body, sleeve, trim, lining, cord }, climb = false) {
    const u = this.u;
    if (body) {
      if (climb) { if (u.uDye.value > 0.5) u.uBody.value.copy(u.uBody2.value); u.uBody2.value.set(body); u.uDye.value = 0.001; this.dyeing = true; }
      else { u.uBody.value.set(body); u.uBody2.value.set(body); u.uDye.value = 0; this.dyeing = false; }
    }
    if (sleeve !== undefined) u.uSleeve.value = sleeve ? rgb(sleeve) : none();
    if (trim !== undefined) u.uTrim.value = trim ? rgb(trim) : none();
    if (lining) u.uLining.value.set(lining); if (cord) u.uCord.value.set(cord);
  }
  print({ front, back, ink, inkBack, rectF, rectB }) {
    const u = this.u, set = (k, c) => {
      if (c === undefined) return; if (u[k].value !== blank) u[k].value.dispose(); if (!c) { u[k].value = blank; return; }
      const t = new THREE.CanvasTexture(c); t.anisotropy = 8; u[k].value = t;
    };
    set('uFront', front); set('uBack', back);
    if (front !== undefined) u.uHasP.value.x = front ? 1 : 0; if (back !== undefined) u.uHasP.value.y = back ? 1 : 0;
    if (ink) { u.uInk.value.set(ink); u.uInkB.value.set(inkBack || ink); } if (rectF) u.uRectF.value.set(...rectF); if (rectB) u.uRectB.value.set(...rectB);
  }
  /* cloth */
  rest() { this.#frame(); this.p.set(this.goal); this.q.set(this.goal); this.lastP.copy(this.pivot); this.vel.set(0, 0, 0); this.#upload(); }
  place(x, y, z) { this.pivot.set(x, y, z); }
  // shove the cloth: metres per second, at a height (0 shoulders, 1 hem) and a side (-0.5 to 0.5)
  push(fx, fz, at = 0.6, side = 0) {
    for (let j = 1; j < NY; j++) for (let i = 0; i < NX; i++) { const k = (j * NX + i) * 3, v = j / (NY - 1), u = i / (NX - 1) - 0.5; const w = Math.exp(-(((v - at) / 0.35) ** 2) - (((u - side) / 0.45) ** 2)) * 0.0085; this.q[k] -= fx * w; this.q[k + 2] -= fz * w; }
    this.vr += fx * 0.22; this.vp -= fz * 0.16;
  }
  #frame() {
    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), cr = Math.cos(this.roll), sr = Math.sin(this.roll), cp = Math.cos(this.pitch), sp = Math.sin(this.pitch), s = this.size, g = this.goal, P = this.pivot;
    for (let j = 0, k = 0; j < NY; j++) for (let i = 0; i < NX; i++, k += 3) {
      const x = (i * DX - W / 2) * s, y = -this.hook - j * DY * s;
      const x1 = x * cy, z1 = -x * sy, y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
      g[k] = P.x + x1 * cr - y2 * sr; g[k + 1] = P.y + x1 * sr + y2 * cr; g[k + 2] = P.z + z2;
    }
  }
  step(dt, t) {
    if (!(dt > 0)) return; dt = Math.min(dt, 1 / 30); const n = dt > 1 / 90 ? 2 : 1, h = dt / n, heavy = this.gsm / 450;
    const cl = THREE.MathUtils.clamp, vx = (this.pivot.x - this.lastP.x) / dt, vz = (this.pivot.z - this.lastP.z) / dt, acx = cl((vx - this.vel.x) / dt, -60, 60), acz = cl((vz - this.vel.z) / dt, -60, 60);
    this.vel.set(vx, 0, vz); this.lastP.copy(this.pivot);
    const L = 0.62, damp = 1.25;
    this.vr += (-9.81 / L * Math.sin(this.roll) - acx / L * Math.cos(this.roll) + this.wind.x * 0.5 / heavy) * dt; this.vr *= Math.exp(-damp * dt); this.roll = cl(this.roll + this.vr * dt, -1.1, 1.1);
    this.vp += (-9.81 / L * Math.sin(this.pitch) + acz / L * Math.cos(this.pitch) - this.wind.z * 0.35 / heavy) * dt; this.vp *= Math.exp(-damp * 1.3 * dt); this.pitch = cl(this.pitch + this.vp * dt, -0.6, 0.6);
    if (!this.free) this.vy += ((this.yawTo - this.yaw) * 26 - this.vy * 5.2) * dt; else this.vy *= Math.exp(-2 * dt);
    this.vy = cl(this.vy, -7, 7); this.yaw += this.vy * dt;
    this.vn += ((-vz * 0.1 + this.vp * 0.12 - this.nod) * 70 - this.vn * 7) * dt; this.nod += this.vn * dt;
    if (this.dyeing) { this.u.uDye.value = Math.min(1, this.u.uDye.value + dt / 0.95); if (this.u.uDye.value >= 1) this.dyeing = false; }
    this.#frame();
    const p = this.p, q = this.q, G = this.goal, s = this.size, dx0 = DX * s, dy0 = DY * s, dd = Math.hypot(dx0, dy0);
    const tie = (a, b, d, k) => { a *= 3; b *= 3; const x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], l = Math.sqrt(x * x + y * y + z * z) || 1e-6, f = (l - d) / l * 0.5 * k; p[a] += x * f; p[a + 1] += y * f; p[a + 2] += z * f; p[b] -= x * f; p[b + 1] -= y * f; p[b + 2] -= z * f; };
    for (let it = 0; it < n; it++) {
      const g = -9.81 * h * h, keep = Math.exp(-1.6 * h), tw = t + it * h;
      for (let j = 0, k = 0; j < NY; j++) {
        const v = j / (NY - 1), hold = 1 - Math.exp(-(46 * (1 - v) ** 3 + 3.2 * heavy + 1.2) * h), holdY = Math.max(hold, 0.12), w = h * h * v / heavy;
        for (let i = 0; i < NX; i++, k += 3) {
          const x = p[k], y = p[k + 1], z = p[k + 2];
          const fl = Math.sin(tw * 2.3 + i * 0.7 + j * 0.5 + G[k] * 2) * 0.5 + Math.sin(tw * 4.1 - i * 0.9 + j * 0.8) * 0.28 + 0.6;
          p[k] += (x - q[k]) * keep + this.wind.x * w * (0.7 + 0.3 * fl); p[k + 1] += (y - q[k + 1]) * keep + g; p[k + 2] += (z - q[k + 2]) * keep + this.wind.z * w * fl;
          q[k] = x; q[k + 1] = y; q[k + 2] = z;
          p[k] += (G[k] - p[k]) * hold; p[k + 1] += (G[k + 1] - p[k + 1]) * holdY; p[k + 2] += (G[k + 2] - p[k + 2]) * hold;
        }
      }
      for (let c = 0; c < 5; c++) {
        for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * NX + i; if (j < NY - 1) tie(a, a + NX, dy0, 1); if (i < NX - 1) { tie(a, a + 1, dx0, 1); if (j < NY - 1) { tie(a, a + NX + 1, dd, 0.5); tie(a + 1, a + NX, dd, 0.5); } } if (i < NX - 2) tie(a, a + 2, dx0 * 2, 0.35); if (j < NY - 2) tie(a, a + NX * 2, dy0 * 2, 0.25); }
        for (let k = 3; k < (NX - 1) * 3; k++) p[k] = G[k];
      }
    }
    this.#upload();
  }
  #upload() {
    const p = this.p, o = this.sheet, P = this.pivot;
    for (let j = 0, k = 0; j < UY; j++) for (let i = 0; i < UX; i++, k += 4) {
      let x = 0, y = 0, z = 0;
      for (let b = 0; b < 4; b++) { const wb = WY.w[j * 4 + b]; if (!wb) continue; const r = WY.i[j * 4 + b] * NX; for (let a = 0; a < 4; a++) { const w = WX.w[i * 4 + a] * wb, m = (r + WX.i[i * 4 + a]) * 3; x += p[m] * w; y += p[m + 1] * w; z += p[m + 2] * w; } }
      o[k] = x - P.x; o[k + 1] = y - P.y; o[k + 2] = z - P.z;
    }
    this.tex.needsUpdate = true; this.u.uFit.value = this.size; this.u.uNod.value = this.nod;
    this.group.position.copy(P); this.hanger.rotation.set(this.pitch, this.yaw, this.roll, 'ZXY');
    this.hanger.children[0].scale.setScalar(this.size); this.hanger.children[0].position.y = -this.hook;
  }
  dispose() { this.tex.dispose(); this.mat.dispose(); this.depth.dispose(); this.group.removeFromParent(); }
}
// Catmull-Rom weights from n points to m, with mirrored ends
function weights(n, m) {
  const i = new Int32Array(m * 4), w = new Float32Array(m * 4);
  for (let a = 0; a < m; a++) {
    const f = a / (m - 1) * (n - 1), b = Math.min(n - 2, Math.floor(f)), t = f - b, t2 = t * t, t3 = t2 * t, c = [(-t3 + 2 * t2 - t) / 2, (3 * t3 - 5 * t2 + 2) / 2, (-3 * t3 + 4 * t2 + t) / 2, (t3 - t2) / 2];
    for (let k = 0; k < 4; k++) {
      const id = b - 1 + k;
      if (id < 0) { w[a * 4 + 1] += 2 * c[0]; w[a * 4 + 2] -= c[0]; } else if (id > n - 1) { w[a * 4 + 2] += 2 * c[3]; w[a * 4 + 1] -= c[3]; } else { i[a * 4 + k] = id; w[a * 4 + k] += c[k]; }
    }
  }
  return { i, w };
}
const WX = weights(NX, UX), WY = weights(NY, UY);

/* ---------- a beech hanger ---------- */
let hWood, hWire, hGeo;
function hanger(len) {
  const g = new THREE.Group(), V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  hWood ||= new THREE.MeshStandardMaterial({ color: '#b98a55', roughness: 0.55 }); hWire ||= new THREE.MeshStandardMaterial({ color: '#c9c6bd', roughness: 0.28, metalness: 1 });
  if (!hGeo) { hGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([-0.2, -0.12, -0.04, 0, 0.04, 0.12, 0.2].map((x) => V(x, -0.022 - Math.abs(x) ** 1.35 * 0.42, 0.012 * Math.cos(x * 7)))), 40, 0.011, 10, false); hGeo.scale(1, 1, 0.8); }
  g.add(new THREE.Mesh(hGeo, hWood));
  const pts = [V(0, -len - 0.012), V(0, -len * 0.5), V(0, -0.055)]; for (let i = 0; i <= 12; i++) { const a = -0.9 + i / 12 * 4.2; pts.push(V(Math.cos(a) * 0.0235, Math.sin(a) * 0.0235)); }
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.0026, 7, false), hWire));
  return g;
}
