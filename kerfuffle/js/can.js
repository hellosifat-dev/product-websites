// The can: aluminium, a printed label with a face on it, and a bad temper. One pixel is one unit.
import * as THREE from '../vendor/three.min.js';
import { FLAVOURS } from './data.js';
import { clamp, mix, reduced } from './core.js';
const H = 3.7, TAU = Math.PI * 2, LW = 2048, LH = 960, DISP = '"Chango", "Arial Black", sans-serif', TEXT = '"Rethink Sans", sans-serif';

const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const tex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; return t; };
const JIG = [[-6, 4], [5, -8], [-3, 6], [7, -2], [-8, 5], [4, -9], [-4, 3], [8, -6], [-5, 5]];
function word(x, str, cx, cy, size, jig = 1) {
  x.font = `${size}px ${DISP}`; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; const ws = [...str].map(c => x.measureText(c).width), total = ws.reduce((a, b) => a + b, 0); let at = cx - total / 2;
  [...str].forEach((c, i) => { const [r, d] = JIG[i % 9]; x.save(); x.translate(at + ws[i] / 2, cy + d * jig * size / 110); x.rotate(r * jig * Math.PI / 180); x.fillText(c, -ws[i] / 2, size * 0.35); x.restore(); at += ws[i]; });
}
const fit = (x, str, size, max) => { x.font = `${size}px ${DISP}`; const w = x.measureText(str).width; return w > max ? size * max / w : size; };

// the printed sheet that goes round the can
export function paintLabel(c, f, name = '') {
  const x = c.getContext('2d'), s = c.width / LW; x.setTransform(s, 0, 0, s, 0, 0); x.fillStyle = f.g; x.fillRect(0, 0, LW, LH);
  const wave = (y, amp, n, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, LH); for (let i = 0; i <= 128; i++) { const u = i / 128; x.lineTo(u * LW, y + Math.sin(u * TAU * n) * amp + Math.sin(u * TAU * 3 + 1) * amp * 0.6); } x.lineTo(LW, LH); x.fill(); };
  x.fillStyle = f.f; for (let i = 0; i < 46; i++) { const a = i * 2.39996, u = (i * 0.618) % 1, y = 250 + ((i * 0.377) % 1) * 400, r = 7 + (i % 5) * 6; if (Math.abs(u - 0.5) < 0.17) continue; x.globalAlpha = 0.75; x.beginPath(); x.arc(u * LW, y + Math.sin(a) * 20, r, 0, TAU); x.fill(); } x.globalAlpha = 1;
  wave(640, 20, 5, f.f); wave(668, 20, 5, f.s);
  for (const cx of [LW / 2, 0, LW]) { x.fillStyle = f.d; word(x, 'Kerfuffle', cx, 128, 114); }
  x.fillStyle = f.f; const l = name ? ['This one is', name] : f.lines; if (name) { word(x, l[0], LW / 2, 742, 46, 0.4); word(x, l[1], LW / 2, 846, fit(x, l[1], 128, 640), 0.7); } else { word(x, l[0], LW / 2, 755, fit(x, l[0], 100, 640), 0.5); word(x, l[1], LW / 2, 863, fit(x, l[1], 100, 600), 0.5); }
  // the small print on the back, where the eye lands when you turn it
  x.textAlign = 'center'; for (const cx of [0, LW]) { x.fillStyle = f.d; x.font = `700 44px ${TEXT}`; ['Please do not shake.', 'You will, though.', 'Everyone does.'].forEach((t, i) => x.fillText(t, cx, 330 + i * 58)); x.fillStyle = f.f; x.font = `700 40px ${TEXT}`; x.fillText(f.what, cx, 790); x.fillText(`${f.kcal} kcal and ${f.sugar} g sugar in 100 ml`, cx, 846); }
}

