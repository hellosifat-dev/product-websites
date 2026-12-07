// A small 3D viewer: one renderer per stage, a shared render loop that only draws
// visible stages that changed, drag-to-turn that leaves vertical page scrolling alone,
// HTML labels projected from 3D anchor points, and a WebGL check with a fallback flag.
import * as THREE from '../vendor/three.min.js';
import { RoomEnvironment } from '../vendor/three.min.js';
import { buildModel, applyExplode, makeContactShadow, stepColours, syncEngraveColour } from './models.js';

export const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const smallScreen = () => window.innerWidth < 700;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch { return false; }
}

const viewers = [];
const hooks = [];
let materials = null, coloursMoving = false, running = false, last = 0;

export function watchColours(mats) { materials = mats; }
export function coloursChanged(instant) { coloursMoving = !instant; viewers.forEach(v => v.dirty = true); if (instant && materials) syncEngraveColour(materials); }
export function onFrame(fn) { hooks.push(fn); }

function loop(now) {
  if (!running) return;
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (coloursMoving && materials) { coloursMoving = stepColours(materials, dt); syncEngraveColour(materials); }
  for (const h of hooks) h(dt, now);
  for (const v of viewers) if (v.visible) v.frame(dt, now, coloursMoving);
  requestAnimationFrame(loop);
}
function start() { if (running || !viewers.length || document.hidden) return; running = true; last = performance.now(); requestAnimationFrame(loop); }
document.addEventListener('visibilitychange', () => { if (document.hidden) running = false; else start(); });

