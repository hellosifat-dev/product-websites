// The can. Its shape, ring pull and water come from a Blender model (model/can.bin); the label and the face are painted here, so it can change flavour, wear a name and look at you.
import * as THREE from '../vendor/three.min.js';
import { FLAVOURS } from './data.js';
import { clamp, mix, reduced } from './core.js';
export const H = 3.608; const TAU = Math.PI * 2, Y0 = 0.2, YH = 3.26;
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const tex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; return t; };
const W = 4096, HL = 2126, DISP = '"Chango", "Arial Black", sans-serif', TEXT = '"Rethink Sans", sans-serif';
const Y = y => (3.46 - y) / 3.26 * HL, JIG = [[-6, 4], [5, -8], [-3, 6], [7, -2], [-8, 5], [4, -9], [-4, 3], [8, -6], [-5, 5]];
function word(x, str, cx, cy, size, jig = 1) { x.font = `${size}px ${DISP}`; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; const ws = [...str].map(c => x.measureText(c).width); let at = cx - ws.reduce((a, b) => a + b, 0) / 2; [...str].forEach((c, i) => { const [r, d] = JIG[i % 9]; x.save(); x.translate(at + ws[i] / 2, cy + d * jig * size / 110); x.rotate(r * jig * Math.PI / 180); x.fillText(c, -ws[i] / 2, size * 0.35); x.restore(); at += ws[i]; }); }
const fit = (x, s, size, max) => { x.font = `${size}px ${DISP}`; const w = x.measureText(s).width; return w > max ? size * max / w : size; };
// the printed sheet that goes round the can, from just above the foot up onto the neck
export function paintLabel(c, f, name = '') {
  const x = c.getContext('2d'), k = c.width / W, C = { ...f, w: '#fff' }; x.setTransform(k, 0, 0, k, 0, 0);
  x.fillStyle = C.g; x.fillRect(0, 0, W, HL);
  x.fillStyle = C.f; for (let i = 0; i < 64; i++) { const u = (i * 0.618034) % 1, y = Y(3.2) + ((i * 0.377) % 1) * 1000, r = 9 + ((i * 7) % 6) * 9; if (Math.abs(u - 0.5) < 0.18 || u < 0.17 || u > 0.83) continue; x.globalAlpha = 0.8; x.beginPath(); x.arc(u * W, y, r, 0, TAU); x.fill(); } x.globalAlpha = 1;
  const wave = (y, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, HL); for (let i = 0; i <= 256; i++) { const u = i / 256; x.lineTo(u * W, y + Math.sin(u * TAU * 5) * 40 + Math.sin(u * TAU * 3 + 1) * 24); } x.lineTo(W, HL); x.fill(); };
  wave(Y(1.33), C.f); wave(Y(1.33) + 52, C.s);
  x.fillStyle = C.d; word(x, 'Kerfuffle', W / 2, Y(2.78), 198); const l = name ? ['This one is', name] : f.lines; x.fillStyle = C.f; word(x, l[0], W / 2, Y(0.98), fit(x, l[0], 178, 1080), 0.5); word(x, l[1], W / 2, Y(0.66), fit(x, l[1], 178, 1020), 0.5);
  // the back: the warning, the facts, the barcode
  for (const cx of [0, W]) {
    x.textAlign = 'center'; x.fillStyle = C.d; word(x, 'Do not shake', cx, Y(2.86), 98, 0.6); x.textAlign = 'center'; x.font = `700 52px ${TEXT}`; ['You will, though. Everyone does.', 'If you must, stand back and', 'point it at someone you like.'].forEach((t, i) => x.fillText(t, cx, Y(2.62) + i * 66));
    // facts
    const bx = cx - 590, by = Y(2.2), bw = 640, rows = [['In 100 ml', ''], ['Energy', `${f.kcal} kcal`], ['Fat', '0 g'], ['Sugars', `${f.sugar} g`], ['Protein', '0 g'], ['Salt', '0.01 g']]; x.strokeStyle = C.d; x.lineWidth = 5; x.strokeRect(bx, by, bw, rows.length * 62 + 14); rows.forEach((r, i) => { x.font = `${i ? 700 : 800} 42px ${TEXT}`; x.textAlign = 'left'; x.fillText(r[0], bx + 22, by + 50 + i * 62); x.textAlign = 'right'; x.fillText(r[1], bx + bw - 22, by + 50 + i * 62); if (i) { x.lineWidth = 2.5; x.beginPath(); x.moveTo(bx, by + 6 + i * 62); x.lineTo(bx + bw, by + 6 + i * 62); x.stroke(); } });
    // barcode on a white patch
    const qx = cx + 120, qy = Y(2.2); x.fillStyle = C.w; x.beginPath(); x.roundRect(qx, qy, 470, 386, 16); x.fill(); x.fillStyle = '#16060e'; let s = 11, at = qx + 38; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; while (at < qx + 424) { const w = (1 + (r() * 3.4 | 0)) * 4.6; x.fillRect(at, qy + 26, w, 282); at += w + (1 + (r() * 3 | 0)) * 4.6; } x.font = `700 36px ${TEXT}`; x.textAlign = 'center'; x.fillText('0 000000 330330', qx + 235, qy + 352);
    x.fillStyle = C.f; x.textAlign = 'center'; x.font = `800 50px ${TEXT}`; x.fillText(f.what, cx, Y(0.98)); x.font = `700 40px ${TEXT}`; ['Fizzy water, beet sugar, lemon.', 'Keep it cold. Drink it soon.', 'The can goes round again, for ever.'].forEach((t, i) => x.fillText(t, cx, Y(0.82) + i * 54));
  }
  // either side of the front
  x.fillStyle = C.f; x.textAlign = 'center'; x.font = `400 92px ${DISP}`; x.fillText('330 ml', W * 0.735, Y(0.72)); x.font = `700 44px ${TEXT}`; x.fillText('Folkestone, England', W * 0.265, Y(0.78)); x.fillText('Best drunk cold', W * 0.265, Y(0.68));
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


