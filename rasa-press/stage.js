// The Rasa Press stage: a full-bleed colour field, a keyed-out drink photo on a plane, a giant word
// built from per-letter planes behind it, and procedural ingredients flying at several depths.
import * as THREE from './vendor/three.min.js';
import { RoomEnvironment } from './vendor/three.min.js';
import { kitSpec, rng } from './kits.js';
import { img } from './data.js';

const FOV = 30, CAMZ = 14, TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2)), TAU = Math.PI * 2;
const Z_WORD = -2.6;
const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
const sstep = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const E = {
  outCubic: t => 1 - Math.pow(1 - t, 3),
  inCubic: t => t * t * t,
  outQuart: t => 1 - Math.pow(1 - t, 4),
  outBack: (t, s = 1.70158) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2),
  inOut: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
};
const halfH = z => (CAMZ - z) * TAN;

/* ---------------- shaders ---------------- */
const fieldFrag = /* glsl */`
uniform vec3 aHi, aLo, bHi, bLo; uniform float p, asp, time, maxR; uniform vec2 ctr; varying vec2 vUv;
vec3 fld(vec3 hi, vec3 lo, vec2 d){ return mix(hi, lo, smoothstep(0.0, 1.15, length(d * vec2(0.85, 1.0)))); }
void main(){
  vec2 d = (vUv - ctr) * vec2(asp, 1.0);
  float ang = atan(d.y, d.x);
  float wob = 0.045 * sin(ang * 6.0 + time * 1.7) + 0.025 * sin(ang * 11.0 - time * 2.3);
  float r = length(d) * (1.0 + wob * (1.0 - p * 0.5));
  float R = p * maxR;
  float m = 1.0 - smoothstep(R - 0.012, R + 0.012, r);
  vec3 col = mix(fld(aHi, aLo, d), fld(bHi, bLo, d), m);
  float rim = (1.0 - smoothstep(0.0, 0.05, abs(r - R))) * step(0.001, p) * step(p, 0.995);
  col = mix(col, bHi + 0.22, rim * 0.35);
  // faint sweep of light across the top, like a studio strip
  col += 0.05 * smoothstep(0.35, 1.0, vUv.y) * (1.0 - smoothstep(0.0, 0.9, abs(d.x)));
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

const drinkFrag = /* glsl */`
uniform sampler2D map, bgMap; uniform vec4 crop; uniform vec2 texel, keyR; uniform float opacity, feather, grey, blue;
uniform vec4 erase[4]; // soft ellipses (centre, radius in plane uv) where leftovers from the original photo are dropped
varying vec2 vUv;
float luma(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
void main(){
  vec2 uv = crop.xy + vUv * crop.zw;
  vec3 c = texture2D(map, uv).rgb;
  vec3 cb = (c * 2.0 + texture2D(map, uv + vec2(texel.x, 0.0)).rgb + texture2D(map, uv - vec2(texel.x, 0.0)).rgb
           + texture2D(map, uv + vec2(0.0, texel.y)).rgb + texture2D(map, uv - vec2(0.0, texel.y)).rgb) / 6.0;
  vec3 b = texture2D(bgMap, vUv).rgb;
  float lc = luma(cb), lb = max(luma(b), 0.002);
  vec3 cc = cb / max(lc, 0.002), bc = b / lb;
  float subj = smoothstep(keyR.x, keyR.y, length(cc - bc) * smoothstep(0.004, 0.03, lc));
  float chroma = length(c - vec3(luma(c)));
  subj *= 1.0 - blue * smoothstep(0.01, 0.06, cb.b - max(cb.r, cb.g)); // drop bluish backdrop seen through clear glass
  float r = lc / lb;
  float band = min(grey, 1.0) * (1.0 - smoothstep(0.16, 0.34, vUv.y));
  subj *= mix(1.0, smoothstep(0.08 * max(grey, 1.0), 0.2 * max(grey, 1.0), chroma) * (1.0 - smoothstep(0.98, 1.12, r)), band);
  float sh = smoothstep(0.08, 0.7, 1.0 - r) * 0.5;
  float hl = 0.0;
  vec4 neutral = vec4(vec3(hl), sh + hl);
  vec3 sat = mix(vec3(luma(c)), c, 1.12);
  vec4 col = mix(neutral, vec4(max(sat, 0.0), 1.0), subj);
  vec2 e = smoothstep(vec2(0.0), vec2(feather), vUv) * smoothstep(vec2(0.0), vec2(feather), 1.0 - vUv);
  float er = 1.0;
  for (int i = 0; i < 4; i++) { if (erase[i].z > 0.0) er *= smoothstep(0.7, 1.0, length((vUv - erase[i].xy) / erase[i].zw)); }
  col *= e.x * e.y * opacity * er;
  vec3 straight = col.a > 0.0005 ? col.rgb / col.a : vec3(0.0);
  gl_FragColor = vec4(straight, col.a);
  #include <colorspace_fragment>
  gl_FragColor.rgb *= gl_FragColor.a;
}`;

const vsUv = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

/* ---------------- helpers ---------------- */
// Estimate the clean backdrop under the drink: take the border ring of the cropped photo and fill
// the inside with a smooth (harmonic) interpolation. Comparing the photo against it keys the drink out.
function backdropMap(image, crop, N = 48) {
  const W = image.naturalWidth || image.width, H = image.naturalHeight || image.height;
  const cv = document.createElement('canvas'); cv.width = cv.height = N;
  const g = cv.getContext('2d', { willReadFrequently: true });
  g.drawImage(image, crop.x * W, crop.y * H, crop.w * W, crop.h * H, 0, 0, N, N);
  const d = g.getImageData(0, 0, N, N).data;
  const ch = [new Float32Array(N * N), new Float32Array(N * N), new Float32Array(N * N)];
  for (let i = 0; i < N * N; i++) for (let k = 0; k < 3; k++) ch[k][i] = d[i * 4 + k];
  const border = (x, y) => x === 0 || y === 0 || x === N - 1 || y === N - 1;
  // border: median of each pixel with its two ring neighbours, so a stray object pixel does not leak in
  for (let k = 0; k < 3; k++) {
    const a = ch[k], avg = a.reduce((s, v, i) => s + (border(i % N, (i / N) | 0) ? v : 0), 0) / (4 * N - 4);
    for (let i = 0; i < N * N; i++) if (!border(i % N, (i / N) | 0)) a[i] = avg;
    const b = new Float32Array(a);
    for (let it = 0; it < 500; it++) {
      for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
        const i = y * N + x; b[i] = (a[i - 1] + a[i + 1] + a[i - N] + a[i + N]) * 0.25;
      }
      a.set(b);
    }
  }
  const out = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const si = y * N + x, di = ((N - 1 - y) * N + x) * 4;
    out[di] = ch[0][si]; out[di + 1] = ch[1][si]; out[di + 2] = ch[2][si]; out[di + 3] = 255;
  }
  const t = new THREE.DataTexture(out, N, N, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

function loadImage(src) {
  return new Promise((res, rej) => {
    const im = new Image(); im.crossOrigin = 'anonymous'; im.decoding = 'async';
    im.onload = () => res(im); im.onerror = rej; im.src = src;
  });
}

function letterTexture(ch, font, fill, shade, px) {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  g.font = `${px}px ${font}`;
  const w = Math.ceil(g.measureText(ch).width + px * 0.5), h = Math.ceil(px * 1.55);
  c.width = w; c.height = h;
  g.font = `${px}px ${font}`; g.textBaseline = 'alphabetic'; g.textAlign = 'center';
  const base = h * 0.74, cx = w / 2;
  g.shadowColor = shade; g.shadowBlur = px * 0.08; g.shadowOffsetY = px * 0.045;
  g.fillStyle = shade; g.fillText(ch, cx, base);
  g.shadowColor = 'transparent';
  const grad = g.createLinearGradient(0, base - px * 0.85, 0, base + px * 0.1);
  grad.addColorStop(0, 'rgba(255,255,255,0.98)'); grad.addColorStop(0.22, fill); grad.addColorStop(1, fill);
  g.fillStyle = grad; g.fillText(ch, cx, base);
  // glossy highlight clipped to the glyph
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = 'rgba(255,255,255,0.18)';
  g.beginPath(); g.ellipse(cx - w * 0.08, base - px * 0.62, w * 0.42, px * 0.16, -0.2, 0, TAU); g.fill();
  g.globalCompositeOperation = 'source-over';
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return { tex: t, w, h, base };
}

/* ---------------- stage ---------------- */
export async function createStage(o) {
  const { canvas, host, slides } = o;
  const mobile = !!o.mobile, reduced = !!o.reduced;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 80);
  camera.position.set(0, 0, CAMZ);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.6;

  const hemi = new THREE.HemisphereLight(0xffffff, 0xff9900, 0.7); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff1de, 1.7); key.position.set(-5, 7, 9); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffffff, 2.4); rim.position.set(6, 4, -6); scene.add(rim);
  const fill = new THREE.DirectionalLight(0xffcc66, 0.6); fill.position.set(4, -5, 6); scene.add(fill);

  const C = h => new THREE.Color(h);
  const fieldU = {
    aHi: { value: C(slides[0].hi) }, aLo: { value: C(slides[0].lo) }, bHi: { value: C(slides[0].hi) }, bLo: { value: C(slides[0].lo) },
    p: { value: 0 }, asp: { value: 1 }, time: { value: 0 }, maxR: { value: 1.5 }, ctr: { value: new THREE.Vector2(0.5, 0.52) }
  };
  const field = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: fieldU, depthWrite: false, depthTest: false, toneMapped: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.999, 1.0); }',
    fragmentShader: fieldFrag
  }));
  field.frustumCulled = false; field.renderOrder = -100; scene.add(field);

  const font = '"Shrikhand", "Bricolage Grotesque", serif';
  const progress = (() => { let done = 0; const total = slides.length * 2 + 1; return () => o.onProgress && o.onProgress(++done / total); })();
  try { await document.fonts.load(`200px ${font}`, 'mangobetgrncitus'); } catch (e) { /* system fallback */ }
  progress();

  /* ---- build slides ---- */
  const S = [];
  for (let si = 0; si < slides.length; si++) {
    const d = slides[si], root = new THREE.Group(); root.visible = false; scene.add(root);
    const slide = { d, root, drink: null, dAsp: 0.85, letters: [], pieces: [], meshes: [], inT: 1, outT: -1, inStart: 0, outStart: 0 };
    // drink plane
    if (d.photo) {
      try {
        const im = await loadImage(img(d.photo, mobile ? 900 : 1400, 82));
        const tex = new THREE.Texture(im); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.needsUpdate = true;
        const cr = d.crop, W = im.naturalWidth, H = im.naturalHeight;
        slide.dAsp = (cr.w * W) / (cr.h * H);
        const mat = new THREE.ShaderMaterial({
          uniforms: {
            map: { value: tex }, bgMap: { value: backdropMap(im, cr) },
            crop: { value: new THREE.Vector4(cr.x, 1 - cr.y - cr.h, cr.w, cr.h) },
            texel: { value: new THREE.Vector2(1.2 / W, 1.2 / H) }, keyR: { value: new THREE.Vector2(...(d.key || [0.05, 0.16])) },
            opacity: { value: 1 }, feather: { value: 0.07 }, grey: { value: d.grey || 0 }, blue: { value: d.blue || 0 },
            erase: { value: [0, 1, 2, 3].map(i => { const e = (d.erase || [])[i]; return e ? new THREE.Vector4((e[0] - cr.x) / cr.w, 1 - (e[1] - cr.y) / cr.h, e[2] / cr.w, e[3] / cr.h) : new THREE.Vector4(0, 0, 0, 0); }) }
          },
          vertexShader: vsUv, fragmentShader: drinkFrag, transparent: true, depthWrite: false, toneMapped: false,
          blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor
        });
        slide.drink = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
        slide.drink.renderOrder = 5;
        root.add(slide.drink);
       
      } catch (e) { /* photo blocked: the scene still works without it */ }
    }
    progress();
    // letters
    const word = d.word || '', px = mobile ? 220 : 300;
    const mg = document.createElement('canvas').getContext('2d'); mg.font = `${px}px ${font}`;
    const total = mg.measureText(word).width;
    const shade = new THREE.Color(d.lo).multiplyScalar(0.72).getStyle();
    for (let i = 0; i < word.length; i++) {
      const ch = word[i];
      const x0 = mg.measureText(word.slice(0, i)).width, aw = mg.measureText(ch).width;
      const lt = letterTexture(ch, font, d.letter, shade, px);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: lt.tex, transparent: true, depthWrite: false, toneMapped: false }));
      m.renderOrder = 1;
      root.add(m);
      slide.letters.push({ m, cx: (x0 + aw / 2 - total / 2) / px, w: lt.w / px, h: lt.h / px, by: (lt.base - lt.h / 2) / px, i });
    }
    slide.wordW = total / px;
    // pieces
    const spec = kitSpec(d.kit), R = rng(1000 + si * 77);
    for (const s of spec) {
      const n = Math.max(3, Math.round(s.n * (mobile ? 0.6 : 1) * (o.density || 1)));
      const mesh = new THREE.InstancedMesh(s.geo, s.mat, n);
      mesh.frustumCulled = false; mesh.renderOrder = s.transparent ? 6 : 0;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      if (s.jitter) { const col = new THREE.Color(); for (let k = 0; k < n; k++) { col.setHSL(0, 0, 1 - R() * s.jitter * 2); mesh.setColorAt(k, col); } }
      root.add(mesh); slide.meshes.push(mesh);
      for (let k = 0; k < n; k++) {
        const r = [R(), R(), R(), R(), R(), R(), R(), R()];
        const layer = r[7] < 0.36 ? 0 : r[7] < 0.76 ? 1 : 2;
        const axis = new THREE.Vector3(r[0] - 0.5, r[1] - 0.5, r[2] - 0.5).normalize();
        const q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(r[3] * TAU, r[4] * TAU, r[5] * TAU));
        slide.pieces.push({ mesh, k, r, layer, axis, q0, size: s.size[0] + (s.size[1] - s.size[0]) * r[6], spin: s.spin * (0.5 + r[2]),
          px: 0, py: 0, pz: 0, ox: 0, oy: 0, oz: 0, dx: 0, dy: 0, dz: 0, pushX: 0, pushY: 0, idx: 0 });
      }
    }
    slide.pieces.forEach((p, i) => (p.idx = i));
    S.push(slide);
    progress();
  }

  // splash droplets shared by all transitions
  const dropN = mobile ? 26 : 48;
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12),
    new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.85, envMapIntensity: 1.6 }), dropN);
  drops.frustumCulled = false; drops.renderOrder = 7; scene.add(drops);
  const dropData = Array.from({ length: dropN }, (_, i) => { const r = rng(500 + i); return { a: r() * TAU, sp: 4 + r() * 8, vz: r() * 6 - 1, s: 0.05 + r() * 0.11, up: r() * 3 }; });
  let dropStart = -10;

  /* ---- layout ---- */
  const L = { asp: 1, portrait: false, visW0: 1, visH0: 1, dH: 1 };
  function resize() {
    const w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    L.asp = w / h; L.portrait = L.asp < 0.9;
    L.visH0 = 2 * halfH(0); L.visW0 = L.visH0 * L.asp;
    fieldU.asp.value = L.asp;
    fieldU.maxR.value = Math.hypot(L.asp * 0.55, 0.55) * 1.12;
    for (const s of S) layoutSlide(s);
    needs = true;
  }
  function layoutSlide(s) {
    const maxW = (L.portrait ? 0.8 : o.single ? 0.4 : 0.36) * L.visW0;
    s.dH = Math.min((L.portrait ? 0.46 : 0.74) * L.visH0, maxW / s.dAsp);
    if (s.drink) s.drink.scale.set(s.dH * s.dAsp, s.dH, 1);
    const vh = 2 * halfH(Z_WORD), vw = vh * L.asp;
    const target = (L.portrait ? 0.9 : o.single ? 0.58 : 0.92) * vw;
    s.wordH = Math.min(target / Math.max(0.5, s.wordW), (L.portrait ? 0.22 : 0.44) * vh);
  }
  const drinkY0 = () => (L.portrait ? 0.13 : 0.02) * L.visH0;

  /* ---- formations (normalised screen coords nx, ny in -1..1 and world z) ---- */
  const out = { x: 0, y: 0, z: 0, w: 0 };
  function formation(s, p, ch, t, cx, cy) {
    const r = p.r, n = s.pieces.length, j = p.idx;
    const rx = (s.dH * s.dAsp * 0.5) / (L.visW0 / 2), ry = (s.dH * 0.5) / (L.visH0 / 2);
    if (ch === 0) {
      const th = (j / n) * TAU + r[0] * 0.8, c = Math.cos(th), si = Math.sin(th);
      let k, z;
      if (p.layer === 2) { k = 0.62 + r[1] * 0.3; z = L.portrait ? 0.1 + r[2] * 1.1 : 0.8 + r[2] * 1.8; }
      else if (p.layer === 1) { k = 0.95 + r[1] * 0.45; z = -2.4 + r[2] * 2.6; }
      else { k = 0.5 + r[1] * 1.6; z = -8 + r[2] * 4.2; }
      let x = cx + c * rx * k, y = cy + si * ry * k * 0.95;
      // push the outer layers toward the screen edges so the whole frame is a world
      const spread = p.layer === 2 ? 0.22 : p.layer === 1 ? 0.62 : 0.9;
      const ex = c > 0 ? 1.04 - x : -1.04 - x, ey = si > 0 ? 1.0 - y : -1.0 - y;
      const tx = Math.abs(c) > 1e-3 ? ex / c : 9, ty = Math.abs(si) > 1e-3 ? ey / si : 9;
      const room = Math.max(0, Math.min(tx, ty));
      x += c * room * r[3] * spread; y += si * room * r[3] * spread;
      if (p.layer > 0) {
        if (!L.portrait && y < -0.28 && Math.abs(x) > 0.4) { y = -0.28 - (y + 0.28) * -0.9; }
        if (L.portrait && y < -0.15) { y = -0.15 + (y + 0.15) * -0.8; }
        const top = p.layer === 2 ? 0.62 : 0.78;
        if (y > top) y = top - (y - top) * 0.7;
        if (!L.portrait && x < -0.5 && y > 0.5) y = 0.5 - (y - 0.5);
        // single-drink pages keep the left-hand copy clear
        if (o.single && !L.portrait && x < -0.08 && y < 0.25) y = 0.25 + (0.25 - y) * 0.5;
      }
      out.x = x; out.y = y; out.z = z; out.w = 0; return out;
    }
    if (ch === 1) { // picked at dawn: loose drift across the frame, mostly behind the text column
      const x = -1.05 + r[3] * 2.1, y = -1 + ((r[4] + t * 0.012 * (0.5 + r[5])) % 1) * 2;
      out.x = x; out.y = y; out.z = x < 0.1 ? -9 + r[5] * 4 : -5 + r[5] * 8.5; out.w = 0; return out;
    }
    if (ch === 2) { // cut by hand: a tidy grid on the board behind the drink
      const cols = L.portrait ? 6 : 9, col = j % cols, row = Math.floor(j / cols), rows = Math.ceil(n / cols);
      const x0 = L.portrait ? -0.82 : -0.02, x1 = L.portrait ? 0.82 : 0.98;
      out.x = x0 + (col / (cols - 1)) * (x1 - x0); out.y = 0.78 - (row / Math.max(1, rows - 1)) * 1.56;
      out.z = -4.5; out.w = 1; return out;
    }
    if (ch === 3) { // pressed: everything packs into a dense slab above the glass
      const a = r[0] * TAU, rr = Math.sqrt(r[1]);
      out.x = cx + Math.cos(a) * rr * (L.portrait ? 0.55 : 0.32); out.y = cy + ry * 0.8 + (r[2] - 0.5) * 0.14;
      out.z = Math.sin(a) * rr * 2.6; out.w = 0.6; return out;
    }
    // bottled: a slow orbit ring that passes in front of and behind the drink
    const a = (j / n) * TAU + t * 0.22;
    out.x = cx + Math.cos(a) * (L.portrait ? 0.82 : rx * 2.3 + 0.08); out.y = cy - 0.04 + Math.sin(a * 2 + r[0]) * 0.05 + (r[1] - 0.5) * 0.16;
    out.z = Math.sin(a) * 4.2; out.w = 0; return out;
  }

  // drink pose per chapter: nx, ny, scale
  const KF = () => L.portrait
    ? [[0, 0, 1], [0, 0.1, 0.8], [0, 0.1, 0.8], [0, -0.05, 0.84], [0, 0.1, 0.8]]
    : [[0, 0, 1], [0.44, 0, 0.92], [0.44, 0, 0.86], [0, -0.12, 0.84], [-0.44, 0, 0.9]];
  const CAMK = [[0, 0, CAMZ], [0.3, 0.25, 13.4], [0, 1.1, 13.8], [0, -0.7, 12.9], [0, 0, 13.4]];

  /* ---- state ---- */
  let cur = 0, s = 0, sTarget = 0, needs = true, time = 0, lockUntil = 0;
  const mouse = { x: 0, y: 0, tx: 0, ty: 0, active: false };
  const IN_DUR = 1.35, OUT_DUR = 0.95;
  const m4 = new THREE.Matrix4(), pos = new THREE.Vector3(), qt = new THREE.Quaternion(), qs = new THREE.Quaternion(), sc = new THREE.Vector3(), qI = new THREE.Quaternion();

  function setFieldNow(d) { fieldU.aHi.value.set(d.hi); fieldU.aLo.value.set(d.lo); fieldU.p.value = 0; }
  setFieldNow(slides[0]);

  function updateSlide(sl, now, dt) {
    const inT = sl.inT < 1 ? clamp01((now - sl.inStart) / IN_DUR) : 1;
    if (sl.inT < 1) sl.inT = reduced ? 1 : inT;
    const outT = sl.outT >= 0 ? (reduced ? 1 : clamp01((now - sl.outStart) / OUT_DUR)) : -1;
    if (outT >= 1) { sl.root.visible = false; sl.outT = -1; return; }
    if (!sl.root.visible) return;
    const i0 = Math.min(3, Math.floor(s)), f = sstep(0.12, 0.88, s - i0), i1 = Math.min(4, i0 + 1);
    const kf = KF(), k0 = kf[i0], k1 = kf[i1];
    const dnx = k0[0] + (k1[0] - k0[0]) * f, dny = k0[1] + (k1[1] - k0[1]) * f, dsc = k0[2] + (k1[2] - k0[2]) * f;
    const dx = (dnx + (L.portrait ? 0 : (o.offsetX || 0))) * L.visW0 / 2, dy = drinkY0() + dny * L.visH0 / 2;
    // drink
    if (sl.drink) {
      let yo = 0, scl = dsc, op = 1;
      const ti = sl.inT;
      if (ti < 1) { const e = E.outBack(clamp01((ti * IN_DUR - 0.12) / 0.95), 1.4); yo = -(1 - e) * 1.7; scl *= 0.82 + 0.18 * e; op = clamp01(ti * 3.2); }
      if (outT >= 0) { yo -= E.inCubic(outT) * 1.2; scl *= 1 - 0.14 * outT; op *= 1 - clamp01(outT * 1.4); }
      sl.drink.position.set(dx, dy + yo + Math.sin(now * 0.9) * 0.04 * (reduced ? 0 : 1), 0);
      sl.drink.scale.set(sl.dH * sl.dAsp * scl, sl.dH * scl, 1);
      sl.drink.material.uniforms.opacity.value = op;
    }
    // word
    const wordFade = 1 - sstep(0.08, 0.55, s);
    const vhW = 2 * halfH(Z_WORD);
    const wy = (L.portrait ? dy * (halfH(Z_WORD) / halfH(0)) + sl.dH * 0.34 : dy * (halfH(Z_WORD) / halfH(0)) + 0.07 * vhW) - 0.3 * sl.wordH;
    const wx = dx * (halfH(Z_WORD) / halfH(0)) * (L.portrait || o.single ? 1 : 0.3);
    for (const lt of sl.letters) {
      let sy = 0, sclL = 1, rot = 0, op = wordFade;
      if (sl.inT < 1) {
        const tl = clamp01((sl.inT * IN_DUR - 0.22 - lt.i * 0.065) / 0.62);
        sclL = Math.max(0.0001, E.outBack(tl, 2.4)); sy = -(1 - tl) * 1.4; rot = (1 - tl) * 0.35 * (lt.i % 2 ? 1 : -1); op *= clamp01(tl * 4);
      }
      if (outT >= 0) {
        const to = clamp01((outT * OUT_DUR - lt.i * 0.035) / 0.42);
        sclL *= 1 + to * 0.35; sy += E.inCubic(to) * 2.2; rot += to * 0.3 * (lt.i % 2 ? -1 : 1); op *= 1 - to;
      }
      const H = sl.wordH;
      lt.m.position.set(wx + lt.cx * H, wy + lt.by * H + sy, Z_WORD - lt.i * 0.001);
      lt.m.scale.set(lt.w * H * sclL, lt.h * H * sclL, 1);
      lt.m.rotation.z = rot;
      lt.m.material.opacity = op;
      lt.m.visible = op > 0.002;
    }
    // pieces
    const ocx = dnx, ocy = (dy) / (L.visH0 / 2);
    const tin = sl.inT;
    const touched = new Set();
    for (const p of sl.pieces) {
      // blended formation between the two nearest chapters
      const a = formation(sl, p, i0, now, ocx, ocy); let nx = a.x, ny = a.y, nz = a.z, w = a.w;
      if (f > 0 && i1 !== i0) { const b = formation(sl, p, i1, now, ocx, ocy); nx += (b.x - nx) * f; ny += (b.y - ny) * f; nz += (b.z - nz) * f; w += (b.w - w) * f; }
      if (!reduced) { nx += 0.018 * Math.sin(now * 0.5 + p.r[0] * TAU) * (1 - w); ny += 0.025 * Math.sin(now * 0.42 + p.r[1] * TAU) * (1 - w); }
      // cursor: pieces near the pointer get nudged away, nearer pieces more
      if (mouse.active && !reduced) {
        const ddx = nx - mouse.x, ddy = (ny - mouse.y) / L.asp, d2 = ddx * ddx + ddy * ddy;
        const depth = 0.35 + (nz + 9) / 14, f2 = Math.exp(-d2 / 0.03) * 0.16 * depth;
        const dl = Math.sqrt(d2) + 1e-4;
        p.pushX += ((ddx / dl) * f2 - p.pushX) * Math.min(1, dt * 5); p.pushY += ((ddy / dl) * f2 * L.asp - p.pushY) * Math.min(1, dt * 5);
      } else { p.pushX *= 0.94; p.pushY *= 0.94; }
      nx += p.pushX; ny += p.pushY;
      const hh = halfH(nz);
      let x = nx * hh * L.asp, y = ny * hh, z = nz;
      let scl = p.size * (L.portrait ? 0.66 : 1);
      // rotation
      qt.copy(p.q0); qs.setFromAxisAngle(p.axis, (reduced ? 0 : now) * p.spin + p.r[4] * 6); qt.multiply(qs);
      if (w > 0) qt.slerp(qI, w * 0.85);
      // burst in from behind the drink
      if (tin < 1) {
        const ti = clamp01((tin * IN_DUR - 0.18 - p.r[5] * 0.32) / 0.8), e = E.outQuart(ti);
        x = dx + (x - dx) * e; y = dy + (y - dy) * e; z = -1.2 + (z + 1.2) * e;
        scl *= Math.max(0.0001, E.outBack(ti, 1.8)) * (ti > 0 ? 1 : 0);
        qs.setFromAxisAngle(p.axis, (1 - e) * 5); qt.multiply(qs);
      }
      p.px = x; p.py = y; p.pz = z;
      // burst out toward and past the camera
      if (outT >= 0) {
        const e = E.outCubic(outT);
        x = p.ox + p.dx * e; y = p.oy + p.dy * e; z = p.oz + p.dz * e;
        scl *= 1 - E.inCubic(outT) * 0.9;
        qs.setFromAxisAngle(p.axis, outT * 6); qt.multiply(qs);
      }
      pos.set(x, y, z); sc.setScalar(scl);
      m4.compose(pos, qt, sc); p.mesh.setMatrixAt(p.k, m4); touched.add(p.mesh);
    }
    for (const m of touched) m.instanceMatrix.needsUpdate = true;
  }

  function burstOut(sl, now) {
    sl.outT = 0; sl.outStart = now;
    const cx = sl.drink ? sl.drink.position.x : 0, cy = sl.drink ? sl.drink.position.y : 0;
    for (const p of sl.pieces) {
      p.ox = p.px; p.oy = p.py; p.oz = p.pz;
      let vx = p.px - cx, vy = p.py - cy; const l = Math.hypot(vx, vy) + 0.01;
      vx /= l; vy /= l;
      const dist = 7 + p.r[3] * 8;
      p.dx = vx * dist; p.dy = vy * dist + 1.5; p.dz = (p.layer === 2 ? 7 : 3) * (0.5 + p.r[2]);
    }
  }

  function show(i, now, animate) {
    const sl = S[i];
    sl.root.visible = true; sl.outT = -1;
    if (animate && !reduced) { sl.inT = 0; sl.inStart = now; } else sl.inT = 1;
  }

  /* ---- render loop ---- */
  let running = false, raf = 0, last = performance.now(), inView = true, visible = !document.hidden;
  function update(dt, now) {
    time = now;
    sTarget = Math.max(0, Math.min(4, sTarget));
    s += (sTarget - s) * (reduced ? 1 : 1 - Math.exp(-dt * 5.5));
    if (Math.abs(sTarget - s) < 1e-4) s = sTarget;
    mouse.x += (mouse.tx - mouse.x) * Math.min(1, dt * 4); mouse.y += (mouse.ty - mouse.y) * Math.min(1, dt * 4);
    fieldU.time.value = now;
    // field wipe
    if (wiping) {
      fieldU.p.value = reduced ? 1 : Math.max(0.0001, clamp01((now - wipeStart) / 1.05));
      if (fieldU.p.value >= 1) { wiping = false; fieldU.aHi.value.copy(fieldU.bHi.value); fieldU.aLo.value.copy(fieldU.bLo.value); fieldU.p.value = 0; }
    }
    hemi.groundColor.lerp(tmpC.set(S[cur].d.lo), Math.min(1, dt * 3));
    fill.color.lerp(tmpC.set(S[cur].d.hi), Math.min(1, dt * 3));
    // camera: chapter pose plus pointer parallax
    const i0 = Math.min(3, Math.floor(s)), f = sstep(0.1, 0.9, s - i0), a = CAMK[i0], b = CAMK[Math.min(4, i0 + 1)];
    const cx = a[0] + (b[0] - a[0]) * f + (reduced ? 0 : mouse.x * 0.45), cy = a[1] + (b[1] - a[1]) * f + (reduced ? 0 : mouse.y * 0.28);
    camera.position.set(cx, cy, a[2] + (b[2] - a[2]) * f);
    camera.lookAt(cx * 0.35, cy * 0.4, 0);
    for (const sl of S) updateSlide(sl, now, dt);
    // splash droplets
    const dt0 = now - dropStart;
    if (dt0 < 1.1 && !reduced) {
      for (let i = 0; i < dropN; i++) {
        const q = dropData[i], e = E.outCubic(clamp01(dt0 / 1.1));
        pos.set(Math.cos(q.a) * q.sp * e, Math.sin(q.a) * q.sp * e * 0.8 + q.up * e - 3 * dt0 * dt0, -1 + q.vz * e);
        sc.setScalar(q.s * (1 - E.inCubic(clamp01(dt0 / 1.1))) * (0.6 + Math.sin(i) * 0.4 + 0.4));
        m4.compose(pos, qI, sc); drops.setMatrixAt(i, m4);
      }
      drops.visible = true; drops.instanceMatrix.needsUpdate = true;
    } else drops.visible = false;
  }
  const tmpC = new THREE.Color();
  let wipeStart = 0, wiping = false;

  function frame(t) {
    raf = 0;
    if (!running) return;
    const now = t / 1000, dt = Math.min(0.05, now - last / 1000); last = t;
    update(dt, now);
    renderer.render(scene, camera);
    o.onFrame && o.onFrame(s);
    if (!reduced) raf = requestAnimationFrame(frame);
  }
  function kick() { if (running && !raf && inView && visible) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function renderNow() { update(0.016, performance.now() / 1000); renderer.render(scene, camera); o.onFrame && o.onFrame(s); }

  const io = new IntersectionObserver(es => { inView = es[0].isIntersecting; if (inView) kick(); });
  io.observe(host);
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; if (visible) kick(); });
  new ResizeObserver(() => { resize(); if (reduced) renderNow(); }).observe(host);

  resize();
  show(0, performance.now() / 1000, false);
  for (let i = 1; i < S.length; i++) { S[i].root.visible = true; }
  // compile every slide's shaders up front, then hide the others: no hitch on the first "next"
 
  try { await renderer.compileAsync(scene, camera); } catch (e) { renderer.compile(scene, camera); }
 
  for (let i = 1; i < S.length; i++) S[i].root.visible = false;
  renderNow();

  const api = {
    get index() { return cur; },
    get count() { return S.length; },
    get progress() { return s; },
    set scroll(v) { sTarget = v; if (reduced) renderNow(); },
    start() { running = true; kick(); if (reduced) renderNow(); },
    intro() {
      const now = performance.now() / 1000;
      show(cur, now, true);
      dropStart = reduced ? -10 : now + 0.15;
      if (reduced) renderNow();
    },
    goTo(i, dir = 1) {
      const now = performance.now() / 1000;
      if (i === cur || now < lockUntil) return false;
      i = (i + S.length) % S.length;
      lockUntil = now + (reduced ? 0 : 0.7);
      const from = S[cur], to = S[i];
      if (reduced) { from.root.visible = false; } else burstOut(from, now);
      cur = i;
      show(i, now + 0.16, true);
      to.inStart = now + 0.16;
      if (reduced) { setFieldNow(to.d); }
      else {
        fieldU.bHi.value.set(to.d.hi); fieldU.bLo.value.set(to.d.lo);
        fieldU.ctr.value.set(0.5 + (dir > 0 ? 0.04 : -0.04), 0.5);
        wipeStart = now; fieldU.p.value = 0.0001; wiping = true;
        dropStart = now + 0.1;
      }
      if (reduced) renderNow(); else kick();
      return true;
    },
    pointer(nx, ny, active = true) { mouse.tx = nx; mouse.ty = ny; mouse.active = active; },
    render: renderNow,
    renderer
  };
  return api;
}
