// Cloth under a low lamp. The light follows your hand and the weave stands up; press and the cloth is pulled along.
import { $, $$, onFrame, onScreen, kick, REDUCE, lerp, clamp } from './core.js';
import { DIMS } from './data.js';
async function rake(box, spots, o = {}) {
  let THREE; const cv = $('canvas', box); try { THREE = await import('../vendor/three.min.js'); } catch { return null; }
  let r; try { r = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true }); } catch { return null; }
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(0, 1, 1, 0, -2000, 2000), lamp = new THREE.PointLight('#ffe7c4', 1, 0, 0), amb = new THREE.AmbientLight(o.amb ? '#fff6ee' : '#cdb8e8', o.amb ?? .62), pic = (await import('./mag.js')).picture; scene.add(lamp, amb); let fit = false, W = 1, H = 1, seen = false, left = spots.length * 2; const at = { x: .3, y: .7, tx: .3, ty: .7, hot: 0 }, ready = [], P = { x: 0, y: 0, dx: 0, dy: 0, down: false };
  const m = spots.map(s => { const u = { uP: { value: new THREE.Vector2(9e3, 0) }, uD: { value: new THREE.Vector2() }, uR: { value: 200 } }, on = t => { ready.push(t); }, map = pic(`img/${s.id}.webp`, true, on, o.amb), n = pic(`img/${s.id}-n.webp`, false, on, o.amb); map.anisotropy = n.anisotropy = 4;
    const mat = new THREE.MeshStandardMaterial({ map, normalMap: n, normalScale: new THREE.Vector2(1.5, 1.5), alphaTest: .4, roughness: /satin|quilt|slip|boots|raincoat/.test(s.id) ? .32 : .8, transparent: true }); mat.onBeforeCompile = q => { Object.assign(q.uniforms, u); q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nuniform vec2 uP; uniform vec2 uD; uniform float uR;').replace('#include <begin_vertex>', 'vec3 transformed = position; vec2 wp = (modelMatrix * vec4(position, 1.)).xy; float f = exp(-dot(wp - uP, wp - uP) / (uR * uR)); vec2 off = uD * f; transformed.xy += off / vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz)); transformed.z += length(uD) * f * .5;'); };
    const g = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 28, 28), mat); scene.add(g); return { ...s, g, u, tilt: s.tilt || 0 }; });
  const place = () => { const b = box.getBoundingClientRect(); W = b.width; H = b.height; if (!W) return; r.setPixelRatio(Math.min(devicePixelRatio, W < 800 ? 1.5 : 1.75)); r.setSize(W, H, false); cam.right = W; cam.top = H; cam.updateProjectionMatrix(); for (const s of m) { const c = s.el.getBoundingClientRect(), k = s.fit ? Math.min(c.width / s.fit[0], c.height / s.fit[1]) : 0, w = k ? k * s.fit[0] : c.width, h = k ? k * s.fit[1] : c.height; s.g.position.set(c.left - b.left + c.width / 2, H - (c.top - b.top + c.height / 2), 0); s.g.scale.set(w, h, 1); s.g.rotation.z = s.tilt; s.u.uR.value = w * .3; } kick(); };
  new ResizeObserver(place).observe(box); place();
  const move = e => { const b = box.getBoundingClientRect(); at.tx = (e.clientX - b.left) / W; at.ty = 1 - (e.clientY - b.top) / H; at.hot = performance.now(); if (P.down) { P.dx = e.clientX - P.sx; P.dy = P.sy - e.clientY; } kick(); };
  box.addEventListener('pointermove', move); box.addEventListener('pointerdown', e => { move(e); P.down = true; P.sx = e.clientX; P.sy = e.clientY; P.x = at.tx * W; P.y = at.ty * H; P.dx = P.dy = 0; }); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) box.addEventListener(t, () => { P.down = false; });
  // one picture a frame, then the shader in the background: the page keeps moving meanwhile
  (async () => { const tick = () => new Promise(f => requestAnimationFrame(f)); while (left) { await tick(); const t = ready.shift(); if (t) { if (t.image) r.initTexture(t); left--; } } try { await r.compileAsync(scene, cam); } catch { /* compiled when seen */ } fit = true; box.classList.add('lit'); kick(); })();
  const D = new THREE.Vector2(), V = new THREE.Vector2(); onScreen(box, v => { seen = v; if (v) kick(); }, '0px');
  onFrame(now => {
    if (!seen || !fit) return false; if (!REDUCE && now - at.hot > 2600 && !P.down) { at.tx = .5 + Math.sin(now / 2300) * .46; at.ty = .55 + Math.cos(now / 1700) * .3; } at.x = lerp(at.x, at.tx, .12); at.y = lerp(at.y, at.ty, .12);
    const z = Math.min(W, H) * (o.z ?? .2); lamp.position.set(at.x * W, at.y * H, z); lamp.decay = 1.1; lamp.intensity = (o.power ?? 9) * Math.pow(z * 1.5, 1.1);
    const lim = 60, L = Math.hypot(P.dx, P.dy) || 1, k = P.down ? lim * Math.tanh(L / lim) / L : 0; V.x += ((P.down ? P.dx * k : 0) - D.x) * .2; V.y += ((P.down ? P.dy * k : 0) - D.y) * .2; V.multiplyScalar(.82); D.add(V); for (const s of m) { s.u.uP.value.set(P.x, P.y); s.u.uD.value.copy(D); }
    r.render(scene, cam); return !REDUCE || P.down || Math.abs(at.x - at.tx) > .002 || D.length() > .2;
  });
  return { m, place };
}
// six pinned swatches on the home page
export function swatches(box) { if (!box) return; let go = false; onScreen(box, v => { if (v && !go) { go = true; rake(box, $$('.sw', box).map((el, i) => ({ id: 'sw-' + el.dataset.sw, el: $('.sw-pic', el), tilt: [-.05, .04, -.03, .05, -.04, .03][i] })), innerWidth < 800 ? { z: .24, power: 5.2 } : { z: .24, power: 8 }); } }, '70% 0px'); }
// one piece, large, on its own page
export const lampOn = (box, id) => rake(box, [{ id, el: $('.lamp-spot', box), fit: DIMS[id] }], { amb: 1.7, z: .34, power: 3.4 });