/* the model file: a line of JSON with the turned profiles, then the ring pull and every drop of water */
let M; export async function loadCan() {
  if (M) return M; const at = p => new URL('../model/' + p, import.meta.url).href, pic = async p => { const i = new Image(); i.src = at(p); await i.decode(); const t = new THREE.Texture(i); t.needsUpdate = true; t.anisotropy = 4; return t; };
  const [buf, lid, shade] = await Promise.all([fetch(at('can.bin')).then(r => { if (!r.ok) throw new Error('no model'); return r.arrayBuffer(); }), pic('lid.webp'), pic('shadow.webp')]);
  const n = new DataView(buf).getUint32(4, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))); let o = 8 + n; const cut = (T, k) => { const a = new T(buf.slice(o, o + k * T.BYTES_PER_ELEMENT)); o += k * T.BYTES_PER_ELEMENT; return a; };
  const pos = cut(Int16Array, h.verts * 3), drops = cut(Uint16Array, h.drops * 4), idx = cut(Uint16Array, h.index), nor = cut(Int8Array, h.verts * 3), tab = new THREE.BufferGeometry(); tab.setAttribute('position', new THREE.BufferAttribute(pos, 3, true)); tab.setAttribute('normal', new THREE.BufferAttribute(nor, 3, true)); tab.setIndex(new THREE.BufferAttribute(idx, 1));
  const turn = (p, seg) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), seg, Math.PI), body = turn(h.body, 112), uv = body.attributes.uv, bp = body.attributes.position; for (let i = 0; i < uv.count; i++) uv.setY(i, (bp.getY(i) - Y0) / YH);
  const disc = new THREE.CircleGeometry(0.664, 72); disc.rotateX(-Math.PI / 2); const du = disc.attributes.uv, dp = disc.attributes.position; for (let i = 0; i < du.count; i++) du.setXY(i, dp.getX(i) / 1.33 + 0.5, -dp.getZ(i) / 1.33 + 0.5);
  const gap = new THREE.CircleGeometry(1, 48); gap.scale(0.262, 0.206, 1); gap.rotateX(-Math.PI / 2); const floor = new THREE.PlaneGeometry(9.6, 7.68); floor.rotateX(-Math.PI / 2); floor.translate(2.4, 0, -1.6);
  return (M = { h, drops, body, seam: turn(h.seam, 96), rivet: turn(h.rivet, 40), tab, disc, gap, floor, lid, shade });
}