// moods: calm, uneasy, panic, whoosh, flat
export function paintFace(c, f, { mood = 0, px = 0, py = 0, blink = 0 }) {
  const x = c.getContext('2d'), w = c.width, h = c.height; x.clearRect(0, 0, w, h); x.save(); x.scale(w / 560, h / 360); x.lineCap = x.lineJoin = 'round'; const d = f.d, R = [58, 66, 80, 84, 56][mood];
  for (const s of [-1, 1]) {
    const ex = 280 + s * 92, ey = 130; x.fillStyle = '#fff'; x.strokeStyle = d; x.lineWidth = 11; x.beginPath(); x.ellipse(ex, ey, R * 0.86, R * Math.max(0.08, 1 - blink), 0, 0, TAU); x.fill(); x.stroke();
    if (blink < 0.7) { if (mood === 4) { x.lineWidth = 14; x.beginPath(); x.moveTo(ex - 22, ey - 22); x.lineTo(ex + 22, ey + 22); x.moveTo(ex + 22, ey - 22); x.lineTo(ex - 22, ey + 22); x.stroke(); } else { const pr = [30, 27, 17, 12][mood]; x.fillStyle = d; x.beginPath(); x.arc(ex + px * (R * 0.8 - pr - 6), ey + py * (R - pr - 8), pr, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(ex + px * (R * 0.8 - pr - 6) - pr * 0.3, ey + py * (R - pr - 8) - pr * 0.35, pr * 0.32, 0, TAU); x.fill(); } }
    x.lineWidth = 13; x.beginPath(); const by = ey - R - 20, k = [2, -12, -26, -30, 8][mood]; x.moveTo(ex - s * 34, by + k); x.lineTo(ex + s * 36, by - k * 0.4); x.stroke();
  }
  x.strokeStyle = d; x.fillStyle = d; x.lineWidth = 13; x.beginPath();
  if (mood === 0) { x.arc(280, 236, 46, 0.2, Math.PI - 0.2); x.stroke(); } else if (mood === 1) { x.moveTo(226, 272); for (let i = 0; i <= 12; i++) x.lineTo(226 + i * 9, 272 + Math.sin(i * 1.2) * 9); x.stroke(); }
  else if (mood === 2) { x.roundRect(212, 240, 136, 58, 24); x.fill(); x.fillStyle = '#fff'; x.fillRect(226, 252, 108, 14); x.fillRect(226, 274, 108, 12); } else if (mood === 3) { x.ellipse(280, 284, 52, 62, 0, 0, TAU); x.fill(); x.fillStyle = f.s; x.beginPath(); x.ellipse(280, 322, 32, 20, 0, 0, TAU); x.fill(); } else { x.arc(280, 300, 40, Math.PI + 0.3, -0.3); x.stroke(); }
  if (mood === 1 || mood === 2) { x.fillStyle = '#fff'; x.strokeStyle = d; x.lineWidth = 6; x.beginPath(); x.moveTo(478, 60); x.quadraticCurveTo(510, 112, 478, 118); x.quadraticCurveTo(446, 112, 478, 60); x.fill(); x.stroke(); }
  x.restore();
}

let GEO; function geos() {
  if (GEO) return GEO; const V = a => a.map(([x, y]) => new THREE.Vector2(x, y));
  const shell = new THREE.LatheGeometry(V([[0.001, 0.2], [0.3, 0.185], [0.55, 0.125], [0.7, 0.045], [0.74, 0.015], [0.765, 0.003], [0.79, 0], [0.812, 0.006], [0.828, 0.022], [0.845, 0.05], [0.89, 0.12], [0.95, 0.21], [0.985, 0.28], [1, 0.34]]), 96);
  // shoulder, rolled seam, then down into the countersink and up to the flat of the lid
  const neck = new THREE.LatheGeometry(V([[1, 3.2], [0.997, 3.235], [0.984, 3.285], [0.957, 3.345], [0.92, 3.41], [0.89, 3.46], [0.872, 3.5], [0.864, 3.535], [0.864, 3.556], [0.872, 3.564], [0.888, 3.567], [0.896, 3.574], [0.899, 3.588], [0.899, 3.655], [0.896, 3.674], [0.887, 3.685], [0.874, 3.689], [0.861, 3.685], [0.853, 3.674], [0.849, 3.65], [0.835, 3.56], [0.822, 3.5], [0.814, 3.482], [0.801, 3.473], [0.788, 3.478], [0.78, 3.494], [0.776, 3.525], [0.771, 3.542], [0.76, 3.551], [0.744, 3.553], [0.73, 3.553]]), 96);
  const body = new THREE.CylinderGeometry(1, 1, 2.9, 96, 44, true, Math.PI); body.translate(0, 1.78, 0);
  const face = new THREE.CylinderGeometry(1.006, 1.006, 1.2, 40, 18, true, -0.93, 1.86); face.translate(0, 1.89, 0);
  // the ring pull: a curled rim, a thin web inside it and the rivet that holds it
  const oval = (P, a, b, y = 0, cw = false) => { const p = new P(); p.absellipse(0, y, a, b, 0, TAU, cw); return p; }, ex = (s, depth, t) => { const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: t, bevelSize: t, bevelSegments: 4, curveSegments: 40 }); g.rotateX(-Math.PI / 2); g.translate(0, 0, -0.26); return g; };
  const a = oval(THREE.Shape, 0.205, 0.35); a.holes.push(oval(THREE.Path, 0.158, 0.302, 0, true)); const tab = ex(a, 0.012, 0.014);
  const w = oval(THREE.Shape, 0.172, 0.316); w.holes.push(oval(THREE.Path, 0.118, 0.135, 0.125, true)); const slot = new THREE.Path(); slot.absarc(0, -0.235, 0.098, -0.5, Math.PI + 0.5, false); slot.absarc(0, -0.235, 0.083, Math.PI + 0.5, -0.5, true); w.holes.push(slot); const web = ex(w, 0.004, 0.005); web.translate(0, 0.006, 0);
  const hem = new THREE.TorusGeometry(0.127, 0.013, 10, 40); hem.scale(1, 1.14, 1); hem.rotateX(-Math.PI / 2); hem.translate(0, 0.012, -0.385);
  const rivet = new THREE.LatheGeometry(V([[0.085, -0.03], [0.083, -0.012], [0.072, -0.004], [0.062, 0.004], [0.058, 0.022], [0.052, 0.031], [0.04, 0.035], [0.024, 0.032], [0.001, 0.03]]), 32); rivet.translate(0, 0, -0.025);
  const panel = new THREE.CircleGeometry(0.735, 72); panel.rotateX(-Math.PI / 2); panel.translate(0, 3.553, 0);
  const gap = new THREE.CircleGeometry(1, 48); gap.scale(0.275, 0.235, 1); gap.rotateX(-Math.PI / 2); return (GEO = { shell, neck, body, face, tab, web, hem, rivet, panel, gap });
}

