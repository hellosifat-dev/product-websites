// The stage: one renderer, one camera, a sun that knows the time, and wood that is solid all the way through.
import * as THREE from '../vendor/three.min.js';
import { timber, cloth, Place, shut, WOODS, CLOTHS, rough, bark, films } from './stuff.js';
export { THREE, WOODS, CLOTHS, rough, bark, films };

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => mix(a, b, 1 - Math.exp(-k * dt));
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const col = (h) => new THREE.Color(h);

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
  constructor(canvas, { fov = 24, shadow = 3.4, dpr, place = true } = {}) {
    this.canvas = canvas; this.phone = innerWidth < 760; const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); this.cap = dpr || (this.phone ? 1.5 : 1.75);
    r.debug.checkShaderErrors = false; r.setClearColor(0, 0); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false; this.ao = shut;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(fov, 1, .1, 60); this.fov = fov;
    const s = this.sun = new THREE.DirectionalLight('#fff', 3); s.castShadow = true; s.shadow.mapSize.setScalar(this.phone ? 1024 : 2048); s.shadow.radius = 5; s.shadow.bias = -.0006; s.shadow.normalBias = .012; this.scene.add(s, s.target);
    this.fill = new THREE.HemisphereLight('#EAF0FF', '#B9A58E', .55); this.scene.add(this.fill);
    this.place = place ? new Place(this) : null; this.floor = this.place?.g || new THREE.Group(); if (place) this.tint(getComputedStyle(document.documentElement).getPropertyValue('--s').trim() || '#C9D6E8', true);
    this.reach(shadow); this.env(); this.wood = timber(!this.phone); this.pin = timber(!this.phone); this.cloth = cloth(r, !this.phone); this.dark = new THREE.MeshStandardMaterial({ color: '#2a1a12', roughness: 1 });
    this.shot = { t: new THREE.Vector3(0, .4, 0), az: 30, el: 12, w: 1, h: 1, x: 0, y: 0, fw: .5, fh: .7 }; this.hour(11); this.raf = 0; this.vis = true; this.ticks = [];
    new IntersectionObserver(([e]) => { this.vis = e.isIntersecting; this.wake(); }, { rootMargin: '40px' }).observe(canvas); document.addEventListener('visibilitychange', () => this.wake());
    new ResizeObserver(() => this.size()).observe(canvas.parentElement); this.size();
  }
  reach(m) { const c = this.sun.shadow.camera; c.left = c.bottom = -m; c.right = c.top = m; c.near = .5; c.far = 20; c.updateProjectionMatrix(); this.span = m; if (this.place) this.place.u.uTx.value = this.sun.shadow.mapSize.x / (2 * m); }
  /** The colour of the wall and the floor. */
  tint(c, now) { this.place?.tint(c, now); }
  /** A soft studio to reflect: one big window, one white card, a warm floor. */
  env() {
    const g = new THREE.PMREMGenerator(this.r), s = new THREE.Scene(), b = (c, k, x, y, z, w, h, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: col(c).multiplyScalar(k) })); m.position.set(x, y, z); s.add(m); return m; };
    const room = b('#A9AFC0', .75, 0, 2, 0, 12, 8, 12); room.material.side = THREE.BackSide; b('#FFFFFF', 7, -5.6, 3, 1, .1, 3.4, 4); b('#FFF2E0', 3.2, 0, 5.8, 0, 5, .1, 5); b('#DCE6FF', 2.4, 5.6, 2, -2, .1, 3, 3); b('#8D7A66', .8, 0, -1.9, 0, 12, .1, 12);
    this.scene.environment = g.fromScene(s, .04).texture; g.dispose();
  }
  setWood(k, now) { this.wood.set(k, now); this.pin.set(k === 'walnut' || k === 'blue' ? 'ash' : 'walnut', now); this.wake(); }
  setCloth(k, now) { this.cloth.set(k, now); this.wake(); }
  hour(h) { const d = this.day = daylight(h), a = d.az * Math.PI / 180, e = d.el * Math.PI / 180; this.h = h; this.sun.color.copy(d.color); this.sun.intensity = d.sun * .74; this.sunDir = new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e) * .8 + .25).normalize(); this.aimSun(); this.scene.environmentIntensity = d.sky * 1.5; this.fill.intensity = d.sky * .9; if (this.place) { const u = this.place.u; u.uOp.value = mix(.8, .62, d.night); u.uSc.value.copy(d.color); u.uSd.value.copy(this.sunDir); } }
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
    const was = []; list.forEach((o) => { o.traverse((q) => { was.push([q, q.visible, q.frustumCulled]); q.visible = true; q.frustumCulled = false; }); }); const r = this.r; r.shadowMap.needsUpdate = true; this.sig = NaN; r.setScissorTest(true); r.setScissor(0, 0, 1, 1); r.render(this.scene, this.cam); r.setScissorTest(false); was.forEach(([q, v, f]) => { q.visible = v; q.frustumCulled = f; }); r.render(this.scene, this.cam);
  }
  /** Shadows are only drawn again when something that throws one has moved, or the sun has. */
  moved() {
    this.scene.updateMatrixWorld(); const t = this.sun.target.position; let h = this.span * 7 + this.sunDir.x * 31 + this.sunDir.y * 57 + t.x * 3 + t.y * 5 + t.z * 7, n = 0;
    this.scene.traverseVisible((o) => { if (!o.castShadow || !o.isMesh) return; const e = o.matrixWorld.elements; n++; h += (e[12] * 13.1 + e[13] * 17.3 + e[14] * 19.7 + e[0] * 5.3 + e[2] * 3.1 + e[5] * 7.7 + e[10] * 2.3) * (1 + (n % 17) * .37) + (o.geometry.attributes.position.version + (o.instanceMatrix?.version || 0)) * .731; }); h += n * 101;
    if (Math.abs(h - this.sig) < 1e-5) return; this.sig = h; this.r.shadowMap.needsUpdate = true;
  }
  onTick(f) { this.ticks.push(f); }
  wake() { if (!this.raf && this.vis && !document.hidden) { this.last = performance.now() - 16; this.raf = requestAnimationFrame((n) => this.go(n)); } }
  go(n) {
    this.raf = 0; if (!this.vis || document.hidden) return; const dt = Math.max(.002, Math.min(.04, (n - this.last) / 1000 || .016)); this.last = n; let busy = false;
    busy = this.wood.tick(dt) || busy; busy = this.pin.tick(dt) || busy; busy = this.cloth.tick(dt) || busy; if (this.place) { busy = this.place.tick(dt) || busy; this.fill.groundColor.copy(this.place.u.uT.value).multiplyScalar(.8); } for (const f of this.ticks) busy = f(dt, n) || busy;
    this.frame(); if (this.place) this.place.u.uBl.value = clamp((2 - this.dist) * 2.4, 0, 4); this.moved(); this.r.render(this.scene, this.cam); this.frames = (this.frames || 0) + 1; if (busy) this.raf = requestAnimationFrame((m) => this.go(m));
  }
}