// every drop is drawn once into a picture of its slopes (r, g) and where there is water at all (b)
function water(r, W) {
  const n = M.h.drops, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('d', new THREE.InstancedBufferAttribute(M.drops, 4, true)); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, side: THREE.DoubleSide, uniforms: { off: { value: 0 } }, vertexShader: `attribute vec4 d;uniform float off;varying vec2 e;varying float R,ph;void main(){R=d.z*.08;ph=fract(sin(d.x*917.+d.y*311.)*4375.)*6.2832;e=position.xy*1.2;vec2 c=vec2(d.x+off,d.y)+e*vec2(R/6.2832,R*d.w*2./3.26);gl_Position=vec4(c*2.-1.,0.,1.);}`,
    fragmentShader: `varying vec2 e;varying float R,ph;void main(){float b=atan(e.x,e.y),wb=clamp(R/.05,.15,1.),l=1.+wb*(.07*sin(2.*b+ph)+.045*sin(3.*b+ph*2.)+.02*sin(5.*b+ph*3.)),q=length(e)/l,w=fwidth(q)*.75;if(q>1.+w)discard;float f=.56-.16*clamp(R/.06,0.,1.),s=f*1.15*pow(min(q,1.),1.3)/sqrt(max(1.-.995*pow(min(q,1.),2.3),.02));s*=1.+.3*wb*max(0.,-e.y);vec2 k=normalize(e+1e-5)*s/sqrt(1.+s*s);float a=smoothstep(1.+w,1.-w,q);gl_FragColor=vec4(k*a*.5+.5,a,1.);}` });
  const t = new THREE.WebGLRenderTarget(W, Math.round(W * YH / TAU), { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, depthBuffer: false, anisotropy: 8 }), s = new THREE.Scene(), q = new THREE.Mesh(g, m), c = new THREE.Camera(); q.frustumCulled = false; s.add(q);
  const col = new THREE.Color(), al = r.getClearAlpha(); r.getClearColor(col); r.setClearColor(0x808000, 1); r.setRenderTarget(t); r.autoClear = false; r.clear(); for (const o of [0, -1, 1]) { m.uniforms.off.value = o; r.render(s, c); } r.autoClear = true; r.setRenderTarget(null); r.setClearColor(col, al); g.dispose(); m.dispose(); return t.texture;
}

