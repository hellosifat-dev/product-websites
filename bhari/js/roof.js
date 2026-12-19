// The rooftop: one long wall, one line, and everything that hangs from it. Used by the home page.
import * as THREE from '../vendor/three.min.js';
import { Garment, noiseTexture } from './cloth.js';
import { GOODS, DYES } from './data.js';
import { art, chest, words, wallWord } from './art.js';
import { Bin, furnish, streetEnv, palmGeometry, houseCrow } from './things.js';

const { lerp, clamp, smoothstep } = THREE.MathUtils;
const ROPE = 1.95, V = (x, y, z) => new THREE.Vector3(x, y, z);
// where the main hoodie stands at each stop
let STOP = [0, 0, 9, 16, 22.55, 30, 49];
let SLOT = 1.5;

/* ---------- walls ---------- */
const WALL_FRAG = `
varying vec3 vW; uniform vec3 uC, uUnder, uWordC; uniform float uBrick, uWetW, uWordA, uOff; uniform sampler2D uFz, uWord; uniform vec4 uRect; float wB; float wR;
// the same small noise, but shuffled from place to place so it never shows its tile
vec3 nz(vec2 q, float k){ float i = floor(k), f = smoothstep(0.25, 0.75, fract(k)); vec2 x = dFdx(q), y = dFdy(q); return mix(textureGrad(uFz, q + sin(vec2(3.1, 7.3) * i), x, y).rgb, textureGrad(uFz, q + sin(vec2(3.1, 7.3) * (i + 1.0)), x, y).rgb, f); }
float h1(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void wall(inout vec3 col){
  vec2 p = vW.xy + vec2(uOff, 0.0); float big0 = texture2D(uFz, p * vec2(0.031, 0.043) + 0.21).b, zone = smoothstep(0.42, 0.66, texture2D(uFz, p * vec2(0.067, 0.083) + vec2(0.47, 0.12)).b), k = big0 * 11.0;
  vec3 a = nz(p * 0.21, k), b = nz(p * 0.9 + 0.37, k * 1.7 + 3.0), c = nz(mat2(0.8, 0.6, -0.6, 0.8) * p * 4.7, k * 2.3); float big = a.b * 0.55 + b.b * 0.3 + b.g * 0.15;
  float tro = nz((p + 0.17 * vec2(sin(p.y * 1.7 + 1.4 * sin(p.x * 1.1)), sin(p.x * 1.9 + 1.2 * sin(p.y * 0.8 + 2.0)))) * mat2(0.94, -0.34, 0.34, 0.94) * vec2(0.5, 1.15), k + 5.0).g; // the sweep of the trowel
  col = uC * (0.88 + 0.22 * big) * (0.975 + 0.05 * c.r) * (0.95 + 0.10 * tro); col = mix(col, col * vec3(1.05, 1.02, 0.90) + 0.035, smoothstep(0.35, 0.75, big0) * 0.8); // faded where the sun stays longest
  wB = (tro - 0.5) * 0.0068 + (b.g - 0.5) * 0.0042 + (c.g - 0.5) * 0.0014 + (c.r - 0.5) * 0.0011; wR = 0.95;
  // somebody mended it once
  vec2 cq = p / vec2(2.7, 2.1) + 0.31, ci = floor(cq), cf = (fract(cq) - 0.5) * vec2(2.7, 2.1) + (vec2(h1(ci), h1(ci + 7.0)) - 0.5) * 0.9; float ph = h1(ci + 3.0); vec2 pd = abs(cf) - vec2(0.18 + 0.34 * h1(ci + 5.0), 0.12 + 0.26 * ph); float pat = max(pd.x, pd.y) + (b.g - 0.5) * 0.20 + (a.g - 0.5) * 0.2; float mend = uBrick > 0.01 ? 0.0 : smoothstep(0.012, -0.012, pat) * step(0.64, ph);
  col = mix(col, mix(uC * 0.9, vec3(0.50, 0.48, 0.44), 0.42) * (0.82 + 0.36 * tro), mend * 0.62); wB = mix(wB, wB * 0.6 + 0.0022, mend);
  float st = nz(vec2(p.x * 0.9, p.y * 0.045), k * 0.6).g; col *= 1.0 - 0.22 * smoothstep(0.50, 0.78, st) * smoothstep(0.6, 3.6, p.y);
  float crack = abs(nz(p * 0.33 + 0.61, k * 0.8).g - 0.5 + (c.g - 0.5) * 0.02), ck = smoothstep(0.0075, 0.0, crack) * smoothstep(0.50, 0.66, a.g); col *= 1.0 - 0.42 * ck; wB -= ck * 0.0005;
  float pe = a.g * 0.50 + b.g * 0.44 + (c.g - 0.5) * 0.10 + zone * 0.115 - 0.055, pw = fwidth(pe) * 0.8 + 0.001, peel = smoothstep(0.695 - pw, 0.695 + pw, pe); vec3 un = uUnder * (0.78 + 0.3 * b.r + 0.16 * tro); float peelB = peel;
  if (uBrick > 0.01) { vec2 q = p * vec2(4.1, 12.2); q.x += mod(floor(q.y), 2.0) * 0.5; vec2 f = fract(q), id = floor(q); vec2 e = smoothstep(vec2(0.0), vec2(0.035, 0.10), f) * smoothstep(vec2(0.0), vec2(0.035, 0.10), 1.0 - f); float m = e.x * e.y; float h = h1(id); vec3 br = uUnder * (0.62 + 0.6 * h) * (0.8 + 0.4 * c.g); br = mix(vec3(0.36, 0.35, 0.33), br, m); float keep = smoothstep(uBrick - 0.02, uBrick + 0.02, big + (c.g - 0.5) * 0.08); col = mix(br, col, keep); wB = mix(m * 0.012 + (c.g - 0.5) * 0.004, wB + 0.014, keep); }
  else { // an older coat shows round the edge of what has come off
    float old = smoothstep(0.655 - pw, 0.655 + pw, pe + (b.r - 0.5) * 0.012) * zone; vec3 coat = mix(uC.gbr * 0.7 + 0.22, vec3(0.80, 0.76, 0.62), 0.55); col = mix(col, coat * (0.9 + 0.2 * b.g), old * 0.8); wB -= old * 0.0007; col = mix(col, un, peel); wB -= smoothstep(0.676, 0.710, pe) * 0.0030; col *= 1.0 - 0.30 * smoothstep(0.018, 0.0, pe - 0.695) * peel; }
  vec2 t = (p - uRect.xy) / uRect.zw + 0.5; if (uWordA > 0.0 && t.x > 0.0 && t.x < 1.0 && t.y > 0.0 && t.y < 1.0) { float q = texture2D(uWord, t).a * uWordA * (1.0 - peelB * step(uBrick, 0.01)) * smoothstep(0.17, 0.29, b.g * 0.55 + c.r * 0.45); col = mix(col, uWordC * (0.86 + 0.2 * big + 0.08 * tro), q * 0.95); wR = mix(wR, 0.7, q); }
  // black mould down from the top, damp up from the street with a line of salt
  float mo = smoothstep(0.46, 0.74, nz(vec2(p.x * 1.6, p.y * 0.055), k * 0.9).g + (b.g - 0.5) * 0.22) * smoothstep(1.9, 3.7, p.y); col = mix(col, col * vec3(0.34, 0.37, 0.33), mo * 0.62);
  float tide = 0.02 + 0.62 * big0 + (b.g - 0.5) * 0.34 - p.y, dm = smoothstep(-0.03, 0.10, tide); col = mix(col, col * vec3(0.66, 0.70, 0.62), dm); col += 0.10 * smoothstep(0.055, 0.0, abs(tide + 0.035)) * c.g; wR = mix(wR, 0.8, dm);
  col *= 1.0 - 0.24 * smoothstep(0.6, -0.6, p.y + (b.g - 0.5) * 0.7);
  col *= 1.0 - uWetW * 0.42; wR = mix(wR, 0.34 + 0.3 * b.g, uWetW);
}
vec3 bumpW(vec3 N, vec3 vp, float h, float face){ vec2 dh = vec2(dFdx(h), dFdy(h)); vec3 sx = dFdx(vp), sy = dFdy(vp); vec3 r1 = cross(sy, N), r2 = cross(N, sx); float det = dot(sx, r1) * face; return normalize(abs(det) * N - sign(det) * (dh.x * r1 + dh.y * r2)); }`;
const clear = new THREE.DataTexture(new Uint8Array(4), 1, 1); clear.needsUpdate = true;
export function wallMat({ color, under = '#c9beae', brick = 0, word = null, wordColor = '#fff', rect = [0, 1.6, 4, 1.4] }) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1 });
  const tex = word ? new THREE.CanvasTexture(word) : clear; if (word) tex.anisotropy = 4;
  const u = m.userData.u = { uC: { value: new THREE.Color(color) }, uUnder: { value: new THREE.Color(under) }, uBrick: { value: brick }, uWetW: { value: 0 }, uOff: { value: 0 }, uFz: { value: noiseTexture() }, uWord: { value: tex }, uWordC: { value: new THREE.Color(wordColor) }, uWordA: { value: word ? 1 : 0 }, uRect: { value: new THREE.Vector4(...rect) } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + WALL_FRAG).replace('#include <map_fragment>', 'vec3 cw; wall(cw); diffuseColor.rgb = cw;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = wR;').replace('#include <normal_fragment_maps>', 'normal = bumpW(normal, -vViewPosition, wB, faceDirection);');
  };
  m.customProgramCacheKey = () => 'wall'; return m;
}