export class Viewer {
  constructor(stage, mats, opts = {}) {
    this.stage = stage;
    this.opts = opts;
    this.mats = mats;
    this.canvas = stage.querySelector('canvas');
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = opts.dark ? 1.05 : 1.0;
    this.renderer.setClearColor(0x000000, 0);

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = opts.dark ? 0.55 : 0.85;
    pmrem.dispose();

    const key = new THREE.DirectionalLight('#ffffff', opts.dark ? 1.6 : 1.5);
    key.position.set(3, 4, 5);
    const rim = new THREE.DirectionalLight(opts.dark ? '#b9a8ff' : '#ffffff', opts.dark ? 3.2 : 1.4);
    rim.position.set(-4, 2.5, -3.5);
    const rim2 = new THREE.DirectionalLight(opts.dark ? '#ffd2b8' : '#ffffff', opts.dark ? 1.6 : 0.4);
    rim2.position.set(4, 1, -4);
    this.scene.add(key, rim, rim2, new THREE.HemisphereLight('#ffffff', '#3a3550', opts.dark ? 0.35 : 0.45));

    this.camera = new THREE.PerspectiveCamera(28, 1, 0.1, 60);
    this.pivot = new THREE.Group();
    this.scene.add(this.pivot);
    this.setModel(opts.kind || 'one');

    this.baseYaw = opts.yaw ?? 0.55;
    this.yaw = 0; this.yawVel = 0; this.yawTarget = null; this.pitch = 0;
    this.explode = 0; this.explodeTarget = 0;
    this.sway = 0;
    this.visible = false;
    this.dirty = true;
    this.dragging = false;
    this.focus = null;

    this.tags = [...stage.querySelectorAll('[data-tag]')].map(el => ({ el, key: el.dataset.tag }));
    this.setupDrag();
    this.resize();
    new ResizeObserver(() => { this.resize(); this.dirty = true; }).observe(stage);
    new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; if (this.visible) this.dirty = true; }, { rootMargin: '80px' }).observe(stage);
    viewers.push(this);
    start();
  }

  setModel(kind) {
    if (this.model) this.pivot.remove(this.model.root, this.shadow);
    this.model = buildModel(this.mats, kind, { quality: smallScreen() ? 0.7 : 1 });
    const f = this.model.frame;
    this.model.root.position.y = f.y;
    this.pivot.add(this.model.root);
    this.shadow = makeContactShadow(kind === 'buds' ? 2.6 : 3.4, kind === 'buds' ? 1.3 : 1.6);
    this.shadow.position.y = f.shadowY;
    this.pivot.add(this.shadow);
    this.dirty = true;
  }

  resize() {
    const w = this.stage.clientWidth, h = this.stage.clientHeight;
    if (!w || !h) return;
    this.w = w; this.h = h;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, smallScreen() ? 1.5 : 2));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  // Turn smoothly to show a given yaw offset (used to face the engraving).
  turnTo(yaw) { this.yawTarget = yaw; this.dirty = true; }

  setupDrag() {
    const el = this.stage;
    let lastX = 0, lastY = 0, startX = 0, startY = 0, decided = false, id = null;
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      id = e.pointerId; lastX = startX = e.clientX; lastY = startY = e.clientY;
      decided = e.pointerType === 'mouse';
      this.dragging = true;
      this.yawTarget = null;
      if (e.pointerType === 'mouse') { el.setPointerCapture(id); el.classList.add('grabbing'); }
    });
    el.addEventListener('pointermove', (e) => {
      if (!this.dragging || e.pointerId !== id) return;
      if (!decided) {
        const dx = Math.abs(e.clientX - startX), dy = Math.abs(e.clientY - startY);
        if (dx + dy < 6) return;
        decided = true;
        if (dy >= dx) { this.dragging = false; return; } // vertical: let the page scroll
      }
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;
      this.yaw += dx * 0.009;
      this.yawVel = dx * 0.009;
      if (e.pointerType === 'mouse') this.pitch = clamp(this.pitch + dy * 0.004, -0.35, 0.4);
      this.dirty = true;
      el.classList.add('touched');
    });
    const end = (e) => {
      if (e.pointerId !== id) return;
      this.dragging = false; id = null;
      el.classList.remove('grabbing');
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }

  frame(dt, t, coloursMoving) {
    let animating = coloursMoving;
    const rm = reduceMotion.matches;
    if (this.yawTarget !== null) {
      // shortest way round
      let d = this.yawTarget - this.yaw;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      if (rm || Math.abs(d) < 0.002) { this.yaw += d; this.yawTarget = null; }
      else { this.yaw += d * (1 - Math.exp(-dt * 5)); animating = true; }
      this.yawVel = 0;
    }
    if (!this.dragging && Math.abs(this.yawVel) > 0.0002) {
      if (rm) this.yawVel = 0;
      this.yaw += this.yawVel;
      this.yawVel *= Math.pow(0.9, dt * 60);
      animating = true;
    }
    if (!this.dragging && Math.abs(this.pitch) > 0.001) {
      this.pitch *= Math.pow(0.96, dt * 60);
      animating = true;
    }
    if (this.opts.sway && !rm && this.yawTarget === null) {
      this.sway = Math.sin(t * 0.00035) * 0.28;
      animating = true;
    } else if (this.yawTarget !== null && Math.abs(this.sway) > 0.001) {
      this.sway *= Math.pow(0.9, dt * 60);
    }
    const target = this.explodeTarget;
    if (rm) this.explode = target;
    else if (Math.abs(this.explode - target) > 0.0005) {
      this.explode += (target - this.explode) * (1 - Math.exp(-dt * (this.opts.scroll ? 9 : 4.5)));
      animating = true;
    } else this.explode = target;

    if (!animating && !this.dirty) return;
    this.dirty = false;
    this.render();
  }

  render() {
    const e = this.explode;
    if (this.model.parts.length) applyExplode(this.model.parts, e);
    this.pivot.rotation.y = this.baseYaw + this.yaw + this.sway + (this.opts.scroll ? e * -0.12 : 0);
    this.pivot.rotation.x = this.pitch;
    this.shadow.material.opacity = 1 - e * 0.65;

    const f = this.model.frame;
    const a = this.camera.aspect;
    const halfH = f.halfH + e * 0.45, halfW = f.halfW + e * 0.35;
    const tan = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const dist = Math.max(halfH / tan, halfW / (tan * a)) * (this.opts.margin ?? 1.08);
    const ty = e * 0.3;
    this.camera.position.set(0, ty + dist * 0.16, dist);
    this.camera.lookAt(0, ty, 0);

    this.renderer.render(this.scene, this.camera);
    this.placeTags();
  }

  placeTags() {
    if (!this.tags.length) return;
    const show = smooth(0.45, 0.85, this.explode);
    const v = new THREE.Vector3();
    for (const t of this.tags) {
      const a = this.model.anchors[t.key];
      if (!a) continue;
      v.copy(a.point);
      a.obj.localToWorld(v);
      v.project(this.camera);
      const x = (v.x + 1) / 2 * this.w, y = (1 - v.y) / 2 * this.h;
      t.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      t.el.style.opacity = show.toFixed(3);
      t.el.classList.toggle('flip', x > this.w * 0.62);
      t.el.classList.toggle('on', this.focus === t.key);
    }
  }
}