// beads that stay, and now and then one that grows too heavy and runs, wiping a clean line behind it
const WET = `uniform sampler2D uD,uF;uniform float uR;varying vec3 vT;
vec2 hh(float n){return fract(sin(vec2(n,n+17.3)*vec2(12.71,31.17))*4375.85);}
vec4 wet(vec2 p){vec2 w=vec2(p.x*6.2832,p.y*3.26);vec4 o=vec4(0.);float clr=0.;
 for(int j=0;j<2;j++){float N=j==0?11.:19.,c=mod(floor(p.x*N),N),J=float(j);vec2 h=hh(c+J*41.);if(h.x>.5)continue;
  float ph=uR/mix(17.,40.,h.y)+h.x*9.,f=fract(ph);vec2 g=hh(c*3.1+floor(ph)*7.7+J*5.);float y=3.26*(1.0-1.1*(f+.02*sin(f*44.+g.x*6.))),r=mix(.026,.044,g.y)*(1.-.3*J);
  vec2 q=vec2(w.x-(floor(p.x*N)+.5+(g.x-.5)*.4)/N*6.2832-.014*sin(w.y*8.+g.x*20.),w.y-y),e=q/vec2(q.y>0.?r*mix(1.,.55,clamp(q.y/(r*2.4),0.,1.)):r,q.y>0.?r*2.4:r*1.05);float d=length(e);
  if(d<1.)o=vec4(e*.9*d,smoothstep(1.,.93,d),1.);
  clr=max(clr,smoothstep(r*.95,r*.55,abs(q.x))*step(0.,q.y)*smoothstep(1.5,.3,q.y));}
 if(o.w<.5){vec4 m=texture2D(uD,p);o=vec4(m.xy*2.-1.,m.z,0.);o.xyz*=1.-clr;}return o;}
float nz(float n){float i=floor(n),f=n-i;return mix(fract(sin(i*91.7)*4375.5),fract(sin((i+1.)*91.7)*4375.5),f);}`;
const BEND = `float yy=transformed.y/3.608,an=atan(transformed.x,transformed.z),en=smoothstep(0.,.14,yy)*smoothstep(1.,.86,yy);
float rr=1.+uB*(.095*sin(yy*3.14159)+.010*sin(an*6.+uT*41.)*en)+uC*en*(.07+.15*sin(yy*19.+sin(an*3.+.6)*1.5));transformed.xz*=rr;transformed.x+=uC*.12*sin(yy*7.)*en;transformed.y*=mix(1.,.2,uC);`;
const swap = (s, a, b) => { if (!s.includes(a)) console.warn('shader part missing', a); return s.replace(a, b); };

