// One canvas behind the whole page: the bench, the light, and the watch moving from shot to shot.
import { THREE, Watch, loadWatch, studio, BEATS } from './watch.js';
import { dialInk, backInk, fontsReady } from './print.js';
import { $, root, reduced, phone, clamp, mix, spring, winding, sound, tick, store, REEL } from './core.js';
import { DIALS, STRAPS, by } from './data.js';
const FOV = 20, TAN = Math.tan(FOV * Math.PI / 360);
export const BASE = { x: 0, y: 0, s: 0.6, rx: 0, ry: 0, rz: 0, e: 0, out: 0, bare: 0, strap: 1, dark: 0, lamp: 0, rate: 1, px: 0, py: 0, pz: 0, env: 1 };
const BENCH = { vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,.9999,1.);}', fragmentShader: `varying vec2 v;uniform vec3 uG;uniform vec2 uR,uA,uB;uniform float uRad,uSh,uMM,uDark,uLine;uniform vec2 uO;uniform vec2 uL;uniform sampler2D uG2;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float ln(float x,float w){float f=abs(fract(x-.5)-.5)/fwidth(x);return 1.-clamp(f-w,0.,1.);}
void main(){vec2 p=(v-.5)*uR;vec3 c=uG;float l=length((v-uL)*vec2(uR.x/uR.y,1.));c*=1.10-.30*smoothstep(.05,1.25,l);
vec2 m=(p-uO)/uMM; vec2 gu=m*.021; vec3 k=texture2D(uG2,gu).rgb*.65+texture2D(uG2,gu.yx*1.73+.37).rgb*.35; float near=smoothstep(2.5,9.,uMM); c*=1.+uLine*((k.r-.5)*-.16+(k.g-.5)*.20+(k.b-.72)*.10)*mix(.55,1.,near);
vec2 pa=p-uA,ba=uB-uA;float t=clamp(dot(pa,ba)/max(dot(ba,ba),1.),0.,1.);float d=length(pa-ba*t)/uRad;float s=smoothstep(1.55,.35,d);c*=1.-uSh*s*(1.-uDark);
c*=mix(1.,.004,uDark);c+=(h(gl_FragCoord.xy)-.5)/170.*(1.-.85*uDark);gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}` };
const grey = () => { const t = new THREE.DataTexture(new Uint8Array([128, 128, 184, 255]), 1, 1); t.needsUpdate = true; return t; };
export class Stage {
  static async open(cv, { dial, strap } = {}) {
    if (!cv) return null; try { const [d] = await Promise.all([loadWatch(), fontsReady()]); return new Stage(cv, d, dial, strap); } catch (e) { console.warn('3D is off:', e.message); root.classList.add('no-gl'); return null; }
  }
  constructor(cv, d, dial, strap) {
    this.cv = cv; this.small = phone(); const r = this.r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); this.ratio = Math.min(devicePixelRatio, this.small ? 1.75 : 1.75); r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true; r.autoClear = false;
    const s = this.s = new THREE.Scene(); s.environment = studio(r); this.cam = new THREE.PerspectiveCamera(FOV, 1, 10, 1400);
    const L = this.key = new THREE.DirectionalLight('#fff6e6', 2); L.castShadow = true; L.shadow.mapSize.setScalar(this.small ? 1024 : 2048); Object.assign(L.shadow, { radius: 4, normalBias: 0.06, bias: -0.0006 }); s.add(L, L.target);
    this.bench = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...BENCH, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { uG: { value: new THREE.Color() }, uR: { value: new THREE.Vector2() }, uA: { value: new THREE.Vector2() }, uB: { value: new THREE.Vector2() }, uRad: { value: 100 }, uSh: { value: 0.4 }, uMM: { value: 10 }, uDark: { value: 0 }, uLine: { value: 1 }, uO: { value: new THREE.Vector2() }, uL: { value: new THREE.Vector2(0.3, 0.8) }, uG2: { value: grey() } } })); this.bench.frustumCulled = false; this.bench.renderOrder = -10; s.add(this.bench);
    this.w = new Watch(d, { small: this.small }); s.add(this.w.root); this.w.setInk(dialInk(this.small)); this.engrave(store.get('words', '')); new THREE.TextureLoader().load(new URL('../model/leather.webp', import.meta.url).href, t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; this.w.setLeather(t); this.bench.material.uniforms.uG2.value = t; this.dirty = true; });
    this.at = { ...BASE }; this.want = { ...BASE }; this.sec = 1000; this.rate = 1; this.amp = 0; this.ground = new THREE.Color('#c3d4c8'); this.gWant = new THREE.Color('#c3d4c8'); this.spin = 0; this.spinV = 0; this.ptr = [0, 0]; this.lamp = [0, 0]; this.q = new THREE.Vector3(); this.day = 36516; this.trip = 0; this.on = []; this.dirty = true; this.wear(dial ?? store.get('dial', 'marmalade'), strap);
    addEventListener('pointermove', e => { this.ptr = [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2]; }, { passive: true }); addEventListener('scroll', () => { this.dirty = true; }, { passive: true }); addEventListener('resize', () => this.size()); this.size();
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); root.classList.add('no-gl'); root.classList.remove('gl-on'); this.dead = true; });
  }
  size() { const w = this.cv.clientWidth, h = this.cv.clientHeight; if (w === this.W && Math.abs(h - this.H) < 90 && w < 800) return; this.W = w; this.H = h; this.r.setPixelRatio(this.ratio); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.dirty = true; }
  engrave(t) { this.words = t; this.w.setEngraving(backInk(t, this.small)); this.dirty = true; }
  wear(id, strap, hands, steel) { const d = this.dial = by(DIALS, id); this.w.setDial({ ...d, hands: hands || d.hands }); const s = by(STRAPS, strap || d.strap); this.w.leather = new THREE.Color(s.color); this.w.thread = new THREE.Color(s.thread); if (!this.worn) { this.worn = true; this.w.mats.leather.color.copy(this.w.leather); this.w.mats.thread.color.copy(this.w.thread); } if (steel) this.w.steel = new THREE.Color(steel); this.dirty = true; }
  floor(c) { this.gWant.set(c); if (!this.floored) { this.floored = true; this.ground.copy(this.gWant); } }
  /* where a point of the watch (mm) is on the screen, in px */
  px(x, y, z) { const v = this.q.set(x, y, z).applyMatrix4(this.w.root.matrixWorld).project(this.cam); return [(v.x * 0.5 + 0.5) * this.W, (0.5 - v.y * 0.5) * this.H]; }
  frame(dt, now) {
    const a = this.at, t = this.want, k = reduced ? 1 : 1 - Math.exp(-dt * 9); for (const n in BASE) a[n] = mix(a[n], t[n] ?? BASE[n], k); const w = this.w;
    /* the works */
    const goal = spring.stopped || this.frozen !== undefined ? 0 : 0.62 + 0.38 * Math.min(1, spring.full * 1.6); this.amp += (goal - this.amp) * (1 - Math.exp(-dt * (goal ? 1.6 : 0.8))); const d = new Date(), real = d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds() + d.getMilliseconds() / 1000; const was = Math.floor(this.sec * BEATS);
    if (goal) { this.rate = t.rate; if (!reduced) this.sec += dt * this.rate; this.trip = Math.min(1, this.trip + dt / 1.7); if (this.trip < 1) { const e = 1 - Math.pow(1 - this.trip, 3); let gap = ((real - this.from) % 43200 + 43200) % 43200; this.day = this.from + gap * e; } else this.day = real; } else { if (this.trip) { this.trip = 0; } this.from = this.day; }
    if (!goal && this.still === undefined) { const s = spring.stoppedAt; this.day = this.from = s ? s.getHours() * 3600 + s.getMinutes() * 60 + s.getSeconds() : 36516; } this.still = !goal; if (goal && this.from === undefined) { this.trip = 1; this.day = real; } if (this.frozen !== undefined) this.day = this.frozen;
    if (goal && sound.on && Math.floor(this.sec * BEATS) !== was) tick(was % 2 ? 4300 : 3700, 0.10); w.amp = this.amp; w.windTurn += ((winding.turns - w.windTurn) * (1 - Math.exp(-dt * 14))); w.crownTurn = -w.windTurn * 2.2; w.run(this.sec, this.day); w.dress(reduced ? 9 : dt); this.ground.lerp(this.gWant, reduced ? 1 : 1 - Math.exp(-dt * 6));
    /* the shot */
    if (!this.held) { this.spinV += -this.spin * dt * 26; this.spinV *= Math.exp(-dt * 5.5); this.spin += this.spinV * dt; } const ux = reduced ? 0 : this.ptr[0], uy = reduced ? 0 : this.ptr[1], calm = this.small ? 0 : 1; this.lamp[0] += (ux - this.lamp[0]) * (1 - Math.exp(-dt * 5)); this.lamp[1] += (uy - this.lamp[1]) * (1 - Math.exp(-dt * 5)); const [lx, ly] = this.lamp;
    const base = this.small ? Math.min(this.H, this.W * 1.62) : this.H, s = a.s * base / this.H, D = 40 / (2 * TAN * s), high = 2 * TAN * D, wide = high * this.cam.aspect; const R = w.root; R.rotation.set(a.rx - ly * 0.09 * calm, a.ry + lx * 0.13 * calm + this.spin, a.rz, 'YXZ'); R.position.set(0, 0, 0); R.updateMatrixWorld(); const c = this.q.set(a.px, a.py, a.pz).applyMatrix4(R.matrixWorld); R.position.set(-c.x, -c.y, -c.z); R.updateMatrixWorld();
    this.cam.position.set(-a.x * wide, -a.y * high, D); this.cam.rotation.set(0, 0, 0); this.cam.near = Math.max(4, D - 160); this.cam.far = D + 260; this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld();
    const f = R.matrixWorld.elements[10]; w.dark = a.dark; w.pose({ e: a.e, out: a.out, bare: a.bare, strap: a.strap, front: f });
    const dim = 1 - a.dark * 0.985; this.s.environmentIntensity = a.env * dim; const sweep = a.lamp; this.s.environmentRotation.set(-ly * (0.16 + 0.5 * sweep), lx * (0.22 + 0.95 * sweep), 0); this.key.intensity = 2 * dim * a.env; const span = Math.max(27, 27 + a.out * 55); this.key.position.set(-34 - lx * 40 * sweep, 60 + ly * 30 * sweep, 80); const sc = this.key.shadow.camera; if (Math.abs(sc.right - span) > 0.5) { sc.left = sc.bottom = -span; sc.right = sc.top = span; sc.near = 5; sc.far = 260; sc.updateProjectionMatrix(); }
    /* the bench under it */
    const u = this.bench.material.uniforms, dpr = this.r.getPixelRatio(), px = this.H / high * dpr; u.uG.value.copy(this.ground); u.uR.value.set(this.W * dpr, this.H * dpr); u.uMM.value = px; u.uDark.value = a.dark; u.uO.value.set(a.x * this.W * dpr, a.y * this.H * dpr); u.uL.value.set(0.3 + lx * 0.2 * sweep, 0.8 + ly * 0.2 * sweep);
    const end = z => { const v = this.q.set(0, 0, z).applyMatrix4(R.matrixWorld); return [(v.x + a.x * wide + 9) * px, (v.y + a.y * high - 13) * px]; }, reach = Math.max(a.e * 0.9, a.out * (1 - a.bare)) * 60; u.uA.value.set(...end(reach)); u.uB.value.set(...end(-reach - 4)); u.uRad.value = 24 * px; u.uSh.value = 0.42 * (1 - 0.45 * clamp(a.out)); for (const g of this.on) g(dt, now);
  }
  async run() {
    /* every part once, so nothing has to be prepared in the middle of a scroll */
    this.w.pose({ e: 1, out: 1 }); for (const n in this.w.p) this.w.p[n].visible = n !== 'mainspring'; this.w.dark = 1; for (const h of this.w.halo) h.visible = true; try { await this.r.compileAsync(this.s, this.cam); } catch (e) { /* it will compile on the way */ } for (const n in this.w.p) this.w.p[n].mesh.frustumCulled = false; this.r.render(this.s, this.cam); for (const n in this.w.p) this.w.p[n].mesh.frustumCulled = true; this.w.dark = 0;
    let last = performance.now(), lit = 0; const loop = now => { if (this.dead) return; requestAnimationFrame(loop); const ms = now - last; last = now; if (document.hidden || reduced && !this.dirty && lit > 2 && !winding.on) return; this.dirty = false; this.frame(Math.min(0.05, ms / 1000), now); this.r.clear(); this.r.render(this.s, this.cam); if (lit++ === 1) root.classList.add('gl-on'); this.tune(ms); }; requestAnimationFrame(loop);
  }
  /* slow phone: fewer pixels before fewer frames */
  tune(ms) { if (ms > 200) return; this.avg = mix(this.avg || 16, ms, 0.05); this.n = (this.n || 0) + 1; if (this.n > 70 && this.avg > 24 && this.ratio > 0.85) { this.ratio = Math.max(0.85, this.ratio * 0.84); this.n = 0; this.r.setPixelRatio(this.ratio); this.r.setSize(this.W, this.H, false); if (this.ratio < 1.1 && this.key.shadow.mapSize.x > 1024) { this.key.shadow.mapSize.setScalar(1024); this.key.shadow.map?.dispose(); this.key.shadow.map = null; } } }
  /* drag across to look round it; let go and it swings back */
  grab(el, turn = 0.006) { let id = null, x = 0; el.style.touchAction = 'pan-y'; el.addEventListener('pointerdown', e => { if (e.button || e.target.closest('a,button,input,label,select')) return; id = e.pointerId; x = e.clientX; }); el.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const dx = e.clientX - x; x = e.clientX; this.held = true; this.spin += dx * turn; this.spinV = dx * turn * 40; el.setPointerCapture(id); this.dirty = true; }); const up = e => { if (e.pointerId === id) { id = null; this.held = false; } }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); }
}
/* shots tied to the scroll: each key is [element, how far through it, shot] */
export function timeline(stage, keys) {
  let K = []; const lay = () => { K = keys().map(([el, at, shot]) => { const e = typeof el === 'string' ? $(el) : el, r = e.getBoundingClientRect(), top = r.top + scrollY; return [top + at * Math.max(0, r.height - innerHeight), { ...BASE, ...shot }]; }).sort((a, b) => a[0] - b[0]); }; lay(); addEventListener('resize', lay); addEventListener('load', lay); setTimeout(lay, 1200);
  stage.on.unshift(() => { const y = scrollY; let i = 0; while (i < K.length - 2 && y > K[i + 1][0]) i++; const [a, A] = K[i], [b, B] = K[Math.min(i + 1, K.length - 1)], t = clamp((y - a) / Math.max(1, b - a)), e = t * t * (3 - 2 * t); for (const n in BASE) stage.want[n] = mix(A[n], B[n], e); }); return lay;
}
