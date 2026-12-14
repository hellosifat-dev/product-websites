// The stage: one renderer, one camera, a sun that knows the time, and wood that is solid all the way through.
import * as THREE from '../vendor/three.min.js';
export { THREE };

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => mix(a, b, 1 - Math.exp(-k * dt));
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const col = (h) => new THREE.Color(h);

/* ---------- timber and cloth ---------- */
// a is the pale early growth, b the dark line where the year ends, c the odd streak. rings per metre.
export const WOODS = {
  ash: { name: 'Ash', a: '#E6D2AE', b: '#BC9768', c: '#EFE2C8', rings: 120, up: 0, note: 'Pale, springy, and loud in the grain.' },
  oak: { name: 'Oak', a: '#C6A273', b: '#8D6841', c: '#D6B98D', rings: 190, up: .06, note: 'Heavy. Goes honey-coloured near a window.' },
  cherry: { name: 'Cherry', a: '#B97F59', b: '#8D5338', c: '#C99A75', rings: 150, up: .1, note: 'Pink the day it leaves us, deep red by its third summer.' },
  walnut: { name: 'Walnut', a: '#73523D', b: '#43301F', c: '#8F6C51', rings: 135, up: .18, note: 'Dark from the start. Shows dust, hides wine.' },
  blue: { name: 'Blue ash', a: '#4C63B8', b: '#2C3F86', c: '#7489CB', rings: 120, up: .04, note: 'Ash, stained with the blue from our chalk lines.' },
};
export const CLOTHS = {
  undyed: { name: 'Undyed', hex: '#E5DFD2' }, moss: { name: 'Moss', hex: '#717A50' }, plum: { name: 'Plum', hex: '#744360' }, marigold: { name: 'Marigold', hex: '#DDA943' }, slate: { name: 'Slate', hex: '#4C5A6E' },
};
const NOISE = `
float hh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
const WOOD = `
varying vec3 vGp;varying vec3 vWp;uniform vec3 uA,uB,uC,uA2,uB2,uC2;uniform vec4 uR;uniform float uWipe;float gRough;
vec3 timber(vec3 p,vec3 a,vec3 b,vec3 c,float rings){
  float w=n3(p*vec3(2.1,7.,7.))*.02+n3(p*vec3(5.,34.,34.)+7.)*.0035;
  float r=(length(p.yz+vec2(.11,.17))+w)*rings,aa=fwidth(r),f=fract(r);
  float ring=smoothstep(.12,.82,f)*(1.-smoothstep(.88,1.,f));ring=mix(ring,.42,smoothstep(.35,1.1,aa));
  float tone=n3(p*vec3(.9,5.,5.)+3.);
  vec3 q=p*vec3(26.,620.,620.);float fade=1.-smoothstep(.4,1.6,length(fwidth(q)));float fib=n3(q)*fade+.5*(1.-fade);
  vec3 k=mix(a,b,ring*.62);k=mix(k,c,smoothstep(.45,.95,tone)*.5);k*=.93+.14*fib;gRough=.5+.16*ring-.06*fib;return mix(vec3(dot(k,vec3(.3,.59,.11))),k,.88);}
`;
/** Wood whose colours are shared uniforms: change them once and every part changes, from the floor up. */
export function timber() {
  const u = { uA: { value: col('#fff') }, uB: { value: col('#fff') }, uC: { value: col('#fff') }, uA2: { value: col('#fff') }, uB2: { value: col('#fff') }, uC2: { value: col('#fff') }, uR: { value: new THREE.Vector4(120, 120, 0, 0) }, uWipe: { value: 9 } };
  const m = new THREE.MeshStandardMaterial({ roughness: .55, metalness: 0 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, m.userData.extra || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 gp;varying vec3 vGp;varying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGp=gp;vWp=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE + WOOD + (m.userData.head || '')).replace('#include <color_fragment>', `float wy=vWp.y+n3(vWp*9.)*.05;diffuseColor.rgb=wy<uWipe?timber(vGp,uA2,uB2,uC2,uR.y):timber(vGp,uA,uB,uC,uR.x);${m.userData.body || ''}`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRough;');
  };
  let id = '', raf = null;
  const put = (w, s) => { u['uA' + s].value.set(w.a); u['uB' + s].value.set(w.b); u['uC' + s].value.set(w.c); u.uR.value[s ? 'y' : 'x'] = w.rings; };
  return { mat: m, u, get id() { return id; }, busy: () => raf !== null,
    set(k, now) { const w = WOODS[k] || WOODS.ash; if (k === id) return; if (!id || now || still) { put(w, ''); put(w, 2); u.uWipe.value = 9; } else { put(WOODS[id], ''); put(w, 2); u.uWipe.value = -.1; raf = 0; } id = k; },
    tick(dt) { if (raf === null) return false; raf += dt / .75; u.uWipe.value = mix(-.1, 2, smooth(raf) ** 1.4); if (raf >= 1) { raf = null; u.uWipe.value = 9; } return true; } };
}
/** Wool cloth: a plain weave up close, a soft edge of light further off. */
export function cloth() {
  const u = { uK: { value: col('#E5DFD2') } }, to = col('#E5DFD2'); let on = false;
  const m = new THREE.MeshStandardMaterial({ roughness: .96, metalness: 0 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 gp;varying vec3 vGp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGp=gp;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vGp;uniform vec3 uK;${NOISE}`).replace('#include <color_fragment>', `vec3 an=abs(normalize(cross(dFdx(vGp),dFdy(vGp))));vec2 wv=an.y>.6?vGp.xz:an.x>.6?vGp.zy:vGp.xy;wv*=520.;float fd=1.-smoothstep(.5,2.2,length(fwidth(wv)));
      float wa=sin(wv.x)*sin(wv.y);float sl=n3(vGp*vec3(60.,400.,60.))*.5+n3(vGp*vec3(400.,60.,60.))*.5;diffuseColor.rgb=uK*(.9+.16*sl+.13*wa*fd);`)
      .replace('#include <opaque_fragment>', 'float rim=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);outgoingLight+=uK*rim*.16*outgoingLight*3.;\n#include <opaque_fragment>');
  };
  return { mat: m, set(k, now) { to.set((CLOTHS[k] || CLOTHS.undyed).hex); if (now || still) u.uK.value.copy(to); on = true; }, tick(dt) { if (!on) return false; u.uK.value.lerp(to, 1 - Math.exp(-dt * 7)); const d = Math.abs(u.uK.value.r - to.r) + Math.abs(u.uK.value.g - to.g) + Math.abs(u.uK.value.b - to.b); if (d < .004) { u.uK.value.copy(to); on = false; } return true; } };
}

