// The Maison Noor stage: a procedural glass flacon in a saturated colour field, a giant word behind it,
// and a different world of procedural pieces for every fragrance. One module drives the home slider
// (with scroll chapters) and the product page.
import * as THREE from '../vendor/three.min.js';
import { RoomEnvironment, RoundedBoxGeometry, EffectComposer, RenderPass, UnrealBloomPass, OutputPass, mergeGeometries, mergeVertices } from '../vendor/three.min.js';
import { FRAGRANCES } from './data.js';

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const easeOutCubic = t => 1 - Math.pow(1 - t, 3);
const easeInOutCubic = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutBack = t => { const c = 1.5; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* ---------- procedural geometry ---------- */
function gridGeo(wseg, hseg, fn) {
  const g = new THREE.PlaneGeometry(1, 1, wseg, hseg);
  const p = g.attributes.position; const cols = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), v = p.getY(i) + 0.5;
    const r = fn(u, v); p.setXYZ(i, r[0], r[1], r[2]);
    cols[i * 3] = r[3]; cols[i * 3 + 1] = r[4]; cols[i * 3 + 2] = r[5];
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  g.computeVertexNormals();
  return g;
}
function petalGeo() { // a cupped rose petal, narrow claw at the base, rounded top
  const g = gridGeo(8, 12, (u, v) => {
    const w = v < 0.6 ? 0.22 + 0.78 * Math.sin((v / 0.6) * Math.PI / 2) : Math.sqrt(Math.max(0, 1 - ((v - 0.6) / 0.4) ** 2));
    const x = u * w * 0.95;
    const z = 1.3 * x * x + 0.28 * v * v - 1.4 * Math.max(0, v - 0.72) ** 2;
    const c = 0.5 + 0.5 * Math.pow(v, 0.7);
    return [x, v - 0.5, z, c, c * 0.92, c * 0.95];
  });
  return g;
}
function leafGeo() {
  return gridGeo(4, 12, (u, v) => {
    const hw = 0.2 * Math.pow(Math.sin(Math.PI * v), 0.8) * (1.15 - 0.45 * v);
    const x = u * 2 * hw;
    const z = Math.abs(x) * 0.55 - 0.3 * (v - 0.5) ** 2 + 0.05 * Math.sin(v * 5);
    const mid = 1 - Math.abs(u) * 2;
    return [x, v - 0.5, z, 0.55 + 0.45 * mid * mid, 0.8 + 0.2 * mid, 0.45 + 0.3 * mid];
  });
}
function jasmineGeo() {
  const parts = [];
  for (let k = 0; k < 6; k++) {
    const p = gridGeo(3, 6, (u, v) => {
      const hw = 0.13 * Math.pow(Math.sin(Math.PI * Math.min(1, v * 0.95 + 0.05)), 0.75) * (0.7 + 0.6 * v);
      const x = u * 2 * hw;
      const z = 1.6 * x * x - 0.12 * v * v;
      const t = Math.pow(v, 0.5);
      return [x, v * 0.5, z, lerp(0.74, 0.93, t), lerp(0.84, 0.94, t), lerp(0.58, 0.86, t)];
    });
    p.rotateX(0.42); p.rotateZ(k * TAU / 6 + 0.2);
    parts.push(p);
  }
  const c = new THREE.SphereGeometry(0.07, 10, 8); c.scale(1, 1, 0.6);
  const cc = new Float32Array(c.attributes.position.count * 3);
  for (let i = 0; i < cc.length; i += 3) { cc[i] = 0.85; cc[i + 1] = 0.82; cc[i + 2] = 0.35; }
  c.setAttribute('color', new THREE.BufferAttribute(cc, 3));
  parts.push(c);
  return mergeGeometries(parts);
}
function chipGeo() {
  const g = new THREE.BoxGeometry(1, 0.3, 0.18, 8, 2, 2);
  const p = g.attributes.position; const cols = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const taper = 1 - 0.45 * Math.abs(x) * 2;
    const j = Math.sin(x * 11.3 + y * 5.1) * 0.03 + Math.sin(z * 17.2 + x * 7.7) * 0.02;
    y = y * taper + j + Math.sin(x * 3) * 0.04; z = z * (0.8 + 0.4 * taper) + j * 0.6;
    x += Math.sin(y * 20) * 0.02;
    p.setXYZ(i, x, y, z);
    const streak = 0.72 + 0.28 * Math.sin(x * 46 + y * 9);
    const resin = Math.max(0, Math.sin(x * 5.5 + 1.2)) ** 6;
    cols[i * 3] = (0.2 * streak) * (1 - resin * 0.6); cols[i * 3 + 1] = (0.095 * streak) * (1 - resin * 0.65); cols[i * 3 + 2] = (0.045 * streak) * (1 - resin * 0.5);
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  g.computeVertexNormals();
  return g;
}
function threadGeo() { // a saffron stigma: thin thread, flared trumpet tip, a gentle bend
  const pts = [];
  for (let i = 0; i <= 14; i++) { const y = i / 14 * 0.86; pts.push(new THREE.Vector2(0.013 + 0.006 * y, y)); }
  pts.push(new THREE.Vector2(0.03, 0.9), new THREE.Vector2(0.055, 0.95), new THREE.Vector2(0.082, 1.0), new THREE.Vector2(0.07, 0.985));
  const g = new THREE.LatheGeometry(pts, 7);
  const p = g.attributes.position; const cols = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    p.setX(i, p.getX(i) + 0.16 * y * y); p.setZ(i, p.getZ(i) + 0.05 * Math.sin(y * 6));
    p.setY(i, y - 0.5);
    const t = smooth(clamp((y - 0.55) / 0.45));
    cols[i * 3] = lerp(0.32, 0.85, t); cols[i * 3 + 1] = lerp(0.012, 0.13, t); cols[i * 3 + 2] = lerp(0.008, 0.01, t);
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  g.computeVertexNormals();
  return g;
}
function beadGeo() {
  let g = new THREE.IcosahedronGeometry(1, 3);
  g.deleteAttribute('normal'); g.deleteAttribute('uv');
  g = mergeVertices(g);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = 1 + 0.09 * Math.sin(x * 3.1 + y * 2.3) + 0.06 * Math.sin(z * 4.7 - x * 1.9) + 0.04 * Math.sin(y * 7.3);
    p.setXYZ(i, x * n, y * n * 0.86, z * n);
  }
  g.computeVertexNormals();
  return g;
}
function dropGeo() { const g = new THREE.SphereGeometry(1, 22, 16); g.scale(1, 0.94, 1); return g; }