// water that has settled on a cold can: for every point, which way the bead leans (r, g) and whether there is water at all (b)
function drops(small) {
  const W = small ? 1024 : 2048, Hh = W * 0.46875, d = new Uint8Array(W * Hh * 4), k = W / 2048; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < d.length; i += 4) { d[i] = d[i + 1] = 128; d[i + 3] = 255; }
  const bead = (px, py, a, b, ph) => { const R = Math.ceil(Math.max(a, b) * 1.25) + 1; for (let v = -R; v <= R; v++) for (let u = -R; u <= R; u++) { const Y = (py + v) | 0, X = (((px + u) | 0) + W) % W; if (Y < 0 || Y >= Hh) continue; const an = Math.atan2(v, u), wob = 1 + 0.10 * Math.sin(an * 2 + ph) + 0.06 * Math.sin(an * 3 + ph * 2), q = Math.hypot(u / a, v / b) / wob; if (q >= 1) continue; const j = (Y * W + X) * 4, e = Math.min(1, (1 - q) * Math.min(a, b) * 0.9); d[j] = 128 + u / a * 118 * e; d[j + 1] = 128 + v / b * 118 * e; d[j + 2] = 255 * e; } };
  for (let i = 0; i < 9500; i++) { const q = (1.1 + r() * 1.7) * k; bead(r() * W, r() * Hh, q, q, 0); }
  for (let i = 0; i < 1500; i++) { const q = (2.6 + Math.pow(r(), 3) * 6) * k; bead(r() * W, r() * Hh, q * (0.85 + r() * 0.3), q * (0.95 + r() * 0.3), r() * 6); }
  for (let i = 0; i < 95; i++) { const q = (8 + r() * 8) * k; bead(r() * W, r() * Hh, q * 0.92, q * (1.05 + r() * 0.3), r() * 6); }
  const t = new THREE.DataTexture(d, W, Hh); t.wrapS = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
