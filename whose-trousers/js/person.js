// One person: a skeleton that reaches for things, a face that looks at you, and clothes that come off.
import * as THREE from '../vendor/three.min.js';
import { measure, bones, skinGeo, johnsGeo, hairGeo, pieceGeo, clamp, mix, ss, faceZ, mouthY } from './cut.js';
import { skin as skinMat, cloth as clothMat, hair as hairMat, fuzz, fabricOf, eyeMaterial, plain, lowEnd } from './real.js';
import { INK, SLOTS, PEOPLE, piece } from './data.js';
import { print, printJohns } from './print.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const shared = { uPx: { value: 2.4 }, uH: { value: 900 }, uInk: { value: new THREE.Color(INK) } };

/* ---------- two flat tones and an ink line ---------- */
let ramp; const getRamp = () => { if (!ramp) { const d = new Uint8Array(256); for (let i = 0; i < 256; i++) d[i] = 255 * ss(0.53, 0.55, i / 255); ramp = new THREE.DataTexture(d, 256, 1, THREE.RedFormat); ramp.minFilter = ramp.magFilter = THREE.LinearFilter; ramp.needsUpdate = true; } return ramp; };
const HEAD = 'attribute float hang;uniform vec3 uSwing,uOff,uPiv;uniform mat3 uTurn;uniform float uSc,uSq,uHem;\n', MOVE = 'transformed+=uSwing*max(hang,0.);transformed=uPiv+uTurn*(transformed-uPiv)*uSc+uOff;';
const still = () => ({ uSwing: { value: V() }, uOff: { value: V() }, uPiv: { value: V() }, uTurn: { value: new THREE.Matrix3() }, uSc: { value: 1 }, uSq: { value: 0 }, uHem: { value: 0 } });
const SQ = 'transformed+=normal*min(hang,0.)*uSq*smoothstep(uHem,uHem+.14,position.y);';
const dress = (m, u, key = 'cloth') => { const prev = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { Object.assign(s.uniforms, u); s.vertexShader = HEAD + s.vertexShader.replace('#include <skinnormal_vertex>', '#include <skinnormal_vertex>\nobjectNormal=uTurn*objectNormal;').replace('#include <skinning_vertex>', (s.vertexShader.includes('#include <beginnormal_vertex>') ? SQ : '') + '\n#include <skinning_vertex>\n' + MOVE); prev?.(s, r); }; m.customProgramCacheKey = () => key; return m; };
const OUTV = `${HEAD}uniform float uPx,uH,uFat;
#include <common>
#include <skinning_pars_vertex>
void main(){
#include <skinbase_vertex>
vec3 objectNormal=normal;
#include <skinnormal_vertex>
objectNormal=uTurn*objectNormal;vec3 transformed=position;${SQ}
#include <skinning_vertex>
${MOVE}
vec4 mv=modelViewMatrix*vec4(transformed,1.);vec3 n=normalize(normalMatrix*objectNormal);
mv.xyz+=n*uFat*min(uPx*2.*-mv.z/(projectionMatrix[1][1]*uH),.02);gl_Position=projectionMatrix*mv;gl_Position.z+=.0006*gl_Position.w;}`;
const outline = (u, fat = 1) => new THREE.ShaderMaterial({ vertexShader: OUTV, fragmentShader: 'uniform vec3 uInk;void main(){gl_FragColor=vec4(uInk,1.);\n#include <colorspace_fragment>\n}', uniforms: { ...u, ...shared, uFat: { value: fat } }, side: THREE.BackSide });
export const flat = (hex, o = {}) => plain({ color: hex, roughness: 0.7, ...o });
export function tex(cv) { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

// garments already cut and printed are shared by every scene on the page
const cuts = new Map(), prints = new Map();
const geoOf = (b, d, way, p) => { const k = p.id + d.id + way; if (!cuts.has(k)) cuts.set(k, pieceGeo(b, d, way, p)); return cuts.get(k); };
// phones get the print at half size: a quarter of the upload, and the screen is too small to tell
const half = (c) => { if (!lowEnd) return c; const o = document.createElement('canvas'); o.width = c.width / 2; o.height = c.height / 2; o.getContext('2d').drawImage(c, 0, 0, o.width, o.height); return o; };
const mapOf = (d, way) => { const k = d.id + way; if (!prints.has(k)) { prints.set(k, tex(half(print(d, way)))); if (prints.size > 70) { const [o, t] = prints.entries().next().value; t.dispose(); prints.delete(o); } } return prints.get(k); };
for (const p of PEOPLE) if (!p.body.real) { p.body.real = 1; p.body.hr *= 0.9; p.body.hand *= 1.05; }
const crownOf = (b) => new THREE.Vector3(0, b.headY + b.hr * 2.05, -b.hr * 0.25);
const bodies = new Map(), bodyOf = (p, b) => { if (!bodies.has(p.id)) bodies.set(p.id, { skin: skinGeo(b, p), johns: johnsGeo(b), hair: hairGeo(b, p, false), hairU: hairGeo(b, p, true), map: tex(printJohns(p.johns)) }); return bodies.get(p.id); };
// a garment with nobody in it
export function loose(id, way, who) {
  const p = PEOPLE.find((x) => x.id === who), d = piece(id), geo = geoOf(measure(p.body), d, way, p), u = still(), kind = fabricOf(d), g = new THREE.Group(), inner = new THREE.Group(), m = new THREE.Mesh(geo, dress(clothMat(u, mapOf(d, way), null, kind), u, 'cloth')), c = geo.boundingBox.getCenter(V());
  m.castShadow = m.receiveShadow = true; inner.add(m); inner.position.copy(c).negate(); g.add(inner); g.size = geo.boundingBox.getSize(V()); g.u = u; return g;
}

// make(u) gives the material; without it the piece is ordinary cotton
function cloth(geo, map, skeleton, { shadow = true, make, key = 'cloth', shells = 0, shell } = {}) {
  const u = still(), g = new THREE.Group(), mat = dress(make ? make(u) : clothMat(u, map, null, 'cotton'), u, key), m = new THREE.SkinnedMesh(geo, mat), all = [m];
  for (let i = 0; i < shells; i++) { const sm = new THREE.SkinnedMesh(geo, dress(shell(u, i, shells), u, 'fuzz')); all.push(sm); }
  for (const x of all) { x.frustumCulled = false; x.bind(skeleton, new THREE.Matrix4()); g.add(x); }
  if (shadow) { m.castShadow = true; m.receiveShadow = true; m.customDepthMaterial = dress(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), u, 'depth'); }
  return { g, m, o: m, u, map, dispose() { for (const x of all) x.material.dispose(); g.removeFromParent(); } };
}