/* ---------- daylight ---------- */
const SKY = [ // hour, sun colour, sun strength, sky strength, height above the horizon
  [5, '#7C8FD8', .25, .22, 8], [7, '#FFB98A', 2.0, .42, 14], [9.5, '#FFE7C8', 2.9, .62, 36], [13, '#FFF8EC', 3.2, .72, 56], [16.5, '#FFDDB0', 2.9, .58, 30], [19, '#FF9E66', 2.1, .38, 11], [20.5, '#8C7FD0', .5, .22, 8], [22, '#6B7FD0', .32, .16, 24], [24, '#6B7FD0', .3, .15, 30],
];
export function daylight(h) {
  let i = 0; while (i < SKY.length - 2 && SKY[i + 1][0] < h) i++; const a = SKY[i], b = SKY[i + 1], t = clamp((h - a[0]) / (b[0] - a[0]));
  return { color: col(a[1]).lerp(col(b[1]), t), sun: mix(a[2], b[2], t), sky: mix(a[3], b[3], t), el: mix(a[4], b[4], t), az: mix(-75, 75, clamp((h - 6) / 14)), night: smooth((h - 18.6) / 2) };
}

/* ---------- the stage ---------- */
let GL = null;
export function hasGL() { if (GL === null) { try { const c = document.createElement('canvas'); GL = !!(c.getContext('webgl2')); } catch { GL = false; } if (!GL) document.documentElement.classList.add('no-gl'); } return GL; }
export class World {
  constructor(canvas, { fov = 24, shadow = 3.4, dpr } = {}) {
    this.canvas = canvas; this.phone = innerWidth < 760; const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); this.cap = dpr || (this.phone ? 1.5 : 1.75);
    r.setClearColor(0, 0); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(fov, 1, .1, 60); this.fov = fov;
    const s = this.sun = new THREE.DirectionalLight('#fff', 3); s.castShadow = true; s.shadow.mapSize.setScalar(this.phone ? 1024 : 2048); s.shadow.radius = 5; s.shadow.bias = -.0006; s.shadow.normalBias = .012; this.reach(shadow); this.scene.add(s, s.target);
    this.fill = new THREE.HemisphereLight('#EAF0FF', '#B9A58E', .55); this.scene.add(this.fill);
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ color: '#141a3c', opacity: .3 })); this.floor.rotation.x = -Math.PI / 2; this.floor.receiveShadow = true; this.scene.add(this.floor);
    this.env(); this.wood = timber(); this.pin = timber(); this.cloth = cloth(); this.dark = new THREE.MeshStandardMaterial({ color: '#2a1a12', roughness: 1 });
    this.shot = { t: new THREE.Vector3(0, .4, 0), az: 30, el: 12, w: 1, h: 1, x: 0, y: 0, fw: .5, fh: .7 }; this.hour(11); this.raf = 0; this.vis = true; this.ticks = [];
    new IntersectionObserver(([e]) => { this.vis = e.isIntersecting; this.wake(); }, { rootMargin: '40px' }).observe(canvas); document.addEventListener('visibilitychange', () => this.wake());
    new ResizeObserver(() => this.size()).observe(canvas.parentElement); this.size();
  }
  reach(m) { const c = this.sun.shadow.camera; c.left = c.bottom = -m; c.right = c.top = m; c.near = .5; c.far = 20; c.updateProjectionMatrix(); this.span = m; }
  /** A soft studio to reflect: one big window, one white card, a warm floor. */
  env() {
    const g = new THREE.PMREMGenerator(this.r), s = new THREE.Scene(), b = (c, k, x, y, z, w, h, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: col(c).multiplyScalar(k) })); m.position.set(x, y, z); s.add(m); return m; };
    const room = b('#A9AFC0', .75, 0, 2, 0, 12, 8, 12); room.material.side = THREE.BackSide; b('#FFFFFF', 7, -5.6, 3, 1, .1, 3.4, 4); b('#FFF2E0', 3.2, 0, 5.8, 0, 5, .1, 5); b('#DCE6FF', 2.4, 5.6, 2, -2, .1, 3, 3); b('#8D7A66', .8, 0, -1.9, 0, 12, .1, 12);
    this.scene.environment = g.fromScene(s, .04).texture; g.dispose();
  }
  setWood(k, now) { this.wood.set(k, now); this.pin.set(k === 'walnut' || k === 'blue' ? 'ash' : 'walnut', now); this.wake(); }
  setCloth(k, now) { this.cloth.set(k, now); this.wake(); }
  hour(h) { const d = this.day = daylight(h), a = d.az * Math.PI / 180, e = d.el * Math.PI / 180; this.h = h; this.sun.color.copy(d.color); this.sun.intensity = d.sun * .74; this.sunDir = new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e) * .8 + .25).normalize(); this.aimSun(); this.scene.environmentIntensity = d.sky * 1.5; this.fill.intensity = d.sky * .9; this.floor.material.opacity = mix(.24, .5, d.night); }
  aimSun(x, y, z) { if (x !== undefined) this.sun.target.position.set(x, y, z); this.sun.position.copy(this.sun.target.position).addScaledVector(this.sunDir || new THREE.Vector3(0, 1, 0), 9); this.shadow = true; }
  size() { const p = this.canvas.parentElement.getBoundingClientRect(), w = Math.round(p.width), h = Math.round(p.height); if (!w || !h || (w === this.W && h === this.H)) return; this.W = w; this.H = h; this.r.setPixelRatio(Math.min(devicePixelRatio || 1, this.cap)); this.r.setSize(w, h, false); this.canvas.style.width = w + 'px'; this.canvas.style.height = h + 'px'; this.frame(); this.onsize?.(); this.wake(); }
  /** Frames a box of w by h metres inside the free part of the screen; x and y slide it off centre, in screen halves. */
  frame(s = this.shot) {
    const c = this.cam, W = this.W, H = this.H; if (!W) return; const k = 2 * Math.tan(this.fov * Math.PI / 360), as = W / H, d = Math.max(s.h / (k * s.fh), s.w / (k * as * s.fw)), a = s.az * Math.PI / 180, e = s.el * Math.PI / 180;
    c.aspect = as; c.position.set(s.t.x + Math.sin(a) * Math.cos(e) * d, s.t.y + Math.sin(e) * d, s.t.z + Math.cos(a) * Math.cos(e) * d); c.lookAt(s.t); c.setViewOffset(W, H, -s.x * W / 2, s.y * H / 2, W, H); c.updateMatrixWorld(); this.dist = d;
  }
  /** Where a point in the room lands on the page, in pixels of the canvas. */
  project(v) { const p = v.clone().project(this.cam); return { x: (p.x * .5 + .5) * this.W, y: (-p.y * .5 + .5) * this.H, z: p.z }; }
  ray(x, y) { const r = this.canvas.getBoundingClientRect(), c = new THREE.Raycaster(); c.setFromCamera(new THREE.Vector2((x - r.left) / r.width * 2 - 1, -(y - r.top) / r.height * 2 + 1), this.cam); return c; }
  /** Draws things once where nobody sees them, so the graphics card already knows them when their turn comes. */
  warm(...list) {
    const was = []; list.forEach((o) => { o.traverse((q) => { was.push([q, q.visible, q.frustumCulled]); q.visible = true; q.frustumCulled = false; }); }); const r = this.r; r.setScissorTest(true); r.setScissor(0, 0, 1, 1); r.render(this.scene, this.cam); r.setScissorTest(false); was.forEach(([q, v, f]) => { q.visible = v; q.frustumCulled = f; }); r.render(this.scene, this.cam);
  }
  onTick(f) { this.ticks.push(f); }
  wake() { if (!this.raf && this.vis && !document.hidden) { this.last = performance.now() - 16; this.raf = requestAnimationFrame((n) => this.go(n)); } }
  go(n) {
    this.raf = 0; if (!this.vis || document.hidden) return; const dt = Math.max(.002, Math.min(.04, (n - this.last) / 1000 || .016)); this.last = n; let busy = false;
    busy = this.wood.tick(dt) || busy; busy = this.pin.tick(dt) || busy; busy = this.cloth.tick(dt) || busy; for (const f of this.ticks) busy = f(dt, n) || busy;
    this.frame(); this.r.render(this.scene, this.cam); this.frames = (this.frames || 0) + 1; if (busy) this.raf = requestAnimationFrame((m) => this.go(m));
  }
}
