// Shonali Cha stage: a coloured field, a giant word, the blend's glass and its flying pieces.
import * as THREE from './vendor/three.min.js';
import { RoomEnvironment, EffectComposer, RenderPass, UnrealBloomPass, OutputPass } from './vendor/three.min.js';
import { buildPieceKinds } from './pieces.js';
import { BLENDS, photoURL } from './data.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const outCubic = t => 1 - Math.pow(1 - t, 3);
const outExpo = t => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
const inOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const outBack = t => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

const FOV = 32, CAMZ = 10, TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
const WORD_Z = -1.7;
export const CHAPTER_WORDS = [null, 'Hills', 'Hands', 'Brew'];

const BG_VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }';
const BG_FRAG = `
uniform vec3 uField; uniform vec3 uDeep; uniform vec3 uGlow; uniform vec2 uRes; uniform vec2 uCenter; uniform float uTime; uniform float uSteep; uniform float uFlash;
varying vec2 vUv;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec2 p = vUv - 0.5; p.x *= uRes.x / uRes.y;
  float d = length(p - uCenter);
  vec3 col = mix(uDeep, uField, smoothstep(1.15, 0.08, d));
  col = mix(col, uGlow, exp(-d * d * 4.0) * (0.2 + uFlash * 0.35));
  float beam = pow(max(0.0, sin((p.x * 0.9 + p.y * 1.6) * 4.2 + uTime * 0.12)), 6.0) * smoothstep(0.8, -0.4, p.y + p.x * 0.3);
  col += uGlow * beam * 0.05;
  col *= 1.0 - uSteep * 0.22;
  col += (h(gl_FragCoord.xy + fract(uTime)) - 0.5) / 255.0 * 1.5;
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const PROD_VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const PROD_COMMON = `
uniform sampler2D map; uniform sampler2D plate; uniform vec4 uProd; uniform vec4 uKey; uniform float uOpacity; uniform float uHasPlate;
varying vec2 vUv;
float lum(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float maskF(){
  vec2 p = vec2(vUv.x, 1.0 - vUv.y);
  float d = length((p - uProd.xy) / uProd.zw);
  float m = 1.0 - smoothstep(1.1, 2.05, d);
  vec2 e = min(vUv, 1.0 - vUv);
  // feather the photo well inside its own edges so no rectangle shows against the colour field
  float f = smoothstep(0.0, 0.2, e.x) * smoothstep(0.0, 0.1, e.y);
  return m * f * f * (3.0 - 2.0 * f);
}`;
const PROD_MUL = PROD_COMMON + `
void main(){
  vec3 c = texture2D(map, vUv).rgb; vec3 p = texture2D(plate, vUv).rgb;
  vec3 r = clamp(c / max(p, vec3(0.02)), 0.0, 1.5);
  float m = maskF() * uOpacity * uHasPlate;
  gl_FragColor = vec4(mix(vec3(1.0), r, m), 1.0);
  #include <colorspace_fragment>
}`;
const PROD_COL = PROD_COMMON + `
void main(){
  vec3 c = texture2D(map, vUv).rgb; vec3 p = texture2D(plate, vUv).rgb;
  float lc = lum(c), lp = lum(p);
  vec3 cc = c / max(lc, 0.04), pc = p / max(lp, 0.04);
  float k = length(cc - pc) * uKey.w + abs(lc - lp) / max(lp, 0.06) * uKey.z;
  float a = mix(1.0, smoothstep(uKey.x, uKey.y, k), uHasPlate);
  gl_FragColor = vec4(c, a * maskF() * uOpacity);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const WORD_FRAG = `
uniform sampler2D map; uniform vec3 uColor; uniform float uIn; uniform float uOut; uniform float uOpacity;
varying vec2 vUv;
void main(){
  float li = clamp(uIn * 1.6 - vUv.x * 0.6, 0.0, 1.0); li = 1.0 - pow(1.0 - li, 3.0);
  float lo = clamp(uOut * 1.6 - vUv.x * 0.6, 0.0, 1.0); lo = lo * lo;
  float o = (1.0 - li) * -0.95 + lo * 0.95;
  vec2 uv = vec2(vUv.x, vUv.y - o);
  float a = 0.0;
  if (uv.y > 0.0 && uv.y < 1.0) a = texture2D(map, uv).a;
  gl_FragColor = vec4(uColor, a * uOpacity);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function buildPlate(img, fill) {
  const W = 96, H = Math.max(8, Math.round(96 * img.naturalHeight / img.naturalWidth));
  const mid = document.createElement('canvas'); mid.width = W * 4; mid.height = H * 4;
  mid.getContext('2d').drawImage(img, 0, 0, mid.width, mid.height);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(mid, 0, 0, W, H);
  const d = g.getImageData(0, 0, W, H); // throws if the image is not CORS-clean
  const N = W * H, ch = [new Float32Array(N), new Float32Array(N), new Float32Array(N)], unk = new Uint8Array(N);
  const [cx, cy, rx, ry] = fill;
  let sum = [0, 0, 0], cnt = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, u = (x + 0.5) / W, v = (y + 0.5) / H;
    for (let c = 0; c < 3; c++) ch[c][i] = d.data[i * 4 + c];
    const e = ((u - cx) / rx) ** 2 + ((v - cy) / ry) ** 2;
    if (e < 1) unk[i] = 1; else if (e < 1.5) { for (let c = 0; c < 3; c++) sum[c] += ch[c][i]; cnt++; }
  }
  for (let i = 0; i < N; i++) if (unk[i]) for (let c = 0; c < 3; c++) ch[c][i] = sum[c] / Math.max(1, cnt);
  for (let it = 0; it < 700; it++) {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; if (!unk[i]) continue;
      const l = x > 0 ? i - 1 : i, r = x < W - 1 ? i + 1 : i, t = y > 0 ? i - W : i, b = y < H - 1 ? i + W : i;
      for (let c = 0; c < 3; c++) { const a = ch[c]; a[i] = (a[l] + a[r] + a[t] + a[b]) * 0.25; }
    }
  }
  for (let i = 0; i < N; i++) for (let c = 0; c < 3; c++) d.data[i * 4 + c] = ch[c][i];
  g.putImageData(d, 0, 0);
  return cv;
}

function wordTexture(word, family) {
  const fs = 420, pad = 70;
  const cv = document.createElement('canvas');
  const g = cv.getContext('2d');
  const font = `italic 600 ${fs}px ${family}`;
  g.font = font;
  const w = Math.ceil(g.measureText(word).width + pad * 2);
  cv.width = Math.min(4096, w); cv.height = Math.round(fs * 1.32);
  g.font = font; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#fff';
  g.fillText(word, cv.width / 2, fs * 0.98);
  const t = new THREE.CanvasTexture(cv); t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace;
  return { tex: t, aspect: cv.width / cv.height };
}

class PieceSet {
  constructor(kinds, seed) {
    this.group = new THREE.Group();
    this.group.visible = false;
    this.meshes = [];
    let total = 0;
    for (const k of kinds) total += k.count;
    this.n = total;
    const A = n => new Float32Array(n);
    Object.assign(this, { hx: A(total), hy: A(total), hz: A(total), ph: A(total), sp: A(total), sc: A(total), del: A(total), r1: A(total), r2: A(total), r3: A(total),
      ox: A(total), oy: A(total), oz: A(total), vx: A(total), vy: A(total), vz: A(total), q: A(total * 4), ax: A(total * 3) });
    let k = 0;
    const q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3();
    for (const kind of kinds) {
      const im = new THREE.InstancedMesh(kind.geo, kind.mat, kind.count);
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      im.frustumCulled = false;
      im.userData.start = k; im.userData.kind = kind.name;
      this.group.add(im); this.meshes.push(im);
      for (let i = 0; i < kind.count; i++, k++) {
        const s = seed * 1000 + k * 7.13;
        let x, y, z, tries = 0;
        const L = hash(s + 1);
        do {
          x = (hash(s + 2 + tries * 3.1) * 2 - 1) * 0.98; y = (hash(s + 3 + tries * 5.7) * 2 - 1) * 0.96;
          if (L < 0.42) z = -6 + hash(s + 4) * 4.2; else if (L < 0.68) z = -1.4 + hash(s + 4) * 1.2; else z = 0.4 + hash(s + 4) * 2.7;
          tries++;
        } while (tries < 14 && z > -1.6 && hash(s + 9 + tries) > 0.1 && ((Math.abs(x) < 0.34 && Math.abs(y) < 0.66) || (x < -0.24 && y < -0.14) || (x > 0.4 && y < -0.22) || (x < -0.45 && y > 0.55) || y > 0.8));
        this.hx[k] = x; this.hy[k] = y; this.hz[k] = z;
        this.ph[k] = hash(s + 5) * 100; this.sp[k] = (0.25 + hash(s + 6) * 0.7) * (hash(s + 7) > 0.5 ? 1 : -1);
        this.sc[k] = lerp(kind.size[0], kind.size[1], hash(s + 8)) * 0.82;
        this.del[k] = hash(s + 10); this.r1[k] = hash(s + 11); this.r2[k] = hash(s + 12); this.r3[k] = hash(s + 13);
        e.set(hash(s + 14) * 6.28, hash(s + 15) * 6.28, hash(s + 16) * 6.28); q.setFromEuler(e); q.toArray(this.q, k * 4);
        v.set(hash(s + 17) - 0.5, hash(s + 18) - 0.5, hash(s + 19) - 0.5).normalize(); v.toArray(this.ax, k * 3);
      }
    }
    this.state = 'idle'; this.p = 0; this.dir = 1;
  }
}

export async function createTeaScene(canvas, opts = {}) {
  const mobile = !!opts.mobile, reduced = !!opts.reduced, single = opts.mode === 'single';
  const blends = opts.blends || BLENDS;
  const onProgress = opts.onProgress || (() => {});
  const displayFamily = opts.font || '"Bodoni Moda", Georgia, serif';

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);
  camera.position.set(0, 0, CAMZ);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.62;
  const hemi = new THREE.HemisphereLight('#ffffff', '#442211', 0.55); scene.add(hemi);
  const key = new THREE.DirectionalLight('#fff1dc', 1.9); key.position.set(-4, 6, 8); scene.add(key);
  const rim = new THREE.DirectionalLight('#ffd27a', 2.6); rim.position.set(5, 3, -6); scene.add(rim);
  const fill = new THREE.PointLight('#ffffff', 6, 30, 2); fill.position.set(0, -2, 6); scene.add(fill);

  // field
  const C = h => new THREE.Color(h);
  const col = { field: C(blends[0].colors.field), deep: C(blends[0].colors.deep), glow: C(blends[0].colors.glow), word: C(blends[0].colors.word) };
  const bgMat = new THREE.ShaderMaterial({
    vertexShader: BG_VERT, fragmentShader: BG_FRAG, depthTest: false, depthWrite: false,
    uniforms: { uField: { value: col.field.clone() }, uDeep: { value: C('#0b0604') }, uGlow: { value: col.glow.clone() }, uRes: { value: new THREE.Vector2(1, 1) }, uCenter: { value: new THREE.Vector2(0, 0.04) }, uTime: { value: 0 }, uSteep: { value: 0 }, uFlash: { value: 0 } }
  });
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat); bg.renderOrder = -100; bg.frustumCulled = false; scene.add(bg);

  // ring flash on slide change
  const ringMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.96, 1, 128), ringMat); ring.position.z = -1.2; ring.renderOrder = 6; scene.add(ring);

  // fonts first, they are needed for the word textures
  try { await document.fonts.load(`italic 600 120px ${displayFamily}`); } catch (e) { /* fall back to Georgia */ }
  onProgress(0.12);

  // words
  const wordGeo = new THREE.PlaneGeometry(1, 1);
  const makeWordMesh = () => {
    const m = new THREE.Mesh(wordGeo, new THREE.ShaderMaterial({
      vertexShader: PROD_VERT, fragmentShader: WORD_FRAG, transparent: true, depthWrite: false,
      uniforms: { map: { value: null }, uColor: { value: col.word.clone() }, uIn: { value: 0 }, uOut: { value: 0 }, uOpacity: { value: 1 } }
    }));
    m.renderOrder = 5; m.position.z = WORD_Z; m.visible = false; scene.add(m); return m;
  };
  const words = [makeWordMesh(), makeWordMesh()];
  const wordCache = new Map();
  const getWord = w => { if (!wordCache.has(w)) wordCache.set(w, wordTexture(w, displayFamily)); return wordCache.get(w); };
  let wordFront = 0, currentWord = '';

  // products
  const loader = new THREE.TextureLoader(); loader.setCrossOrigin('anonymous');
  const products = [];
  let loaded = 0;
  await Promise.all(blends.map(async (b, i) => {
    const tex = await loader.loadAsync(photoURL(b, mobile ? Math.min(1000, b.photo.w) : b.photo.w));
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    let plateTex, has = 1;
    try { const cv = buildPlate(tex.image, b.photo.fill); plateTex = new THREE.CanvasTexture(cv); plateTex.generateMipmaps = false; plateTex.minFilter = THREE.LinearFilter; }
    catch (e) { has = 0; plateTex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); }
    plateTex.colorSpace = THREE.SRGBColorSpace; plateTex.needsUpdate = true;
    const aspect = tex.image.naturalWidth / tex.image.naturalHeight;
    const k = b.photo.key || [0.15, 0.45];
    const uniforms = { map: { value: tex }, plate: { value: plateTex }, uProd: { value: new THREE.Vector4(...b.photo.prod) }, uKey: { value: new THREE.Vector4(k[0], k[1], k[2] ?? 0.55, k[3] ?? 0.5) }, uOpacity: { value: 0 }, uHasPlate: { value: has } };
    const geo = new THREE.PlaneGeometry(1, 1);
    const mul = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: PROD_VERT, fragmentShader: PROD_MUL, uniforms, transparent: true, depthWrite: false, toneMapped: false,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }));
    const colm = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: PROD_VERT, fragmentShader: PROD_COL, uniforms, transparent: true, depthWrite: false }));
    mul.renderOrder = 10; colm.renderOrder = 11;
    const inner = new THREE.Group(); inner.add(mul, colm);
    const g = new THREE.Group(); g.add(inner); g.visible = false; scene.add(g);
    products[i] = { g, inner, uniforms, aspect, b, has, anim: { x: 0, y: 0, s: 1, r: 0, o: 0 } };
    loaded++; onProgress(0.12 + 0.6 * loaded / blends.length);
  }));

  // pieces
  const kinds = buildPieceKinds(mobile);
  const sets = blends.map((b, i) => { const s = new PieceSet(kinds[b.id], i + 1); scene.add(s.group); return s; });
  onProgress(0.8);

  // post
  let composer = null, bloom = null;
  if (!mobile && !opts.noBloom) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.14, 0.35, 1.12);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
  }

  // state
  const S = {
    cur: opts.initial || 0, t: 0, chapter: 0, chapterT: 0, steep: 0, steepT: 0,
    pointer: new THREE.Vector2(0, 0), pointerT: new THREE.Vector2(0, 0), pointerActive: false,
    kick: 0, flash: 0, ring: 1, introDone: false, running: false, needs: true,
    w: 1, h: 1, aspect: 1, layout: opts.layout || 'center', wordOverride: null
  };
  const tweens = [];
  const tween = (dur, fn, { delay = 0, ease = t => t, done, key } = {}) => {
    if (key) for (let i = tweens.length - 1; i >= 0; i--) if (tweens[i].key === key) tweens.splice(i, 1);
    if (reduced) { fn(1); done && done(); return; }
    tweens.push({ start: S.t + delay, dur, fn, ease, done, key });
  };

  const colFrom = { field: new THREE.Color(), deep: new THREE.Color(), glow: new THREE.Color(), word: new THREE.Color() };
  const colTo = { field: new THREE.Color(), deep: new THREE.Color(), glow: new THREE.Color(), word: new THREE.Color() };
  function setColors(b, dur = 0.9) {
    for (const k of ['field', 'deep', 'glow', 'word']) {
      colFrom[k].copy(k === 'field' ? bgMat.uniforms.uField.value : k === 'deep' ? bgMat.uniforms.uDeep.value : k === 'glow' ? bgMat.uniforms.uGlow.value : col.word);
      colTo[k].set(b.colors[k]);
    }
    tween(dur, t => {
      bgMat.uniforms.uField.value.lerpColors(colFrom.field, colTo.field, t);
      bgMat.uniforms.uDeep.value.lerpColors(colFrom.deep, colTo.deep, t);
      bgMat.uniforms.uGlow.value.lerpColors(colFrom.glow, colTo.glow, t);
      col.word.lerpColors(colFrom.word, colTo.word, t);
      rim.color.copy(bgMat.uniforms.uGlow.value);
      hemi.groundColor.copy(bgMat.uniforms.uDeep.value);
      for (const w of words) w.material.uniforms.uColor.value.copy(col.word);
    }, { ease: inOut, key: 'col' });
  }

  function showWord(text, instant) {
    if (text === currentWord) return;
    currentWord = text;
    const old = words[wordFront]; wordFront = 1 - wordFront; const nw = words[wordFront];
    const wt = getWord(text);
    nw.material.uniforms.map.value = wt.tex; nw.userData.aspect = wt.aspect; nw.visible = true;
    nw.material.uniforms.uOut.value = 0; nw.material.uniforms.uIn.value = instant ? 1 : 0;
    layoutWord(nw);
    if (old.visible) { const u = old.material.uniforms; const from = u.uOut.value; tween(0.55, t => { u.uOut.value = lerp(from, 1, t); }, { ease: t => t, key: 'w' + (1 - wordFront), done: () => { if (old !== words[wordFront]) old.visible = false; } }); }
    if (!instant) tween(1.05, t => { nw.material.uniforms.uIn.value = t; }, { delay: 0.12, ease: t => t, key: 'w' + wordFront });
  }

  function visAt(z) { const hh = (CAMZ - z) * TAN; return { hh, hw: hh * S.aspect }; }

  function layoutWord(m) {
    const { hh, hw } = visAt(WORD_Z);
    const a = m.userData.aspect || 3;
    const side = single && S.layout === 'right' && S.aspect >= 0.8;
    let H = Math.min((hw * 2 * (side ? 0.56 : mobile ? 1.0 : 0.94)) / a, hh * 2 * (side ? 0.5 : 0.62));
    m.scale.set(H * a, H, 1);
    m.userData.baseY = hh * (S.aspect < 0.8 ? 0.2 : 0.06);
    m.position.y = m.userData.baseY;
  }

  function layoutProducts() {
    const { hh, hw } = visAt(0);
    for (const p of products) {
      const [cx, cy, rx, ry] = p.b.photo.prod;
      const glassAspect = (rx / ry) * p.aspect;
      const portrait = S.aspect < 0.8;
      const gh = Math.min(hh * 2 * (portrait ? 0.46 : 0.6), hw * 2 * (portrait ? 0.74 : 0.5) / glassAspect);
      const H = gh / (2 * ry), W = H * p.aspect;
      p.inner.scale.set(W, H, 1);
      p.inner.position.set((0.5 - cx) * W, (cy - 0.5) * H, 0);
    }
  }

  function resize() {
    const r = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    S.w = w; S.h = h; S.aspect = w / h;
    renderer.setSize(w, h, false);
    camera.aspect = S.aspect; camera.updateProjectionMatrix();
    bgMat.uniforms.uRes.value.set(w, h);
    bgMat.uniforms.uCenter.value.set(S.layout === 'right' && S.aspect > 0.8 ? 0.22 * S.aspect : 0, S.aspect < 0.8 ? 0.12 : 0.03);
    if (composer) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); }
    layoutProducts();
    for (const m of words) if (m.visible) layoutWord(m);
    S.needs = true;
  }

  // director keyframes: product (fractions of the half-view), camera
  const portraitKeys = [{ x: 0, y: 0.16, s: 1 }, { x: 0, y: 0.5, s: 0.6 }, { x: 0, y: 0.3, s: 0.72 }, { x: 0, y: 0.52, s: 0.58 }];
  const wideKeys = [{ x: 0, y: -0.02, s: 1 }, { x: 0.46, y: -0.06, s: 0.74 }, { x: 0, y: 0.1, s: 0.7 }, { x: -0.46, y: -0.04, s: 0.86 }];
  const camKeys = [{ y: 0, z: 0 }, { y: 0.35, z: 0.6 }, { y: -0.2, z: -1.3 }, { y: 0, z: 0 }];
  const wordKeys = [{ o: 1, y: 0 }, { o: 0.26, y: 0.35 }, { o: 0.22, y: 0.1 }, { o: 0.24, y: 0.25 }];
  const sample = (keys, c, f) => { const i = clamp(Math.floor(c), 0, keys.length - 1), j = Math.min(keys.length - 1, i + 1), t = smooth(clamp(c - i, 0, 1)); return lerp(keys[i][f], keys[j][f], t); };

  const dummy = new THREE.Object3D(), tq = new THREE.Quaternion(), sq = new THREE.Quaternion(), av = new THREE.Vector3();

  function updateSet(set, base) {
    if (!set.group.visible) return;
    const t = S.t, N = set.n;
    const c = S.chapter;
    const wB = clamp(1 - c, 0, 1), wT = clamp(1 - Math.abs(c - 1), 0, 1), wS = clamp(1 - Math.abs(c - 2), 0, 1), wR = clamp(1 - Math.abs(c - 3), 0, 1);
    const px = base.x, py = base.y;
    const mx = S.pointer.x, my = S.pointer.y;
    const entering = set.state === 'in', leaving = set.state === 'out';
    const P = set.p;
    const port = S.aspect < 0.8 && !single;
    for (const im of set.meshes) {
      const start = im.userData.start;
      for (let i = 0; i < im.count; i++) {
        const k = start + i;
        const z0 = set.hz[k];
        const { hh, hw } = visAt(z0);
        const ph = set.ph[k];
        const sideX = single && S.layout === 'right' && S.aspect >= 0.8 && z0 > -1.6;
        let x = (sideX ? 0.08 + (set.hx[k] + 1) * 0.46 : set.hx[k]) * hw + Math.sin(t * 0.35 + ph) * 0.2;
        const hy0 = port && z0 > -1.6 ? 0.08 + (set.hy[k] + 1) * 0.36 : set.hy[k];
        let y = hy0 * hh + Math.cos(t * 0.29 + ph * 1.7) * 0.24;
        let z = z0 + Math.sin(t * 0.23 + ph * 2.1) * 0.25;
        if (wB < 1) {
          x *= wB; y *= wB; z *= wB;
          if (wT > 0) {
            const R = 6, r = k % R, col = Math.floor(k / R), cols = Math.ceil(N / R);
            const u = ((col + 0.5) / cols + t * 0.01 + r * 0.137) % 1;
            const tz = -0.6 - r * 1.25, v = visAt(tz);
            x += wT * ((u * 2 - 1) * v.hw * 1.08);
            y += wT * (((port ? 0.12 : -0.97) + r * 0.115 + 0.05 * Math.sin(u * 7.5 + r * 1.3)) * v.hh);
            z += wT * tz;
          }
          if (wS > 0) {
            const a = (k / N) * Math.PI * 2 * 2.6 + t * 0.32, rad = 1.9 + set.r1[k] * 0.8;
            x += wS * (px + Math.cos(a) * rad);
            y += wS * (py - 0.9 + (k / N) * 3.9 + Math.sin(t * 0.5 + ph) * 0.1);
            z += wS * (Math.sin(a) * rad * 0.85 - 0.3);
          }
          if (wR > 0) {
            const fall = ((t * (0.28 + S.steep * 0.3) + set.r2[k] * 9) % 9);
            x += wR * (px + (set.r1[k] - 0.5) * (mobile ? 3.2 : 4.4));
            y += wR * (py + 4.2 - fall * (port ? 0.62 : 1));
            z += wR * ((set.r3[k] - 0.5) * 3.2 - 0.4);
          }
        }
        let s = set.sc[k];
        if (S.band && !single) {
          // keep the process steps readable: hide pieces crossing the live text band (screen px)
          const v = visAt(z), sy = (1 - (y - camera.position.y) / v.hh) * 0.5 * S.h, m = 34;
          const b = clamp((sy - S.band[0] + m) / m, 0, 1) * clamp((S.band[1] + m - sy) / m, 0, 1);
          s *= 1 - b;
        }
        let spin = 0;
        if (entering && P < 1) {
          const lp = clamp((P - set.del[k] * 0.3) / 0.7, 0, 1), e = outCubic(lp);
          const sx = px + (set.r1[k] - 0.5) * 0.6, sy = py + (set.r2[k] - 0.5) * 0.9, sz = -1.6;
          x = lerp(sx, x, e); y = lerp(sy, y, e); z = lerp(sz, z, e);
          s *= Math.max(0.001, outBack(lp)); spin = (1 - e) * 7;
        } else if (leaving) {
          const lp = clamp((P - set.del[k] * 0.25) / 0.75, 0, 1), e = lp * lp;
          let dx = x - px + set.dir * 1.2, dy = y - py; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
          x += dx * e * 13; y += dy * e * 9; z += e * 6 * set.r3[k]; spin = e * 9; s *= 1 - e * 0.3;
        }
        // cursor: push pieces away from the pointer, spring back home
        if (S.pointerActive && !reduced) {
          const v = visAt(z), cxp = mx * v.hw + camera.position.x, cyp = my * v.hh + camera.position.y;
          const ddx = x + set.ox[k] - cxp, ddy = y + set.oy[k] - cyp, dd = Math.hypot(ddx, ddy), R = 1.5;
          if (dd < R && dd > 0.0001) { const f = (1 - dd / R) * 9 * (1 / 60); set.vx[k] += ddx / dd * f; set.vy[k] += ddy / dd * f; set.vz[k] += f * 0.3; }
        }
        set.vx[k] += -set.ox[k] * 0.02; set.vy[k] += -set.oy[k] * 0.02; set.vz[k] += -set.oz[k] * 0.02;
        set.vx[k] *= 0.9; set.vy[k] *= 0.9; set.vz[k] *= 0.9;
        set.ox[k] += set.vx[k]; set.oy[k] += set.vy[k]; set.oz[k] += set.vz[k];
        const push = Math.hypot(set.vx[k], set.vy[k]);
        dummy.position.set(x + set.ox[k], y + set.oy[k], z + set.oz[k]);
        tq.fromArray(set.q, k * 4);
        av.fromArray(set.ax, k * 3);
        sq.setFromAxisAngle(av, t * set.sp[k] * 0.6 + spin + push * 6 + set.ox[k] * 2);
        dummy.quaternion.copy(tq).multiply(sq);
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
      }
      im.instanceMatrix.needsUpdate = true;
    }
  }

  function slide(i, dir = 1, first = false) {
    const prev = S.cur;
    S.cur = (i + blends.length) % blends.length;
    const b = blends[S.cur];
    setColors(b, first ? 1.4 : 0.9);
    if (S.chapter < 0.5 || single) showWord(S.wordOverride || b.word);
    // outgoing
    if (!first && prev !== S.cur) {
      const op = products[prev], os = sets[prev];
      const a0 = { ...op.anim };
      tween(0.6, t => { op.anim.x = lerp(a0.x, -dir * 1.6, t); op.anim.s = lerp(a0.s, 0.86, t); op.anim.r = lerp(a0.r, dir * 0.1, t); }, { ease: t => t * t, key: 'pm' + prev });
      tween(0.5, t => { op.anim.o = lerp(a0.o, 0, t); }, { ease: t => t, key: 'po' + prev, done: () => { if (S.cur !== prev) op.g.visible = false; } });
      os.state = 'out'; os.dir = -dir; os.p = 0;
      tween(1.0, t => { os.p = t; }, { key: 'set' + prev, done: () => { if (S.cur !== prev) { os.group.visible = false; os.state = 'idle'; } } });
    }
    // incoming
    const np = products[S.cur], ns = sets[S.cur];
    np.g.visible = true;
    Object.assign(np.anim, first ? { x: 0, y: -0.9, s: 0.84, r: 0, o: 0 } : { x: dir * 1.8, y: -0.25, s: 1.14, r: -dir * 0.08, o: 0 });
    const a1 = { ...np.anim };
    tween(first ? 1.5 : 1.05, t => { np.anim.x = lerp(a1.x, 0, t); np.anim.y = lerp(a1.y, 0, t); np.anim.s = lerp(a1.s, 1, t); np.anim.r = lerp(a1.r, 0, t); }, { delay: first ? 0.1 : 0.16, ease: outExpo, key: 'pm' + S.cur });
    tween(first ? 0.9 : 0.55, t => { np.anim.o = lerp(a1.o, 1, t); }, { delay: first ? 0.1 : 0.16, ease: t => t, key: 'po' + S.cur });
    ns.group.visible = true; ns.state = 'in'; ns.p = 0;
    for (let k = 0; k < ns.n; k++) { ns.ox[k] = ns.oy[k] = ns.oz[k] = ns.vx[k] = ns.vy[k] = ns.vz[k] = 0; }
    tween(first ? 1.9 : 1.4, t => { ns.p = t; }, { delay: first ? 0.25 : 0.08, key: 'set' + S.cur, done: () => { ns.state = 'idle'; ns.p = 1; } });
    if (!first) {
      S.kick = -0.7; S.flash = 1;
      ringMat.color.set(b.colors.glow);
      tween(1.1, t => { ring.scale.setScalar(0.6 + t * 9); ringMat.opacity = 0.55 * (1 - t); }, { ease: outCubic, key: 'ring' });
    }
    S.needs = true;
  }

  function frame(dt) {
    S.t += dt;
    const now = S.t;
    for (let i = 0; i < tweens.length;) {
      const tw = tweens[i]; if (now < tw.start) { i++; continue; }
      const p = clamp((now - tw.start) / tw.dur, 0, 1); tw.fn(tw.ease(p));
      if (p >= 1) { tweens.splice(i, 1); tw.done && tw.done(); } else i++;
    }
    const k = reduced ? 1 : 1 - Math.exp(-dt * 4.5);
    S.chapter = lerp(S.chapter, S.chapterT, k);
    S.steep = lerp(S.steep, S.steepT, reduced ? 1 : 1 - Math.exp(-dt * 2));
    S.pointer.lerp(S.pointerT, reduced ? 1 : 1 - Math.exp(-dt * 6));
    S.kick = lerp(S.kick, 0, reduced ? 1 : 1 - Math.exp(-dt * 5));
    S.flash = lerp(S.flash, 0, reduced ? 1 : 1 - Math.exp(-dt * 3));

    const portrait = S.aspect < 0.8;
    const keys = portrait ? portraitKeys : wideKeys;
    const { hh, hw } = visAt(0);
    let c = single ? 0 : S.chapter;
    let bx = sample(keys, c, 'x') * hw, by = sample(keys, c, 'y') * hh, bs = sample(keys, c, 's');
    if (single && S.layout === 'right' && !portrait) { bx = 0.44 * hw; by = -0.02 * hh; bs = 0.94; } else if (single) { bx = 0; by = 0.02 * hh; bs = 0.9; }
    // camera
    const cy = single ? 0 : sample(camKeys, c, 'y'), cz = single ? 0 : sample(camKeys, c, 'z');
    camera.position.set(S.pointer.x * 0.35, cy + S.pointer.y * 0.22, CAMZ + cz + S.kick);
    camera.lookAt(bx * 0.15, cy * 0.5, 0);
    // products
    for (const p of products) {
      if (!p.g.visible) continue;
      p.g.position.set(bx + p.anim.x, by + p.anim.y + Math.sin(S.t * 0.8) * 0.04, 0);
      p.g.scale.setScalar(bs * p.anim.s);
      p.g.rotation.set(-S.pointer.y * 0.03, S.pointer.x * 0.06, p.anim.r);
      p.uniforms.uOpacity.value = p.anim.o;
    }
    // words
    const wo = single ? 1 : sample(wordKeys, c, 'o'), wy = single ? 0 : sample(wordKeys, c, 'y');
    for (const m of words) {
      if (!m.visible) continue;
      m.material.uniforms.uOpacity.value = wo * 0.96;
      m.position.y = (m.userData.baseY || 0) + wy * hh + (single && S.layout === 'right' && !portrait ? 0 : 0);
      m.position.x = single && S.layout === 'right' && !portrait ? visAt(WORD_Z).hw * 0.42 : 0;
    }
    if (!single) {
      const ch = Math.round(S.chapterT);
      const w = ch === 0 ? (S.wordOverride || blends[S.cur].word) : CHAPTER_WORDS[ch];
      if (w && w !== currentWord) showWord(w);
    }
    // pieces
    const base = { x: bx, y: by };
    for (const s of sets) updateSet(s, base);
    bgMat.uniforms.uTime.value = S.t;
    bgMat.uniforms.uSteep.value = S.steep;
    bgMat.uniforms.uFlash.value = S.flash;
  }

  function render() {
    if (composer) composer.render(); else renderer.render(scene, camera);
  }

  let raf = 0, last = 0;
  const loop = now => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.1, last ? (now - last) / 1000 : 0.016); last = now;
    frame(dt); render();
  };
  let pending = false;
  const requestRender = () => {
    if (S.running || pending) return; pending = true;
    requestAnimationFrame(() => { pending = false; frame(1 / 60); render(); });
  };

  resize();
  // initial state: everything ready but hidden behind the curtain
  for (const p of products) { p.g.visible = true; p.uniforms.uOpacity.value = 1; }
  for (const s of sets) { s.group.visible = true; s.state = 'idle'; s.p = 1; }
  frame(0.016);
  renderer.compile(scene, camera);
  render();
  for (const p of products) { p.g.visible = false; p.uniforms.uOpacity.value = 0; }
  for (const s of sets) s.group.visible = false;
  onProgress(0.96);

  const api = {
    renderer, get index() { return S.cur; }, get count() { return blends.length; },
    intro() {
      bgMat.uniforms.uField.value.set(blends[S.cur].colors.deep);
      slide(S.cur, 1, true);
      if (reduced) requestRender();
    },
    go(i, dir) { if (i === S.cur) return; slide(i, dir ?? (i > S.cur ? 1 : -1)); if (reduced) requestRender(); },
    next() { slide(S.cur + 1, 1); if (reduced) requestRender(); },
    prev() { slide(S.cur - 1, -1); if (reduced) requestRender(); },
    setBand(b) { S.band = b; if (reduced || !S.running) requestRender(); },
    setChapter(c) { S.chapterT = c; if (reduced || !S.running) requestRender(); },
    setSteep(v) { S.steepT = v; if (reduced) requestRender(); },
    setPointer(x, y, active = true) { S.pointerT.set(x, y); S.pointerActive = active; },
    setWordOverride(w) { S.wordOverride = w; },
    start() { if (S.running || reduced) { requestRender(); return; } S.running = true; last = 0; raf = requestAnimationFrame(loop); },
    stop() { S.running = false; cancelAnimationFrame(raf); },
    resize() { resize(); requestRender(); },
    settle(extra = 0.5) { let n = 0; while (tweens.length && n++ < 80) frame(0.1); for (let i = 0; i < extra * 10; i++) frame(0.1); render(); },
    renderOnce: requestRender
  };
  window.addEventListener('resize', () => api.resize());
  onProgress(1);
  return api;
}