export class Can {
  constructor(bar, i = 0, o = {}) {
    this.bar = bar; const u = this.u = { uB: { value: 0 }, uC: { value: 0 }, uT: { value: 0 }, uD: { value: bar.drops }, uR: { value: 40 }, uF: { value: null } };
    const bend = (s, extra = '') => { Object.assign(s.uniforms, u); s.vertexShader = 'uniform float uB,uC,uT;\n' + (extra ? 'varying vec3 vT;\n' : '') + swap(s.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\n' + BEND + extra); s.fragmentShader = 'uniform float uC;\n' + swap(s.fragmentShader, '#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif(uC>.01){vec3 fn=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));normal=normalize(mix(normal,fn,min(1.,uC*1.4)));}'); };
    const lw = o.small ? 1024 : bar.mobile ? 2048 : 3072; this.lc = canvas(lw, Math.round(lw * HL / W)); this.fc = canvas(o.small ? 280 : 560, o.small ? 180 : 360); this.lt = tex(this.lc); this.ft = tex(this.fc); this.ft.wrapS = THREE.ClampToEdgeWrapping; this.ft.premultiplyAlpha = true; u.uF.value = this.ft;
    // see-through ink on aluminium, varnish over the ink, water over the varnish: every bead bends the print under it
    const paint = this.paint = new THREE.MeshPhysicalMaterial({ map: this.lt, metalness: 1, roughness: 0.2, clearcoat: 0.75, clearcoatRoughness: 0.055 });
    paint.onBeforeCompile = s => {
      bend(s, 'vT=normalize(normalMatrix*vec3(position.z,0.,-position.x));'); let f = swap(s.fragmentShader, '#include <common>', '#include <common>\n' + WET);
      f = swap(f, '#include <map_fragment>', `vec2 cu=vMapUv;vec4 wt=wet(cu);wt.xyz*=smoothstep(.988,.972,cu.y);float dsh=texture2D(uD,cu+vec2(-.0013,.0034)).z*(1.-wt.z);vec2 lu=cu-wt.xy*wt.z*vec2(.0029,.0056);
vec3 ink=texture2D(map,lu).rgb;vec4 fc=texture2D(uF,vec2((lu.x-.5)*3.2258+.5,(lu.y*3.26-1.78)/1.2523+.5));ink=ink*(1.-fc.a)+fc.rgb;
float fw=fwidth(cu.y),im=smoothstep(.0245-fw,.0245+fw,cu.y)*smoothstep(.9945+fw,.9945-fw,cu.y),wm=smoothstep(.45,.72,min(ink.r,min(ink.g,ink.b)));
float lit=dot(wt.xy,vec2(-.62,.78));diffuseColor.rgb=mix(vec3(.90,.905,.915),ink,im)*(1.-dsh*.30)*(1.+wt.z*(-.34*lit-.16*smoothstep(.55,.95,length(wt.xy))+.05));`);
      f = swap(f, '#include <roughnessmap_fragment>', 'float br=nz(cu.y*620.)*.6+nz(cu.y*1430.+sin(cu.x*40.))*.4;float roughnessFactor=mix(.13+.09*br+.09*im,.16,wt.z);'); f = swap(f, '#include <metalnessmap_fragment>', 'float metalnessFactor=1.-im*(.26+.60*wm);');
      f = swap(f, '#include <clearcoat_normal_fragment_maps>', `#include <clearcoat_normal_fragment_maps>
{vec3 tx=normalize(vT-normal*dot(vT,normal)),ty=cross(normal,tx);vec2 l=wt.xy*wt.z;vec3 n0=normal;clearcoatNormal=normalize(n0*sqrt(max(.03,1.-dot(l,l)))+tx*l.x+ty*l.y);normal=normalize(n0-(tx*l.x+ty*l.y)*.30);}`);
      f = swap(f, '#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat=mix(.75*im,1.,wt.z);material.clearcoatRoughness=mix(.055,.02,wt.z);'); s.fragmentShader = f;
    }; paint.customProgramCacheKey = () => 'print';
    const metal = this.metal = new THREE.MeshStandardMaterial({ color: 0xf3f4f5, metalness: 1, roughness: 0.17, side: THREE.DoubleSide }); metal.onBeforeCompile = s => bend(s); metal.customProgramCacheKey = () => 'bend';
    const steel = this.steel = new THREE.MeshStandardMaterial({ color: 0xf3f4f5, metalness: 1, roughness: 0.16 }), lidm = this.lidm = new THREE.MeshStandardMaterial({ color: 0xd5d8dc, metalness: 1, roughness: 0.24, map: M.lid });
    lidm.onBeforeCompile = s => { let f = 'uniform mat3 normalMatrix;\n' + s.fragmentShader; f = swap(f, '#include <map_fragment>', 'vec3 lm=texture2D(map,vMapUv).rgb;'); f = swap(f, '#include <normal_fragment_maps>', 'vec2 ln=lm.xy*2.-1.;normal=normalize(normalMatrix*vec3(ln.x,sqrt(max(.05,1.-dot(ln,ln))),-ln.y));'); f = swap(f, '#include <aomap_fragment>', 'float ao=mix(.22,1.,smoothstep(0.,.8,lm.z));reflectedLight.indirectSpecular*=ao;reflectedLight.directSpecular*=ao;reflectedLight.indirectDiffuse*=ao;'); s.fragmentShader = f; }; lidm.customProgramCacheKey = () => 'lid';
    const g = this.g = new THREE.Group(), b = this.b = new THREE.Group(); b.position.y = -H / 2; for (const [k, m] of [['body', paint], ['seam', metal]]) { const q = new THREE.Mesh(M[k], m); q.frustumCulled = false; b.add(q); }
    this.lid = new THREE.Group(); this.lid.add(new THREE.Mesh(M.disc, lidm)); this.tab = new THREE.Group(); this.tab.position.y = 0.03; this.tab.add(new THREE.Mesh(M.tab, steel)); const rv = new THREE.Mesh(M.rivet, steel); rv.position.y = 0.03; this.gap = new THREE.Mesh(M.gap, new THREE.MeshBasicMaterial({ color: 0x120a12 })); this.gap.position.set(0, 0.004, 0.305); this.lid.add(this.tab, rv, this.gap); b.add(this.lid); g.add(b);
    this.sh = new THREE.Mesh(M.floor, new THREE.MeshBasicMaterial({ alphaMap: M.shade, transparent: true, depthWrite: false, toneMapped: false })); this.sh.frustumCulled = false; this.sh.renderOrder = -1; bar.scene.add(this.sh, g); bar.cans.push(this);
    Object.assign(this, { x: 0, y: 0, z: 0, h: 300, rx: 0.16, ry: 0, rz: 0, p: 0, crush: 0, open: 0, opened: 0, ox: 0, oy: 0, vx: 0, vy: 0, ro: 0, vr: 0, squash: 0, vs: 0, look: [0, 0], mood: -1, force: null, name: '', shadow: 1, show: true, key: '', blink: 0, next: 2, ph: i * 1.7 }); this.set(i, o.name || '');
  }
  set(i, name = this.name) { this.i = i; this.f = FLAVOURS[i]; this.name = name; const env = this.bar.room(i); for (const m of [this.paint, this.metal, this.steel, this.lidm]) m.envMap = env; this.sh.material.color.set(this.f.d); paintLabel(this.lc, this.f, name); this.lt.needsUpdate = true; this.key = ''; }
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
    const s = this.h / H, W = this.bar.W, HH = this.bar.H, g = this.g; g.visible = this.show && this.y > -this.h && this.y < HH + this.h && this.x > -this.h && this.x < W + this.h; const up = Math.abs(this.oy) / this.h, a = 0.62 * this.shadow * clamp(1 - up * 1.4) * clamp(1 - Math.abs(this.rz) * 1.4); this.sh.visible = g.visible && a > 0.01; if (!g.visible) return;
    g.position.set(this.x - W / 2 + this.ox + jx, HH / 2 - this.y - this.oy - jy, this.z); g.scale.set(s * (1 - this.squash * 0.5), s * (1 + this.squash), s * (1 - this.squash * 0.5)); g.rotation.set(this.rx + clamp(this.oy / this.h, -0.4, 0.4), this.ry, this.rz + this.ro - clamp(this.ox / this.h, -0.6, 0.6) * 0.7, 'ZXY');
    this.lid.position.y = M.h.lid * mix(1, 0.2, this.crush); this.tab.rotation.x = 0.028 + this.opened * 0.8; this.gap.visible = this.opened > 0.3;
    const q = this.sh; q.rotation.x = this.rx; q.position.set(g.position.x, HH / 2 - this.y - this.h * 0.5 * Math.cos(this.rx), -this.h * 0.5 * Math.sin(this.rx) + this.z); q.scale.setScalar(s); q.material.opacity = a;
  }
  // the hole in the lid, in screen pixels
  mouth() { const v = new THREE.Vector3(0, M.h.lid - H / 2, 0.3).applyMatrix4(this.g.matrixWorld).project(this.bar.cam); return [(v.x + 1) / 2 * this.bar.W, (1 - v.y) / 2 * this.bar.H]; }
}

export class Bar {
  constructor(cv, { mobile } = {}) {
    const r = this.r = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: 'high-performance' }); r.setClearColor(0, 0); r.toneMapping = THREE.NeutralToneMapping; this.cap = mobile ? 2 : 1.75; this.q = Math.min(devicePixelRatio || 1, this.cap); this.top = this.q; this.cans = []; this.slow = this.fast = 0; this.rooms = [];
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(17, 1, 1, 9000); this.mobile = mobile; this.drops = water(r, mobile ? 2048 : 4096); this.disc = new THREE.PlaneGeometry(2, 2);
    const b = canvas(128, 128), x = b.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.45, 'rgba(0,0,0,.62)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); this.blob = tex(b, false);
    const L = new THREE.DirectionalLight(0xfff4e6, 3.2); L.position.set(-6.2, 6.2, 5.2); this.scene.add(L); this.scene.environment = this.room(0);
  }
  // the photographer's table the can was lit on in Blender: tall soft lights either side, one above, one dark card, and paper in the colour of the drink
  room(i) {
    if (this.rooms[i]) return this.rooms[i]; const s = new THREE.Scene(), up = new THREE.Vector3(0, 1.9, 0), paper = new THREE.Color(['#FFA9C4', '#C9E676', '#BDADFF', '#93DDF5'][i]);
    const soft = (x, y, z, w, h, k, e) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, uniforms: { k: { value: k }, e: { value: 1 / e } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform float k,e;void main(){vec2 q=clamp(min(v,1.-v)*e,0.,1.);q=q*q*q*(q*(q*6.-15.)+10.);gl_FragColor=vec4(vec3(k),k>0.?q.x*q.y:.95);}' })); m.position.set(x, z, -y); m.lookAt(up); s.add(m); };
    const sky = new THREE.Mesh(new THREE.SphereGeometry(40, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { c: { value: paper } }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p;uniform vec3 c;void main(){vec3 d=normalize(p),w=vec3(.95,.82,.88)*.34;float t=d.y<0.?1.9/-d.y:99.;vec2 f=d.xz*t;float fl=d.y<0.?smoothstep(7.5,5.,f.y)*(.42+.58*smoothstep(1.,3.2,length(f)))*(1.-.45*smoothstep(1.4,.2,abs(f.y+f.x*.84))*step(0.,f.x)):0.;float wall=smoothstep(-.05,-.5,d.z)*smoothstep(.95,.5,d.y);gl_FragColor=vec4(mix(w,c*.98,max(fl*step(f.y,7.5)*step(-6.2,f.y),wall*step(0.,d.y+.29))),1.);}` })); s.add(sky);
    soft(-5.2, -3.6, 2.9, 1.7, 7.4, 9.5, 0.18); soft(5.2, -1.4, 2.6, 0.8, 7.4, 15, 0.14); soft(-4.4, 2.6, 2.6, 0.7, 6.5, 8, 0.35); soft(0.2, -1.4, 9, 6, 5, 2.3, 0.5); soft(3.4, -9.5, 5, 3, 6, 1.2, 0.35); soft(3.1, -4.2, 2.4, 0.8, 7, 0, 0.3);
    const p = new THREE.PMREMGenerator(this.r), tm = this.r.toneMapping; this.r.toneMapping = THREE.NoToneMapping; this.rooms[i] = p.fromScene(s, 0, 0.1, 100, { size: this.mobile ? 256 : 512, position: up }).texture; this.r.toneMapping = tm; p.dispose(); return this.rooms[i];
  }
  resize(W, HH) { this.W = W; this.H = HH; this.r.setPixelRatio(this.q); this.r.setSize(W, HH, false); const c = this.cam, d = HH / 2 / Math.tan(c.fov * Math.PI / 360); c.aspect = W / HH; c.position.z = d; c.near = d * 0.3; c.far = d * 1.9; c.updateProjectionMatrix(); }
  add(i, o) { const c = new Can(this, i, o); return c; }
  async ready() { if (this.r.compileAsync) await this.r.compileAsync(this.scene, this.cam).catch(() => {}); }
  render() { this.r.render(this.scene, this.cam); }
  tune(ms) { if (ms > 21) { this.slow++; this.fast = 0; } else if (ms < 13) { this.fast++; this.slow = Math.max(0, this.slow - 1); } if (this.slow > 26 && this.q > 0.8) { this.q = Math.max(0.75, this.q * 0.82); this.slow = 0; this.resize(this.W, this.H); } else if (this.fast > 420 && this.q < this.top) { this.q = Math.min(this.top, this.q * 1.15); this.fast = 0; this.resize(this.W, this.H); } }
}