const rest = () => new Promise((r) => setTimeout(r, 0)); // let the page breathe between two pieces of work
export async function createRoof(canvas, { phone = false, reduced = false, fonts = null, on = {} } = {}) {
  STOP[4] = phone ? 22.83 : 23.3; const shellX = phone ? 23.62 : 24.62; SLOT = phone ? 1.15 : 1.5;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.debug.checkShaderErrors = false; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 40);
  const mat = (color, roughness = 0.8, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  const mesh = (g, m, x = 0, y = 0, z = 0, cast = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; return o; };
  const box = (w, h, d, m, x, y, z, cast) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z, cast);

  /* light: one lamp does everything, the sun first and the bulb last */
  const hemi = new THREE.HemisphereLight('#fff', '#888', 1); const lamp = new THREE.SpotLight('#fff', 3, 0, 0.32, 0.25, 0); lamp.castShadow = true; lamp.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048); lamp.shadow.bias = -0.0004; lamp.shadow.normalBias = 0.005; lamp.shadow.radius = 2.2;
  scene.add(hemi, lamp, lamp.target);

  await rest(); noiseTexture(); await rest();
  // shaders are sent off early and all together, so they compile while the rest of the roof is built
  const known = new Set(), kick = (o) => { if (known.has(o.material)) return o.material.userData.ok; known.add(o.material); return (o.material.userData.ok = renderer.compileAsync(o, cam, scene).catch(() => 0)); };
  /* clothes */
  const ORDER = ['storm-shell', 'goli-bomber', 'tee-260', 'bhari-500', 'roof-jacket', 'load-shedding', 'jam-crew', 'rickshaw-zip'];
  const items = []; [3, 2, 4, 1, 5, 0, 6, 7].forEach((i) => { const id = ORDER[i];
    const d = GOODS.find((g) => g.id === id), main = id === 'bhari-500', dye = DYES[d.dyes[id === 'jam-crew' ? 2 : 0]].hex; // the sweat hangs in mustard, next to black
    const g = new Garment({ cut: d.cut, body: dye, sleeve: d.sleeve, trim: d.trim, cord: d.cord, lining: d.sleeve || (d.cut.shell ? '#cfc7b2' : dye), gsm: d.gsm });
    scene.add(g.group); const gap = phone ? 0.86 : 0.93; const home = (i - 3) * gap;
    items[i] = { id, d, g, main, home, x: home, v: 0, i, vis: true, drop: 0 };
  });
  // a speck of cloth per garment stands in until the real mesh has arrived
  const speck = new THREE.PlaneGeometry(0.01, 0.01); { const n = speck.attributes.position.count; speck.setAttribute('aPat', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); speck.setAttribute('aMeta', new THREE.BufferAttribute(new Float32Array(n * 4), 4)); }
  const dummies = items.map((it) => { const m = new THREE.Mesh(speck, it.g.mat); m.customDepthMaterial = it.g.depth; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.position.set(0, 1, 0); return m; }), soon = (it) => Math.abs(it.home) < (phone ? 1.4 : 3.2);
  items.forEach((it, i) => { if (soon(it)) kick(dummies[i]); }); kick(new THREE.Mesh(speck, wallMat({ color: '#8fc7ab' }))); await rest();
  const env = streetEnv(renderer); await rest(); await fonts; // the words on the walls need their lettering

  /* walls */
  const heroWord = phone ? wallWord(['BHA', 'RI'], { w: 1024, h: 1024 }) : wallWord(['BHARI'], { w: 2048, h: 900 });
  const W = [
    { x: 0, w: 10.6, z: -1.0, o: { color: '#8fc7ab', under: '#d9d2bd', word: heroWord, wordColor: '#c92d19', rect: phone ? [0, 2.02, 1.96, 1.85] : [0, 1.66, 4.55, 1.72] } },
    { x: 9, w: 7.4, z: -1.12, o: { color: '#cb3a24', under: '#e0a58c', wordColor: '#f3ead6', rect: phone ? [9, 3.15, 1.9, 0.72] : [8.62, 0.22, 2.1, 0.74] } },
    { x: 16.2, w: 7.0, z: -1.0, o: { color: '#bcaede', under: '#ded7e4', word: wallWord(phone ? ['SAY', 'IT'] : ['SAY IT'], { w: 1536, h: phone ? 1400 : 700 }), wordColor: '#efe9fb', rect: phone ? [16, 2.2, 1.9, 1.9] : [16.3, 1.5, 4.2, 1.75] } },
    { x: 23.4, w: 7.4, z: -1.15, o: { color: '#7f8f97', under: '#8d4c3a', brick: 0.50, word: wallWord(phone ? ['ভারী', 'বৃষ্টি'] : ['ভারী বৃষ্টি'], { w: 1536, h: phone ? 1400 : 700, bn: true }), wordColor: '#dfe9ec', rect: phone ? [23.2, 2.45, 2.0, 1.7] : [23.2, 1.72, 4.3, 1.5] } },
    { x: 35.4, w: 16.6, z: -1.0, o: { color: '#d7868f', under: '#e7cfc0' } },
    { x: 49, w: 10.6, z: -1.1, o: { color: '#3f6f97', under: '#7d93a3', word: wallWord(['ভারী'], { w: 1536, h: 1100, bn: true }), wordColor: '#f3ead6', rect: phone ? [49, 2.35, 1.8, 1.2] : [49, 1.5, 3.5, 2.0] } },
  ];
  for (const s of W) { s.m = wallMat(s.o); const p = mesh(new THREE.PlaneGeometry(s.w, 9), s.m, s.x, 1.5, s.z, false); scene.add(p); s.u = s.m.userData.u; if (!s.x) kick(p); }
  const iron = mat('#4a5054', 0.46, 0.85, { envMap: env }), pipeM = mat('#b9b4a6', 0.5, 0.1), rustM = mat('#6b4c3c', 0.66, 0.5, { envMap: env }), woodM = mat('#9c7444', 0.7), darkM = mat('#26292b', 0.5);
  const posts = []; for (let i = 0; i < W.length - 1; i++) { const e = W[i].x + W[i].w / 2; const g = new THREE.Group(); g.add(box(0.34, 9, 0.5, wallMat({ color: W[i].o.color, under: '#b9b0a0' }), e, 1.5, -0.95)); const pipe = mesh(new THREE.CylinderGeometry(0.05, 0.05, 9, 12), i % 2 ? rustM : pipeM, e + 0.32, 1.5, -0.86); g.add(pipe); for (const y of [0.2, 1.7, 3.2]) g.add(mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.07, 12), i % 2 ? rustM : pipeM, e + 0.32, y, -0.86)); scene.add(g); posts.push(e); }
  // meter box, cables
  { const g = new THREE.Group(); g.add(box(0.36, 0.5, 0.14, mat('#5f6e6a', 0.6, 0.3), 3.05, 1.5, -0.9), box(0.2, 0.14, 0.02, mat('#d9e4dc', 0.2), 3.05, 1.6, -0.82)); scene.add(g);
    const cable = (x0, y0, x1, y1, z, sag, r = 0.009) => { const c = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => { const t = i / 8; return V(lerp(x0, x1, t), lerp(y0, y1, t) - 4 * sag * t * (1 - t), z + Math.sin(i * 2.1 + x0) * 0.02); })); scene.add(mesh(new THREE.TubeGeometry(c, 40, r, 5), darkM)); };
    cable(-5.3, 2.78, 5.3, 2.62, -0.62, 0.2); cable(-5.3, 2.84, 5.3, 2.74, -0.55, 0.34); cable(-5.3, 2.66, 3.05, 1.74, -0.8, 0.12, 0.012); cable(5.3, 2.8, 27.1, 2.9, -0.6, 0.5); cable(27.1, 2.9, 43.7, 2.75, -0.5, 0.4); cable(27.1, 2.7, 43.7, 2.95, -0.62, 0.55); }
  // windows for the evening
  const pane = mat('#ffd79a', 0.4, 0, { emissive: '#ffb45a', emissiveIntensity: 0 });
  const shutterM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), B3 = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const window_ = (x, y, z, col) => { // each window is three meshes: the lit glass, the painted wood with every slat, and the iron
    const g = new THREE.Group(), f = new Bin(), r = new Bin(); g.add(mesh(new THREE.PlaneGeometry(0.8, 1.1), pane, 0, 0, 0.005, false));
    for (const s of [-1, 1]) { const c = Math.cos(-0.5 * s), n = Math.sin(-0.5 * s), leaf = (w, h, d, a, b, e, rx = 0) => f.add(B3(w, h, d), col, new THREE.Matrix4().makeRotationY(-0.5 * s).setPosition(s * 0.45 + a * c + e * n, b, 0.06 - a * n + e * c).multiply(new THREE.Matrix4().makeRotationX(rx)), 0.10); f.at(B3(0.05, 1.2, 0.08), col, s * 0.425, 0, 0.03); leaf(0.42, 1.14, 0.03, s * 0.22, 0, 0); for (let i = 0; i < 11; i++) leaf(0.34, 0.05, 0.012, s * 0.22, -0.48 + i * 0.096, 0.022, 0.5); f.at(B3(0.9, 0.05, 0.1), col, 0, s * 0.575, 0.03); }
    f.at(B3(1.05, 0.06, 0.2), col, 0, -0.63, 0.06); for (let i = 1; i < 7; i++) r.at(new THREE.CylinderGeometry(0.008, 0.008, 1.1, 6), '#4a5054', -0.4 + i * 0.114, 0, 0.04); for (let i = 0; i < 4; i++) r.at(new THREE.TorusGeometry(0.1, 0.007, 5, 20), '#4a5054', -0.28 + (i % 2) * 0.56, i < 2 ? 0.28 : -0.28, 0.045);
    g.add(f.mesh(shutterM), r.mesh(shutterM)); g.position.set(x, y, z); scene.add(g); return g; };
  const windows = [window_(32.1, 1.75, -0.98, '#1f5d56'), window_(36.6, 1.75, -0.98, '#1f5d56'), window_(41.1, 1.75, -0.98, '#1f5d56')];
  // a palm out of frame, only its shadow comes in
  const palm = new THREE.Group(); { const g = palmGeometry(); const m = new THREE.Mesh(g, mat('#234', 1, 0, { side: THREE.DoubleSide })); m.castShadow = true; palm.add(m); scene.add(palm); }

  /* the line */
  const RN = phone ? 60 : 110, RS = 6, ropeG = new THREE.BufferGeometry(), rp = new Float32Array(RN * RS * 3), rn = new Float32Array(RN * RS * 3), ru = new Float32Array(RN * RS * 2), ri = [];
  for (let i = 0; i < RN - 1; i++) for (let j = 0; j < RS; j++) { const a = i * RS + j, b = i * RS + (j + 1) % RS; ri.push(a, b, a + RS, b, b + RS, a + RS); } ropeG.setIndex(ri); ropeG.setAttribute('position', new THREE.BufferAttribute(rp, 3)); ropeG.setAttribute('normal', new THREE.BufferAttribute(rn, 3)); ropeG.setAttribute('uv', new THREE.BufferAttribute(ru, 2));
  const rc = document.createElement('canvas'); rc.width = rc.height = 32; { const x = rc.getContext('2d'); x.fillStyle = '#e8e1cd'; x.fillRect(0, 0, 32, 32); x.strokeStyle = '#8f8871'; x.lineWidth = 5; for (let i = -1; i < 3; i++) { x.beginPath(); x.moveTo(i * 16, 32); x.lineTo(i * 16 + 32, 0); x.stroke(); } } const rt = new THREE.CanvasTexture(rc); rt.wrapS = rt.wrapT = THREE.RepeatWrapping; rt.colorSpace = THREE.SRGBColorSpace;
  const rope = new THREE.Mesh(ropeG, new THREE.MeshStandardMaterial({ map: rt, roughness: 0.9 })); rope.castShadow = true; rope.frustumCulled = false; scene.add(rope);

  await rest();
  await furnish({ scene, phone, env, rest }); await rest();
  const main = items[3], shell = items[0]; const late = ORDER.filter((x) => x !== 'bhari-500' && x !== 'storm-shell');
  items.forEach((it) => { it.eve = it.main ? 30 : it === shell ? 30 + SLOT : 30 + SLOT * (2 + late.indexOf(it.id)); });
  async function dress() { for (const it of [...items].sort((p, q) => soon(q) - soon(p))) { if (!soon(it)) await rest(); const ink = it.d.glow ? '#c8f59a' : it.d.dyes[0] === 'bone' || ['mustard', 'khaki', 'sky'].includes(it.d.dyes[0]) ? '#15181a' : '#f4eedd'; if (it === main) it.g.print({ front: chest('bhari'), back: words(state.text, state.face), ink: '#f4eedd', rectF: [0.112, -0.205, 0.13, 0.065] }); else it.g.print({ front: it.d.cut.zip || it.d.cut.placket ? null : chest(it.d.art), back: art(it.d.art), ink, rectF: it.id === 'tee-260' ? [0, -0.24, 0.3, 0.15] : it.d.cut.hood ? [0.112, -0.205, 0.13, 0.065] : [0, -0.235, 0.18, 0.09] }); if (it.d.glow) it.g.u.uGlow.value = 0.25; } }

  await rest();
  /* the scale */
  const BM = phone ? 0.50 : 0.78, scale = new THREE.Group(), beam = new THREE.Group(); scale.position.set(STOP[2], 2.16, 0); const brass = mat('#c79a4c', 0.34, 0.95, { envMap: env });
  scale.add(box(0.07, 0.07, 1.2, iron, 0, 0.3, -0.56), mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 8), iron, 0, 0.15, 0), mesh(new THREE.TorusGeometry(0.05, 0.011, 8, 24), iron, 0, 0.0, 0)); const brace = box(0.05, 0.05, 0.9, iron, 0, 0.0, -0.72); brace.rotation.x = -0.72; scale.add(brace);
  { const s = new THREE.Shape(); s.moveTo(-BM, -0.008); s.quadraticCurveTo(-BM * 0.4, 0.015, 0, 0.055); s.quadraticCurveTo(BM * 0.4, 0.015, BM, -0.008); s.lineTo(BM, -0.028); s.quadraticCurveTo(0, -0.045, -BM, -0.028); const g = new THREE.ExtrudeGeometry(s, { depth: 0.022, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2, curveSegments: 20 }); g.translate(0, 0, -0.011); beam.add(mesh(g, brass)); const nee = mesh(new THREE.ConeGeometry(0.012, 0.2, 10), iron, 0, 0.14, 0.03); beam.add(nee); for (const e of [-1, 1]) beam.add(mesh(new THREE.TorusGeometry(0.02, 0.005, 6, 18), iron, e * BM, -0.04, 0)); }
  scale.add(beam); const pan = new THREE.Group(); { const prof = [[0, 0], [0.12, 0.004], [0.2, 0.022], [0.235, 0.055], [0.24, 0.055], [0.205, 0.016], [0.12, -0.004], [0, -0.006]].map(([a, b]) => new THREE.Vector2(a, b)); pan.add(mesh(new THREE.LatheGeometry(prof, 48), mat('#d0a558', 0.32, 0.95, { side: THREE.DoubleSide, envMap: env }), 0, -0.78, 0)); for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + 0.5, c = new THREE.LineCurve3(V(0, 0, 0), V(Math.cos(a) * 0.235, -0.725, Math.sin(a) * 0.235)); pan.add(mesh(new THREE.TubeGeometry(c, 1, 0.0042, 5), iron)); } }
  scale.add(pan); scene.add(scale);
  const crate = new THREE.Group(); for (let i = 0; i < 4; i++) crate.add(box(0.78, 0.05, 0.02, woodM, 0, 0.05 + i * 0.075, 0.16), box(0.02, 0.05, 0.32, woodM, -0.38, 0.05 + i * 0.075, 0), box(0.02, 0.05, 0.32, woodM, 0.38, 0.05 + i * 0.075, 0)); crate.add(box(0.82, 0.025, 0.36, woodM, 0, 0.33, 0)); crate.position.set(STOP[2] + 0.82, -0.02, 0.02); crate.visible = !phone; scene.add(crate);
  const cast = mat('#4a4f53', 0.58, 0.7, { envMap: env }), MASS = [1000, 500, 200, 200, 100, 50]; const spots = [[-0.27, 0.02], [-0.08, 0.02], [0.07, -0.05], [0.10, 0.1], [0.24, -0.02], [0.31, 0.08]];
  const weights = MASS.map((g, i) => {
    const r = 0.032 * Math.cbrt(g / 100) * 1.12, h = r * 1.15, o = new THREE.Group(); const prof = [[0, 0], [r * 0.94, 0], [r, h * 0.08], [r, h * 0.86], [r * 0.86, h], [r * 0.34, h * 1.04], [r * 0.22, h * 1.2], [r * 0.42, h * 1.42], [r * 0.3, h * 1.62], [0, h * 1.66]].map(([a, b]) => new THREE.Vector2(a, b)); o.add(mesh(new THREE.LatheGeometry(prof, 28), cast));
    const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#e9e2cf'; x.font = '800 40px "Anek Latin"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(g >= 1000 ? '1 kg' : g + ' g', 64, 34); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const lab = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.012, r * 1.012, h * 0.55, 20, 1, true, -0.75, 1.5), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.8 })); lab.position.y = h * 0.46; o.add(lab);
    const rest = V(crate.position.x + spots[i][0], crate.position.y + 0.343, crate.position.z + spots[i][1]); o.position.copy(rest); scene.add(o); o.visible = !phone; return { g, o, r, h, rest, on: false, held: false, p: rest.clone(), v: V(0, 0, 0) };
  });
  const sc = { a: -0.2, v: 0, left: 1150, seen: -1 };

  await rest();
  /* the print frame */
  const frame = new THREE.Group(); { const fw = 0.56, fh = 0.58; for (const s of [-1, 1]) frame.add(box(0.045, fh + 0.045, 0.035, woodM, s * fw / 2, 0, 0), box(fw + 0.045, 0.045, 0.035, woodM, 0, s * fh / 2, 0)); const silk = new THREE.Mesh(new THREE.PlaneGeometry(fw - 0.04, fh - 0.04), new THREE.MeshStandardMaterial({ color: '#e7f0dd', transparent: true, opacity: 0.36, roughness: 0.5, side: THREE.DoubleSide, depthWrite: false })); frame.add(silk); scene.add(frame); }
  const squeegee = new THREE.Group(); squeegee.add(box(0.05, 0.47, 0.06, woodM, 0, 0, 0.055), box(0.014, 0.45, 0.05, mat('#26323a', 0.5), 0, 0, 0.012)); const inkM = mat('#f4eedd', 0.25), ink = mesh(new THREE.CapsuleGeometry(0.014, 0.40, 4, 10), inkM, 0.03, 0, 0.012); squeegee.add(ink); frame.add(squeegee);

  /* rain */
  const RC = phone ? 420 : 1100, rg = new THREE.BufferGeometry(), rv = new Float32Array(RC * 6), rs = new Float32Array(RC * 4); for (let i = 0; i < RC; i++) { const x = 19.4 + Math.random() * 8, y = Math.random() * 5, z = -0.95 + Math.random() * 3.4, sp = 5.5 + Math.random() * 2.5; rv.set([x, y, z, x, y, z], i * 6); rs.set([0, sp, 1, sp], i * 4); } rg.setAttribute('position', new THREE.BufferAttribute(rv, 3)); rg.setAttribute('aS', new THREE.BufferAttribute(rs, 2));
  const rainU = { t: { value: 0 }, a: { value: 0 }, w: { value: 0.1 } }; const rain = new THREE.LineSegments(rg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: rainU, vertexShader: 'attribute vec2 aS; uniform float t, w; varying float f; void main(){ vec3 p = position; float y = mod(p.y - t * aS.y, 5.0) - 0.9; p.y = y + aS.x * 0.16; p.x += (y - 1.2) * w + aS.x * 0.16 * w; f = aS.x; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }', fragmentShader: 'uniform float a; varying float f; void main(){ gl_FragColor = vec4(0.86, 0.93, 0.97, a * f * 0.55); }' })); rain.frustumCulled = false; scene.add(rain);

  /* a soaked hoodie drips from its hem and cuffs until it has dried */
  const DN = 18, drips = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0052, 10, 8), new THREE.MeshStandardMaterial({ color: '#7f9fae', roughness: 0.08, metalness: 0.2, envMap: env, transparent: true, opacity: 0.62 }), DN), drop = Array.from({ length: DN }, () => ({ y: -9, v: 0, x: 0, z: 0, hang: 0 })), dm = new THREE.Matrix4(); let dripT = 0; drips.frustumCulled = false; drips.visible = false; scene.add(drips);
  function dripStep(dt) {
    const g = main.g, wet = g.u.uWet.value; drips.visible = wet > 0.3 || drop.some((p) => p.y > -1); if (!drips.visible) return;
    dripT -= dt * (wet > 0.3 ? wet * wet : 0); if (dripT <= 0) { dripT = 0.07 + Math.random() * 0.16; const p = drop.find((q) => q.y < -1); if (p) { const cuff = Math.random() < 0.35, s = (cuff ? (Math.random() < 0.5 ? -0.285 : 0.285) : (Math.random() - 0.5) * 0.44) * g.size, l = g.hook + (cuff ? 0.70 : 0.715) * g.size; Object.assign(p, { x: g.pivot.x + Math.sin(g.roll) * l + Math.cos(g.roll) * s * Math.cos(g.yaw), y: g.pivot.y - Math.cos(g.roll) * l + Math.sin(g.roll) * s, z: 0.02 + Math.random() * 0.08, v: 0, hang: 0.16 + Math.random() * 0.2, w: g.vel.x * 0.5 }); } }
    drop.forEach((p, i) => { let k = 1; if (p.y > -1) { if (p.hang > 0) { p.hang -= dt; k = 1 - p.hang * 2.2; } else { p.v += 9.81 * dt; p.y -= p.v * dt; p.x += p.w * dt; } } const sy = 1 + Math.min(3.4, p.v * 1.5), sx = k / Math.sqrt(sy); dm.makeScale(sx, k * sy, sx).setPosition(p.x, p.y, p.z); drips.setMatrixAt(i, dm); }); drips.instanceMatrix.needsUpdate = true;
  }

  /* the bulb */
  const BX = STOP[6] + (phone ? 0.42 : 0.95), bulbG = new THREE.Group(); const glass = new THREE.MeshStandardMaterial({ color: '#fff3d6', emissive: '#ffc773', emissiveIntensity: 5, roughness: 0.2 });
  { const prof = [[0, -0.075], [0.03, -0.07], [0.05, -0.045], [0.054, -0.015], [0.045, 0.018], [0.027, 0.05], [0.024, 0.07]].map(([a, b]) => new THREE.Vector2(a, b)); const b = new THREE.Mesh(new THREE.LatheGeometry(prof, 24), glass); bulbG.add(b, mesh(new THREE.CylinderGeometry(0.03, 0.034, 0.075, 16), darkM, 0, 0.1, 0, false), mesh(new THREE.CylinderGeometry(0.005, 0.005, 3, 6), darkM, 0, 1.6, 0, false));
    const gc = document.createElement('canvas'); gc.width = gc.height = 128; const x = gc.getContext('2d'), gr = x.createRadialGradient(64, 64, 2, 64, 64, 64); gr.addColorStop(0, 'rgba(255,214,140,.9)'); gr.addColorStop(0.25, 'rgba(255,186,96,.32)'); gr.addColorStop(1, 'rgba(255,170,80,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); const ht = new THREE.CanvasTexture(gc); ht.colorSpace = THREE.SRGBColorSpace; const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: ht, toneMapped: false, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); halo.scale.setScalar(1.3); bulbG.add(halo); bulbG.userData.halo = halo; }
  bulbG.position.set(BX, 2.02, 0.42); scene.add(bulbG);
  const cord = new THREE.Group(); cord.add(mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.62, 5), mat('#e9e2cf', 0.8), 0, -0.31, 0, false), mesh(new THREE.SphereGeometry(0.02, 16, 12), mat('#c92d19', 0.4), 0, -0.63, 0, false)); cord.position.set(BX + 0.07, 2.08, 0.42); scene.add(cord); const pull = { y: 0, v: 0, held: false, sway: 0, vs: 0 };
  const moths = Array.from({ length: 5 }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.022, 0.014), new THREE.MeshBasicMaterial({ color: '#f6e3bd', side: THREE.DoubleSide })); m.userData.s = i * 1.7; scene.add(m); return m; });

  /* the crow */
  const crow = houseCrow(); crow.scale.setScalar(phone ? 0.9 : 1.05); scene.add(crow);
  const bird = { away: 0, t: 0, x: phone ? -0.44 : 1.42, from: V(0, 0, 0) };

  /* stops: camera and light */
  const S = phone ? [
    { x: 0, y: 1.42, d: 6.3 }, { x: 0, y: 1.02, d: 3.35 }, { x: 8.96, y: 1.0, d: 6.5 }, { x: 16, y: 1.0, d: 3.5 }, { x: 23.22, y: 1.2, d: 6.0 }, { x: 30, y: 1.12, d: 4.5 }, { x: 49.12, y: 1.06, d: 4.3 },
  ] : [
    { x: 0, y: 1.27, d: 5.25 }, { x: -0.52, y: 1.28, d: 2.75 }, { x: 8.06, y: 1.3, d: 5.0 }, { x: 16.5, y: 1.27, d: 2.95 }, { x: 23.2, y: 1.34, d: 4.5 }, { x: 30.6, y: 1.3, d: 4.4 }, { x: 49.0, y: 1.30, d: 4.2 },
  ];
  const L = [
    { p: [-5.4, 7.2, 11], c: '#fff0d6', i: 3.5, sky: '#d8efff', gnd: '#8fb59a', h: 1.15, e: 1.0 }, { p: [-6.5, 5.6, 9], c: '#fff0d6', i: 3.5, sky: '#d8efff', gnd: '#8fb59a', h: 1.2, e: 1.02 },
    { p: [4.6, 8.6, 9], c: '#fff6e6', i: 3.6, sky: '#dbeaff', gnd: '#b5694f', h: 1.2, e: 1.0 }, { p: [6.4, 6, 10], c: '#fff3df', i: 3.3, sky: '#e6e8ff', gnd: '#a79bc0', h: 1.35, e: 1.0 },
    { p: [-3, 9, 10], c: '#c3d4de', i: 1.7, sky: '#aec4d2', gnd: '#4d5a64', h: 1.95, e: 1.0 }, { p: [-11, 3.6, 8.5], c: '#ffab62', i: 4.3, sky: '#c9a8d8', gnd: '#8a5560', h: 0.95, e: 1.0 },
    { p: [0, 0, 0], c: '#ffbe70', i: 4.4, sky: '#33507c', gnd: '#141c2c', h: 0.62, e: 1.02 },
  ];
  const c1 = new THREE.Color(), c2 = new THREE.Color(), tmp = V(0, 0, 0), ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(V(0, 0, 1), 0);
  const state = { k: 0, e: 0, kk: 0, ee: 0, text: 'HEAVY\nWEATHER', face: 'wide', rain: 0, rainTo: 0, hold: false, flash: 0, bulb: 1, lit: 1, rev: 1, frameOut: 1, size: 1, open: 0, pr: 1 };
  const ptr = { x: 0, y: 0, px: 0, py: 0, down: false, grab: null, moved: 0, inside: false, vx: 0, w: V(0, 0, 0), lw: V(0, 0, 0) };

  let vw = 1, vh = 1; function size() { vw = innerWidth; vh = canvas.clientHeight || innerHeight; cam.aspect = vw / vh; cam.updateProjectionMatrix(); renderer.setPixelRatio(Math.min(devicePixelRatio, (phone ? 1.5 : 1.75)) * state.pr); renderer.setSize(vw, vh, false); }
  const at = (z = 0) => { plane.constant = -z; ray.setFromCamera(ndc, cam); return ray.ray.intersectPlane(plane, V(0, 0, 0)) || V(0, 0, 0); };
  const ropeY = (x) => { let a = -6, b = posts[0]; for (let i = 0; i <= posts.length; i++) { const l = i ? posts[i - 1] : -6, r = posts[i] ?? 56; if (x >= l && x <= r) { a = l; b = r; } } const t = (x - a) / (b - a); let y = ROPE - 0.22 * t * (1 - t) + 0.04; for (const it of items) { const d = Math.abs(x - it.g.pivot.x); if (d < 1.1) y -= 0.034 * (it.d.grams / 1000) * (1 - d / 1.1) ** 1.4 * it.hang; } return y; };
  items.forEach((it) => { it.hang = 1; });
  function hit() { const p = at(0.05); let best = null, bd = 9; for (const it of items) { if (!it.vis) continue; const g = it.g, y = p.y - g.pivot.y, x = p.x - g.pivot.x - Math.sin(g.roll) * -y; const w = it.d.cut.short ? 0.36 : 0.40; if (Math.abs(x) < w * it.g.size && y < -0.1 && y > -(g.hook + 0.74 * it.g.size) && Math.abs(x) < bd) { bd = Math.abs(x); best = it; } } return best; }
  const stop = () => Math.round(state.kk);

  /* pointer */
  const setPtr = (e) => { ptr.px = ptr.x; ptr.x = e.clientX; ptr.y = e.clientY; ndc.set(e.clientX / vw * 2 - 1, 1 - e.clientY / vh * 2); ptr.w.copy(at(0.05)); };
  function down(e) {
    if (e.button) return; setPtr(e); ptr.down = true; ptr.moved = 0; ptr.sx = e.clientX; ptr.lw.copy(ptr.w); ptr.grab = null; const s = stop(), h = hit();
    if (s === 2) { let b = null, bd = 0.13; for (const w of weights) { const d = Math.hypot(w.o.position.x - ptr.w.x, w.o.position.y + w.h * 0.6 - ptr.w.y); if (d < bd) { bd = d; b = w; } } if (b) { ptr.grab = { t: 'weight', w: b }; b.held = true; b.on = false; } }
    if (s === 3 && state.rev < 1) ptr.grab = { t: 'print', r0: state.rev, x0: ptr.w.x };
    if (s === 6) { const d = Math.hypot(cord.position.x - ptr.w.x, cord.position.y - 0.63 - pull.y - ptr.w.y); if (d < 0.2 || Math.abs(ptr.w.x - cord.position.x) < 0.09 && ptr.w.y > 1.35) { ptr.grab = { t: 'cord', y0: ptr.w.y }; pull.held = true; } }
    if (s === 4 && !ptr.grab) { ptr.grab = { t: 'rain' }; api.storm(true); }
    if (!ptr.grab && h) ptr.grab = (s === 1 || s === 6 || s === 3) && h.main ? { t: 'turn', it: h, yaw: h.g.yaw } : { t: 'slide', it: h };
    if (ptr.grab) { canvas.classList.add('holding'); if (ptr.grab.t !== 'rain') try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* gone */ } if (ptr.grab.it) on.touch?.(ptr.grab.it.id); }
  }
  function move(e) {
    setPtr(e); ptr.inside = e.pointerType !== 'touch' || ptr.down; const dx = ptr.w.x - ptr.lw.x, dy = ptr.w.y - ptr.lw.y; ptr.lw.copy(ptr.w); if (ptr.down) ptr.moved += Math.abs(dx) + Math.abs(dy); const g = ptr.grab;
    if (g?.t === 'slide') { g.it.x += dx; g.it.v = lerp(g.it.v, dx * 60, 0.35); g.it.g.push(dx * 14, 0, 0.5); }
    else if (g?.t === 'turn') { g.it.g.yawTo += dx * 3.6; g.it.g.push(dx * 5, 0, 0.7); on.turn?.(g.it.g.yawTo); }
    else if (g?.t === 'weight') { g.w.p.set(ptr.w.x, ptr.w.y - g.w.h * 0.6, 0.12); }
    else if (g?.t === 'print') { state.rev = clamp(Math.max(state.rev, (ptr.w.x - (STOP[3] - 0.24)) / 0.48), 0, 1); if (state.rev >= 1) printed(); }
    else if (g?.t === 'cord') pull.y = clamp(g.y0 - ptr.w.y, 0, 0.22);
    else if (ptr.inside && !reduced) { const h = hit(); if (h && Math.abs(dx) + Math.abs(dy) > 0.001) { h.g.push(clamp(dx * 26, -2.2, 2.2), -Math.min(1.1, Math.hypot(dx, dy) * 10), clamp((h.g.pivot.y - h.g.hook - ptr.w.y) / 0.74, 0, 1), ptr.w.x - h.g.pivot.x); } if (h !== ptr.over) { ptr.over = h; on.over?.(h ? h.id : null); } canvas.classList.toggle('can-grab', !!h || (stop() === 2 && weights.some((w) => Math.hypot(w.o.position.x - ptr.w.x, w.o.position.y + w.h * 0.6 - ptr.w.y) < 0.1))); }
  }
  function up(e) {
    const g = ptr.grab; ptr.down = false; canvas.classList.remove('holding'); ptr.grab = null; if (!g) return;
    if (g.t === 'slide' && ptr.moved < 0.03 && e.type === 'pointerup') on.pick?.(g.it.id);
    if (g.t === 'turn') { const n = Math.round((g.it.g.yawTo + g.it.g.vy * 0.12) / Math.PI) * Math.PI; if (ptr.moved < 0.03) g.it.g.yawTo = n + Math.PI; else g.it.g.yawTo = n; on.turn?.(g.it.g.yawTo); }
    if (g.t === 'weight') { const px = scale.position.x + BM, w = g.w; w.held = false; const near = Math.hypot(w.p.x - px, w.p.y - (pan.position.y + scale.position.y - 0.75)) < 0.42; setWeight(w, near); }
    if (g.t === 'cord') { pull.held = false; if (pull.y > 0.05 || ptr.moved < 0.03) { pull.v = 1.5; api.bulb(); } }
    if (g.t === 'rain') api.storm(false);
  }
  canvas.addEventListener('pointerdown', down); addEventListener('pointermove', move, { passive: true }); addEventListener('pointerup', up); addEventListener('pointercancel', up); document.documentElement.addEventListener('pointerleave', () => { ptr.inside = false; on.over?.(null); ptr.over = null; });

  function setWeight(w, onPan) { w.on = onPan; if (onPan) sc.v -= 0.5 * Math.sqrt(w.g / 1000); on.scale?.(total(), weights.map((x) => x.on)); }
  const total = () => weights.reduce((s, w) => s + (w.on ? w.g : 0), 0);
  let wordC = null; function paintNumber(g) { const u = W[1].u; if (g === sc.seen) return; sc.seen = g; const c = wallWord([g.toLocaleString('en-US') + ' g'], { w: 1024, h: phone ? 380 : 360 }); if (wordC) { wordC.dispose(); } wordC = new THREE.CanvasTexture(c); u.uWord.value = wordC; u.uWordA.value = 1; }
  function printed() { state.rev = 1; if (ptr.grab?.t === 'print') ptr.grab = null; main.g.push(0, -1.2); on.printed?.(); }

  /* walls, pipes, shutters and cables never move: place them once, and skip the ones that are streets away */
  const alive = new Set([drips, hemi, lamp, lamp.target, palm, rope, scale, frame, rain, bulbG, cord, crow, ...moths, ...items.map((i) => i.g.group), ...weights.map((w) => w.o)]);
  scene.updateMatrixWorld(true); const still = scene.children.filter((o) => !alive.has(o)).map((o) => { const b = new THREE.Box3().setFromObject(o); o.matrixWorldAutoUpdate = false; o.traverse((q) => { q.matrixAutoUpdate = false; }); return { o, a: b.min.x, b: b.max.x }; });
  let beat = 0; renderer.shadowMap.autoUpdate = !phone;

  /* frame */
  let raf = 0, last = 0, running = false, slow = 0, seen = 0, T = 0, cost = 0, half = false, odd = false;
  // a phone that needs more than 7 ms for one frame of the roof draws the roof every other frame, so the page itself keeps scrolling smoothly
  function frameStep(now) {
    raf = requestAnimationFrame(frameStep); if (half && (odd = !odd)) return; const raw = (now - last) / 1000; last = now; const dt = Math.min(0.05, raw || 0.016); T += dt; const w0 = performance.now(); update(dt, T); if (later.length && T > 1.6) behind(dt); renderer.render(scene, cam);
    if (T > 2) { cost = cost * 0.94 + (performance.now() - w0) * 0.06; if (!half && cost > 7) half = true; else if (half && cost < 3.5) half = false; }
    seen++; if (!half && seen > 50 && raw < 0.2) { slow = slow * 0.95 + raw * 0.05; if (slow > 0.0245 && state.pr > 0.55) { state.pr -= 0.15; slow = 0.014; seen = 0; size(); } }
  }
  function update(dt, t) {
    state.kk += (state.k - state.kk) * (1 - Math.exp(-dt * 7)); state.ee += (state.e - state.ee) * (1 - Math.exp(-dt * 8)); if (Math.abs(state.k - state.kk) > 1.4 && !state.open) state.kk = state.k; const k = clamp(state.kk, 0, 6), i = Math.min(5, Math.floor(k)), f = smoothstep(k - i, 0, 1), A = S[i], B = S[i + 1];
    const dolly = SLOT * 7 - (phone ? 0 : 1.0), ax = (s, n) => s.x + (n === 5 ? state.ee * dolly - (phone ? Math.sin(state.ee * 14 * Math.PI) * SLOT * 0.11 : 0) : 0), cx = lerp(ax(A, i), ax(B, i + 1), f);
    const drift = reduced || phone ? 0 : (ptr.x / vw - 0.5) * 0.16; let d = lerp(A.d, B.d, f); const arc = Math.sin(f * Math.PI) * (phone ? 0.5 : 0.9); cam.position.set(cx + drift, lerp(A.y, B.y, f) + 0.04 - (reduced ? 0 : (ptr.y / vh - 0.5) * 0.08), d + arc + (1 - state.open) * 0.0); cam.lookAt(cx, lerp(A.y, B.y, f), 0);
    const reach = d * Math.tan(cam.fov * Math.PI / 360) * cam.aspect + 1.6; for (const q of still) q.o.visible = q.b > cx - reach && q.a < cx + reach;
    if (phone) renderer.shadowMap.needsUpdate = (beat = 1 - beat) === 1; // on phones shadows follow at half rate
    // light
    const a = L[i], b = L[i + 1], mixC = (p, q, o) => o.copy(c1.set(p)).lerp(c2.set(q), f); const night = smoothstep(k, 5.35, 5.8); state.lit += ((state.bulb ? 1 : 0.0) - state.lit) * (1 - Math.exp(-dt * 16));
    mixC(a.c, b.c, lamp.color); lamp.intensity = lerp(a.i, b.i, f) * lerp(1, state.lit * (0.96 + 0.04 * Math.sin(t * 31) * Math.sin(t * 7)), night) + 0.02; mixC(a.sky, b.sky, hemi.color); mixC(a.gnd, b.gnd, hemi.groundColor); hemi.intensity = lerp(a.h, b.h, f) * (1 + state.flash * 1.6) + night * (1 - state.lit) * 0.55; renderer.toneMappingExposure = lerp(a.e, b.e, f);
    if (night > 0.5) { lamp.position.set(BX, 2.0, 0.62); lamp.target.position.set(STOP[6] + (phone ? 0 : 0.1), 1.0, -0.6); lamp.angle = 1.12; lamp.penumbra = 0.7; lamp.shadow.camera.near = 0.2; } else { const j = i === 5 ? 5 : i, la = L[j], lb = L[Math.min(5, j + 1)], g = i === 5 ? 0 : f; lamp.position.set(cx + lerp(la.p[0], lb.p[0], g), 1.2 + lerp(la.p[1], lb.p[1], g), lerp(la.p[2], lb.p[2], g)); lamp.target.position.set(cx, 1.2, -0.5); lamp.angle = phone ? 0.27 : 0.30; lamp.penumbra = 0.2; lamp.shadow.camera.near = 4; }
    lamp.intensity *= night > 0 && night < 1 ? Math.abs(night - 0.5) * 2 : 1;
    pane.emissiveIntensity = smoothstep(k, 4.2, 5) * 1.5 * (0.35 + 0.65 * state.ee); // windows come on one evening at a time
    state.flash *= Math.exp(-dt * 5);
    W[0].u.uWordA.value = lerp(1, 0.0, smoothstep(k, 0.25, 0.8)); W[2].u.uWordA.value = 0.75;
    // palm shadow
    palm.visible = k < 1.6 || (k > 4.3 && k < 5.5); if (palm.visible) { const lx = lamp.position, w = V(k < 2 ? -1.75 : cx - 1.2, phone ? 3.3 : 2.75, -1); palm.position.copy(w).lerp(lx, 0.30); palm.rotation.z = Math.sin(t * 0.7) * 0.05 + Math.sin(t * 1.9) * 0.02 - 0.6; }
    // weather
    state.rainTo = k > 3.45 && k < 4.6 ? (state.hold ? 1 : 0.42) : 0; state.rain += (state.rainTo - state.rain) * (1 - Math.exp(-dt * (state.hold ? 3 : 1.4))); rain.visible = state.rain > 0.02; rainU.t.value = t; rainU.a.value = Math.min(1, state.rain * 1.1); rainU.w.value = lerp(0.08, 0.42, state.rain); W[3].u.uWetW.value = clamp(W[3].u.uWetW.value + (state.rain > 0.25 ? dt * 0.5 * state.rain : -dt * 0.1), 0, 1);
    const gust = reduced ? 0 : Math.max(0, Math.sin(t * 0.43) * Math.sin(t * 0.19 + 1)) ** 2; const wx = lerp(0.25 + gust * 1.1, 5.2 * state.rain, clamp(state.rain * 1.4, 0, 1)), wz = lerp(0.3 + gust * 1.2, 2.4 * state.rain, clamp(state.rain * 1.4, 0, 1));
    // who hangs where
    const evening = k > 2.5; const spread = smoothstep(k, 0.15, 0.95) * (k < 2.5 ? 1 : 0);
    for (const it of items) {
      const was = it.eveOn; it.eveOn = evening; if (it !== main && it !== shell && was !== undefined && was !== evening) { it.x = evening ? it.eve : it.home; it.v = 0; it.jump = 1; }
      if (it === shell) { const want = k < 2.5 ? it.home : k < 4.02 ? shellX : lerp(shellX, it.eve, smoothstep(k, 4.02, 4.95)); if (Math.abs(want - it.x) > 4) { it.x = want; it.v = 0; it.jump = 1; } if (k > 2.5 && ptr.grab?.it !== it) { it.x += (want - it.x) * (1 - Math.exp(-dt * 6)); it.v = 0; } }
      if (it === main) {
        if (k < 0.5) { /* free to push */ } else {
          let want = k < 1 ? 0 : lerp(STOP[i], STOP[i + 1], f); if (i === 1) want = lerp(0, STOP[2] - BM, f); if (i === 2) want = lerp(STOP[2] - BM, STOP[3], f);
          if (i === 5) { if (k < 5.02 || cx < 40) want = 30; else { want = STOP[6] - (phone ? 0 : 0.15); if (it.x < 42) { it.x = 45.2; it.jump = 1; } } if (want === 30 && it.x > 42) { it.x = 28.5; it.jump = 1; } }
          if (ptr.grab?.it !== it || ptr.grab.t !== 'slide') { it.x += (want - it.x) * (1 - Math.exp(-dt * 8)); it.v = 0; }
        }
      }
    }
    // push along the line: friction, and no two in one place
    const free = items.filter((it) => (k < 0.5 || (it !== main && it !== shell)) && !(ptr.grab?.t === 'slide' && ptr.grab.it === it));
    for (const it of free) { it.x += it.v * dt; it.v *= Math.exp(-dt * 2.1); const h = evening ? it.eve : it.home; if (Math.abs(it.v) < 0.12) it.v += (h - it.x) * dt * (evening ? 0.5 : 0.10); }
    const row = items.filter((it) => !(it === main && k > 0.95)).sort((p, q) => p.x - q.x); const MIN = phone ? 0.5 : 0.52; for (let n = 0; n < 3; n++) for (let j = 1; j < row.length; j++) { const p = row[j - 1], q = row[j], o = MIN - (q.x - p.x); if (o > 0 && o < 3) { const gp = ptr.grab?.it === p, gq = ptr.grab?.it === q; p.x -= o * (gp ? 0 : gq ? 1 : 0.5); q.x += o * (gq ? 0 : gp ? 1 : 0.5); const m = (p.v + q.v) / 2; if (n === 0) { p.g.push(-0.5, 0, 0.5); q.g.push(0.5, 0, 0.5); } p.v = lerp(p.v, gq ? q.v : m, 0.6); q.v = lerp(q.v, gp ? p.v : m, 0.6); } }
    if (!evening) { const e = 4.4; for (const it of items) if ((it !== main || k < 0.5) && (it.x < -e || it.x > e)) { it.x = clamp(it.x, -e, e); it.v *= -0.3; } }
    // scale physics
    const near2 = k > 1.2 && k < 2.9; scale.visible = near2; crate.visible = near2 && !phone;
    if (near2) { const load = smoothstep(k, 1.75, 1.95) * (1 - smoothstep(k, 2.05, 2.3)) * sc.left, diff = clamp((total() - load) / 500, -1, 1); sc.v += ((-diff * 0.2 - sc.a) * 26 - sc.v * 2.4) * dt; sc.a = clamp(sc.a + sc.v * dt, -0.27, 0.27); beam.rotation.z = sc.a; const ey = Math.sin(sc.a) * BM, ex = Math.cos(sc.a) * BM; pan.position.set(ex, ey - 0.045, 0); pan.rotation.z = clamp(-sc.v * 0.10, -0.12, 0.12); sc.hx = scale.position.x - ex; sc.hy = scale.position.y - ey - 0.06; paintNumber(total()); }
    let n = 0; weights.forEach((w) => { w.o.visible = near2 && (!phone || w.on); if (!near2) return; if (w.held) { w.o.position.lerp(w.p, 1 - Math.exp(-dt * 22)); w.v.set(0, 0, 0); return; } const tgt = w.on ? tmp.set(pan.position.x + scale.position.x + [0, -0.12, 0.11, 0.02, -0.06, 0.1][n] * (w.g >= 1000 ? 0 : 1), pan.position.y + scale.position.y - 0.772 + (Math.abs([0, -0.12, 0.11, 0.02, -0.06, 0.1][n]) > 0.09 ? 0.012 : 0), [0.0, 0.06, 0.03, -0.12, 0.14, 0.13][n]) : tmp.copy(w.rest); if (w.on) n++; w.v.addScaledVector(tmp.sub(w.o.position), 190 * dt).multiplyScalar(Math.exp(-dt * 17)); w.o.position.addScaledVector(w.v, dt); });
    // print frame
    const np = k > 2.3 && k < 3.8; frame.visible = np; const back = smoothstep(k, 2.45, 2.9) * (1 - smoothstep(k, 3.2, 3.7)); state.frameOut += ((state.rev >= 1 ? 1 : 0) - state.frameOut) * (1 - Math.exp(-dt * (state.rev >= 1 ? 2.2 : 5))); if (np) { const o = Math.max(state.frameOut, 1 - smoothstep(k, 2.6, 2.95), smoothstep(k, 3.05, 3.3)); frame.position.set(STOP[3], 1.17 + o * 1.5, 0.21 + o * 0.15); frame.rotation.x = -o * 0.5; squeegee.position.set(-0.235 + state.rev * 0.47, 0, 0.0); squeegee.rotation.y = 0.35; main.g.u.uRev.value = state.rev; }
    if (k > 1.6 && k < 3.9) main.g.yawTo = back > 0.5 ? Math.PI : 0; else if (k >= 3.9 && main.k0 < 3.9) main.g.yawTo = 0; main.k0 = k;
    // clothes
    const half = d * 0.28 * cam.aspect + 0.9; let o = 0;
    for (const it of items) {
      const g = it.g, gx = it.x + (it !== main && !evening ? Math.sign(it.home) * spread * (phone ? 0.5 : 1.5) : 0); const on2 = it === main ? clamp(1 - Math.abs(it.x - (STOP[2] - BM)) / 0.5, 0, 1) * (near2 ? 1 : 0) : 0; it.hang += ((it.drop <= 0 ? 1 - on2 : 0) - it.hang) * Math.min(1, dt * 12); it.drop -= dt;
      const up2 = it.drop > 0 ? 1.6 : 0; it.fall = it.fall ?? 0; if (it.drop <= 0 && it.fall > 0) { it.fv = (it.fv || 0) + 24 * dt; it.fall = Math.max(0, it.fall - it.fv * dt); if (it.fall === 0) { g.push((it.i - 3) * 0.35 + 0.3, -1.4, 0.7); it.bounce = 0.05; } }
      const y = ropeY(gx) + 0.001 + it.fall + up2 * 0; g.place(on2 > 0.02 ? lerp(gx, sc.hx, on2) : gx, on2 > 0.02 ? lerp(y, sc.hy, smoothstep(on2, 0, 1)) : y, 0);
      const vis = Math.abs(gx - cx) < half; if (vis !== it.vis) { it.vis = vis; g.group.visible = vis; if (vis) it.jump = 1; } if (it.jump) { it.jump = 0; g.rest(); } if (!vis) { g.lastP.copy(g.pivot); continue; }
      g.wind.set(wx, 0, wz * (it.i % 2 ? 1 : 0.8)); const wetTo = (it === main || it === shell) && k > 3.4 && k < 5.4 ? (it === shell ? 0.12 : 1) : 0; const w = g.u.uWet; w.value = clamp(w.value + (state.rain > 0.2 && wetTo ? dt * 0.34 * state.rain : -dt * 0.09), 0, Math.max(wetTo, w.value - dt * 0.09)); g.step(dt, t + it.i * 1.3); o++;
      if (it.d.glow) g.u.uGlow.value = 0.2 + smoothstep(k, 4.5, 5.3) * 0.8;
    }
    if (!reduced) dripStep(dt);
    main.g.size += (state.size - main.g.size) * (1 - Math.exp(-dt * 8));
    // rope mesh near the camera
    for (let m = 0; m < RN; m++) { const x = cx + (m / (RN - 1) - 0.5) * (half * 2 + 1.2), y = ropeY(x) - 0.004; for (let j = 0; j < RS; j++) { const q = j / RS * 6.2832, e = (m * RS + j) * 3; rn[e + 1] = Math.sin(q); rn[e + 2] = Math.cos(q); rp[e] = x; rp[e + 1] = y + rn[e + 1] * 0.0065; rp[e + 2] = rn[e + 2] * 0.0065; ru[(m * RS + j) * 2] = x * 22; ru[(m * RS + j) * 2 + 1] = j / RS; } } ropeG.attributes.position.needsUpdate = ropeG.attributes.normal.needsUpdate = ropeG.attributes.uv.needsUpdate = true;
    // bulb
    const nb = k > 5.2; bulbG.visible = cord.visible = nb; moths.forEach((m, j) => { m.visible = nb && state.lit > 0.3; const s = m.userData.s + t * (1.6 + j * 0.23); m.position.set(BX + Math.cos(s) * (0.16 + 0.07 * Math.sin(s * 2.3)), 2.0 + Math.sin(s * 1.7) * 0.13, 0.42 + Math.sin(s) * 0.17); m.rotation.set(s * 9, s, 0); });
    if (nb) { glass.emissiveIntensity = 0.05 + state.lit * 5; bulbG.userData.halo.material.opacity = state.lit * 0.95; if (!pull.held) { pull.v += (-pull.y * 190 - pull.v * 9) * dt; pull.y += pull.v * dt * (pull.y > 0 || pull.v > 0 ? 1 : 1); } cord.position.y = 2.08 - clamp(pull.y, -0.02, 0.22); pull.vs += (-pull.sway * 14 - pull.vs * 0.9 + (wx - 0.3) * 0.4) * dt; pull.sway += pull.vs * dt; cord.rotation.z = pull.sway * 0.4; }
    // crow
    crow.visible = k < 1 || bird.away > 0; if (k < 1.05) { if (!bird.away) { const dd = Math.hypot(ptr.w.x - bird.x, ptr.w.y - ROPE); if ((ptr.inside && dd < 0.34) || k > 0.12 || items.some((it) => Math.abs(it.x - bird.x) < 0.17 && Math.abs(it.v) > 0.3)) { bird.away = 1; bird.t = 0; on.crow?.(); } const hop = Math.max(0, Math.sin(t * 0.9) - 0.985) * 2; crow.position.set(bird.x, ropeY(bird.x) + 0.005 + hop, 0); crow.rotation.set(0, Math.sin(t * 0.37) > 0.4 ? -0.5 : 0.25, Math.sin(t * 1.3) * 0.05); crow.userData.folded.visible = true; crow.userData[1].visible = crow.userData[-1].visible = false; } else { bird.t += dt; const q = bird.t, back2 = q > 7; const p = back2 ? clamp(1 - (q - 7) / 1.3, 0, 1) : Math.min(1, q / 1.3); if (q > 8.4) { bird.away = k > 0.12 ? 1 : 0; bird.t = k > 0.12 ? 6.9 : 0; } crow.visible = p < 1; crow.position.set(bird.x + p * p * 2.4, ROPE + p * 1.7, p * 1.0); crow.rotation.set(0, back2 ? 2.8 : -0.2, 0.3); const fl = Math.sin(t * 26) * 0.9; crow.userData.folded.visible = false; for (const s of [-1, 1]) { crow.userData[s].visible = true; crow.userData[s].rotation.set(s * fl, 0, 0); } } }
    on.frame?.(api, cx);
  }

  // before anyone sees it: compile and draw what the first view needs, a few things at a time
  const draws = (o) => o.isMesh || o.isLine || o.isSprite; let later = [], ready = [], sent = 0, calm = 0;
  async function warm() {
    update(1 / 60, T); const near = []; scene.traverseVisible((o) => { if (draws(o)) near.push(o); }); const seenNow = new Set(near); items.forEach((it, i) => { if (it.vis) near.push(dummies[i]); else later.push(dummies[i]); }); scene.traverse((o) => { if (draws(o) && !seenNow.has(o)) later.push(o); });
    if (phone) near.push(...later.splice(0)); // a slow phone is better off with everything ready before the first scroll
    await Promise.race([Promise.all(near.map(kick)), new Promise((ok) => setTimeout(ok, 6000))]); const n = phone ? 8 : 30; for (let i = 0; i < near.length; i += n) { first(near.slice(i, i + n)); await rest(); }
  }
  // the rest of the wall: sent to compile once the first view is up, drawn once into a single pixel as soon as it is ready and nobody is scrolling
  function behind(dt) {
    if (sent < later.length) { const o = later[sent++], ok = kick(o); ok.then(() => { later[later.indexOf(o)] = null; ready.push(o); }); }
    calm = Math.abs(state.k - state.kk) + Math.abs(state.e - state.ee) < 0.003 && !ptr.down ? calm + dt : 0; if (calm > 0.3 && ready.length) { first(ready.splice(0, phone ? 2 : 6)); seen = 0; }
  }
  function first(part) {
    const hid = []; scene.traverse((o) => { if (draws(o) && o.visible) { hid.push(o); o.visible = false; } });
    const up = []; for (const o of part) { if (!o.parent) { o.userData.speck = 1; scene.add(o); } for (let p = o; p && p !== scene; p = p.parent) { up.push([p, p.visible, p.frustumCulled]); p.visible = true; p.frustumCulled = false; } }
    renderer.setViewport(0, 0, 1, 1); renderer.shadowMap.needsUpdate = true; renderer.render(scene, cam); renderer.setViewport(0, 0, vw, vh);
    up.reverse().forEach(([p, v, f]) => { p.visible = v; p.frustumCulled = f; }); hid.forEach((o) => { o.visible = true; }); part.forEach((o) => { if (o.userData.speck) o.removeFromParent(); }); renderer.shadowMap.needsUpdate = true;
  }

  const api = {
    state, items, main, cam, warm, scale: sc, renderer,
    ready: Promise.all([main.g.done]), all: Promise.all(items.map((i) => i.g.done)),
    set: (k, e) => { state.k = k; state.e = e; },
    jump: (k, e) => { state.k = state.kk = k; state.e = state.ee = e; },
    start: () => { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(frameStep); }, halt: () => { running = false; cancelAnimationFrame(raf); },
    size, dress, still: (n = 40) => { for (let i = 0; i < n; i++) update(1 / 60, T += 1 / 60); renderer.render(scene, cam); },
    dye: (key) => main.g.paint({ body: DYES[key].hex, lining: DYES[key].hex }, !reduced), inkFor: (hex, front) => { main.g.u.uInkB.value.set(hex); if (front) main.g.u.uInk.value.set(front); inkM.color.set(hex); },
    fit: (s) => { state.size = s; }, turn: (a) => { main.g.yawTo = a; },
    weigh: (i, v) => { const w = weights[i]; setWeight(w, v ?? !w.on); }, weights, total, swap: (g) => { sc.left = g; sc.v += 0.5; on.scale?.(total(), weights.map((x) => x.on)); },
    words: (t, f) => { state.text = t; state.face = f; main.g.print({ back: words(t, f) }); }, load: () => { state.rev = 0; }, pull: () => { const s = performance.now(), go = (n) => { if (state.rev >= 1) return; state.rev = clamp((n - s) / 900, 0, 1) ** 1.4; if (state.rev >= 1) printed(); else requestAnimationFrame(go); }; requestAnimationFrame(go); }, done: () => { state.rev = 1; state.frameOut = 1; },
    storm: (v) => { if (v && !state.hold && !reduced) state.flash = 1; state.hold = v; on.storm?.(v); }, bulb: (v) => { state.bulb = v ?? (state.bulb ? 0 : 1); on.bulb?.(state.bulb); }, tug: () => { pull.v = 1.8; },
    gust: (f = 2) => items.forEach((it) => it.vis && it.g.push(f * (0.7 + Math.random() * 0.6), -f * 0.6)),
    open: () => { items.forEach((it) => { it.fall = reduced ? 0 : 1.5; it.drop = 1e9; it.g.done.then(() => { it.drop = reduced ? 0 : 0.05 + Math.abs(it.i - 3) * 0.05; }); }); state.open = 1; },
    screen: (x, y, z = 0) => { tmp.set(x, y, z).project(cam); return [(tmp.x * 0.5 + 0.5) * vw, (0.5 - tmp.y * 0.5) * vh]; },
  };
  size(); addEventListener('resize', size); new ResizeObserver(size).observe(canvas); return api;
}