/* ---------- canvas textures ---------- */
const FONT_DISPLAY = '"Bodoni Moda", "Didot", "Bodoni 72", Georgia, serif';
const FONT_SANS = '"Hanken Grotesk", "Segoe UI", system-ui, sans-serif';
const FONT_BN = '"Tiro Bangla", "Noto Serif Bengali", serif';

function wordTexture(text, aniso) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 512;
  const x = c.getContext('2d');
  x.clearRect(0, 0, c.width, c.height);
  let size = 420;
  x.font = `700 ${size}px ${FONT_DISPLAY}`;
  if ('letterSpacing' in x) x.letterSpacing = '-4px';
  const w = x.measureText(text).width;
  if (w > 1940) size = Math.floor(size * 1940 / w);
  x.font = `700 ${size}px ${FONT_DISPLAY}`;
  const m = x.measureText(text);
  const asc = m.actualBoundingBoxAscent || size * 0.7, desc = m.actualBoundingBoxDescent || 0;
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  x.fillText(text, 1024, 256 + (asc - desc) / 2);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = aniso; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return { tex: t, frac: Math.min(1, x.measureText(text).width / 2048) };
}

function drawLabel(canvas, f, ml) {
  const x = canvas.getContext('2d'); const W = canvas.width, H = canvas.height;
  x.clearRect(0, 0, W, H);
  x.fillStyle = f.deep; x.fillRect(0, 0, W, H);
  const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, 'rgba(255,255,255,0.06)'); g.addColorStop(1, 'rgba(0,0,0,0.25)');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.strokeStyle = '#d9b46a'; x.lineWidth = 6; x.strokeRect(22, 22, W - 44, H - 44);
  x.lineWidth = 2; x.strokeRect(38, 38, W - 76, H - 76);
  x.fillStyle = '#e6c27a'; x.textAlign = 'center';
  x.font = `600 40px ${FONT_SANS}`; if ('letterSpacing' in x) x.letterSpacing = '14px';
  x.fillText('MAISON NOOR', W / 2 + 7, 118);
  if ('letterSpacing' in x) x.letterSpacing = '0px';
  let size = 168; x.font = `500 ${size}px ${FONT_DISPLAY}`;
  const tw = x.measureText(f.name).width; if (tw > W - 160) { size = Math.floor(size * (W - 160) / tw); x.font = `500 ${size}px ${FONT_DISPLAY}`; }
  x.fillStyle = '#f6e3b4'; x.fillText(f.name, W / 2, 330);
  x.font = `400 64px ${FONT_BN}`; x.fillStyle = '#d9b46a'; x.fillText(f.bn, W / 2, 430);
  x.font = `500 34px ${FONT_SANS}`; if ('letterSpacing' in x) x.letterSpacing = '6px';
  x.fillText(`EAU DE PARFUM  ${ml} ML`, W / 2 + 3, 540);
  if ('letterSpacing' in x) x.letterSpacing = '0px';
}