// what is pressed into the lid: the bead round the pull, the scored mouth and the fine lines of the roller
function stamp() {
  const c = canvas(512, 512), x = c.getContext('2d'); x.fillStyle = '#808080'; x.fillRect(0, 0, 512, 512); let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},${0.012 + r() * 0.03})`; x.fillRect(0, r() * 512, 512, 0.5 + r()); }
  x.translate(256, 256); const U = 256 / 0.735; x.scale(U, U); x.lineCap = 'round'; const line = (w, col, f) => { x.filter = `blur(${w * U * 0.16}px)`; x.lineWidth = w; x.strokeStyle = col; x.beginPath(); f(); x.stroke(); }, round = () => { x.moveTo(-0.36, 0.2); x.bezierCurveTo(-0.5, 0.62, 0.5, 0.62, 0.36, 0.2); x.bezierCurveTo(0.3, -0.05, 0.3, -0.3, 0.26, -0.5); x.bezierCurveTo(0.2, -0.68, -0.2, -0.68, -0.26, -0.5); x.bezierCurveTo(-0.3, -0.3, -0.3, -0.05, -0.36, 0.2); };
  line(0.05, '#d8d8d8', round); line(0.02, '#f4f4f4', round); line(0.022, '#101010', () => x.ellipse(0, 0.36, 0.265, 0.215, 0, 0, TAU)); line(0.012, '#e0e0e0', () => x.ellipse(0, 0.36, 0.235, 0.185, 0, 0, TAU)); x.filter = 'blur(6px)'; x.fillStyle = '#3c3c3c'; x.beginPath(); x.ellipse(0, -0.5, 0.11, 0.07, 0, 0, TAU); x.fill(); x.filter = 'none';
  return tex(c, false);
}

// beads that stay, and now and then one that grows too heavy and runs, wiping a clean line behind it
const WET = `uniform sampler2D uD;uniform float uR;
vec2 hh(float n){return fract(sin(vec2(n,n+17.3)*vec2(12.71,31.17))*4375.85);}
vec4 wet(vec2 p){vec2 w=vec2(p.x*6.2832,p.y*2.9);vec4 o=vec4(0.);float clr=0.;
 for(int j=0;j<2;j++){float N=j==0?15.:26.,c=mod(floor(p.x*N),N),J=float(j);vec2 h=hh(c+J*41.);if(h.x>.6)continue;
  float ph=uR/mix(15.,36.,h.y)+h.x*9.,f=fract(ph);vec2 g=hh(c*3.1+floor(ph)*7.7+J*5.);float y=2.9*(1.04-1.14*(f+.02*sin(f*44.+g.x*6.))),r=mix(.026,.046,g.y)*(1.-.3*J);
  vec2 q=vec2(w.x-(floor(p.x*N)+.5+(g.x-.5)*.4)/N*6.2832-.014*sin(w.y*8.+g.x*20.),w.y-y),e=q/vec2(q.y>0.?r*mix(1.,.55,clamp(q.y/(r*2.4),0.,1.)):r,q.y>0.?r*2.4:r*1.05);float d=length(e);
  if(d<1.)o=vec4(e*.94,smoothstep(1.,.93,d),1.);
  clr=max(clr,smoothstep(r*.95,r*.55,abs(q.x))*step(0.,q.y)*smoothstep(1.5,.3,q.y));}
 if(o.w<.5){vec4 m=texture2D(uD,p);o=vec4((m.xy*2.-1.)*1.08,m.z,0.);o.xyz*=1.-clr;}return o;}`;

const BEND = `float yy=transformed.y/3.7,an=atan(transformed.x,transformed.z),en=smoothstep(0.,.14,yy)*smoothstep(1.,.86,yy);
float rr=1.+uB*(.095*sin(yy*3.14159)+.010*sin(an*6.+uT*41.)*en)+uC*en*(.07+.15*sin(yy*19.+sin(an*3.+.6)*1.5));transformed.xz*=rr;transformed.x+=uC*.12*sin(yy*7.)*en;transformed.y*=mix(1.,.2,uC);`;
export class Can {
  constructor(bar, i = 0, o = {}) {
    this.bar = bar; const G = geos(), u = this.u = { uB: { value: 0 }, uC: { value: 0 }, uT: { value: 0 } };
    const bend = m => { m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = 'uniform float uB,uC,uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + BEND); s.fragmentShader = 'uniform float uC;\n' + s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif(uC>.01){vec3 fn=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));normal=normalize(mix(normal,fn,min(1.,uC*1.4)));}'); }; m.customProgramCacheKey = () => 'bend'; return m; };
    u.uD = { value: bar.drops }; u.uR = { value: 40 };
    // ink on aluminium, varnish over the ink, water over the varnish: each bead bends the print under it
    const cold = (m, cu, key, lens) => { bend(m); const first = m.onBeforeCompile; m.onBeforeCompile = s => { first(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + WET).replace('#include <map_fragment>', `vec2 cu=${cu};vec4 wt=wet(cu);float rim=dot(wt.xy,wt.xy);vec4 sampledDiffuseColor=texture2D(map,vMapUv-wt.xy*wt.z*${lens});diffuseColor*=sampledDiffuseColor;diffuseColor.rgb*=1.+wt.z*(-.42*smoothstep(.45,1.,rim)*step(0.,wt.y)-.30*wt.y+.06);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nfloat br=fract(sin(floor(cu.x*1500.)*91.7)*4375.5);roughnessFactor=mix(roughnessFactor+(br-.5)*.10,.07,wt.z);`).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor*=1.-.8*wt.z;')
      .replace('#include <clearcoat_normal_fragment_maps>', `#include <clearcoat_normal_fragment_maps>\n{vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);vec2 ux=dFdx(cu),uy=dFdy(cu);float dt=sign(ux.x*uy.y-ux.y*uy.x);vec3 tx=normalize((px*uy.y-py*ux.y)*dt),ty=normalize((py*ux.x-px*uy.x)*dt);vec2 l=wt.xy*min(1.,.95/max(length(wt.xy),.001));l=mix(wt.xy,l,step(.95,length(wt.xy)));normal=normalize(normal*sqrt(max(.04,1.-dot(l,l)))+(tx*l.x+ty*l.y)*wt.z);
      #ifdef USE_CLEARCOAT
        clearcoatNormal=normal;
      #endif
      }`); }; m.customProgramCacheKey = () => key; return m; };
    this.lc = canvas(o.small ? 1024 : LW, o.small ? 480 : LH); this.fc = canvas(o.small ? 280 : 560, o.small ? 180 : 360); this.lt = tex(this.lc); this.ft = tex(this.fc); this.ft.wrapS = THREE.ClampToEdgeWrapping;
    const metal = bend(new THREE.MeshStandardMaterial({ color: 0xe3e8ee, metalness: 1, roughness: 0.24, side: THREE.DoubleSide })), paint = cold(bar.mobile ? new THREE.MeshStandardMaterial({ map: this.lt, metalness: 0.26, roughness: 0.24 }) : new THREE.MeshPhysicalMaterial({ map: this.lt, metalness: 0.27, roughness: 0.36, clearcoat: 0.85, clearcoatRoughness: 0.06 }), 'vMapUv', 'print', '.011');
    const ink = cold(new THREE.MeshStandardMaterial({ map: this.ft, transparent: true, metalness: 0, roughness: 0.34, polygonOffset: true, polygonOffsetFactor: -2 }), 'vec2(.5+(vMapUv.x-.5)*.29603,(1.89+(vMapUv.y-.5)*1.2-.33)/2.9)', 'face', '.03');
    const g = this.g = new THREE.Group(), b = this.b = new THREE.Group(); b.position.y = -H / 2; for (const [k, m] of [['shell', metal], ['neck', metal], ['body', paint], ['face', ink]]) { const q = new THREE.Mesh(G[k], m); q.frustumCulled = false; b.add(q); if (k === 'face') q.renderOrder = 2; }
    const steel = bar.steel ||= new THREE.MeshStandardMaterial({ color: 0xdfe4ea, metalness: 1, roughness: 0.2 }), lidm = bar.lidm ||= new THREE.MeshStandardMaterial({ color: 0xd9dfe6, metalness: 1, roughness: 0.3, bumpMap: stamp(), bumpScale: 4.5 });
    this.tab = new THREE.Group(); this.tab.add(new THREE.Mesh(G.tab, steel), new THREE.Mesh(G.web, steel), new THREE.Mesh(G.hem, steel)); this.lid = new THREE.Group(); this.lid.position.y = 3.585; const flat = new THREE.Mesh(G.panel, lidm); flat.position.y = -3.585; this.lid.add(flat, new THREE.Mesh(G.rivet, steel)); this.gap = new THREE.Mesh(G.gap, new THREE.MeshBasicMaterial({ color: 0x120a12 })); this.gap.position.set(0, -0.026, 0.36); this.lid.add(this.tab, this.gap); b.add(this.lid); g.add(b);
    this.sh = new THREE.Mesh(bar.disc, new THREE.MeshBasicMaterial({ map: bar.blob, transparent: true, depthWrite: false, color: 0x000000, opacity: 0.4 })); this.sh.renderOrder = -1; bar.scene.add(this.sh, g); bar.cans.push(this);
    Object.assign(this, { x: 0, y: 0, z: 0, h: 300, rx: 0.16, ry: 0, rz: 0, p: 0, crush: 0, open: 0, opened: 0, ox: 0, oy: 0, vx: 0, vy: 0, ro: 0, vr: 0, squash: 0, vs: 0, look: [0, 0], mood: -1, force: null, name: '', shadow: 1, show: true, key: '', blink: 0, next: 2, ph: i * 1.7 }); this.set(i, o.name || '');
  }
  set(i, name = this.name) { this.i = i; this.f = FLAVOURS[i]; this.name = name; paintLabel(this.lc, this.f, name); this.lt.needsUpdate = true; this.key = ''; }
  knock(vx, vy = 0, vr = 0) { this.vx += vx; this.vy += vy; this.vr += vr; }
  thud(v = 5) { this.vs += v; }
  step(dt, t) {
    const n = Math.max(1, Math.ceil(dt / 0.009)), q = dt / n; for (let i = 0; i < n; i++) { this.vx += (-this.ox * 190 - this.vx * 11) * q; this.ox += this.vx * q; this.vy += (-this.oy * 190 - this.vy * 11) * q; this.oy += this.vy * q; this.vr += (-this.ro * 130 - this.vr * 7) * q; this.ro += this.vr * q; this.vs += (-this.squash * 420 - this.vs * 13) * q; this.squash += this.vs * q; }
    this.opened += ((this.open ? 1 : 0) - this.opened) * Math.min(1, dt * 16); this.u.uT.value = t; this.u.uR.value = reduced ? 40 : 40 + t; this.u.uB.value = Math.pow(this.p, 1.5) * (1 + 0.1 * Math.sin(t * 17)) ; this.u.uC.value = this.crush;
    this.next -= dt; if (this.next < 0) { this.next = 1.6 + Math.random() * 3.4; this.blink = 1; } this.blink = Math.max(0, this.blink - dt * 7);
    const m = this.force ?? (this.p < 0.22 ? 0 : this.p < 0.62 ? 1 : 2), bl = reduced ? 0 : Math.round(Math.sin(Math.min(1, this.blink) * Math.PI) * 4) / 4, key = [m, bl, Math.round(this.look[0] * 8), Math.round(this.look[1] * 8)].join(); if (key !== this.key) { this.key = key; paintFace(this.fc, this.f, { mood: m, blink: m > 1 ? 0 : bl, px: clamp(this.look[0], -1, 1), py: clamp(this.look[1], -1, 1) }); this.ft.needsUpdate = true; }
    const tr = this.p > 0.35 && !reduced ? (this.p - 0.35) * this.h * 0.022 : 0, jx = Math.sin(t * 61 + this.ph) * tr, jy = Math.cos(t * 73) * tr * 0.6; this.pose(jx, jy);
  }
  pose(jx, jy) {
    const s = this.h / H, W = this.bar.W, HH = this.bar.H, g = this.g; g.visible = this.show && this.y > -this.h && this.y < HH + this.h && this.x > -this.h && this.x < W + this.h; this.sh.visible = g.visible && this.shadow > 0.01; if (!g.visible) return;
    g.position.set(this.x - W / 2 + this.ox + jx, HH / 2 - this.y - this.oy - jy, this.z); g.scale.set(s * (1 - this.squash * 0.5), s * (1 + this.squash), s * (1 - this.squash * 0.5)); g.rotation.set(this.rx + clamp(this.oy / this.h, -0.4, 0.4), this.ry, this.rz + this.ro - clamp(this.ox / this.h, -0.6, 0.6) * 0.7, 'ZXY');
    this.lid.position.y = 3.585 * mix(1, 0.2, this.crush); this.tab.rotation.x = -this.opened * 0.75; this.tab.position.z = -0.02; this.gap.visible = this.opened > 0.3;
    this.sh.position.set(g.position.x * 1 - this.ox * 0.4, HH / 2 - this.y - this.h * 0.485 * Math.cos(this.rx), -this.h * 0.3); this.sh.scale.set(this.h * 0.47, this.h * 0.13, 1); this.sh.material.opacity = 0.42 * this.shadow * clamp(1 - Math.abs(this.oy) / this.h * 1.4) * clamp(1 - Math.abs(this.rz) * 1.1);
  }
  // the hole in the lid, in screen pixels
  mouth() { const v = new THREE.Vector3(0, 3.6 - H / 2, 0.3).applyMatrix4(this.g.matrixWorld).project(this.bar.cam); return [(v.x + 1) / 2 * this.bar.W, (1 - v.y) / 2 * this.bar.H]; }
}

export class Bar {
  constructor(cv, { mobile } = {}) {
    const r = this.r = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: 'high-performance' }); r.setClearColor(0, 0); this.cap = mobile ? 1.5 : 1.75; this.q = Math.min(devicePixelRatio || 1, this.cap); this.top = this.q; this.cans = []; this.slow = this.fast = 0;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(17, 1, 1, 9000); this.mobile = mobile; this.drops = drops(mobile); this.disc = new THREE.PlaneGeometry(2, 2);
    const b = canvas(128, 128), x = b.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.45, 'rgba(0,0,0,.62)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); this.blob = tex(b, false);
    const L = new THREE.DirectionalLight(0xffffff, 1.5); L.position.set(-0.5, 0.8, 1); this.scene.add(L, new THREE.AmbientLight(0xffffff, 0.75)); this.studio();
  }
  studio() { // a photographer's tent: tall soft lights either side, one above, a dark line for the edge
    const s = new THREE.Scene(), box = (w, h, d, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.BackSide })); if (k > 1.5 || w < 9) m.material.side = THREE.FrontSide; m.position.set(x, y, z); s.add(m); };
    box(20, 20, 20, 0, 0, 0, '#8d94a3', 0.62); box(0.4, 9, 3.2, -7, 1, 4.5, '#ffffff', 5.2); box(0.4, 9, 1.4, 7, 0, 5, '#ffffff', 4.4); box(0.4, 9, 2.4, 7.6, 0, -2, '#12131a', 0.5); box(0.4, 9, 1.2, -7.4, 0, 0.4, '#12131a', 0.5); box(7, 0.4, 7, 0, 8, 2, '#ffffff', 3.2); box(8, 0.4, 8, 0, -8, 0, '#ffd9e6', 0.9);
    const p = new THREE.PMREMGenerator(this.r); this.scene.environment = p.fromScene(s, 0.03).texture; this.scene.environmentIntensity = 0.95; p.dispose();
  }
  resize(W, HH) { this.W = W; this.H = HH; this.r.setPixelRatio(this.q); this.r.setSize(W, HH, false); const c = this.cam, d = HH / 2 / Math.tan(c.fov * Math.PI / 360); c.aspect = W / HH; c.position.z = d; c.near = d * 0.3; c.far = d * 1.9; c.updateProjectionMatrix(); }
  add(i, o) { const c = new Can(this, i, o); return c; }
  async ready() { if (this.r.compileAsync) await this.r.compileAsync(this.scene, this.cam).catch(() => {}); }
  render() { this.r.render(this.scene, this.cam); }
  tune(ms) { if (ms > 21) { this.slow++; this.fast = 0; } else if (ms < 13) { this.fast++; this.slow = Math.max(0, this.slow - 1); } if (this.slow > 26 && this.q > 0.8) { this.q = Math.max(0.75, this.q * 0.82); this.slow = 0; this.resize(this.W, this.H); } else if (this.fast > 420 && this.q < this.top) { this.q = Math.min(this.top, this.q * 1.15); this.fast = 0; this.resize(this.W, this.H); } }
}

