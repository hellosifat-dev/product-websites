// The Sonora film: one full-bleed WebGL world behind the home page.
// A "director" maps smoothed native scroll to a timeline T (chapter index + progress)
// and every cue (camera, headphones, colours, light, particles, words) is a function of T.
// Everything is procedural: the headphones come from models.js, the rest is built here.
import * as THREE from '../vendor/three.min.js';
import { RoomEnvironment, EffectComposer, RenderPass, UnrealBloomPass, OutputPass, mergeGeometries, mergeVertices, SimplexNoise } from '../vendor/three.min.js';
import { buildHeadphones, buildBuds, createMaterials, makeContactShadow, stepColours, syncEngraveColour } from './models.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ramp = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const TAU = Math.PI * 2;
const BEAT = 60 / 92; // seconds per beat: rings, ribbons and pieces pulse on it

export const CHAPTERS = ['hero', 'quiet', 'inside', 'comfort', 'battery', 'colours', 'lineup', 'shop'];
// Where each chapter rests for a still frame (reduced motion).
const REST = [0.12, 0.5, 0.8, 0.5, 0.62, 0.5, 0.4, 0.4];
const WORDS = ['SONORA', 'HUSH', '', 'SOFT', '#H', 'FIVE', 'LINEUP', 'YOURS'];

// Piecewise eased track: keys [[T, value], ...]
function track(keys) {
  return (T) => {
    if (T <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      if (T <= keys[i][0]) {
        const [t0, v0] = keys[i - 1], [t1, v1] = keys[i];
        return v0 + (v1 - v0) * ramp(t0, t1, T);
      }
    }
    return keys[keys.length - 1][1];
  };
}

// ---------------------------------------------------------------------------
// The cue sheet. Positions are in world units around the headphones at the origin,
// framed for a 16:10 screen; `fit` says how much a shot pulls back on narrow screens,
// `sx` is a lens shift (fraction of the width) that makes room for text.
// ---------------------------------------------------------------------------
const SHOTS = [
  { t: 0.00, cam: [0, 0.22, 7.0], tgt: [0, -0.14, 0], fit: 1, sx: 0 },
  { t: 0.55, cam: [0.7, 0.0, 6.7], tgt: [0, -0.12, 0], fit: 1, sx: 0 },
  { t: 1.15, cam: [-1.8, 0.6, 7.0], tgt: [0, 0, 0], fit: 1, sx: 0.17 },
  { t: 1.65, cam: [-1.0, 0.15, 6.7], tgt: [0, -0.05, 0], fit: 1, sx: 0.17 },
  // inside: into the head space, through the knit, out to the exploded view
  { t: 2.00, cam: [-0.4, 0.3, 5.2], tgt: [0.45, -0.4, 0], fit: 0.8, sx: 0.05 },
  { t: 2.10, cam: [0.0, -0.48, 2.1], tgt: [0.95, -0.62, 0], fit: 0.3, sx: 0 },
  { t: 2.20, cam: [0.05, -0.62, 0.05], tgt: [1.3, -0.62, 0], fit: 0, sx: 0 },
  { t: 2.31, cam: [0.62, -0.62, 0.0], tgt: [1.6, -0.62, 0], fit: 0, sx: 0 },
  { t: 2.38, cam: [0.645, -0.62, 0.0], tgt: [1.6, -0.62, 0], fit: 0, sx: 0 },
  { t: 2.48, cam: [0.0, -0.62, 0.0], tgt: [1.2, -0.62, 0], fit: 0, sx: 0 },
  { t: 2.57, cam: [0.0, -0.36, 1.6], tgt: [0.45, -0.5, 0], fit: 0.4, sx: 0 },
  { t: 2.67, cam: [-2.7, 1.5, 6.8], tgt: [0.1, -0.1, 0], fit: 1, sx: -0.15 },
  { t: 2.95, cam: [-1.9, 0.9, 7.0], tgt: [0.1, -0.15, 0], fit: 1, sx: -0.15 },
  // comfort: the cushion, close
  { t: 3.16, cam: [-0.9, 0.05, 2.1], tgt: [0.62, -0.58, 0.05], fit: 0.5, sx: -0.22 },
  { t: 3.55, cam: [-0.5, -0.3, 1.45], tgt: [0.66, -0.66, 0.0], fit: 0.45, sx: -0.25 },
  // battery: from the left, where the cell lives
  { t: 4.10, cam: [-5.3, 0.9, 4.7], tgt: [-0.3, -0.15, 0], fit: 1, sx: 0.16 },
  { t: 4.60, cam: [-4.6, 0.45, 5.3], tgt: [-0.3, -0.2, 0], fit: 1, sx: 0.16 },
  // colourways: a carousel
  { t: 5.10, cam: [0, 2.0, 10.9], tgt: [0, -0.82, 0], fit: 1, sx: 0 },
  { t: 5.60, cam: [0, 1.6, 10.4], tgt: [0, -0.74, 0], fit: 1, sx: 0 },
  // lineup: a fixed camera; the models follow their cards
  { t: 6.05, cam: [0, 0.5, 9.5], tgt: [0, 0, 0], fit: 1, sx: 0 },
  { t: 6.62, cam: [0, 0.5, 9.5], tgt: [0, 0, 0], fit: 1, sx: 0 },
  // the shop
  { t: 7.15, cam: [-1.3, 0.3, 7.6], tgt: [0, -0.05, 0], fit: 1, sx: 0.23 },
  { t: 8.00, cam: [-0.5, 0.05, 7.3], tgt: [0, -0.05, 0], fit: 1, sx: 0.23 },
];

const YAW0 = 0.55;
const CUE = {
  yaw: track([[0, YAW0], [0.8, YAW0 + TAU], [1.1, YAW0 + TAU + 0.45], [1.75, YAW0 + TAU + 0.8], [2.05, TAU], [4.85, TAU], [5.05, TAU - 0.9], [5.85, TAU + 0.5], [6.6, TAU + 0.5], [7.1, TAU + 0.6], [8, TAU + 1.25]]),
  pitch: track([[0, 0.1], [0.8, 0.02], [1.6, 0.04], [2.0, 0], [7.1, 0], [8, 0.05]]),
  scale: track([[0, 1], [4.85, 1], [5.05, 0], [5.75, 0], [6.0, 1]]),
  explode: track([[2.47, 0], [2.64, 1], [3.0, 1], [3.18, 0]]),
  knit: track([[2.335, 1], [2.39, 0], [2.62, 0], [2.7, 1]]),
  tags: track([[2.62, 0], [2.7, 1], [2.97, 1], [3.05, 0]]),
  battery: track([[4.02, 0], [4.28, 1], [4.75, 1], [4.95, 0]]),
  gauge: track([[3.94, 0], [4.08, 1], [4.75, 1], [4.92, 0]]),
  fill: track([[4.08, 0], [4.5, 1]]),
  db: track([[1.08, 0], [1.48, 1]]),
  rings: track([[0, 1], [0.9, 0.9], [1.1, 1.25], [1.7, 1.0], [2.06, 0], [2.95, 0], [3.1, 0.2], [3.8, 0.2], [4.0, 0.55], [4.8, 0.55], [5.1, 0.35], [5.8, 0.35], [6.0, 0], [6.8, 0], [7.1, 0.6]]),
  ribbonAmp: track([[0, 1], [1.1, 1], [1.45, 0.06], [1.8, 0.06], [2.05, 0.7], [3.1, 0.5], [3.9, 1], [5.0, 0.8], [7.0, 0.7], [7.5, 1]]),
  ribbonAlpha: track([[2.03, 1], [2.11, 0], [2.62, 0], [2.74, 0.8], [3.08, 0.8], [3.2, 0.35], [3.8, 0.35], [4.0, 1], [5.85, 1], [6.05, 0.4], [6.8, 0.4], [7.05, 1]]),
  carousel: track([[4.92, 0], [5.18, 1], [5.8, 1], [6.0, 0]]),
  lineup: track([[5.8, 0], [6.05, 1], [6.7, 1], [6.95, 0]]),
  key: track([[0, 0.65], [3.05, 0.65], [3.6, -0.9], [4.1, 0.9], [8, 0.9]]),
  sheen: track([[2.98, 0], [3.15, 1], [3.75, 1], [3.95, 0]]),
  shadow: track([[0, 1], [1.9, 1], [2.05, 0], [3.9, 0], [4.15, 0.7], [4.85, 0.7], [5.0, 0], [6.9, 0], [7.1, 1]]),
  glowY: track([[0, 0.5], [4.9, 0.5], [5.15, 0.42], [5.9, 0.42], [6.1, 0.55], [7.0, 0.55], [7.2, 0.5]]),
};
const FORMATIONS = [[0, 'field'], [0.85, 'field'], [1.15, 'rings'], [1.8, 'rings'], [2.1, 'orbit'], [2.95, 'orbit'], [3.15, 'cloud'], [3.75, 'cloud'], [4.05, 'halo'], [4.8, 'halo'], [5.1, 'disc'], [5.8, 'disc'], [6.08, 'floor'], [6.75, 'floor'], [7.1, 'drift']];