/* ---------- poses: where the hands, feet and weight go ---------- */
// hands and feet are targets in metres; the joints are worked out from them
const base = (b) => ({ hx: 0.014, hy: -0.012, hz: 0, hrx: 0, hry: 0, hrz: 0.03, sx: 0.01, sy: 0, sz: -0.035, cx: 0.0, cy: 0, cz: -0.015, nx: 0, ny: 0, nz: 0.02, dx: 0, dy: 0, dz: 0,
  lx: b.sx + 0.062, ly: b.hip - 0.02, lz: 0.05, lex: 0.5, ley: 0, lez: -1, lt: 0, rt: 0, lrx: 0, lry: 0.2, lrz: -0.1, rx: -b.sx - 0.066, ry: b.hip - 0.02, rz: 0.04, rex: -0.5, rey: 0, rez: -1, rrx: 0, rry: -0.2, rrz: 0.1,
  flx: b.lx * 1.04 + 0.018, fly: 0, flz: 0, flt: 0.24, flp: 0, frx: -b.lx * 1.04 - 0.05, fry: 0, frz: 0.05, frt: -0.42, frp: 0 });
const on = (b, s, o = 0.03) => b.waist + o;
export const POSES = {
  stand: () => ({}),
  quiet: (b) => ({ hrz: -0.03, sz: 0.035, hx: -0.014, flx: b.lx + 0.05, flz: 0.05, flt: 0.4, frx: -b.lx - 0.01, frz: 0, frt: -0.2 }),
  hips: (b) => ({ hx: 0, hrz: 0, sz: 0, cz: 0, cx: -0.05, nx: -0.04, dz: 0.06, lx: b.waist0 + 0.052, ly: on(b, 1, -0.02), lz: 0.02, lex: 1, lez: -0.35, lrz: 1.0, lry: 1.0, rx: -b.waist0 - 0.052, ry: on(b, 1, -0.02), rz: 0.02, rex: -1, rez: -0.35, rrz: -1.0, rry: -1.0, flx: b.lx + 0.075, frx: -b.lx - 0.075, flt: 0.5, frt: -0.5, frz: 0 }),
  stop: (b) => ({ hx: -0.035, hrz: -0.07, sz: 0.06, cz: 0.05, dz: -0.1, dx: 0.02, rx: -b.sx * 0.95, ry: b.headY + b.hr * 2.45, rz: 0.12, rex: -1, rey: 0.1, rez: -0.2, rt: -1.4, rrz: 0, rry: 0, lx: b.waist0 + 0.07, ly: b.hip + 0.02, lz: 0.05, lex: 0.9, lez: -0.8, lrz: 0.3, flx: b.lx + 0.02, flz: 0.06, flt: 0.28, frx: -b.lx - 0.02, frz: 0, frt: -0.15 }),
  listen: (b) => ({ hx: 0.02, hrz: 0.05, sz: -0.05, cy: 0.12, dz: 0.2, dy: -0.12, lx: b.hr * 1.5, ly: b.headY + b.hr * 0.3, lz: 0.03, lex: 1, ley: -1.3, lez: 0.3, lrz: -0.3, lry: 0, lt: 0.5, rx: 0.02, ry: b.waist + 0.015, rz: b.waist1 + 0.085, rex: -1, rey: -0.2, rez: 0.1, rrz: -0.6, rry: 0.6, frx: -b.lx - 0.055, frz: 0.09, frt: -0.5 }),
  proud: (b) => ({ hx: 0, hrz: 0, sz: 0, cz: 0, cx: -0.08, nx: -0.06, dz: -0.05, lx: b.sx + 0.4, ly: b.chestY - 0.05, lz: 0.2, lex: 0.3, ley: -1, lez: -0.3, lrx: -0.3, lrz: 0.5, lt: -1.2, rx: -b.sx - 0.4, ry: b.chestY - 0.05, rz: 0.2, rex: -0.3, rey: -1, rez: -0.3, rrx: -0.3, rrz: -0.5, rt: 1.2, flx: b.lx + 0.07, frx: -b.lx - 0.07, flt: 0.5, frt: -0.5, frz: 0 }),
  slow: (b) => ({ hx: 0.045, hy: -0.03, hrz: 0.02, sz: -0.04, hry: 0.2, cy: -0.14, dy: -0.1, dx: 0.06, lx: b.sx + 0.28, ly: b.sh + 0.02, lz: 0.18, lex: 0.5, ley: -1, lez: -0.2, lrx: 0.5, lrz: 0.5, rx: -b.sx - 0.2, ry: b.waist + 0.08, rz: 0.36, rex: -1, rey: -0.4, rez: 0, rrx: 0.5, rrz: -0.3, flx: b.lx + 0.02, flt: 0.25, frx: -b.lx - 0.11, fry: 0.06, frz: 0.26, frt: -0.2, frp: 0.5 }),
  point: (b) => ({ hx: -0.02, hrz: -0.04, sz: 0.05, cy: -0.12, dy: -0.22, dx: -0.16, rx: -b.sx - 0.36, ry: b.headY + 0.16, rz: 0.26, rex: -0.3, rey: -1, rez: 0, rrz: 0, lx: b.waist0 + 0.05, ly: on(b, 1, -0.03), lz: 0.02, lex: 1, lez: -0.35, lrz: 1.0, lry: 1.0, flx: b.lx + 0.1, flt: 0.5, flz: 0.02, frx: -b.lx - 0.03, frt: -0.2 }),
  // caught in their long johns
  bare: (b) => ({ hx: 0, hy: -0.03, hrz: 0, sz: 0, sx: 0.06, cx: 0.04, dx: 0.03, dz: 0.06, lx: -b.sx * 0.42, ly: b.chestY + 0.045, lz: b.chest1 + 0.065, lex: 1, ley: -0.9, lez: 0.2, lrz: 0.5, lry: -0.9, rx: b.sx * 0.42, ry: b.chestY + 0.0, rz: b.chest1 + 0.095, rex: -1, rey: -0.9, rez: 0.2, rrz: -0.5, rry: 0.9, flx: b.lx * 0.72, flt: -0.12, frx: -b.lx * 0.72, frt: 0.12, frz: 0.02 }),
  cheer: (b) => ({ hx: 0, hy: 0, hrz: 0, sz: 0, cz: 0, cx: -0.08, dx: -0.14, lx: b.sx + 0.2, ly: b.headY + 0.42, lz: 0.06, lex: 1, ley: 0, lez: -0.1, lt: 1.4, rt: -1.4, rx: -b.sx - 0.2, ry: b.headY + 0.42, rz: 0.06, rex: -1, rey: 0, rez: -0.1, flx: b.lx + 0.06, frx: -b.lx - 0.06, frz: 0 }),
  shrug: (b) => ({ hx: 0, hrz: 0, sz: 0, dz: 0.16, lx: b.sx + 0.24, ly: b.waist + 0.16, lz: 0.2, lex: 0.3, ley: -1, lez: -0.3, lrx: -1.2, rx: -b.sx - 0.24, ry: b.waist + 0.16, rz: 0.2, rex: -0.3, rey: -1, rez: -0.3, rrx: -1.2 }),
  look: (b) => ({ dx: 0.2, sx: 0.12, nx: 0.12, lx: b.waist0 + 0.1, ly: b.hip + 0.04, lz: 0.1, lex: 1, rx: -b.waist0 - 0.1, ry: b.hip + 0.04, rz: 0.1, rex: -1, hx: 0, hrz: 0, sz: 0 }),
  wave: (b) => ({ rx: -b.sx - 0.2, ry: b.headY + 0.2, rz: 0.12, rex: -1, rey: -0.6, rez: -0.1, rt: -1.4, dz: -0.08 }),
};
// a walk, as a function of the step (0 to 1 is two steps)
export function stride(b, p, o, k = 1) {
  const a = p * Math.PI * 2, L = b.hip * 0.34 * k, foot = (q) => { q = ((q % 1) + 1) % 1; if (q < 0.56) { const t = q / 0.56; return [mix(L, -L, t), t > 0.72 ? (t - 0.72) * 0.16 : 0, t < 0.14 ? -0.35 * (1 - t / 0.14) : t > 0.62 ? ((t - 0.62) / 0.38) * 0.75 : 0]; } const t = (q - 0.56) / 0.44, e = t * t * (3 - 2 * t); return [mix(-L, L, e), 0.045 + Math.sin(t * Math.PI) * 0.085 - 0.045 * t, mix(0.75, -0.35, e)]; }, l = foot(p), r = foot(p + 0.5);
  return Object.assign(o, { hx: Math.cos(a - 0.6) * 0.022 * k, hy: -0.03 * k + Math.abs(Math.sin(a + 0.5)) * 0.03 * k, hz: 0, hry: Math.cos(a) * -0.13 * k, hrz: Math.sin(a + 0.4) * 0.05 * k, hrx: 0, sx: 0.04, sz: Math.sin(a + 0.4) * -0.05 * k, cy: Math.cos(a) * 0.2 * k, dy: Math.cos(a) * -0.06 * k, dx: Math.sin(a * 2) * 0.03 * k, dz: 0, nz: 0,
    flx: b.lx * 0.62, flz: l[0], fly: l[1], flp: l[2], flt: 0.1, frx: -b.lx * 0.62, frz: r[0], fry: r[1], frp: r[2], frt: -0.1,
    lx: b.sx + 0.06, lz: -Math.cos(a) * 0.24 * k + 0.05, ly: b.hip + 0.03 + Math.max(0, -Math.cos(a)) * 0.1, lex: 0.4, ley: -0.2, lez: -1, rx: -b.sx - 0.06, rz: Math.cos(a) * 0.24 * k + 0.05, ry: b.hip + 0.03 + Math.max(0, Math.cos(a)) * 0.1, rex: -0.4, rey: -0.2, rez: -1 });
}