function softDot(inner = 'rgba(255,255,255,1)') {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, inner); g.addColorStop(0.35, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/* ---------- shaders ---------- */
const BG_VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.9995, 1.0); }`;
const BG_FRAG = `
uniform vec3 uA0; uniform vec3 uA1; uniform vec3 uB0; uniform vec3 uB1;
uniform float uP; uniform vec2 uC; uniform float uAspect; uniform float uTime; uniform float uDim;
varying vec2 vUv;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
vec3 field(vec3 c0, vec3 c1, vec2 uv){
  vec2 q = (uv - uC) * vec2(uAspect, 1.0);
  float r = length(q);
  vec3 col = mix(c0, c1, smoothstep(0.05, 1.25, r));
  col += c0 * 0.22 * exp(-r * r * 5.0);
  return col;
}
void main(){
  vec2 uv = vUv;
  vec3 a = field(uA0, uA1, uv);
  vec3 b = field(uB0, uB1, uv);
  vec2 q = (uv - uC) * vec2(uAspect, 1.0);
  float d = length(q);
  float wob = (n2(q * 5.0 + uTime * 0.6) - 0.5) * 0.12;
  float R = uP * (1.6 + 0.4 * uAspect);
  float m = smoothstep(R + 0.02, R - 0.06, d + wob);
  vec3 col = mix(a, b, m);
  float ring = exp(-pow((d + wob - R) * 16.0, 2.0)) * step(0.001, uP) * step(uP, 0.999);
  col += (uB0 * 0.35 + 0.05) * ring;
  float mist = n2(uv * vec2(uAspect, 1.0) * 2.2 + vec2(uTime * 0.03, -uTime * 0.02));
  col *= 0.93 + 0.12 * mist;
  vec2 v = (uv - 0.5) * vec2(uAspect, 1.0);
  col *= mix(1.0, 0.5, smoothstep(0.45, 1.25, length(v)));
  col *= 1.0 - uDim * 0.45;
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const WORD_VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const WORD_FRAG = `
uniform sampler2D uMap; uniform vec3 uColor; uniform float uP; uniform float uHide;
varying vec2 vUv;
float eo(float t){ return 1.0 - pow(1.0 - t, 3.0); }
float ei(float t){ return t * t * t; }
void main(){
  float s = 0.55;
  float l1 = clamp(uP * (1.0 + s) - vUv.x * s, 0.0, 1.0);
  float l2 = clamp((uP - 1.0) * (1.0 + s) - vUv.x * s, 0.0, 1.0);
  float off = (1.0 - eo(l1)) - ei(l2) + uHide * 1.1;
  vec2 st = vec2(vUv.x, vUv.y + off);
  float a = 0.0;
  if (st.y > 0.0 && st.y < 1.0) a = texture2D(uMap, st).a;
  if (a < 0.02) discard;
  gl_FragColor = vec4(uColor, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/* ---------- formations ---------- */
// Each piece carries six random numbers r[0..5]. Formations return a world position into `out`.
function formCloud(out, p, i, ctx) {
  const r = p.r; const layer = i % 6;
  let rad, z;
  const special = i % 18 === 0;
  if (layer < 2) { z = lerp(1.4, 3.6, r[2]); rad = special ? lerp(0.12, 0.4, r[1]) : lerp(0.5, 1.02, r[1]); }
  else if (layer < 4) { z = lerp(-1.6, 1.0, r[2]); rad = lerp(0.42, 1.05, r[1]); }
  else { z = lerp(-8, -3.8, r[2]); rad = lerp(0.0, 1.1, Math.sqrt(r[1])); }
  const a = r[0] * TAU;
  let cx = Math.cos(a) * rad, cy = Math.sin(a) * rad;
  if (layer < 4 && !special && Math.abs(cx) < 0.34 && Math.abs(cy) < 0.82) cx = Math.sign(cx || 1) * (0.34 + Math.abs(cx) * 0.6); // keep the bottle readable
  if (ctx.side && layer < 4) cx = 0.02 + (cx * 0.5 + 0.5) * 1.02; // product page: keep the copy column clear
  const dist = ctx.camZ - z; const hh = dist * ctx.tanHalf; const hw = hh * ctx.aspect;
  const t = ctx.t;
  out.set(
    cx * hw * 0.96 + ctx.ax * 0.7 + Math.sin(t * 0.37 + r[3] * 9) * 0.18,
    cy * hh * 0.9 + Math.sin(t * 0.52 + r[4] * 7) * 0.22,
    z + Math.sin(t * 0.3 + r[5] * 5) * 0.2,
  );
}
function formHalo(out, p, i, ctx) {
  const r = p.r; const t = ctx.t;
  if (i % 5 === 0) { // keep a few far back for depth
    out.set(ctx.ax + (r[0] - 0.5) * 16, (r[1] - 0.5) * 9, lerp(-9, -5, r[2])); return;
  }
  const a = r[0] * TAU + t * 0.16; const R = (2.0 + r[1] * 1.5) * ctx.as;
  out.set(ctx.ax + Math.cos(a) * R, ctx.ay + Math.sin(a) * R * 0.3 + (r[2] - 0.5) * 1.1 * ctx.as + 0.2, ctx.az + Math.sin(a) * R * 0.75);
}
function formPyramid(out, p, i, ctx) {
  const r = p.r; const t = ctx.t; const tier = i % 3;
  const ys = [1.55, 0.35, -1.0], rs = [0.95, 1.5, 2.05], sp = [0.42, -0.3, 0.22];
  const a = (Math.floor(i / 3) / Math.max(1, ctx.n / 3)) * TAU + t * sp[tier] + r[0] * 0.35;
  const R = rs[tier] * ctx.as * (0.95 + r[1] * 0.12);
  out.set(ctx.ax + Math.cos(a) * R, ctx.ay + ys[tier] * ctx.as + Math.sin(a * 2 + r[2] * 6) * 0.06, ctx.az + Math.sin(a) * R * 0.85);
}
function formVortex(out, p, i, ctx) {
  const r = p.r; const t = ctx.t;
  const R = (1.7 + r[1] * 6.0) * ctx.as; const a = r[0] * TAU + t * (0.9 / (0.5 + R * 0.35));
  out.set(ctx.ax + Math.cos(a) * R, ctx.ay + (r[2] - 0.5) * 1.4 + Math.sin(a) * R * 0.22, ctx.az + Math.sin(a) * R * 0.5);
}
const FORMS = { cloud: formCloud, halo: formHalo, pyramid: formPyramid, vortex: formVortex };

/* ---------- cues (scroll chapters) ---------- */
const CUES_WIDE = [
  { cam: [0, 0, 10.5], look: [0, 0, 0], b: [0, -0.05, 0], ry: -0.32, rz: 0, s: 1.1, hide: 0, dim: 0, form: 'cloud' },
  { cam: [0, 0.15, 10.2], look: [0.3, 0, 0], b: [2.55, -0.1, 0.6], ry: -0.75, rz: 0.07, s: 1.0, hide: 1, dim: 0.12, form: 'halo' },
  { cam: [0, 0.1, 10.4], look: [-0.2, 0, 0], b: [-2.7, -0.2, 0], ry: 0.55, rz: -0.05, s: 0.95, hide: 1, dim: 0.22, form: 'pyramid' },
  { cam: [0, 0.4, 11], look: [0, 0, 0], b: [0, 0.1, -3.6], ry: 0, rz: 0, s: 0.85, hide: 1, dim: 0.42, form: 'vortex', spin: 1 },
];
const CUES_TALL = [
  { cam: [0, 0, 12.2], look: [0, 0, 0], b: [0, 0.15, 0], ry: -0.3, rz: 0, s: 1.0, hide: 0, dim: 0, form: 'cloud' },
  { cam: [0, 0, 12], look: [0, 0, 0], b: [0.25, 2.5, -0.5], ry: -0.7, rz: 0.06, s: 0.62, hide: 1, dim: 0.25, form: 'halo' },
  { cam: [0, 0, 12], look: [0, 0, 0], b: [0, 2.6, -0.5], ry: 0.5, rz: -0.04, s: 0.58, hide: 1, dim: 0.3, form: 'pyramid' },
  { cam: [0, 0, 12.5], look: [0, 0, 0], b: [0, 0.4, -4], ry: 0, rz: 0, s: 0.85, hide: 1, dim: 0.5, form: 'vortex', spin: 1 },
];
const CUE_PRODUCT_WIDE = { cam: [0, 0, 10.5], look: [0, 0, 0], b: [2.35, -0.05, 0], ry: -0.4, rz: 0, s: 1.02, hide: 0, dim: 0, form: 'cloud', wordX: 2.35, wordW: 0.62 };
const CUE_PRODUCT_TALL = { cam: [0, 0, 11.4], look: [0, 0, 0], b: [0, -0.1, 0], ry: -0.3, rz: 0, s: 1.0, hide: 0, dim: 0, form: 'cloud' };

/* ---------- the stage ---------- */
export async function createStage({ canvas, mode = 'home', index = 0, reduced = false, lite = false, onProgress = () => {} }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  if (!renderer.getContext()) throw new Error('no webgl');
  const dpr = Math.min(devicePixelRatio || 1, lite ? 1.5 : 2);
  renderer.setPixelRatio(dpr);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  if ('transmissionResolutionScale' in renderer) renderer.transmissionResolutionScale = lite ? 0.5 : 1;
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
  camera.position.set(0, 0, 10.5);
  onProgress(0.3);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  scene.environment = pmrem.fromScene(room, 0.04).texture;
  scene.environmentIntensity = 0.85;
  room.dispose?.(); pmrem.dispose();

  // lights: warm key, coloured rims, a low fill
  const key = new THREE.DirectionalLight(0xfff3e6, 2.4); key.position.set(-4, 5, 6); scene.add(key);
  const rimL = new THREE.DirectionalLight(0xffffff, 3.2); rimL.position.set(-6, 2, -5); scene.add(rimL);
  const rimR = new THREE.DirectionalLight(0xffffff, 2.6); rimR.position.set(6, 3.5, -4); scene.add(rimR);
  const fill = new THREE.DirectionalLight(0xffffff, 0.45); fill.position.set(0, -3, 7); scene.add(fill);

  // colour field
  const F = FRAGRANCES;
  const col = h => new THREE.Color(h);
  const bgU = {
    uA0: { value: col(F[index].outer).multiplyScalar(0.25) }, uA1: { value: col('#000000') },
    uB0: { value: col(F[index].inner) }, uB1: { value: col(F[index].outer) },
    uP: { value: 0 }, uC: { value: new THREE.Vector2(0.5, 0.5) }, uAspect: { value: 1 }, uTime: { value: 0 }, uDim: { value: 0 },
  };
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: bgU, vertexShader: BG_VERT, fragmentShader: BG_FRAG, depthWrite: false, depthTest: false }));
  bg.frustumCulled = false; bg.renderOrder = -1000; scene.add(bg);

  // words (two planes, swapped on transitions)
  const words = F.map(f => wordTexture(f.name.toUpperCase(), aniso));
  const mkWord = () => {
    const u = { uMap: { value: words[index].tex }, uColor: { value: col(F[index].word) }, uP: { value: 0 }, uHide: { value: 0 } };
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.25), new THREE.ShaderMaterial({ uniforms: u, vertexShader: WORD_VERT, fragmentShader: WORD_FRAG, alphaToCoverage: true }));
    m.userData.u = u; scene.add(m); return m;
  };
  const wordA = mkWord(), wordB = mkWord(); wordB.userData.u.uP.value = 2;
  let wordCur = wordA, wordOld = wordB;
  onProgress(0.45);

  // bottle
  const BW = 1.62, BH = 2.05, BD = 0.92;
  const bottleRoot = new THREE.Group(); const bottle = new THREE.Group(); bottleRoot.add(bottle); scene.add(bottleRoot);
  const body = new THREE.Group(); body.position.y = -0.62; bottle.add(body);
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 1, thickness: 1.5, roughness: 0.035, ior: 1.5, clearcoat: 1, clearcoatRoughness: 0.04, specularIntensity: 1, envMapIntensity: 1.0, dispersion: lite ? 0 : 0.35 });
  const glass = new THREE.Mesh(new RoundedBoxGeometry(BW, BH, BD, 6, 0.17), glassMat); body.add(glass);
  const liquidMat = new THREE.MeshPhysicalMaterial({ color: col(F[index].liquid), roughness: 0.2, clearcoat: 0.6, emissive: col(F[index].liquid), emissiveIntensity: 0.12 });
  const LH = BH * 0.6;
  const liquid = new THREE.Mesh(new RoundedBoxGeometry(BW - 0.34, LH, BD - 0.3, 4, 0.1), liquidMat);
  liquid.position.y = -BH / 2 + 0.24 + LH / 2; body.add(liquid);
  const brass = new THREE.MeshPhysicalMaterial({ color: 0xd9b46a, metalness: 1, roughness: 0.24, clearcoat: 0.6, clearcoatRoughness: 0.1 });
  const brassFacet = new THREE.MeshPhysicalMaterial({ color: 0xcfa75c, metalness: 1, roughness: 0.18, flatShading: true, clearcoat: 0.4 });
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.33, 0.22, 48), brass); collar.position.y = BH / 2 + 0.11; body.add(collar);
  const capPts = [[0, 0], [0.44, 0], [0.45, 0.05], [0.47, 0.13], [0.55, 0.33], [0.565, 0.47], [0.52, 0.62], [0.42, 0.76], [0.28, 0.9], [0.15, 1.0], [0.08, 1.08], [0.05, 1.15], [0.075, 1.21], [0.07, 1.28], [0.0, 1.34]].map(([x, y]) => new THREE.Vector2(x, y));
  const cap = new THREE.Mesh(new THREE.LatheGeometry(capPts, 14), brassFacet); cap.scale.setScalar(0.8); cap.position.y = BH / 2 + 0.215; body.add(cap);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.025, 10, 48), brass); ring.rotation.x = Math.PI / 2; ring.position.y = BH / 2 + 0.225; body.add(ring);
  const labelCanvas = document.createElement('canvas'); labelCanvas.width = 1024; labelCanvas.height = 640;
  let labelMl = 50; drawLabel(labelCanvas, F[index], labelMl);
  const labelTex = new THREE.CanvasTexture(labelCanvas); labelTex.colorSpace = THREE.SRGBColorSpace; labelTex.anisotropy = aniso;
  const label = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.6875), new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.45, metalness: 0.15 }));
  label.position.set(0, -0.2, BD / 2 + 0.004); body.add(label);
  onProgress(0.6);

  // piece sets, one per fragrance
  const geos = { petal: petalGeo(), drop: dropGeo(), chip: chipGeo(), flower: jasmineGeo(), leaf: leafGeo(), thread: threadGeo(), bead: beadGeo() };
  const mats = {
    petal: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, sheen: 0.7, sheenColor: col('#ff9cb0'), sheenRoughness: 0.35, side: THREE.DoubleSide }),
    drop: new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 1, thickness: 0.7, roughness: 0.02, ior: 1.33, clearcoat: 1, envMapIntensity: 1.6 }),
    chip: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, clearcoat: 0.8, clearcoatRoughness: 0.25 }),
    flower: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.55, sheen: 1, sheenColor: col('#ffffff'), sheenRoughness: 0.5, side: THREE.DoubleSide, emissive: col('#1d3a2a'), emissiveIntensity: 0.05 }),
    leaf: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.5, side: THREE.DoubleSide }),
    thread: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.35, clearcoat: 0.3 }),
    bead: new THREE.MeshPhysicalMaterial({ color: col('#ffc46b'), transmission: 1, thickness: 0.8, roughness: 0.08, ior: 1.54, attenuationColor: col('#ff8a00'), attenuationDistance: 2.4, clearcoat: 1, emissive: col('#b04a00'), emissiveIntensity: 0.3 }),
  };
  const k = lite ? 0.55 : 1;
  const RECIPES = [
    [{ g: 'petal', n: 72, s: [0.42, 0.7], tint: ['#d8102c', '#ff2d4f', '#a80920', '#ff6f86', '#e8183a'] }, { g: 'drop', n: 34, s: [0.06, 0.16] }],
    [{ g: 'chip', n: 52, s: [0.32, 0.68], tint: ['#ffffff', '#c9a27e', '#e6c29c'] }],
    [{ g: 'flower', n: 44, s: [0.45, 0.72] }, { g: 'leaf', n: 36, s: [0.5, 0.9], tint: ['#2fa35a', '#57c46f', '#1e7a43', '#7fd88a'] }],
    [{ g: 'thread', n: 84, s: [0.55, 0.95] }, { g: 'bead', n: 34, s: [0.08, 0.2] }],
  ];
  const sets = RECIPES.map((rec, fi) => {
    const rand = rng(101 + fi * 977);
    const set = { fi, meshes: [], pieces: [], state: 'hidden', t0: 0, group: new THREE.Group() };
    for (const part of rec) {
      const n = Math.round(part.n * k);
      const mesh = new THREE.InstancedMesh(geos[part.g], mats[part.g], n);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false;
      for (let j = 0; j < n; j++) {
        if (part.tint) mesh.setColorAt(j, col(part.tint[Math.floor(rand() * part.tint.length)]));
        set.pieces.push({ mesh, j, base: lerp(part.s[0], part.s[1], rand()), r: [rand(), rand(), rand(), rand(), rand(), rand()], pos: new THREE.Vector3(), vel: new THREE.Vector3(), rot: new THREE.Euler(rand() * TAU, rand() * TAU, rand() * TAU), spin: new THREE.Vector3((rand() - 0.5) * 0.9, (rand() - 0.5) * 0.9, (rand() - 0.5) * 0.6), appear: 0, delay: rand() * 0.45, exit: new THREE.Vector3(), kind: part.g });
      }
      set.meshes.push(mesh); set.group.add(mesh);
    }
    // shuffle so every layer of a formation mixes both kinds
    for (let i = set.pieces.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [set.pieces[i], set.pieces[j]] = [set.pieces[j], set.pieces[i]]; }
    set.group.visible = false; scene.add(set.group);
    return set;
  });
  // Oud Raat also gets smoke and a few embers
  const smokeN = Math.round(240 * k), emberN = Math.round(70 * k);
  const mkPoints = (n, size, color, opacity, map) => {
    const g = new THREE.BufferGeometry(); const a = new Float32Array(n * 3); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    const m = new THREE.PointsMaterial({ size, map, color: col(color), transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.userData.base = opacity; return pts;
  };
  const smoke = mkPoints(smokeN, 2.3, '#8ea6ff', 0.11, softDot());
  const embers = mkPoints(emberN, 0.075, '#ffb46b', 0.95, softDot('rgba(255,240,220,1)'));
  const smokeSeed = rng(77); const smokeData = [];
  for (let i = 0; i < smokeN + emberN; i++) smokeData.push({ x: (smokeSeed() - 0.5) * 16, y: (smokeSeed() - 0.5) * 9, z: lerp(-8, 3, smokeSeed()), sp: lerp(0.25, 0.7, smokeSeed()), ph: smokeSeed() * TAU });
  sets[1].group.add(smoke, embers); sets[1].points = [smoke, embers];
  onProgress(0.7);

  // post-processing (desktop only)
  let composer = null, bloom = null;
  if (!lite) {
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    composer = new EffectComposer(renderer, rt);
    composer.addPass(new RenderPass(scene, camera));
    bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.3, 0.45, 0.98);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
  }

  /* ---------- state ---------- */
  const state = {
    index, t: 0, last: performance.now(), running: false, raf: 0, dirty: true,
    s: 0, sTarget: 0, px: 0, py: 0, pxs: 0, pys: 0, hover: false,
    trans: null, intro: null, bottleScale: 1, bottleScaleTarget: 1,
    aspect: 1, tall: false, w: 1, h: 1,
  };
  const rimCol = col(F[index].rim), rimTarget = col(F[index].rim);
  rimL.color.copy(rimCol); rimR.color.copy(rimCol);

  function placeWord(m, cue) {
    const z = -3.2; const dist = camera.position.z - z; const hh = dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)); const hw = hh * state.aspect;
    const fi = m === wordCur ? state.index : m.userData.fi ?? state.index;
    const frac = words[fi].frac;
    m.rotation.set(0, 0, 0);
    if (state.tall && mode === 'home') { // a vertical word on phones, reading upward
      const len = hh * 2 * 0.9 / frac; m.scale.set(len, len, 1); m.rotation.z = Math.PI / 2; m.position.set(0, 0, z);
    } else {
      const share = cue.wordW || 0.94; const len = hw * 2 * share / frac;
      m.scale.set(len, len, 1); m.position.set((cue.wordX || 0) * 1.15, 0.28, z);
    }
  }

  function cuesFor() { return mode === 'product' ? [state.tall ? CUE_PRODUCT_TALL : CUE_PRODUCT_WIDE] : (state.tall ? CUES_TALL : CUES_WIDE); }

  function resize() {
    const r = canvas.parentElement.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    state.w = w; state.h = h; state.aspect = w / h; state.tall = state.aspect < 0.85;
    renderer.setSize(w, h, false);
    camera.aspect = state.aspect; camera.updateProjectionMatrix();
    bgU.uAspect.value = state.aspect;
    if (composer) { composer.setPixelRatio(dpr); composer.setSize(w, h); }
    state.dirty = true;
  }

  /* ---------- per-frame ---------- */
  const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3(), tmpV = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), mtx = new THREE.Matrix4();
  const ctx = { t: 0, camZ: 10.5, tanHalf: Math.tan(THREE.MathUtils.degToRad(15)), aspect: 1, ax: 0, ay: 0, az: 0, as: 1, n: 1, side: false };
  const look = new THREE.Vector3();

  function cueBlend() {
    const cues = cuesFor();
    const s = clamp(state.s, 0, cues.length - 1); const i0 = Math.floor(s), i1 = Math.min(cues.length - 1, i0 + 1);
    const f = smooth(s - i0); return { a: cues[i0], b: cues[i1], f };
  }

  function updatePieces(set, dt, cb, anchor, ascale) {
    const now = state.t; const n = set.pieces.length;
    const fa = FORMS[cb.a.form], fb = FORMS[cb.b.form];
    ctx.ax = anchor.x; ctx.ay = anchor.y; ctx.az = anchor.z; ctx.as = ascale; ctx.n = n; ctx.t = reduced ? 0 : now;
    ctx.aspect = state.aspect; ctx.camZ = CUE_CAMZ(); ctx.side = mode === 'product' && !state.tall;
    for (let i = 0; i < n; i++) {
      const p = set.pieces[i];
      // appear / disappear
      if (set.state === 'enter' || set.state === 'idle') {
        const kk = reduced ? 1 : clamp((now - set.t0 - p.delay) / 0.75);
        p.appear = kk >= 1 ? 1 : easeOutBack(kk);
      } else if (set.state === 'exit') {
        const kk = reduced ? 1 : clamp((now - set.t0 - p.delay * 0.35) / 0.55);
        p.appear = 1 - easeOutCubic(kk);
      }
      // target
      if (set.state === 'exit') tmpA.copy(p.exit);
      else {
        fa(tmpA, p, i, ctx);
        if (cb.f > 0.001 && cb.a !== cb.b) { fb(tmpB, p, i, ctx); tmpA.lerp(tmpB, cb.f); }
      }
      if (reduced) { p.pos.copy(tmpA); p.vel.set(0, 0, 0); }
      else {
        const kS = set.state === 'exit' ? 9 : 16, c = set.state === 'exit' ? 4.5 : 5.2;
        tmpV.copy(tmpA).sub(p.pos).multiplyScalar(kS).addScaledVector(p.vel, -c);
        p.vel.addScaledVector(tmpV, dt);
        // cursor: push pieces away from the pointer in screen space
        if (state.hover) {
          tmpB.copy(p.pos).project(camera);
          const dx = (tmpB.x - state.px) * state.aspect, dy = tmpB.y - state.py; const d2 = dx * dx + dy * dy;
          if (d2 < 0.09 && tmpB.z < 1) {
            const d = Math.sqrt(d2) + 1e-4, f = (1 - d / 0.3) * 26 * dt;
            p.vel.x += (dx / d) * f * 1.4; p.vel.y += (dy / d) * f * 1.4;
            p.rot.x += f * 0.6; p.rot.z += f * 0.4;
          }
        }
        p.pos.addScaledVector(p.vel, dt);
        p.rot.x += p.spin.x * dt; p.rot.y += p.spin.y * dt; p.rot.z += p.spin.z * dt;
      }
      q.setFromEuler(p.rot);
      const s = Math.max(0.0001, p.base * p.appear * (p.kind === 'drop' || p.kind === 'bead' ? 1 : 1));
      sc.set(s, s, s);
      mtx.compose(p.pos, q, sc); p.mesh.setMatrixAt(p.j, mtx);
    }
    for (const m of set.meshes) m.instanceMatrix.needsUpdate = true;
    if (set.points) {
      const vis = set.state === 'exit' ? 1 - clamp((now - set.t0) / 0.6) : clamp((now - set.t0) / 1.0);
      const [sm, em] = set.points; const a1 = sm.geometry.attributes.position.array, a2 = em.geometry.attributes.position.array;
      const tt = reduced ? 0 : now;
      for (let i = 0; i < smokeData.length; i++) {
        const d = smokeData[i]; const ember = i >= smokeN;
        if (!reduced) {
          d.y += d.sp * dt * (ember ? 1.6 : 0.55);
          d.x += Math.sin(tt * 0.6 + d.ph + d.y * 0.6) * dt * (ember ? 0.5 : 0.35);
          if (d.y > 5) { d.y = -5; d.x = (Math.random() - 0.5) * 16; }
        }
        const arr = ember ? a2 : a1; const o = (ember ? i - smokeN : i) * 3;
        arr[o] = d.x + anchor.x * 0.6; arr[o + 1] = d.y; arr[o + 2] = d.z;
      }
      sm.geometry.attributes.position.needsUpdate = true; em.geometry.attributes.position.needsUpdate = true;
      sm.material.opacity = sm.userData.base * vis; em.material.opacity = em.userData.base * vis * (0.75 + 0.25 * Math.sin(tt * 9));
    }
  }
  function CUE_CAMZ() { return cuesFor()[0].cam[2]; }

  const bottlePos = new THREE.Vector3(), anchorV = new THREE.Vector3();
  // Physics runs in fixed small steps so slow devices still see the timeline in real time.
  function frame(now) {
    let total = Math.min(1, Math.max(0, (now - state.last) / 1000)); state.last = now;
    if (reduced) total = 0;
    do { const h = Math.min(total, 1 / 30); update(h); total -= h; } while (total > 1e-4);
    if (composer) composer.render(); else renderer.render(scene, camera);
    state.dirty = false;
  }
  function update(dt) {
    if (!reduced) state.t += dt;
    const t = state.t;
    // smoothed scroll value and pointer
    state.s += (state.sTarget - state.s) * (reduced ? 1 : 1 - Math.exp(-dt * 5));
    state.pxs += (state.px - state.pxs) * (1 - Math.exp(-dt * 3)); state.pys += (state.py - state.pys) * (1 - Math.exp(-dt * 3));
    const cb = cueBlend(); const A = cb.a, B = cb.b, f = cb.f;
    const L = (k, i) => lerp(A[k][i], B[k][i], f), Ls = k => lerp(A[k], B[k], f);

    // transition progress (fragrance change)
    let tp = 1; if (state.trans) { tp = reduced ? 1 : clamp((t - state.trans.t0) / 1.15); }
    const spinP = easeInOutCubic(tp);
    if (state.trans && !state.trans.swapped && tp >= 0.5) { swapLooks(state.trans.to); state.trans.swapped = true; }
    if (state.trans && tp >= 1) { finishTrans(); }
    let ip = 1;
    if (state.intro !== null) {
      ip = reduced ? 1 : clamp((t - state.intro) / 1.9);
      if (ip >= 1) { state.intro = null; bgU.uA0.value.copy(bgU.uB0.value); bgU.uA1.value.copy(bgU.uB1.value); bgU.uP.value = 0; wordCur.userData.u.uP.value = 1; }
    }
    const ie = easeOutCubic(ip);

    // camera
    const par = reduced ? 0 : 1;
    camera.position.set(L('cam', 0) + state.pxs * 0.35 * par, L('cam', 1) + state.pys * 0.22 * par, L('cam', 2));
    look.set(L('look', 0), L('look', 1), L('look', 2)); camera.lookAt(look);
    const kick = state.trans ? Math.sin(tp * Math.PI) * 1.6 : 0;
    if (Math.abs(camera.fov - (30 + kick)) > 0.001) { camera.fov = 30 + kick; camera.updateProjectionMatrix(); }

    // bottle
    state.bottleScale += (state.bottleScaleTarget - state.bottleScale) * (reduced ? 1 : 1 - Math.exp(-dt * 6));
    const dip = state.trans ? Math.sin(tp * Math.PI) : 0;
    const fl = reduced ? 0 : Math.sin(t * 0.9) * 0.06;
    bottlePos.set(L('b', 0), L('b', 1) + fl - dip * 0.18 - (1 - ie) * 4.2, L('b', 2));
    bottleRoot.position.copy(bottlePos);
    const spinCue = lerp(A.spin || 0, B.spin || 0, f);
    bottle.rotation.set(state.pys * -0.08 * par, Ls('ry') + (state.trans ? spinP * TAU : 0) + state.pxs * 0.35 * par + (reduced ? 0 : Math.sin(t * 0.35) * 0.1) + spinCue * t * 0.6 - (1 - ie) * Math.PI * 1.2, Ls('rz'));
    bottleRoot.scale.setScalar(Ls('s') * state.bottleScale * (1 - dip * 0.05) * lerp(0.7, 1, ie));

    // word
    const hide = Ls('hide');
    wordCur.userData.u.uHide.value = hide; wordOld.userData.u.uHide.value = hide;
    if (state.trans) {
      const wp = reduced ? 1 : clamp((t - state.trans.t0 - 0.12) / 0.95);
      wordCur.userData.u.uP.value = wp; wordOld.userData.u.uP.value = 1 + clamp((t - state.trans.t0) / 0.7);
    } else if (state.intro !== null) {
      wordCur.userData.u.uP.value = reduced ? 1 : clamp((t - state.intro - 0.35) / 1.1);
    }
    placeWord(wordCur, A); placeWord(wordOld, A);
    wordCur.visible = hide < 0.999; wordOld.visible = state.trans !== null && hide < 0.999;

    // background
    bgU.uTime.value = reduced ? 0 : t; bgU.uDim.value = Ls('dim');
    tmpV.copy(bottlePos).project(camera); bgU.uC.value.set(tmpV.x * 0.5 + 0.5, clamp(tmpV.y * 0.5 + 0.5, 0.2, 0.8));
    if (state.trans) bgU.uP.value = reduced ? 1 : easeInOutCubic(clamp((t - state.trans.t0) / 1.05));
    else if (state.intro !== null) bgU.uP.value = reduced ? 1 : easeInOutCubic(clamp((t - state.intro) / 1.3));
    rimCol.lerp(rimTarget, reduced ? 1 : 1 - Math.exp(-dt * 3)); rimL.color.copy(rimCol); rimR.color.copy(rimCol);

    // pieces
    const anchor = anchorV.set(L('b', 0), L('b', 1), L('b', 2));
    const as = Ls('s');
    for (const set of sets) if (set.group.visible) updatePieces(set, dt, cb, anchor, as);
    for (const set of sets) if (set.state === 'exit' && (reduced || t - set.t0 > 1.3)) { set.state = 'hidden'; set.group.visible = false; }

  }

  function swapLooks(i) {
    const f = F[i];
    liquidMat.color.set(f.liquid); liquidMat.emissive.set(f.liquid);
    drawLabel(labelCanvas, f, labelMl); labelTex.needsUpdate = true;
  }
  function finishTrans() {
    const to = state.trans.to;
    bgU.uA0.value.copy(bgU.uB0.value); bgU.uA1.value.copy(bgU.uB1.value); bgU.uP.value = 0;
    wordOld.userData.u.uP.value = 2; wordOld.visible = false;
    state.trans = null; state.index = to;
  }

  function enterSet(i) {
    const set = sets[i]; set.state = 'enter'; set.t0 = state.t; set.group.visible = true;
    const cb = cueBlend(); const fa = FORMS[cb.a.form]; const anchor = new THREE.Vector3(...cb.a.b);
    ctx.ax = anchor.x; ctx.ay = anchor.y; ctx.az = anchor.z; ctx.as = cb.a.s; ctx.n = set.pieces.length; ctx.t = state.t; ctx.aspect = state.aspect; ctx.camZ = CUE_CAMZ(); ctx.side = mode === 'product' && !state.tall;
    set.pieces.forEach((p, k) => {
      fa(tmpB, p, k, ctx);
      tmpV.copy(tmpB).sub(anchor); tmpV.z = 0; if (tmpV.lengthSq() < 0.01) tmpV.set(1, 0, 0); tmpV.normalize();
      p.pos.copy(tmpB).addScaledVector(tmpV, 7 + p.r[3] * 5); p.pos.z -= 6 + p.r[4] * 4;
      p.vel.set(0, 0, 0); p.appear = 0;
    });
  }
  function exitSet(i) {
    const set = sets[i]; if (set.state === 'hidden') return; set.state = 'exit'; set.t0 = state.t;
    for (const p of set.pieces) {
      tmpV.copy(p.pos).sub(bottlePos); tmpV.z = 0; if (tmpV.lengthSq() < 0.01) tmpV.set(0, 1, 0); tmpV.normalize();
      p.exit.copy(p.pos).addScaledVector(tmpV, 6 + p.r[2] * 4); p.exit.z += p.pos.z > 0 ? 4 : -3;
      p.vel.addScaledVector(tmpV, 3);
    }
  }

  function setFragrance(i) {
    if (i === state.index && !state.trans) return;
    if (state.trans) finishTransNow();
    const from = state.index;
    exitSet(from); enterSet(i);
    // words: old plane leaves, new plane enters
    const tmp = wordOld; wordOld = wordCur; wordCur = tmp;
    wordCur.userData.fi = i; wordOld.userData.fi = from;
    wordCur.userData.u.uMap.value = words[i].tex; wordCur.userData.u.uColor.value.set(F[i].word); wordCur.userData.u.uP.value = 0;
    wordOld.userData.u.uP.value = 1;
    bgU.uB0.value.set(F[i].inner); bgU.uB1.value.set(F[i].outer); bgU.uP.value = 0;
    rimTarget.set(F[i].rim);
    state.trans = { to: i, from, t0: state.t, swapped: false };
    state.index = i;
    if (reduced) { frame(performance.now()); }
    wake();
  }
  function finishTransNow() { if (!state.trans.swapped) swapLooks(state.trans.to); finishTrans(); }

  // first composition: everything visible once so shaders compile up front
  resize();
  for (const s of sets) s.group.visible = true;
  onProgress(0.78);
  try { if (renderer.compileAsync) await renderer.compileAsync(scene, camera); else renderer.compile(scene, camera); } catch { renderer.compile(scene, camera); }
  for (const s of sets) s.group.visible = false;
  onProgress(0.9);
  enterSet(index); sets[index].state = 'idle'; sets[index].t0 = -10;
  wordCur.userData.fi = index;
  state.intro = 0; state.t = 0;
  // pre-roll one frame (behind the curtain) so the first visible frame is complete
  state.last = performance.now(); frame(state.last);
  onProgress(1);

  function loop(now) { if (!state.running) return; state.raf = requestAnimationFrame(loop); frame(now); }
  function wake() {
    if (reduced) { state.last = performance.now(); frame(state.last); return; }
    if (state.running || !visibleFlag || document.hidden) return; state.running = true; state.last = performance.now(); state.raf = requestAnimationFrame(loop);
  }
  function sleep() { state.running = false; cancelAnimationFrame(state.raf); }
  let visibleFlag = true;
  const io = new IntersectionObserver(es => { visibleFlag = es.some(e => e.isIntersecting); visibleFlag ? wake() : sleep(); });
  io.observe(canvas);
  document.addEventListener('visibilitychange', () => (document.hidden ? sleep() : wake()));
  new ResizeObserver(() => { resize(); if (reduced) frame(performance.now()); }).observe(canvas.parentElement);

  return {
    get index() { return state.index; },
    start() { state.intro = state.t; enterSet(state.index); sets[state.index].t0 = state.t; wordCur.userData.u.uP.value = 0; bgU.uP.value = 0; wake(); },
    setFragrance,
    setScroll(s) { state.sTarget = s; if (reduced) { state.s = s; frame(performance.now()); } },
    setPointer(x, y, on = true) { state.px = x; state.py = y; state.hover = on; },
    setVisible(v) { visibleFlag = v; v ? wake() : sleep(); },
    setBottleScale(s) { state.bottleScaleTarget = s; if (reduced) frame(performance.now()); },
    setLabelMl(ml) { labelMl = ml; drawLabel(labelCanvas, F[state.index], ml); labelTex.needsUpdate = true; if (reduced) frame(performance.now()); },
    renderNow() { frame(performance.now()); },
  };
}