// ---------------------------------------------------------------------------
// Shaders
// ---------------------------------------------------------------------------
const FULLSCREEN_VS = /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }`;
const BG_FS = /* glsl */`
uniform vec3 uGlow; uniform vec3 uMid; uniform vec3 uDeep;
uniform vec2 uCenter; uniform float uAspect; uniform float uBright; uniform float uPulse; uniform float uTime;
varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 p = vUv - uCenter; p.x *= uAspect;
  float d = length(p);
  vec3 col = mix(uMid, uDeep, smoothstep(0.2, 1.35, d));
  col = mix(col, uGlow, smoothstep(0.7, 0.0, d) * (0.82 + 0.18 * uPulse));
  col += uGlow * 0.07 * smoothstep(0.45, 0.0, abs(vUv.y - 0.3));
  vec2 q = vUv - 0.5; q.x *= 0.8;
  col *= 1.0 - dot(q, q) * 1.1;
  col *= uBright;
  col += (hash(vUv * vec2(1733.0, 947.0) + fract(uTime)) - 0.5) * (1.5 / 255.0);
  gl_FragColor = vec4(max(col, 0.0), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const PLANE_VS = /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const WORD_FS = /* glsl */`
uniform sampler2D uMap; uniform vec3 uColor; uniform float uReveal; uniform float uOpacity;
uniform float uEdges[9]; uniform int uCount;
varying vec2 vUv;
void main() {
  float idx = 0.0;
  for (int i = 0; i < 8; i++) { if (i < uCount && vUv.x > uEdges[i]) idx = float(i); }
  float n = max(float(uCount), 1.0);
  float r = clamp(uReveal * (1.0 + n * 0.11) - idx * 0.11, 0.0, 1.0);
  r = 1.0 - pow(1.0 - r, 3.0);
  vec2 uv = vUv; uv.y += (1.0 - r) * 0.92;
  float a = texture2D(uMap, uv).a * step(uv.y, 1.0);
  gl_FragColor = vec4(uColor, a * uOpacity);
  #include <colorspace_fragment>
}`;
const RING_FS = /* glsl */`
uniform vec3 uColor; uniform float uAlpha; uniform float uWidth; uniform float uScale;
varying vec2 vUv;
void main() {
  float r = length(vUv * 2.0 - 1.0);
  float edge = 1.0 - uWidth;
  float core = smoothstep(uWidth, 0.0, abs(r - edge));
  float glow = exp(-abs(r - edge) * uScale * 7.0) * 0.35;
  float a = (core + glow) * uAlpha * step(r, 1.0);
  gl_FragColor = vec4(uColor, a);
  #include <colorspace_fragment>
}`;
const GAUGE_FS = /* glsl */`
uniform vec3 uColor; uniform vec3 uTrack; uniform float uFill; uniform float uAlpha;
varying vec2 vUv;
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  float band = smoothstep(0.03, 0.0, abs(r - 0.9));
  float ang = fract(0.25 - atan(p.y, p.x) / 6.28318530718);
  float on = step(ang, uFill) * step(0.0001, uFill);
  float glow = exp(-abs(r - 0.9) * 40.0) * 0.5 * on;
  vec3 col = mix(uTrack, uColor, on);
  float a = (band * mix(0.25, 1.0, on) + glow) * uAlpha;
  gl_FragColor = vec4(col, a);
  #include <colorspace_fragment>
}`;
const RIBBON_VS = /* glsl */`
uniform float uTime; uniform float uBeat; uniform float uAmp; uniform float uFreq; uniform float uPhase; uniform float uThick; uniform float uHalf;
varying float vEdge; varying float vAcross;
void main() {
  vec3 p = position; float x = p.x;
  float env = exp(-pow(x / (uHalf * 0.6), 2.0));
  float w = sin(x * uFreq + uTime * 1.6 + uPhase) * 0.55 + sin(x * uFreq * 2.17 - uTime * 2.3 + uPhase * 1.3) * 0.3 + sin(x * uFreq * 4.9 + uTime * 3.7) * 0.15;
  vAcross = p.y * 2.0;
  p.y = w * env * uAmp * (0.72 + 0.5 * uBeat) + p.y * uThick;
  p.z += sin(x * 6.0 + uTime * 0.4 + uPhase) * 0.5;
  vEdge = smoothstep(uHalf, uHalf * 0.5, abs(x));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const RIBBON_FS = /* glsl */`
uniform vec3 uColor; uniform float uOpacity;
varying float vEdge; varying float vAcross;
void main() {
  float a = 1.0 - abs(vAcross); a *= a;
  gl_FragColor = vec4(uColor, a * vEdge * uOpacity);
  #include <colorspace_fragment>
}`;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Bake a model into one merged mesh per material (for the carousel and lineup, which never come apart).
function bake(root, keyOf) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const groups = new Map();
  const m = new THREE.Matrix4();
  root.traverse((o) => {
    if (!o.isMesh || !o.visible) return;
    const key = keyOf(o.material);
    if (!key) return;
    m.multiplyMatrices(inv, o.matrixWorld);
    let g = o.geometry.clone();
    for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
    if (!g.index) g = mergeVertices(g);
    g.applyMatrix4(m);
    if (m.determinant() < 0) { const idx = g.index.array; for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } }
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(g);
  });
  return [...groups].map(([key, list]) => ({ key, geometry: mergeGeometries(list, false) }));
}
function keyMap(mats) {
  const map = new Map();
  for (const [k, v] of Object.entries(mats)) if (v && v.isMaterial) map.set(v, k);
  return (mat) => map.get(mat);
}
function bakedGroup(parts, mats) {
  const g = new THREE.Group();
  for (const p of parts) if (mats[p.key]) g.add(new THREE.Mesh(p.geometry, mats[p.key]));
  return g;
}

// ---------------------------------------------------------------------------
export class Film {
  constructor(canvas, { mats, colour, finishes, small, reduce, onPick }) {
    this.canvas = canvas;
    this.mats = mats;
    this.colour = colour;
    this.finishes = finishes;
    this.small = small;
    this.reduce = reduce;
    this.onPick = onPick;
    this.hooks = [];
    this.T = 0; this.sy = 0; this.time = 3.2; this.intro = 1; this.introOn = false;
    this.manualExplode = 0; this.manualTarget = 0;
    this.dragYaw = 0; this.dragVel = 0;
    this.pointer = new THREE.Vector2(0, 0); this.pointerSm = new THREE.Vector2(0, 0); this.pointerActive = false;
    this.running = false; this.visible = true; this.dirty = true;
    this.chapters = []; this.slots = {}; this.tags = []; this.focus = null;
    this.activeIndex = -1; this.carouselRot = 0; this.carouselTarget = 0;
    this.word = { text: null, reveal: 0, pending: null, n: -1 };
    this.glowC = new THREE.Vector2(0.5, 0.5);
  }

  async init(progress = () => {}) {
    const small = this.small;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2));
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.NeutralToneMapping;
    r.toneMappingExposure = 1.04;

    const scene = this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(r);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.5;
    pmrem.dispose();
    const cam = this.camera = new THREE.PerspectiveCamera(30, 1, 0.03, 90);
    scene.add(cam);

    // world colours (current + target)
    const w = this.colour.world;
    this.world = {}; this.worldTarget = {};
    for (const k of ['glow', 'mid', 'deep', 'accent', 'word']) { this.world[k] = new THREE.Color(w[k]); this.worldTarget[k] = new THREE.Color(w[k]); }

    // lights: key, two rims and a coloured fill
    this.key = new THREE.DirectionalLight('#fff3e6', 2.7);
    this.rim = new THREE.DirectionalLight(this.world.accent.clone(), 3.6);
    this.rim.position.set(-5, 3, -5);
    this.rim2 = new THREE.DirectionalLight('#ffffff', 1.7);
    this.rim2.position.set(5.5, 1.2, -4.5);
    this.fill = new THREE.HemisphereLight(this.world.glow.clone(), this.world.deep.clone(), 0.55);
    scene.add(this.key, this.rim, this.rim2, this.fill);
    progress(0.45);

    this.buildBackground();
    this.buildWordmark();
    this.buildHero();
    this.buildRings();
    this.buildRibbons();
    this.buildGauge();
    this.buildParticles();
    progress(0.6);
    await new Promise(requestAnimationFrame);
    this.buildCarousel();
    this.buildLineup();
    progress(0.7);

    // post: bloom and output on larger screens; phones render straight to the canvas
    this.bloomOn = !small;
    if (this.bloomOn) {
      const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4 });
      this.composer = new EffectComposer(r, rt);
      this.composer.addPass(new RenderPass(scene, cam));
      this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.3, 0.5, 0.88);
      this.composer.addPass(this.bloom);
      this.composer.addPass(new OutputPass());
    }
    this.resize();
    new ResizeObserver(() => { this.resize(); this.dirty = true; }).observe(this.canvas);

    // compile every shader with everything visible, then draw the first frame
    const hidden = [];
    scene.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } });
    try { if (r.compileAsync) await r.compileAsync(scene, cam); else r.compile(scene, cam); } catch { r.compile(scene, cam); }
    hidden.forEach((o) => { o.visible = false; });
    progress(0.9);
    this.measure();
    this.sy = window.scrollY;
    this.update(0);
    this.draw();
    if (this.bloomOn) { this.draw(); }
    progress(1);
  }

  // ---------- scene pieces ----------
  buildBackground() {
    this.bgMat = new THREE.ShaderMaterial({
      uniforms: {
        uGlow: { value: this.world.glow }, uMid: { value: this.world.mid }, uDeep: { value: this.world.deep },
        uCenter: { value: this.glowC }, uAspect: { value: 1 }, uBright: { value: 1 }, uPulse: { value: 0 }, uTime: { value: 0 },
      },
      vertexShader: FULLSCREEN_VS, fragmentShader: BG_FS, depthTest: false, depthWrite: false,
    });
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.bgMat);
    bg.frustumCulled = false; bg.renderOrder = -100;
    this.scene.add(bg);
  }

  buildWordmark() {
    const c = this.wordCanvas = document.createElement('canvas');
    c.width = 2048; c.height = 512;
    const tex = this.wordTex = new THREE.CanvasTexture(c);
    tex.anisotropy = 8;
    this.wordMat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: tex }, uColor: { value: this.world.word }, uReveal: { value: 0 }, uOpacity: { value: 1 },
        uEdges: { value: new Array(9).fill(2) }, uCount: { value: 0 },
      },
      vertexShader: PLANE_VS, fragmentShader: WORD_FS, transparent: true, depthWrite: false,
    });
    this.wordMesh = new THREE.Mesh(new THREE.PlaneGeometry(4, 1), this.wordMat);
    this.wordMesh.renderOrder = -50;
    this.camera.add(this.wordMesh);
    this.WORD_DEPTH = 15.5;
    this.drawWord('SONORA');
    this.word.text = 'SONORA'; this.word.reveal = 1;
  }

  drawWord(text) {
    const c = this.wordCanvas, g = c.getContext('2d');
    g.clearRect(0, 0, c.width, c.height);
    const edges = this.wordMat.uniforms.uEdges.value;
    edges.fill(2);
    if (!text) { this.wordMat.uniforms.uCount.value = 0; this.wordTex.needsUpdate = true; return; }
    let size = 600;
    const setFont = () => { g.font = `800 ${size}px "Bricolage Grotesque", "Hanken Grotesk", system-ui, sans-serif`; };
    try { g.fontStretch = 'condensed'; } catch { /* older canvases */ }
    try { g.letterSpacing = '-8px'; } catch { /* ignore */ }
    setFont();
    while (g.measureText(text).width > c.width * 0.97 && size > 60) { size -= 10; setFont(); }
    const m = g.measureText(text);
    const asc = m.actualBoundingBoxAscent || size * 0.7;
    const x0 = (c.width - m.width) / 2;
    const base = c.height / 2 + asc / 2;
    g.fillStyle = '#ffffff';
    g.textBaseline = 'alphabetic';
    g.fillText(text, x0, base);
    const letters = [...text];
    let acc = '';
    letters.forEach((ch, i) => { edges[i] = (x0 + g.measureText(acc).width) / c.width; acc += ch; });
    this.wordMat.uniforms.uCount.value = Math.min(8, letters.length);
    this.wordTex.needsUpdate = true;
  }

  buildHero() {
    const rig = this.heroRig = new THREE.Group();
    // the knit fades away for the fly-through; transparency is a compile-time switch, so set it once
    this.mats.knit.transparent = true; this.mats.knit.needsUpdate = true;
    const model = this.hero = buildHeadphones(this.mats, { quality: this.small ? 0.7 : 1 });
    model.root.position.y = -0.62;
    rig.add(model.root);
    this.heroShadow = makeContactShadow(3.3, 1.5);
    this.heroShadow.position.y = -1.72;
    this.heroShadow.material.color = this.world.deep.clone();
    rig.add(this.heroShadow);
    this.scene.add(rig);
  }

  buildRings() {
    this.rings = [];
    const geo = new THREE.PlaneGeometry(2, 2);
    for (let i = 0; i < 5; i++) {
      const mat = new THREE.ShaderMaterial({
        uniforms: { uColor: { value: new THREE.Color() }, uAlpha: { value: 0 }, uWidth: { value: 0.01 }, uScale: { value: 1 } },
        vertexShader: PLANE_VS, fragmentShader: RING_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.renderOrder = 5;
      this.scene.add(mesh);
      this.rings.push(mesh);
    }
  }

  buildRibbons() {
    this.ribbons = [];
    const layers = this.small
      ? [{ depth: 4.2, y: -0.27, amp: 0.25, thick: 0.012, alpha: 0.5, lines: 2 }, { depth: 10, y: 0.02, amp: 0.7, thick: 0.03, alpha: 0.75, lines: 2 }, { depth: 17, y: 0.22, amp: 1.2, thick: 0.05, alpha: 0.5, lines: 1 }]
      : [{ depth: 4.2, y: -0.29, amp: 0.25, thick: 0.012, alpha: 0.55, lines: 3 }, { depth: 10, y: 0.02, amp: 0.75, thick: 0.03, alpha: 0.75, lines: 3 }, { depth: 17, y: 0.24, amp: 1.3, thick: 0.05, alpha: 0.55, lines: 2 }];
    let seed = 0;
    for (const L of layers) {
      for (let k = 0; k < L.lines; k++) {
        const geo = new THREE.PlaneGeometry(1, 1, this.small ? 160 : 280, 1);
        const mat = new THREE.ShaderMaterial({
          uniforms: {
            uTime: { value: 0 }, uBeat: { value: 0 }, uAmp: { value: L.amp * (1 - k * 0.22) }, uFreq: { value: (1 + k * 0.19 + seed * 0.04) * 15 },
            uPhase: { value: seed * 1.7 + k * 0.9 }, uThick: { value: L.thick }, uHalf: { value: 10 },
            uColor: { value: new THREE.Color() }, uOpacity: { value: L.alpha * (1 - k * 0.25) },
          },
          vertexShader: RIBBON_VS, fragmentShader: RIBBON_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.frustumCulled = false;
        mesh.userData = { ...L, freq: mat.uniforms.uFreq.value, base: L.alpha * (1 - k * 0.25), baseAmp: L.amp * (1 - k * 0.22), k };
        mesh.renderOrder = L.depth < 6 ? 20 : -40;
        this.camera.add(mesh);
        this.ribbons.push(mesh);
        seed++;
      }
    }
  }

  buildGauge() {
    const g = this.gauge = new THREE.Group();
    this.gaugeMat = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color() }, uTrack: { value: new THREE.Color() }, uFill: { value: 0 }, uAlpha: { value: 0 } },
      vertexShader: PLANE_VS, fragmentShader: GAUGE_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const R = 2.35;
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(R * 2 / 0.9, R * 2 / 0.9), this.gaugeMat);
    g.add(plane);
    const tickGeo = new THREE.BoxGeometry(0.022, 0.16, 0.01);
    this.tickMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false });
    const ticks = this.ticks = new THREE.InstancedMesh(tickGeo, this.tickMat, 60);
    const o = new THREE.Object3D();
    for (let i = 0; i < 60; i++) {
      const a = Math.PI / 2 - (i / 60) * TAU;
      o.position.set(Math.cos(a) * (R + 0.26), Math.sin(a) * (R + 0.26), 0);
      o.rotation.set(0, 0, a - Math.PI / 2);
      o.scale.setScalar(i % 5 === 0 ? 1.6 : 1);
      o.updateMatrix();
      ticks.setMatrixAt(i, o.matrix);
      ticks.setColorAt(i, new THREE.Color(0.3, 0.3, 0.3));
    }
    g.add(ticks);
    g.visible = false;
    this.scene.add(g);
    this.ticksLit = -1;
  }

  buildParticles() {
    const small = this.small;
    const noise = new SimplexNoise();
    let foam = new THREE.IcosahedronGeometry(1, small ? 3 : 4);
    foam.deleteAttribute('uv'); foam.deleteAttribute('normal');
    foam = mergeVertices(foam);
    const p = foam.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const n = 1 + 0.2 * noise.noise3d(v.x * 1.6, v.y * 1.6, v.z * 1.6) + 0.07 * noise.noise3d(v.x * 4, v.y * 4, v.z * 4);
      v.multiplyScalar(n); v.y *= 0.8;
      p.setXYZ(i, v.x, v.y, v.z);
    }
    foam.computeVertexNormals();
    const felt = new THREE.CylinderGeometry(1, 1, 0.24, 28, 1);
    const washer = new THREE.TorusGeometry(0.62, 0.24, 10, 28);

    this.foamMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.92, sheen: 0.8, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ffffff') });
    this.feltMat = new THREE.MeshPhysicalMaterial({ color: '#888888', roughness: 1, sheen: 0.7, sheenRoughness: 0.8, sheenColor: new THREE.Color('#ffffff') });
    this.washerMat = new THREE.MeshStandardMaterial({ color: '#cccccc', metalness: 1, roughness: 0.28 });

    const counts = small ? [44, 34, 18] : [96, 76, 40];
    const sizes = [[0.13, 0.34], [0.13, 0.3], [0.07, 0.13]];
    this.pieces = [];
    const R = rng(7);
    const meshes = [[foam, this.foamMat], [felt, this.feltMat], [washer, this.washerMat]].map(([g, m], t) => {
      const im = new THREE.InstancedMesh(g, m, counts[t]);
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      im.frustumCulled = false;
      this.scene.add(im);
      for (let i = 0; i < counts[t]; i++) {
        const axis = new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize();
        this.pieces.push({
          mesh: im, i, type: t, axis, spin: (R() - 0.5) * 1.4, angle: R() * TAU,
          size: lerp(sizes[t][0], sizes[t][1], Math.pow(R(), 1.6)), delay: R() * 0.38,
          ph: [R() * TAU, R() * TAU, R() * TAU], amp: 0.12 + R() * 0.28, off: new THREE.Vector3(),
        });
      }
      return im;
    });
    this.pieceMeshes = meshes;
    this.formations = this.makeFormations(this.pieces.length);
    this.tmpQ = new THREE.Quaternion(); this.tmpM = new THREE.Matrix4(); this.tmpS = new THREE.Vector3(); this.tmpV = new THREE.Vector3(); this.tmpV2 = new THREE.Vector3();
  }

  makeFormations(n) {
    const F = {};
    const make = (name, seed, fn) => {
      const R = rng(seed);
      const pos = new Float32Array(n * 3), sc = new Float32Array(n);
      for (let i = 0; i < n; i++) { const [x, y, z, s] = fn(i, R); pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; sc[i] = s ?? 1; }
      F[name] = { pos, sc };
    };
    const shell = (R, r0, r1) => { const u = R() * 2 - 1, a = R() * TAU, r = lerp(r0, r1, Math.cbrt(R())), s = Math.sqrt(1 - u * u); return [Math.cos(a) * s * r, u * r, Math.sin(a) * s * r]; };
    make('far', 11, (i, R) => { const [x, y, z] = shell(R, 26, 42); return [x, y, z - 10, 1]; });
    make('field', 12, (i, R) => {
      for (let k = 0; k < 40; k++) {
        const x = (R() * 2 - 1) * 11, y = (R() * 2 - 1) * 6, z = lerp(-11, 2.4, Math.pow(R(), 1.25));
        const inCore = Math.abs(x) < 2.4 && Math.abs(y) < 2.1 && z > -3.5;
        const blocking = z > 1.2 && Math.abs(x) < 3.6 && Math.abs(y) < 2.4;
        if (!inCore && !blocking) return [x, y, z, 1];
      }
      return [9, 5, -8, 1];
    });
    make('rings', 13, (i, R) => { const ring = i % 4, a = i * 2.39996 + R() * 0.2, rad = 2.7 + ring * 1.3 + (R() - 0.5) * 0.3; return [Math.cos(a) * rad, Math.sin(a) * rad * 0.92, -1.4 - ring * 0.5 + (R() - 0.5) * 0.4, 0.85]; });
    make('orbit', 14, (i, R) => { const [x, y, z] = shell(R, 7.5, 13); return [x, y * 0.7, z, 1]; });
    make('cloud', 15, (i, R) => {
      const c = new THREE.Vector3(0.66, -0.62, 0), camDir = new THREE.Vector3(-0.55, -0.22, 1.3).sub(c).normalize();
      for (let k = 0; k < 40; k++) {
        const [x, y, z] = shell(R, 0.95, 2.6);
        const d = new THREE.Vector3(x, y, z).normalize();
        if (d.dot(camDir) < 0.72) return [c.x + x, c.y + y, c.z + z, 0.36];
      }
      return [c.x - 2, c.y + 1.6, c.z - 1, 0.36];
    });
    make('halo', 16, (i, R) => { const a = R() * TAU, rad = lerp(3.4, 6.8, R()); return [Math.cos(a) * rad, Math.sin(a) * rad * 0.8, -1.5 - R() * 5, 0.95]; });
    make('disc', 17, (i, R) => { const a = R() * TAU, rad = lerp(4.6, 8.5, Math.sqrt(R())); return [Math.cos(a) * rad, -1.75 + (R() - 0.5) * 0.5 + (R() < 0.25 ? 3.6 + R() * 2 : 0), Math.sin(a) * rad - 0.5, 0.9]; });
    // lineup: the pieces drift up behind the title, clear of the cards
    make('floor', 18, (i, R) => [(R() * 2 - 1) * 15, lerp(0.6, 5.5, R()), lerp(-19, -8, R()), 0.75]);
    make('drift', 19, (i, R) => {
      for (let k = 0; k < 40; k++) {
        const x = (R() * 2 - 1) * 11, y = (R() * 2 - 1) * 6, z = lerp(-12, 2.6, Math.pow(R(), 0.7));
        if (!(Math.abs(x) < 2.6 && Math.abs(y) < 2.2 && z > -3.5) && !(z > 1 && Math.abs(x) < 4)) return [x, y, z, 0.9];
      }
      return [-9, 4, -9, 0.9];
    });
    return F;
  }

  buildCarousel() {
    const base = createMaterials(this.finishes[0]);
    const proto = buildHeadphones(base, { quality: this.small ? 0.5 : 0.75 });
    proto.root.position.y = -0.62;
    const holder = new THREE.Group(); holder.add(proto.root);
    const parts = bake(holder, keyMap(base));
    this.carousel = new THREE.Group();
    this.carousel.position.set(0, -0.55, 0);
    this.carouselItems = this.finishes.map((c, i) => {
      const mats = createMaterials(c);
      const item = new THREE.Group();
      const model = bakedGroup(parts, mats);
      item.add(model);
      item.userData = { id: c.id, angle: (i / this.finishes.length) * TAU, mats };
      model.traverse((o) => { o.userData.finish = c.id; });
      this.carousel.add(item);
      return item;
    });
    this.carousel.visible = false;
    this.scene.add(this.carousel);
  }

  buildLineup() {
    const air = createMaterials({ shell: '#a79bc8', metal: '#d1ccdf', soft: '#7d70a3', knit: '#6e6393' });
    const buds = createMaterials({ shell: '#2c4d70', metal: '#b5c1cd', soft: '#2a3f57', knit: '#3a5675' });
    const mk = (mats, built, y) => {
      built.root.position.y = y;
      const holder = new THREE.Group(); holder.add(built.root);
      const g = bakedGroup(bake(holder, keyMap(mats)), mats);
      const rig = new THREE.Group(); rig.add(g);
      const sh = makeContactShadow(3.2, 1.4);
      sh.material.color = this.world.deep.clone();
      sh.position.y = -1.6;
      rig.add(sh);
      rig.userData.shadow = sh;
      rig.visible = false;
      this.scene.add(rig);
      return rig;
    };
    this.airRig = mk(air, buildHeadphones(air, { quality: this.small ? 0.5 : 0.75, variant: 'air' }), -0.55);
    this.budsRig = mk(buds, buildBuds(buds, { quality: this.small ? 0.6 : 0.9 }), -1.0);
    this.budsRig.userData.shadow.scale.set(0.8, 0.8, 0.8);
    this.budsRig.userData.shadow.position.y = -1.02;
  }

  // ---------- page wiring ----------
  attach({ chapters, tags, slots }) {
    this.chapters = chapters.map((el) => ({ el, top: 0, h: 1 }));
    this.tags = tags.map((el) => ({ el, key: el.dataset.tag }));
    this.slots = slots;
    this.measure();
    window.addEventListener('resize', () => this.measure());
    if (document.fonts) document.fonts.ready.then(() => this.measure());
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      this.pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
      this.pointerActive = true;
    }, { passive: true });
    document.addEventListener('pointerleave', () => { this.pointerActive = false; });
    this.setupDrag();
    window.addEventListener('click', (e) => this.pick(e));
    window.addEventListener('scroll', () => { this.dirty = true; if (!this.running) this.kick(); }, { passive: true });
  }

  measure() {
    const y = window.scrollY;
    for (const c of this.chapters) { const r = c.el.getBoundingClientRect(); c.top = r.top + y; c.h = Math.max(1, r.height); }
    this.dirty = true;
  }

  setupDrag() {
    let id = null, lastX = 0, sx = 0, sy = 0, decided = false;
    const interactive = (t) => t.closest('a, button, input, select, label, textarea, summary, .no-drag');
    window.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || this.T > 0.95 || interactive(e.target) || !e.target.closest('.ch-hero')) return;
      id = e.pointerId; lastX = sx = e.clientX; sy = e.clientY; decided = e.pointerType === 'mouse'; this.dragging = true;
      document.documentElement.classList.add('grab');
    });
    window.addEventListener('pointermove', (e) => {
      if (id !== e.pointerId) return;
      if (!decided) {
        const dx = Math.abs(e.clientX - sx), dy = Math.abs(e.clientY - sy);
        if (dx + dy < 6) return;
        decided = true;
        if (dy >= dx) { id = null; this.dragging = false; document.documentElement.classList.remove('grab'); return; }
      }
      const dx = e.clientX - lastX; lastX = e.clientX;
      this.dragYaw += dx * 0.008; this.dragVel = dx * 0.008;
      this.dirty = true;
      document.documentElement.classList.add('turned');
    });
    const end = (e) => { if (e.pointerId === id) { id = null; this.dragging = false; document.documentElement.classList.remove('grab'); } };
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  }

  pick(e) {
    if (this.T < 5.05 || this.T > 5.85 || e.target.closest('a, button, input, select, label, textarea, summary')) return;
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1), this.camera);
    const hit = ray.intersectObject(this.carousel, true)[0];
    if (hit && hit.object.userData.finish && this.onPick) this.onPick(hit.object.userData.finish);
  }

  setFinish(colour, instant = false) {
    this.colour = colour;
    for (const k of Object.keys(this.worldTarget)) { this.worldTarget[k].set(colour.world[k]); if (instant || this.reduce) this.world[k].copy(this.worldTarget[k]); }
    const i = this.finishes.findIndex((c) => c.id === colour.id);
    if (i >= 0) {
      const a = -(i / this.finishes.length) * TAU;
      let d = a - this.carouselTarget; d = Math.atan2(Math.sin(d), Math.cos(d));
      this.carouselTarget += d;
      if (instant || this.reduce) this.carouselRot = this.carouselTarget;
    }
    this.dirty = true; this.kick();
  }

  setManualExplode(on) { this.manualTarget = on ? 1 : 0; this.dirty = true; this.kick(); }
  onFrame(fn) { this.hooks.push(fn); }
  playIntro() { if (this.reduce) { this.intro = 1; return; } this.intro = 0; this.introOn = true; this.kick(); }

  setVisible(v) { this.visible = v; if (v) this.kick(); }
  kick() {
    if (this.running || !this.visible || document.hidden) return;
    this.running = true; this.last = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }
  loop(now) {
    if (!this.visible || document.hidden) { this.running = false; return; }
    // rAF can hand back a timestamp from before kick(); never step backwards
    const dt = clamp((now - this.last) / 1000, 0, 0.05); this.last = Math.max(this.last, now);
    const changed = this.update(dt);
    if (changed || !this.reduce) this.draw();
    if (this.reduce && !changed && !this.dirty) { this.running = false; return; }
    requestAnimationFrame((t) => this.loop(t));
  }

  resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.w = w; this.h = h;
    this.renderer.setSize(w, h, false);
    if (this.composer) {
      this.composer.setPixelRatio(this.renderer.getPixelRatio());
      this.composer.setSize(w, h);
    }
    this.camera.aspect = w / h;
    const aspect = this.camera.aspect;
    // camera-space layers sized to the frame
    const tan = Math.tan(THREE.MathUtils.degToRad(15));
    const D = this.WORD_DEPTH, visH = 2 * D * tan, visW = visH * aspect;
    const ww = visW * (aspect < 0.9 ? 1.22 : 0.97);
    this.wordMesh.scale.set(ww / 4, ww / 4, 1);
    this.wordMesh.position.set(0, visH * (aspect < 0.9 ? 0.02 : 0.06), -D);
    for (const r of this.ribbons) {
      const d = r.userData.depth, vh = 2 * d * tan, vw = vh * aspect;
      r.scale.set(vw * 1.35, 1, 1);
      r.material.uniforms.uHalf.value = 0.5;
      // narrow screens squeeze the ribbon, so slow the wave down to keep it a wave
      r.material.uniforms.uFreq.value = r.userData.freq * clamp(aspect / 1.6, 0.38, 1);
      r.position.set(0, r.userData.y * vh, -d);
    }
    this.dirty = true;
  }

  timeline(sy) {
    const C = this.chapters;
    if (!C.length) return 0;
    const vh = window.innerHeight;
    if (this.reduce) {
      const mid = sy + vh * 0.5;
      let i = 0;
      for (let k = 0; k < C.length; k++) if (mid >= C[k].top) i = k;
      return i + REST[i];
    }
    if (sy < C[0].top) return 0;
    for (let i = 0; i < C.length; i++) {
      if (sy < C[i].top + C[i].h) return i + clamp((sy - C[i].top) / C[i].h, 0, 1);
    }
    return C.length;
  }

  // Interpolate the shot list at T.
  shot(T, out) {
    const S = SHOTS;
    let i = 0;
    while (i < S.length - 2 && T > S[i + 1].t) i++;
    const a = S[i], b = S[i + 1];
    const u = clamp((T - a.t) / (b.t - a.t), 0, 1);
    const p0 = S[Math.max(0, i - 1)], p3 = S[Math.min(S.length - 1, i + 2)];
    const cr = (k, j) => {
      const P0 = p0[k][j], P1 = a[k][j], P2 = b[k][j], P3 = p3[k][j];
      const t = u, t2 = t * t, t3 = t2 * t;
      return 0.5 * ((2 * P1) + (-P0 + P2) * t + (2 * P0 - 5 * P1 + 4 * P2 - P3) * t2 + (-P0 + 3 * P1 - 3 * P2 + P3) * t3);
    };
    const e = u * u * (3 - 2 * u);
    for (let j = 0; j < 3; j++) { out.cam[j] = cr('cam', j); out.tgt[j] = cr('tgt', j); }
    out.fit = lerp(a.fit, b.fit, e);
    out.sx = lerp(a.sx, b.sx, e);
    return out;
  }

  // ---------- the director: everything below is a function of T ----------
  update(dt) {
    const reduce = this.reduce;
    if (!reduce) this.time += dt;
    const t = reduce ? 3.2 : this.time;
    const y = window.scrollY;
    if (reduce) this.sy = y;
    else { this.sy += (y - this.sy) * (1 - Math.exp(-dt * 6.5)); if (Math.abs(y - this.sy) < 0.15) this.sy = y; }
    const T = this.timeline(this.sy);
    const changedT = Math.abs(T - this.T) > 1e-5;
    this.T = T;
    if (this.introOn) { this.intro = Math.min(1, this.intro + dt / 2.3); if (this.intro >= 1) this.introOn = false; }
    const intro = this.intro;
    const aspect = this.camera.aspect || 1.6;
    const desk = ramp(0.85, 1.25, aspect);
    const beat = reduce ? 0.4 : Math.exp(-((t / BEAT) % 1) * 5);

    // colours
    let colourMoving = false;
    const k = reduce ? 1 : 1 - Math.exp(-dt * 4);
    for (const key of Object.keys(this.world)) {
      const c = this.world[key], tg = this.worldTarget[key];
      if (Math.abs(c.r - tg.r) + Math.abs(c.g - tg.g) + Math.abs(c.b - tg.b) > 0.002) { c.lerp(tg, k); colourMoving = true; } else c.copy(tg);
    }
    if (stepColours(this.mats, reduce ? 10 : dt)) colourMoving = true;
    syncEngraveColour(this.mats);
    const W = this.world;
    this.rim.color.copy(W.accent);
    this.fill.color.copy(W.glow); this.fill.groundColor.copy(W.deep);
    this.heroShadow.material.color.copy(W.deep);
    this.foamMat.color.copy(W.glow).lerp(W.accent, 0.3); this.foamMat.sheenColor.copy(W.accent);
    this.feltMat.color.copy(W.word).lerp(W.glow, 0.4);
    this.feltMat.sheenColor.copy(W.accent);
    this.washerMat.color.copy(this.mats.metal.color);

    // camera
    const S = this.shot(T, { cam: [0, 0, 0], tgt: [0, 0, 0] });
    const fitK = lerp(1, Math.pow(Math.max(1, 1.6 / aspect), 0.37), S.fit);
    const cam = this.camera;
    const tgt = new THREE.Vector3(...S.tgt);
    const pos = new THREE.Vector3(...S.cam).sub(tgt).multiplyScalar(fitK).add(tgt);
    // a slow handheld drift and a little cursor parallax on the wide shots
    const wide = S.fit;
    this.pointerSm.lerp(this.pointerActive ? this.pointer : new THREE.Vector2(0, 0), reduce ? 1 : 1 - Math.exp(-dt * 3));
    if (!reduce) {
      pos.x += (Math.sin(t * 0.21) * 0.08 + this.pointerSm.x * 0.35) * wide;
      pos.y += (Math.sin(t * 0.17 + 1) * 0.05 + this.pointerSm.y * 0.2) * wide;
    }
    // intro: a slow push-in
    pos.sub(tgt).multiplyScalar(1 + (1 - easeOutCubic(intro)) * 0.28).add(tgt);
    cam.position.copy(pos);
    cam.lookAt(tgt);
    cam.fov = 30;
    cam.updateProjectionMatrix();
    const sx = S.sx * desk;
    cam.projectionMatrix.elements[8] = -2 * sx;
    // phones: the copy sits low in the chapters, so the model rides a little higher
    const lift = (1 - desk) * Math.max(ramp(0.75, 1.1, T) * (1 - ramp(4.7, 5.0, T)), ramp(6.9, 7.15, T)) * 0.1;
    cam.projectionMatrix.elements[9] = -2 * lift;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    cam.updateMatrixWorld();

    // headphones
    const rig = this.heroRig;
    if (!reduce && !this.dragging) { this.dragYaw += this.dragVel; this.dragVel *= Math.pow(0.92, dt * 60); }
    const heroZone = 1 - ramp(0.8, 1.1, T);
    if (heroZone <= 0) { this.dragYaw *= Math.pow(0.9, dt * 60); }
    const ei = easeOutExpo(intro);
    let scale = CUE.scale(T) * lerp(0.82, 1, ei);
    let rpos = new THREE.Vector3(0, -(1 - ei) * 3.4, 0);
    let yaw = CUE.yaw(T) + this.dragYaw - (1 - ei) * 2.2 + this.pointerSm.x * 0.16 * wide;
    let pitch = CUE.pitch(T) - this.pointerSm.y * 0.08 * wide + (1 - ei) * 0.4;
    if (!reduce) { rpos.y += Math.sin(t * 0.9) * 0.05 * wide; pitch += Math.sin(t * 0.6) * 0.02 * wide; }

    // lineup: models sit on their cards
    const line = CUE.lineup(T);
    const place = (id, halfH) => {
      const el = this.slots[id];
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const D = 9.0;
      const nx = ((r.left + r.width / 2) / window.innerWidth) * 2 - 1, ny = -(((r.top + r.height * 0.5) / window.innerHeight) * 2 - 1);
      const v = new THREE.Vector3(nx, ny, 0.5).unproject(cam).sub(cam.position).normalize();
      const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd);
      const p = cam.position.clone().addScaledVector(v, D / v.dot(fwd));
      const visH = 2 * D * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
      const s = ((Math.min(r.height, r.width * 1.05) / window.innerHeight) * visH * 0.5) / halfH;
      return { p, s };
    };
    if (line > 0) {
      const one = place('one', 1.5);
      if (one) { rpos.lerp(one.p, line); scale = lerp(scale, one.s, line); yaw = lerp(yaw, TAU + 0.5 + (reduce ? 0 : Math.sin(t * 0.5) * 0.25), line); pitch = lerp(pitch, 0.12, line); }
      for (const [rigX, id, half, y0] of [[this.airRig, 'air', 1.4, 0], [this.budsRig, 'buds', 1.15, 0.1]]) {
        const pl = place(id, half);
        rigX.visible = !!pl && line > 0.01;
        if (pl) {
          rigX.position.copy(pl.p); rigX.position.y += y0 * pl.s;
          rigX.scale.setScalar(pl.s * easeOutCubic(line));
          rigX.rotation.set(0.12, (id === 'buds' ? 0.35 : 0.55) + (reduce ? 0 : Math.sin(t * 0.5 + (id === 'air' ? 1 : 2)) * 0.25), 0);
        }
      }
    } else { this.airRig.visible = false; this.budsRig.visible = false; }

    rig.position.copy(rpos);
    rig.scale.setScalar(Math.max(0.0001, scale));
    rig.rotation.set(pitch, yaw, 0, 'YXZ');
    rig.visible = scale > 0.002;

    // explode, knit, battery
    const mk = reduce ? this.manualTarget : (this.manualExplode += (this.manualTarget - this.manualExplode) * (1 - Math.exp(-dt * 4.5)));
    const ex = Math.max(CUE.explode(T), mk * heroZone);
    const batt = CUE.battery(T);
    for (const p of this.hero.parts) {
      let e = ex;
      if (p.name === 'battery') e = Math.max(e, batt);
      if (p.name === 'back' && p.parent.parent.scale.x < 0) e = Math.max(e, batt * 1.15);
      p.position.copy(p.userData.base).addScaledVector(p.userData.offset, e);
    }
    const knit = CUE.knit(T);
    this.mats.knit.opacity = knit;
    this.mats.knit.depthWrite = knit > 0.5;
    this.heroShadow.material.opacity = CUE.shadow(T) * (1 - ex * 0.7) * ei;
    const sheen = CUE.sheen(T);
    this.mats.soft.sheenColor.set('#ffffff').lerp(W.accent, sheen * 0.6);
    this.mats.soft.sheenRoughness = lerp(0.42, 0.3, sheen);

    // lights: key swings round during the cushion close-up to drag the sheen across it
    const ka = CUE.key(T) + (reduce ? 0 : Math.sin(t * 0.3) * 0.08);
    this.key.position.set(Math.sin(ka) * 6.5, 4.6, Math.cos(ka) * 6.5);
    this.key.intensity = 2.7 + sheen * 0.8;

    // background glow follows the headphones on screen
    rig.updateMatrixWorld(true);
    const hp = new THREE.Vector3().setFromMatrixPosition(rig.matrixWorld);
    const pr = hp.clone().project(cam);
    const gx = clamp((pr.x + 1) / 2, 0.15, 0.85), gy = clamp((pr.y + 1) / 2, 0.2, 0.8);
    const gTarget = new THREE.Vector2(lerp(0.5, gx, rig.visible ? 0.85 : 0), lerp(CUE.glowY(T), gy, rig.visible && line < 0.5 ? 0.7 : 0));
    this.glowC.lerp(gTarget, reduce ? 1 : 1 - Math.exp(-dt * 3));
    const bu = this.bgMat.uniforms;
    bu.uAspect.value = aspect; bu.uBright.value = lerp(0.12, 1, easeOutCubic(intro)); bu.uPulse.value = beat; bu.uTime.value = t;

    // wordmark: one word per chapter, letters rise in, drop out
    const ci = Math.min(CHAPTERS.length - 1, Math.floor(T + 0.12));
    let want = WORDS[ci];
    const fill = CUE.fill(T);
    const hours = Math.round(fill * 60);
    if (want === '#H') want = `${hours}H`;
    const wd = this.word;
    if (want !== wd.text) {
      if (wd.text && wd.text.endsWith('H') && want.endsWith('H') && /^\d+H$/.test(want) && /^\d+H$/.test(wd.text)) { this.drawWord(want); wd.text = want; }
      else if (reduce || !wd.text || wd.reveal <= 0.001) { this.drawWord(want); wd.text = want; wd.reveal = reduce ? 1 : 0; }
      else wd.reveal = Math.max(0, wd.reveal - dt * 3.2);
    } else if (wd.reveal < 1) wd.reveal = Math.min(1, wd.reveal + dt * 0.9);
    const wordIntro = ramp(0.08, 0.75, intro);
    this.wordMat.uniforms.uReveal.value = Math.min(wd.reveal, wordIntro);
    this.wordMat.uniforms.uColor.value.copy(W.word).lerp(W.glow, 0.42);
    // keep the word centred on the screen when the lens shifts the product sideways
    const wordVisW = 2 * this.WORD_DEPTH * Math.tan(THREE.MathUtils.degToRad(15)) * aspect;
    this.wordMesh.position.x = -this.pointerSm.x * 0.25 - sx * wordVisW * 0.75;
    this.wordMesh.visible = !!wd.text;

    // rings: one born on every beat
    const ringK = CUE.rings(T) * ramp(0.3, 0.9, intro);
    const ringScale = Math.max(1, rig.scale.x);
    this.rings.forEach((m, i) => {
      const f = reduce ? (i + 0.5) / this.rings.length : ((t / (BEAT * this.rings.length)) + i / this.rings.length) % 1;
      const s = lerp(1.6, 9.5, Math.pow(f, 0.8)) * ringScale;
      m.position.copy(hp);
      m.quaternion.copy(cam.quaternion);
      m.scale.setScalar(s);
      const u = m.material.uniforms;
      u.uColor.value.copy(W.accent).multiplyScalar(1.5);
      u.uAlpha.value = Math.pow(1 - f, 1.6) * ramp(0, 0.08, f) * ringK * 0.55;
      u.uWidth.value = 0.03 / s; u.uScale.value = s;
      m.visible = u.uAlpha.value > 0.002;
    });

    // ribbons
    const ra = CUE.ribbonAmp(T), rAlpha = CUE.ribbonAlpha(T) * ramp(0.2, 0.8, intro);
    for (const r of this.ribbons) {
      const u = r.material.uniforms;
      u.uTime.value = t; u.uBeat.value = beat; u.uAmp.value = r.userData.baseAmp * ra;
      u.uColor.value.copy(W.accent).multiplyScalar(r.userData.depth < 6 ? 1.1 : 1.6);
      u.uOpacity.value = r.userData.base * rAlpha;
      r.visible = rAlpha > 0.01;
    }

    // battery gauge
    const gv = CUE.gauge(T);
    this.gauge.visible = gv > 0.01;
    if (this.gauge.visible) {
      this.gauge.position.copy(hp);
      this.gauge.quaternion.copy(cam.quaternion);
      const gu = this.gaugeMat.uniforms;
      gu.uFill.value = fill; gu.uAlpha.value = gv; gu.uColor.value.copy(W.accent).multiplyScalar(1.7); gu.uTrack.value.copy(W.accent).multiplyScalar(0.45);
      this.tickMat.opacity = gv;
      if (hours !== this.ticksLit) {
        const on = W.accent.clone().multiplyScalar(2.2), off = W.accent.clone().multiplyScalar(0.25);
        for (let i = 0; i < 60; i++) this.ticks.setColorAt(i, i < hours ? on : off);
        this.ticks.instanceColor.needsUpdate = true;
        this.ticksLit = hours;
      }
    }

    // carousel
    const car = CUE.carousel(T);
    this.carousel.visible = car > 0.01;
    if (this.carousel.visible) {
      this.carouselRot += (this.carouselTarget - this.carouselRot) * (reduce ? 1 : 1 - Math.exp(-dt * 3.2));
      const local = clamp(T - 5, 0, 1);
      const rot = this.carouselRot + (reduce ? 0 : (local - 0.5) * 0.5 + Math.sin(t * 0.25) * 0.05);
      const Rr = 3.3;
      this.carouselItems.forEach((it, i) => {
        const a = it.userData.angle + rot;
        const st = easeOutCubic(clamp(car * 1.6 - i * 0.12, 0, 1));
        it.position.set(Math.sin(a) * Rr, Math.sin(t * 0.8 + i) * 0.06, Math.cos(a) * Rr);
        it.rotation.set(0.05, a + 0.6 + (reduce ? 0 : t * 0.15), 0);
        const front = (Math.cos(a) + 1) / 2;
        it.scale.setScalar(Math.max(0.0001, st * lerp(0.48, 0.64, front)));
      });
    }

    // particles
    this.updatePieces(T, t, dt, beat, intro);

    // labels
    rig.updateMatrixWorld(true);
    const tagShow = Math.max(CUE.tags(T), ramp(0.55, 0.9, mk) * heroZone);
    if (this.tags.length) {
      const v = this.tmpV;
      for (const tg of this.tags) {
        const a = this.hero.anchors[tg.key];
        if (!a || tagShow <= 0.001) { tg.el.style.opacity = '0'; continue; }
        v.copy(a.point); a.obj.localToWorld(v); v.project(cam);
        const x = (v.x + 1) / 2 * this.w, yy = (1 - v.y) / 2 * this.h;
        tg.el.style.transform = `translate(${x.toFixed(1)}px, ${yy.toFixed(1)}px)`;
        tg.el.style.opacity = tagShow.toFixed(3);
        tg.el.classList.toggle('flip', x > this.w * 0.6);
        tg.el.classList.toggle('on', this.focus === tg.key);
      }
    }

    this.info = { T, chapter: ci, local: T - Math.floor(T), hours, db: Math.round(CUE.db(T) * 38), intro };
    for (const h of this.hooks) h(this.info);
    const changed = this.dirty || changedT || colourMoving || this.introOn || Math.abs(this.manualTarget - this.manualExplode) > 0.001;
    this.dirty = false;
    return changed;
  }

  updatePieces(T, t, dt, beat, intro) {
    const F = this.formations;
    let a = FORMATIONS[0], b = FORMATIONS[0];
    for (let i = 0; i < FORMATIONS.length; i++) { if (T >= FORMATIONS[i][0]) { a = FORMATIONS[i]; b = FORMATIONS[Math.min(i + 1, FORMATIONS.length - 1)]; } }
    let w = a === b || a[1] === b[1] ? 0 : clamp((T - a[0]) / (b[0] - a[0]), 0, 1);
    let A = F[a[1]], B = F[b[1]];
    // intro: fly in from far away
    const introW = easeOutCubic(intro);
    const reduce = this.reduce;
    const ray = this.pointerActive && !reduce ? (() => { const r = new THREE.Raycaster(); r.setFromCamera(this.pointerSm, this.camera); return r.ray; })() : null;
    const far = F.far;
    const v = this.tmpV, q = this.tmpQ, m = this.tmpM, s = this.tmpS, cp = this.tmpV2;
    const pulse = 1 + beat * 0.04;
    for (let n = 0; n < this.pieces.length; n++) {
      const p = this.pieces[n];
      const wi = easeOutCubic(clamp((w - p.delay) / (1 - 0.38), 0, 1));
      const j = n * 3;
      let x = lerp(A.pos[j], B.pos[j], wi), y = lerp(A.pos[j + 1], B.pos[j + 1], wi), z = lerp(A.pos[j + 2], B.pos[j + 2], wi);
      let sc = lerp(A.sc[n], B.sc[n], wi);
      if (introW < 1) {
        const wI = easeOutCubic(clamp((introW - p.delay * 0.6) / 0.77, 0, 1));
        x = lerp(far.pos[j], x, wI); y = lerp(far.pos[j + 1], y, wI); z = lerp(far.pos[j + 2], z, wI);
      }
      if (!reduce) {
        x += Math.sin(t * 0.31 + p.ph[0]) * p.amp; y += Math.sin(t * 0.27 + p.ph[1]) * p.amp * 1.2; z += Math.sin(t * 0.23 + p.ph[2]) * p.amp;
      }
      v.set(x, y, z);
      // the cursor pushes pieces aside
      let tx = 0, ty = 0, tz = 0;
      if (ray) {
        ray.closestPointToPoint(v, cp);
        const d = cp.distanceTo(v), R = 1.5;
        if (d < R) { cp.subVectors(v, cp).normalize().multiplyScalar((R - d) * 1.1); tx = cp.x; ty = cp.y; tz = cp.z; }
      }
      const kk = reduce ? 1 : 1 - Math.exp(-dt * 5);
      p.off.x += (tx - p.off.x) * kk; p.off.y += (ty - p.off.y) * kk; p.off.z += (tz - p.off.z) * kk;
      v.add(p.off);
      if (!reduce) p.angle += p.spin * dt;
      q.setFromAxisAngle(p.axis, p.angle + (reduce ? 0 : t * 0.2));
      s.setScalar(p.size * sc * pulse);
      m.compose(v, q, s);
      p.mesh.setMatrixAt(p.i, m);
    }
    for (const im of this.pieceMeshes) im.instanceMatrix.needsUpdate = true;
  }

  draw() {
    if (this.composer) this.composer.render();
    else this.renderer.render(this.scene, this.camera);
  }

  // Copy a region of the frame (for the view transition to a product page).
  snapshot(rect) {
    try {
      this.update(0); this.draw();
      const pr = this.renderer.getPixelRatio();
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(rect.width * pr)); c.height = Math.max(1, Math.round(rect.height * pr));
      c.getContext('2d').drawImage(this.canvas, rect.left * pr, rect.top * pr, rect.width * pr, rect.height * pr, 0, 0, c.width, c.height);
      return c;
    } catch { return null; }
  }
}
