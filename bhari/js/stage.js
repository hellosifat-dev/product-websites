// One garment on one hook in front of one wall. Product page, print studio, shop cards and the 404 page.
import * as THREE from '../vendor/three.min.js';
import { Garment } from './cloth.js';
import { wallMat } from './roof.js';
import { DYES } from './data.js';
import { art, chest } from './art.js';
const { clamp, lerp } = THREE.MathUtils, TAU = Math.PI * 2;

// the day: light colour, strength, height and side, then what is left of the sky
const DAY = [
  [0, '#ffb27a', 2.6, 0.9, -3.4, '#8f8fb8', '#54404a', 0.55], [0.22, '#ffe6c2', 3.7, 2.0, -2.2, '#cfe3ea', '#6d6a5c', 0.85], [0.42, '#fff4e2', 4.0, 2.9, -1.2, '#d8ecec', '#77776a', 0.95],
  [0.68, '#ffcf94', 3.7, 1.7, 2.3, '#c9c4d8', '#6b5448', 0.7], [0.84, '#ff8d52', 2.9, 0.8, 3.3, '#8577a8', '#4a3040', 0.5], [0.93, '#8797d8', 0.7, 1.9, 1.4, '#5565a0', '#22223c', 0.8], [1, '#7f93da', 0.9, 2.4, 1.4, '#4a5c9c', '#1b1f3a', 0.8],
];
export const inkOf = (g, dye) => (g.glow ? '#c8f59a' : ['bone', 'mustard', 'khaki', 'sky'].includes(dye) ? '#15181a' : '#f4eedd');
const specOf = (g, dye) => ({ cut: g.cut, body: DYES[dye].hex, sleeve: g.sleeve, trim: g.trim, cord: g.cord, lining: g.sleeve || (g.cut.shell ? '#cfc7b2' : DYES[dye].hex), gsm: g.gsm });
export function dress(it, g, dye) { it.print({ front: g.cut.zip || g.cut.placket ? null : chest(g.art), back: art(g.art), ink: inkOf(g, dye), rectF: g.id === 'tee-260' ? [0, -0.24, 0.3, 0.15] : g.cut.hood ? [0.112, -0.205, 0.13, 0.065] : [0, -0.235, 0.18, 0.09] }); }