/* ---------- a face ---------- */
const eyeG = new THREE.SphereGeometry(1, 32, 24), irisG = new THREE.CircleGeometry(1, 40), lidG = new THREE.SphereGeometry(1, 32, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), lowG = new THREE.SphereGeometry(1, 32, 8, 0, Math.PI * 2, Math.PI * 0.6, Math.PI * 0.4), lashG = new THREE.TorusGeometry(1, 0.035, 5, 30, Math.PI);
const scleraM = plain({ color: '#efe7e2', roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.9 }), lashM = plain({ color: '#1b1210', roughness: 0.6 }), corneaM = plain({ color: '#ffffff', roughness: 0, metalness: 0, transparent: true, opacity: 0.12, envMapIntensity: 1.6, depthWrite: false });
const IRIS = { morag: '#5f86a8', kenna: '#4a2a18', suhani: '#3b2214', tomek: '#6d7f58', bo: '#7a9bb0', yusra: '#51301c' };
const MOOD = { smile: [0.9, 0], smirk: [0.55, 0], flat: [0, 0], small: [0.25, 0], worry: [-0.45, 0], oh: [0, 0.7], laugh: [1, 0.75] };
function makeFace(p, b, skinM) {
  const h = b.hr, f = p.face, g = new THREE.Group(), parts = { eyes: [], g }, cy = h * 1.06;
  const on = (X, Y, out = 0) => V(X * h, Y * h + cy, (faceZ(p, X, Y) + out) * h + 0.006);
  const re = h * 0.125, lidM = plain({ color: p.skin, roughness: 0.5, envMapIntensity: 0.5 });
  for (const s of [1, -1]) {
    const o = new THREE.Group(), q = on(s * 0.33, 0.05, -0.085 - 0.125 * 0.55); o.position.copy(q); o.rotation.y = s * 0.06;
    const ball = new THREE.Group(); o.add(ball); const sc = new THREE.Mesh(eyeG, eyeMaterial(IRIS[p.id] || '#4a3020')); sc.scale.setScalar(re); ball.add(sc);
    const co = new THREE.Mesh(eyeG, corneaM); co.scale.set(re * 0.55, re * 0.55, re * 0.3); co.position.z = re * 0.8; if (!lowEnd) ball.add(co);      // on a phone the face is a few pixels across: no cornea, lashes or lower lid
    const lid = new THREE.Group(), lm = new THREE.Mesh(lidG, lidM); lid.scale.setScalar(re * 1.08); const la = new THREE.Mesh(lashG, lashM); la.rotation.x = Math.PI / 2; la.scale.setScalar(1.01); lid.add(lm); if (!lowEnd) lid.add(la); o.add(lid);
    const low = new THREE.Mesh(lowG, lidM); low.scale.setScalar(re * 1.07); low.rotation.x = 0.2; if (!lowEnd) o.add(low);
    g.add(o); parts.eyes.push({ o, x0: o.position.x, pupil: ball, lid, s, e: re });
  }
  if (f.specs) { const m = plain({ color: f.specs, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1 }), glass = plain({ color: '#ffffff', roughness: 0.02, transparent: true, opacity: 0.1, envMapIntensity: 1.8, depthWrite: false }); for (const s of [1, -1]) { const c = on(s * 0.34, 0.03, 0.17), t = new THREE.Mesh(new THREE.TorusGeometry(0.22 * h, 0.018 * h, 8, 40), m); t.position.copy(c); t.rotation.y = s * 0.12; t.scale.y = 0.82; const l = new THREE.Mesh(new THREE.CircleGeometry(0.21 * h, 32), glass); l.position.copy(c); l.rotation.y = s * 0.12; l.scale.y = 0.82; g.add(t); if (!lowEnd) g.add(l); const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.012 * h, 0.012 * h, 0.95 * h, 6), m); arm.rotation.x = Math.PI / 2; arm.position.set(s * 0.6 * h, cy + 0.06 * h, 0.42 * h); arm.rotation.z = 0; arm.rotation.y = s * 0.12; if (!lowEnd) g.add(arm); } const br = new THREE.Mesh(new THREE.TorusGeometry(0.07 * h, 0.016 * h, 6, 16, Math.PI), m); br.position.copy(on(0, 0.07, 0.14)); g.add(br); }
  parts.mouth = (n) => { const k = MOOD[n] || MOOD.flat; skinM?.uMood.value.set(k[0], k[1], 0); };
  parts.mouth(f.mouth); return parts;
}


