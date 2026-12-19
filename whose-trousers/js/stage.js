// One renderer for the whole page. Each scene on the page is an ordinary canvas that it copies into,
// so scenes scroll with the page and only the ones on screen are drawn.
import * as THREE from '../vendor/three.min.js';
import { shared } from './person.js';
import { studio } from './real.js';
export { THREE };
export const phone = matchMedia('(max-width: 760px)').matches, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let R = null, raf = 0, last = 0, slow = 0; const views = new Set(); let cap = phone ? 1.5 : 1.75;
export const canGL = () => { if (R) return true; try { R = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { return false; } R.setPixelRatio(1); R.debug.checkShaderErrors = false; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.setClearColor(0, 0); return true; };
// on a phone there is no shadow pass: people carry their own contact shadow (person.js)
export function lights(scene, o = {}) {
  // one soft key from high on the left, the room fills the rest; tint is the colour of the walls bouncing back
  const tint = o.tint || [0.46, 0.31, 0.43], d = new THREE.DirectionalLight('#fff1e2', 2.6), a = new THREE.HemisphereLight(new THREE.Color(0.95, 0.93, 0.92), new THREE.Color(tint[0] * 0.9 + 0.1, tint[1] * 0.9 + 0.1, tint[2] * 0.9 + 0.1), 0.55), [x, y, z] = o.from || [-2.7, 3.5, 5.2]; scene.environment = studio(R); scene.environmentIntensity = 0.85;
  d.position.set(x, y, z); d.castShadow = !phone; d.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048); const c = d.shadow.camera, s = o.size || 1.6; c.left = -s; c.right = s; c.top = s; c.bottom = -s; c.near = 0.5; c.far = 14; d.shadow.normalBias = 0.02; d.shadow.bias = -0.0006; d.shadow.radius = 4; d.shadow.blurSamples = 12; d.target.position.set(...(o.at || [0, 0.9, 0])); scene.add(d, d.target, a); return { d, a };
}
export function view(canvas, o) {     // o: { scene, camera, tick(t, dt, view), px }
  const v = { canvas, cx: canvas.getContext('2d'), on: false, w: 0, h: 0, k: 1, t: 0, dirty: 3, ready: false, ...o }; views.add(v);
  // build the shaders in the background before the first picture, so the page does not stop while they compile
  // and send the pictures to the graphics card one at a time, a frame apart, instead of all in the first frame
  const warm = async () => { try { if (R.compileAsync) await R.compileAsync(v.scene, v.camera); } catch (e) { /* drawn the slow way */ } const ts = new Set(); v.scene.traverse((o) => { for (const m of [].concat(o.material || [])) for (const k in m) if (m[k] && m[k].isTexture && !m[k].sent && !m[k].isRenderTargetTexture) ts.add(m[k]); }); for (const t of ts) { t.sent = 1; R.initTexture(t); await new Promise((r) => setTimeout(r, 0)); }
    // one picture one pixel big: the graphics card finishes linking every shader, shadows included, now and not on the first real frame
    try { R.setViewport(0, 0, 1, 1); R.setScissor(0, 0, 1, 1); R.setScissorTest(true); R.render(v.scene, v.camera); } catch (e) { /* drawn the slow way */ } v.ready = true; v.dirty = 3; go(); }; v.warm = warm; setTimeout(warm, 0);
  v.fit = () => { const k = Math.min(devicePixelRatio || 1, cap) * (o.scale || 1), w = Math.max(2, Math.round(canvas.clientWidth * k)), h = Math.max(2, Math.round(canvas.clientHeight * k)); if (w !== canvas.width || h !== canvas.height) { canvas.width = w; canvas.height = h; } v.w = w; v.h = h; v.k = k; v.cw = canvas.clientWidth; v.ch = canvas.clientHeight; if (v.camera.isPerspectiveCamera) { v.camera.aspect = w / h; v.camera.updateProjectionMatrix(); } o.resize?.(v); v.dirty = 3; };
  new ResizeObserver(v.fit).observe(canvas); new IntersectionObserver((e) => { v.on = e.at(-1).isIntersecting; if (v.on) { v.dirty = 3; go(); } }, { rootMargin: '6%' }).observe(canvas); v.fit(); return v;
}
export function draw(v) {
  const s = R.getSize(new THREE.Vector2()); if (s.x < v.w || s.y < v.h) { R.setSize(Math.max(s.x, v.w), Math.max(s.y, v.h), false); s.set(R.domElement.width, R.domElement.height); }
  R.setViewport(0, 0, v.w, v.h); R.setScissor(0, 0, v.w, v.h); R.setScissorTest(true); shared.uH.value = v.h; shared.uPx.value = (v.px || (phone ? 1.7 : 2.1)) * v.k; R.clear(); R.render(v.scene, v.camera);
  v.cx.clearRect(0, 0, v.w, v.h); v.cx.drawImage(R.domElement, 0, s.y - v.h, v.w, v.h, 0, 0, v.w, v.h); v.drawn = true;
}
function frame(now) {
  raf = 0; const dt = Math.min(0.1, (now - last) / 1000 || 0.016); last = now; let any = false;
  for (const v of views) if (v.on) { any = true; if (!v.ready) continue; v.t += dt; v.tick?.(v.t, dt, v); if (!calm || v.dirty > 0 || v.live) { if (v.half && phone && v.dirty <= 0 && (v.n = (v.n || 0) + 1) % 2) continue; draw(v); v.dirty--; } }   // half: a crowd standing idle on a phone is drawn every other frame, until someone touches it
  if (dt > 0.03 && dt < 0.09) slow++; else slow = Math.max(0, slow - 0.6); if (slow > 50 && cap > 0.9) { slow = 0; cap = Math.max(0.9, cap - 0.25); views.forEach((v) => v.fit()); }
  if (any && !document.hidden) raf = requestAnimationFrame(frame);
}
// resolves once every scene made so far has its shaders built and its pictures on the graphics card
export const allReady = () => new Promise((r) => { const k = () => ([...views].every((v) => v.ready) ? r() : setTimeout(k, 60)); k(); });
export const go = () => { if (!raf && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
document.addEventListener('visibilitychange', go);
// the round stage people stand on
export function disc(r, col, side, h = 0.12) { const g = new THREE.Group(), top = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 96), [new THREE.MeshStandardMaterial({ color: side, roughness: 0.55 }), new THREE.MeshStandardMaterial({ color: col, roughness: 0.62 }), new THREE.MeshStandardMaterial({ color: side, roughness: 0.55 })]); top.position.y = -h / 2; top.receiveShadow = true; g.add(top); g.top = top; const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.006, 8, 160), new THREE.MeshStandardMaterial({ color: '#b9b2aa', roughness: 0.3, metalness: 1 })); ring.rotation.x = Math.PI / 2; g.add(ring); return g; }
// renders a scene once at a given size and hands back a 2D canvas with the picture: for things that never move
export function bake(scene, camera, w, h) {
  if (!canGL()) return null; let s = R.getSize(new THREE.Vector2()); if (s.x < w || s.y < h) { R.setSize(Math.max(s.x, w), Math.max(s.y, h), false); }
  const H = R.domElement.height; R.setViewport(0, 0, w, h); R.setScissor(0, 0, w, h); R.setScissorTest(true); R.clear(); R.render(scene, camera);
  const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(R.domElement, 0, H - h, w, h, 0, 0, w, h); return c;
}
export const send = (t) => { if (R) R.initTexture(t); };