export function createStage(canvas, { wall = '#94cbb0', phone = false, reduced = false, zoom = 1, shift = 0, drag = true, y = 0 } = {}) {
  const box = canvas.parentElement, renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.debug.checkShaderErrors = false; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 0.1, 30);
  const hemi = new THREE.HemisphereLight('#fff', '#888', 1), sun = new THREE.SpotLight('#fff', 3, 0, 0.36, 0.3, 0); sun.castShadow = true; sun.shadow.mapSize.setScalar(phone ? 1024 : 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.005; sun.shadow.radius = 2.4; sun.shadow.camera.near = 1; sun.shadow.camera.far = 12; scene.add(hemi, sun, sun.target);
  const wm = wallMat({ color: wall, under: '#ded5c2' }), wallM = new THREE.Mesh(new THREE.PlaneGeometry(9, 6), wm); wallM.position.set(0, -0.6, -0.72); wallM.receiveShadow = true; scene.add(wallM);
  const along = (hex) => { wm.userData.u.uOff.value = (parseInt(hex.slice(1), 16) % 97) * 1.37; }; along(wall); // every colour is another stretch of wall
  // the line, sagging where the garment hangs
  const rc = document.createElement('canvas'); rc.width = rc.height = 32; { const x = rc.getContext('2d'); x.fillStyle = '#e8e1cd'; x.fillRect(0, 0, 32, 32); x.strokeStyle = '#8f8871'; x.lineWidth = 5; for (let i = -1; i < 3; i++) { x.beginPath(); x.moveTo(i * 16, 32); x.lineTo(i * 16 + 32, 0); x.stroke(); } } const rt = new THREE.CanvasTexture(rc); rt.wrapS = rt.wrapT = THREE.RepeatWrapping; rt.repeat.set(160, 1); rt.colorSpace = THREE.SRGBColorSpace;
  const rope = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([-4.5, -2.5, -1, 0, 1, 2.5, 4.5].map((x) => new THREE.Vector3(x, 0.003 + Math.abs(x) * 0.052, 0))), 90, 0.0075, 6), new THREE.MeshStandardMaterial({ map: rt, roughness: 0.9 })); rope.castShadow = true; scene.add(rope);
  const st = { day: 0.38, dayTo: 0.38, gust: 0, rev: 1, running: false, seen: true, dpr: Math.min(devicePixelRatio || 1, phone ? 1.5 : 1.75) }; let g = null, good = null, raf = 0, last = 0, T = 0, dirty = true, slow = 0, frames = 0;
  const cA = new THREE.Color(), cB = new THREE.Color();
  function light() {
    const v = st.day; let i = 0; while (i < DAY.length - 2 && v > DAY[i + 1][0]) i++; const a = DAY[i], b = DAY[i + 1], t = clamp((v - a[0]) / (b[0] - a[0]), 0, 1);
    sun.color.copy(cA.set(a[1]).lerp(cB.set(b[1]), t)); sun.intensity = lerp(a[2], b[2], t); sun.position.set(lerp(a[4], b[4], t), lerp(a[3], b[3], t), 4.6); sun.target.position.set(0, -0.6, -0.3);
    hemi.color.copy(cA.set(a[5]).lerp(cB.set(b[5]), t)); hemi.groundColor.copy(cA.set(a[6]).lerp(cB.set(b[6]), t)); hemi.intensity = lerp(a[7], b[7], t) * 1.5;
    if (g && good?.glow) g.u.uGlow.value = 0.18 + 1.5 * THREE.MathUtils.smoothstep(v, 0.8, 0.96);
  }
  function size() { const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; renderer.setPixelRatio(st.dpr); renderer.setSize(w, h, false); cam.aspect = w / h; frame(); dirty = true; }
  function frame() { const hood = good?.cut.hood, cy = (hood ? -0.63 : -0.5) + y, H = (hood ? 1.34 : 1.2) / zoom, W = 1.16 / zoom, tan = Math.tan(13 * Math.PI / 180), d = Math.max(H / 2 / tan, W / 2 / tan / cam.aspect); cam.position.set(0, cy + 0.06, d); cam.lookAt(0, cy, 0); cam.setViewOffset(1000, 1000, shift * 1000, 0, 1000, 1000); if (!shift) cam.clearViewOffset(); cam.updateProjectionMatrix(); }
  function step(dt, t) {
    st.day += (st.dayTo - st.day) * (1 - Math.exp(-dt * 6)); st.gust *= Math.exp(-dt * 1.1); light();
    if (!g) return; const ease = reduced ? 0 : Math.max(0, Math.sin(t * 0.5) * Math.sin(t * 0.21 + 1)) ** 2; g.wind.set(0.15 + ease * 0.9 + st.gust * 5.5, 0, 0.25 + ease * 1.0 + st.gust * 3.2); g.u.uRev.value = st.rev; g.step(dt, t);
  }
  function tick(now) { raf = requestAnimationFrame(tick); const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; T += dt; step(dt, T); renderer.render(scene, cam); if (++frames > 40) { slow = slow * 0.95 + dt * 0.05; if (slow > 0.021 && frames > 120 && st.dpr > 0.8) { st.dpr = Math.max(0.8, st.dpr * 0.85); frames = 0; slow = 0; size(); } } }
  const start = () => { if (st.running || reduced) { if (reduced) api.still(2); return; } st.running = true; last = performance.now(); raf = requestAnimationFrame(tick); }, halt = () => { st.running = false; cancelAnimationFrame(raf); };
  const cache = new Map();
  const api = {
    st, cam, scene, get g() { return g; }, get good() { return good; },
    // hang something up; keeps what was sewn before
    hang(next, dye = next.dyes[0], { printed = true } = {}) {
      const key = JSON.stringify(next.cut); let it = cache.get(key); if (g && g !== it) g.group.visible = false;
      if (!it) { it = new Garment(specOf(next, dye)); cache.set(key, it); scene.add(it.group); it.place(0, 0, 0); it.rest(); }
      const old = g; g = it; good = next; g.group.visible = true; g.gsm = next.gsm; const s = specOf(next, dye); g.paint({ body: s.body, sleeve: s.sleeve || null, trim: s.trim || null, lining: s.lining, cord: s.cord || '#f1ece0' }); g.u.uGlow.value = 0; if (printed) dress(g, next, dye); frame();
      if (old && old !== g) { g.yaw = old.yaw; g.yawTo = old.yawTo; } g.rest(); g.vr = reduced ? 0 : 1.6; return g.done.then(() => { if (reduced || !st.running) api.still(reduced ? 30 : 2); return g; });
    },
    dye(key) { const s = specOf(good, key); g.paint({ body: s.body, lining: good.sleeve || good.cut.shell ? undefined : s.lining }, !reduced); if (good.art) { const c = inkOf(good, key); if (api.ownInk) return; g.print({ ink: c }); } if (reduced) { g.paint({ body: s.body }); api.still(2); } },
    size(scale) { if (g) { g.size = scale; g.vr += reduced ? 0 : 0.5; if (reduced) { g.rest(); api.still(2); } } },
    turn(back) { if (!g) return; g.yawTo = Math.round(g.yaw / TAU) * TAU + (back ? Math.PI : 0); if (reduced) { g.yaw = g.yawTo; g.rest(); api.still(2); } },
    get back() { return g ? Math.cos(g.yawTo) < 0 : false; },
    gust() { if (reduced || !g) return; st.gust = 1.15; g.push(5, 3, 0.8, -0.1); }, day(v) { st.dayTo = v; if (reduced) { st.day = v; api.still(2); } },
    still(n = 2) { for (let i = 0; i < n; i++) step(1 / 60, T += 1 / 60); renderer.render(scene, cam); }, start, halt, size_: size, wall(hex) { along(hex); wm.userData.u.uC.value.set(hex); },
    pixels: () => canvas.toDataURL('image/jpeg', 0.9), dispose() { halt(); ro.disconnect(); cache.forEach((c) => c.dispose()); renderer.dispose(); },
  };
  const ro = new ResizeObserver(size); ro.observe(box); size(); light();
  // only draw while it can be seen
  new IntersectionObserver((e) => { st.seen = e[0].isIntersecting; st.seen && !document.hidden ? start() : halt(); }).observe(canvas); document.addEventListener('visibilitychange', () => (document.hidden || !st.seen ? halt() : start()));
  if (drag) {
    let id = null, x0 = 0, y0 = 0, lx = 0, v = 0, turning = false, hit = 0;
    canvas.addEventListener('pointerdown', (e) => { if (!g) return; id = e.pointerId; x0 = lx = e.clientX; y0 = e.clientY; v = 0; turning = e.pointerType === 'mouse'; hit = (e.offsetY / box.clientHeight); if (turning) canvas.setPointerCapture(id); });
    canvas.addEventListener('pointermove', (e) => {
      if (id === null) { if (g && e.pointerType === 'mouse' && !reduced) { const k = clamp(e.movementX, -30, 30); if (Math.abs(k) > 3) g.push(k * 0.035, 0, clamp((e.offsetY / box.clientHeight - 0.3) * 1.6, 0.2, 1), e.offsetX / box.clientWidth - 0.5); } return; }
      if (e.pointerId !== id) return; if (!turning && Math.abs(e.clientX - x0) > 8 && Math.abs(e.clientX - x0) > Math.abs(e.clientY - y0)) { turning = true; canvas.setPointerCapture(id); } if (!turning) return;
      const dx = e.clientX - lx; lx = e.clientX; v = v * 0.6 + dx * 0.4; g.yaw += dx / box.clientWidth * 4.4; g.yawTo = g.yaw; g.vy = 0; if (hit > 0.5) g.push(dx * 0.03, 0, 0.9, 0); if (reduced) { g.rest(); api.still(1); }
    });
    const up = (e) => { if (e.pointerId !== id) return; id = null; if (!turning) return; const aim = g.yaw + v * 0.05; g.yawTo = Math.round(aim / Math.PI) * Math.PI; g.vy = v * 0.18; if (reduced) { g.yaw = g.yawTo; g.rest(); api.still(1); } api.onturn?.(api.back); };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  }
  return api;
}