// on a phone nobody casts a real shadow (a whole extra pass): they stand on a soft dark patch instead
let contactM = null;
function contact() {
  if (!contactM) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(24,12,20,.55)'); gr.addColorStop(0.45, 'rgba(24,12,20,.25)'); gr.addColorStop(1, 'rgba(24,12,20,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); contactM = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }); }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.44), contactM); m.rotation.x = -Math.PI / 2; m.position.y = 0.004; m.renderOrder = -1; return m;
}

/* ---------- the person ---------- */
const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), qp = new THREE.Quaternion(), eu = new THREE.Euler(), S = V(), T = V(), E = V(), D = V(), PO = V(), U = V();
const damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt));
export class Person {
  constructor(p, o = {}) {
    this.p = p; this.b = measure(p.body); Object.assign(this.b, { waist0: p.body.waist[0], waist1: p.body.waist[1] + (p.body.waist[2] || 0), chest1: p.body.chest[1], hr: p.body.hr }); const b = this.b; this.o = o; this.group = new THREE.Group(); if (lowEnd) this.group.add(contact());
    const { m, skeleton } = bones(b); this.bone = m; this.sk = skeleton; this.group.add(m.hips); const G = bodyOf(p, b), crown = crownOf(b), freck = p.face.freckles ? 1 : 0, beard = { kenna: 0.25, tomek: 0.55 }[p.id] || 0, age = p.age > 60 ? 1 : p.age > 40 ? 0.4 : 0;
    this.skin = cloth(G.skin, null, skeleton, { key: 'skin', make: (u) => { this.su = u; return skinMat(u, { x: 0, y: b.headY + b.hr * 1.06, z: 0.006, w: b.hr, lip: p.face.lip, brow: p.face.brow, my: mouthY(p), freck, beard, age }); } }); this.johns = cloth(G.johns, G.map, skeleton, { key: 'cloth', make: (u) => clothMat(u, G.map, null, 'cotton') });
    const hm = (u) => hairMat(u, p.hair, crown), sh = (u, i, n) => fuzz(u, p.hair, crown, i, n), shells = lowEnd ? 1 : 6; this.hair = cloth(G.hair, null, skeleton, { key: 'hair', make: hm, shells, shell: sh }); this.hairU = cloth(G.hairU, null, skeleton, { key: 'hair', make: hm, shells, shell: sh }); this.group.add(this.skin.g, this.johns.g, this.hair.g, this.hairU.g); this.hairU.g.visible = false;
    this.face = makeFace(p, b, this.su); m.head.add(this.face.g); this.worn = {}; this.cache = new Map(); this.seed = p.body.h * 37 % 7; this.mood = p.face.mouth; this.gaze = { x: 0, y: 0, tx: 0, ty: 0 }; this.bl = 2 + this.seed % 3;
    this.pose = { ...base(b) }; this.goal = { ...this.pose }; this.name = 'stand'; this.speed = 7; this.sw = V(); this.swv = V(); this.last = null; this.turnV = 0; this.hop = 0; this.hopv = 0;
  }
  // put on a piece (null takes it off). Returns the worn part.
  wear(slot, id, way = 0) {
    const cur = this.worn[slot]; if (cur && cur.id === id && cur.way === way) return cur; if (cur) cur.part.g.visible = false; if (!id) { delete this.worn[slot]; this.layers(); return null; }
    const key = id + way; let part = this.cache.get(key); if (!part) { const d = piece(id); const kind = fabricOf(d), mp = mapOf(d, way); part = cloth(geoOf(this.b, d, way, this.p), mp, this.sk, { key: 'cloth', make: (u) => clothMat(u, mp, null, kind) }); const bb = part.m.geometry.boundingBox; part.u.uPiv.value.copy(bb.getCenter(V())); part.size = bb.getSize(V()); this.cache.set(key, part); this.group.add(part.g); if (this.cache.size > 14) for (const [k, c] of this.cache) if (!c.g.visible && c !== part) { c.dispose(); this.cache.delete(k); break; } }
    part.g.visible = true; const w = this.worn[slot] = { id, way, part, v: 0, to: 0, vel: 0, off: V(), spin: 0, pop: cur === undefined ? 1 : 0 }; this.layers(); return w;
  }
  outfit(w, ways = {}) { for (const s of SLOTS) this.wear(s, w[s] || null, ways[s] || 0); return this; }
  // thick things go over thin things: what is underneath lies a little flatter
  layers() {
    this.headgear(); const W = this.worn, on = (s) => W[s] && W[s].to < 0.5, cut = (s) => (on(s) ? piece(W[s].id).cut : null), c = cut('coat'), bo = cut('bottom'), t = cut('top'), hem = c ? c.len(this.b) : 9;
    if (W.top) { W.top.part.sq = c || bo?.bib ? 1 : 0; W.top.part.u.uHem.value = -1; } if (W.bottom) { W.bottom.part.sq = c && hem < this.b.hip + 0.05 ? 1 : 0; W.bottom.part.u.uHem.value = hem; }
    this.johns.sq = t || bo || on('shoes') ? 1 : 0; this.johns.u.uHem.value = bo || on('shoes') ? -1 : this.b.hip;
  }
  headgear() { const hat = this.worn.hat && this.worn.hat.to < 0.5; this.hair.g.visible = !hat; this.hairU.g.visible = !!hat; }
  lift(slot, off, spin = 0) { const w = this.worn[slot]; if (!w) return; w.to = off ? 1 : 0; if (off) { w.off.copy(off); w.spin = spin; } this.layers(); }
  strike(name, speed = 7) { this.name = name; this.speed = speed; this.goal = { ...base(this.b), ...(POSES[name] || POSES.stand)(this.b) }; return this; }
  snap() { Object.assign(this.pose, this.goal); return this; }
  smile(m) { this.mood = m || this.p.face.mouth; this.face.mouth(this.mood); return this; }
  look(x, y) { this.gaze.tx = clamp(x, -1, 1); this.gaze.ty = clamp(y, -1, 1); }
  jump(v = 2.2) { if (this.hop < 0.01) this.hopv = v; }
  blink() { this.bl = 0; }
  reach(s, P) {       // two bones, one target: where does the elbow (or knee) go
    const arm = s === 'l' || s === 'r', k = s === 'l' || s === 'fl' ? 'L' : 'R', m = this.bone, A = m[(arm ? 'a' : 'l') + k], F = m[(arm ? 'f' : 's') + k], H = m[(arm ? 'h' : 't') + k], l1 = F.position.length(), l2 = H.position.length();
    A.parent.matrixWorld.decompose(S, qp, D); S.setFromMatrixPosition(A.parent.matrixWorld); D.copy(A.position).applyQuaternion(qp); S.add(D); const d = clamp(T.distanceTo(S), Math.abs(l1 - l2) + 0.01, (l1 + l2) * 0.998); D.subVectors(T, S).normalize(); const c = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), h = l1 * Math.sqrt(1 - c * c); PO.addScaledVector(D, -PO.dot(D)).normalize(); E.copy(S).addScaledVector(D, l1 * c).addScaledVector(PO, h);
    U.copy(F.position).normalize().applyQuaternion(qp); PO.subVectors(E, S).normalize(); q1.setFromUnitVectors(U, PO).multiply(qp); A.quaternion.copy(qp).invert().multiply(q1);
    U.copy(H.position).normalize().applyQuaternion(q1); D.multiplyScalar(d).add(S); PO.subVectors(D, E).normalize(); q2.setFromUnitVectors(U, PO).multiply(q1); F.quaternion.copy(q1).invert().multiply(q2); return q2;
  }
  update(t, dt) {
    dt = Math.min(dt, 0.05); const p = this.pose, g = this.goal, b = this.b, m = this.bone, life = this.o.still ? 0 : 1, s = this.seed; for (const k in g) p[k] = damp(p[k], g[k], this.speed, dt);
    if (this.hopv || this.hop > 0) { this.hopv -= 9.8 * dt; this.hop = Math.max(0, this.hop + this.hopv * dt); if (this.hop === 0) this.hopv = 0; }
    const br = Math.sin(t * 1.5 + s) * life, sway = Math.sin(t * 0.7 + s * 2) * life, z = this.gaze, gx = z.x = damp(z.x, z.tx, 6, dt), gy = z.y = damp(z.y, z.ty, 6, dt);
    m.hips.position.set(p.hx + sway * 0.006, b.hip + p.hy - 0.004 + br * 0.002 + this.hop, p.hz); m.hips.rotation.set(p.hrx, p.hry, p.hrz + sway * 0.006); m.spine.rotation.set(p.sx + br * 0.008, p.sy, p.sz - sway * 0.01); m.chest.rotation.set(p.cx - br * 0.012, p.cy + gx * 0.1, p.cz); m.neck.rotation.set(p.nx + gy * -0.12, p.ny + gx * 0.2, p.nz); m.head.rotation.set(p.dx - gy * 0.22 + br * 0.008, p.dy + gx * 0.36, p.dz + sway * 0.015 + gx * -0.04);
    m.hips.parent = null; m.hips.updateMatrixWorld(true); m.hips.parent = this.group;      // joints are solved in the person's own space
    for (const [k, a, bn] of [['l', 'L', 'hL'], ['r', 'R', 'hR']]) { T.set(p[k + 'x'] + sway * 0.004, p[k + 'y'] + br * 0.005 + this.hop, p[k + 'z']); PO.set(p[k + 'ex'], p[k + 'ey'], p[k + 'ez']); this.reach(k); m[bn].quaternion.setFromEuler(eu.set(p[k + 'rx'], p[k + 'ry'], p[k + 'rz'])).premultiply(q1.setFromAxisAngle(b['dir' + a], p[k + 't'])); }
    for (const [k, bn] of [['fl', 'tL'], ['fr', 'tR']]) { const tw = p[k + 't'], pi = p[k + 'p'] + Math.min(this.hop * 4, 0.6), lift = Math.max(0, Math.sin(pi)) * b.foot * 0.62; T.set(p[k + 'x'], b.ank + p[k + 'y'] + lift + this.hop, p[k + 'z']); PO.set(Math.sin(tw) * 0.8, 0, 1); const q = this.reach(k); m[bn].quaternion.copy(q).invert().multiply(q1.setFromEuler(eu.set(pi, tw - (k === 'fl' ? 0.14 : -0.14), 0, 'YXZ'))); }
    // cloth that hangs follows half a second late
    const hp = this.hipW || (this.hipW = V()), w = V(0, 0.9, 0.2).add(V(p.hx, 0, p.hz)).applyMatrix4(this.group.matrixWorld); if (!this.last) { this.last = w.clone(); } hp.subVectors(w, this.last).divideScalar(Math.max(dt, 0.004)); this.last.copy(w); hp.applyQuaternion(q1.copy(this.group.getWorldQuaternion(q2)).invert()); const sw = this.sw, sv = this.swv; for (const a of ['x', 'z']) { const to = clamp(-hp[a] * 0.12, -0.2, 0.2) + (a === 'x' ? Math.sin(t * 1.1 + s) * 0.004 * life : 0); sv[a] += ((to - sw[a]) * 70 - sv[a] * 7) * dt; sw[a] = clamp(sw[a] + sv[a] * dt, -0.24, 0.24); } sw.y = -Math.hypot(sw.x, sw.z) * -0.12 + this.hop * 0.1;
    this.hair.u.uSwing.value.copy(sw); this.johns.u.uSq.value = damp(this.johns.u.uSq.value, this.johns.sq || 0, 14, dt);
    for (const k in this.worn) { const c = this.worn[k], u = c.part.u; c.vel += ((c.to - c.v) * 90 - c.vel * 15) * dt; c.v += c.vel * dt; if (Math.abs(c.to - c.v) < 0.0005 && Math.abs(c.vel) < 0.001) { c.v = c.to; c.vel = 0; } c.pop = damp(c.pop, 1, 11, dt); u.uSwing.value.copy(sw); u.uSq.value = this.o.still ? c.part.sq || 0 : damp(u.uSq.value, c.part.sq || 0, 14, dt); const e = c.v; u.uOff.value.copy(c.off).multiplyScalar(e); u.uOff.value.y += Math.sin(clamp(e) * Math.PI) * 0.1 + Math.sin(t * 1.3 + s + k.length * 2) * 0.012 * clamp(e) * life; u.uSc.value = mix(1, this.small || 1, clamp(e)) * (1 + 0.04 * Math.sin(clamp(e) * Math.PI)) * (1 + (1 - c.pop) * 0.09); u.uTurn.value.setFromMatrix4(new THREE.Matrix4().makeRotationY(c.spin * e + Math.sin(t * 0.8 + k.length) * 0.12 * clamp(e) * life)); }
    // eyes
    this.bl -= dt; const bk = life && this.bl < 0.16 ? Math.sin(clamp(1 - this.bl / 0.16) * Math.PI) : 0; if (this.bl < 0) this.bl = 1.6 + Math.abs(Math.sin(t * 13 + s)) * 4; const wide = this.mood === 'oh' ? 0.35 : 0;
    for (const y of this.face.eyes) { y.pupil.rotation.set(-clamp(gy * 1.2, -1, 1) * 0.32, clamp(gx * 1.3, -1, 1) * 0.42, 0); const lid = clamp(this.p.face.lid * 0.6 + 0.12 - wide - gy * 0.12, 0, 0.8); y.lid.rotation.x = mix(-0.85 + lid * 0.55, 0.3, this.asleep ? 1 : bk); }
  }
  // in the dark there are only eyes
  dark(on) { for (const c of [this.skin, this.johns, this.hair, this.hairU]) c.g.visible = !on; for (const k in this.worn) this.worn[k].part.g.visible = !on; for (const x of this.face.g.children) x.visible = !on || this.face.eyes.some((e) => e.o === x); for (const e of this.face.eyes) { e.o.scale.setScalar(on ? 1.7 : 1); e.o.position.x = e.x0 * (on ? 1.5 : 1); } if (!on) { this.headgear(); this.face.mouth(this.mood); } }
  dispose() { for (const c of this.cache.values()) c.dispose(); for (const c of [this.skin, this.johns, this.hair, this.hairU]) c.dispose(); this.group.removeFromParent(); }
}
export const makePerson = (id, o) => { const p = PEOPLE.find((x) => x.id === id), a = new Person(p, o); a.outfit(p.wears, o?.ways); return a; };
