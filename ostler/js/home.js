// The home page: one bicycle, seven stops. Scroll walks the camera; every stop has something to do with your hands.
import { THREE, studio, shutter, floor, loop } from './room.js';
import { createBike, tube } from './bike.js';
import { PAINTS, STARTS, sum, pounds, toLink, saved } from './data.js';
import { $, $$, reduced, phone, clamp, lerp, smooth, ring, onShake, REEL } from './core.js';

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z), canvas = $('#scene'), stops = $$('[data-stop]');

/* camera and light for each stop. p camera, t target, yaw of the bicycle, colours of wall and floor */
const D = [
  { p: [-0.30, 0.66, 3.25], t: [-0.36, 0.56, 0], yaw: -0.52, wall: '#43204c', floor: '#4b2449', key: 120, hemi: 0.42, kc: '#ffdca6', ang: 0.27 },
  { p: [-0.28, 0.84, 5.10], t: [-0.28, 0.84, 0], yaw: 0, wall: '#e8b23c', floor: '#cf8d7c', key: 105, hemi: 1.0, kc: '#fff0da', ang: 0.5 },
  { p: [0.20, 0.64, 0.80], t: [0.335, 0.70, 0], yaw: 0, wall: '#2c1433', floor: '#2c1433', key: 46, hemi: 0.4, kc: '#b9a4ff', ang: 0.5 },
  { p: [-0.42, 0.76, 2.95], t: [-0.46, 0.62, 0], yaw: -0.30, wall: '#efb8a8', floor: '#c98a80', key: 105, hemi: 1.0, kc: '#fff3e4', ang: 0.5 },
  { p: [-0.66, 0.50, 1.78], t: [-0.62, 0.40, 0], yaw: 0.10, wall: '#6fa9cf', floor: '#5d7f9c', key: 110, hemi: 0.9, kc: '#fff3e4', ang: 0.5 },
  { p: [-0.40, 0.78, 3.50], t: [-0.46, 0.62, 0], yaw: -0.50, wall: '#e8b23c', floor: '#cf8d7c', key: 105, hemi: 1.0, kc: '#fff0da', ang: 0.5 },
  { p: [-0.10, 0.88, 4.60], t: [-0.30, 0.98, 0], yaw: -0.10, wall: '#e8b23c', floor: '#8a6a70', key: 80, hemi: 1.15, kc: '#ffd2a0', ang: 0.6 },
];
// phones: the bicycle stands in the upper part, the words on the floor below it
const P = [
  { p: [0.02, 0.85, 5.1], t: [0.02, 0.06, 0], yaw: -0.92 }, { p: [0.06, 1.0, 11.5], t: [0.06, -0.1, 0], yaw: 0 }, { p: [0.42, 0.56, 1.10], t: [0.42, 0.585, 0], yaw: 0 }, { p: [0.02, 0.85, 6.2], t: [0.02, -0.16, 0], yaw: -0.80 },
  { p: [-0.20, 0.36, 2.35], t: [-0.20, 0.06, 0], yaw: 0.08 }, { p: [0.02, 0.85, 6.4], t: [0.02, -0.14, 0], yaw: -0.80 }, { p: [0.06, 0.9, 7.6], t: [0.06, 0.60, 0], yaw: -0.10 },
];
const S = D.map((d, i) => (phone ? { ...d, ...P[i] } : d));

const PARTS = [ // the pieces we talk about when it is in the air
  ['wheelR', 'Back wheel', 'Thirty-two spokes, each tightened by ear. It should ring the same note all the way round.'], ['saddle', 'Saddle', 'Five millimetres of hide on a steel rail. It takes about three hundred miles to learn your shape.'], ['bars', 'Handlebars', 'Wrapped from the ends up, so the tape never peels under your palms.'],
  ['TT', 'Top tube', 'Half a millimetre thick in the middle and nearly twice that at the ends, where the heat goes.'], ['fork', 'Fork', 'Bent cold, round a curved block, by someone leaning on it. The curve is the suspension.'], ['crank', 'Crank', 'Made in Shropshire. The only big part we do not make, because they do it better.'], ['chain', 'Chain', 'A hundred and eight links. Replace it every two thousand miles and the rest lasts for decades.'], ['lamp', 'Lamp', 'Runs off the front wheel. There is no battery to forget.'],
];
const GEAR_NOTE = ['For walls', 'For steep hills', 'For hills', 'For headwinds', 'For towing', 'For town', 'For the flat', 'With the wind', 'For going down'];

export async function start() {
  await Promise.race([document.fonts.load('700 60px "Grenze Gotisch"'), new Promise((r) => setTimeout(r, 1200))]);
  const { renderer, scene, key, hemi } = studio(canvas, { phone }), cam = new THREE.PerspectiveCamera(30, 1, 0.05, 80), room = new THREE.Group(), door = shutter({ w: 11, h: 3.7 }), ground = floor(); scene.add(room, ground); room.add(door);
  let mine = { ...STARTS[0].cfg }; const bike = createBike(mine), B = bike.st; scene.add(bike.root); bike.still();
  const steelM = new THREE.MeshStandardMaterial({ color: '#4a2a50', roughness: 0.5, metalness: 0.4 }), box = (w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.receiveShadow = true; room.add(o); return o; };
  for (const s of [-1, 1]) box(0.14, 3.8, 0.16, s * 5.52, 1.9, -1.42, steelM); box(11.2, 1.4, 0.5, 0, 4.2, -1.3, steelM);

  /* dawn, outside */
  const out = new THREE.Group(); out.visible = false; scene.add(out); const flat = (c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false }), sky = new THREE.Mesh(new THREE.PlaneGeometry(110, 44), new THREE.ShaderMaterial({ toneMapped: false, depthWrite: false, uniforms: { a: { value: new THREE.Color('#f7c86a') }, b: { value: new THREE.Color('#f3a596') }, c: { value: new THREE.Color('#8f86c4') } }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 v; uniform vec3 a, b, c; void main(){ float y = (v.y - 0.5) * 3.4; vec3 k = mix(a, b, smoothstep(0.0, 0.42, y)); k = mix(k, c, smoothstep(0.3, 1.1, y)); gl_FragColor = vec4(k, 1.0); #include <colorspace_fragment>\n }'.replace(' #include', '\n#include') })); sky.position.set(0, 1.5, -40); out.add(sky);
  const sun = new THREE.Mesh(new THREE.CircleGeometry(2.1, 48), flat('#fff1c4')); sun.position.set(phone ? 2.2 : 6.5, 2.6, -39); out.add(sun);
  const hills = [[-34, '#b58ab0', 3.4, 60, 0.04, 1.0], [-22, '#a66f93', 2.0, 44, 0.10, 2.2], [-13, '#6f5a7a', 1.05, 30, 0.22, 3.4], [-7.5, '#4b6150', 0.50, 22, 0.42, 5.1]].map(([z, c, h, w, v, s]) => { const sh = new THREE.Shape(), f = (x) => h * (0.62 + 0.30 * Math.sin(x / w * 6.2832 * 2 + s) + 0.16 * Math.sin(x / w * 6.2832 * 5 + s * 3)); sh.moveTo(-w * 1.5, -3); for (let i = 0; i <= 150; i++) { const x = -w * 1.5 + i / 150 * w * 3; sh.lineTo(x, f(x)); } sh.lineTo(w * 1.5, -3); const g = new THREE.Group(), m = new THREE.Mesh(new THREE.ShapeGeometry(sh), flat(c)); g.add(m); if (z > -14) { const t = []; for (let i = 0; i < 9; i++) for (let k = -1; k < 2; k++) { const x = (i * 0.111 + 0.03 * ((i * 7) % 5)) * w - w / 2 + k * w, r = 0.16 + ((i * 13) % 7) * 0.03, o = new THREE.Mesh(new THREE.CircleGeometry(r * (z > -8 ? 0.75 : 1), 18), m.material); o.scale.y = 1.7; o.position.set(x, f(x) + r * 0.6, 0.01); t.push(o); } g.add(...t); } g.position.z = z; out.add(g); return { g, w, v }; });
  const poles = new THREE.Group(), poleM = flat('#3a1a45'); for (let i = -2; i <= 2; i++) { const x = i * 5.5; for (const [w, h, px, py] of [[0.045, 1.75, x, 0.87], [0.46, 0.035, x, 1.58], [0.32, 0.03, x, 1.42]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), poleM); m.position.set(px, py, 0); poles.add(m); } for (const y of [1.60, 1.44]) { const c = new THREE.QuadraticBezierCurve3(V(x, y), V(x + 2.75, y - 0.22), V(x + 5.5, y)); poles.add(new THREE.Mesh(new THREE.TubeGeometry(c, 18, 0.005, 4), poleM)); } } poles.position.z = -3.4; out.add(poles);
  const dash = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.9, 0.07).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#f3dfb6', roughness: 0.8 }), 16); dash.position.set(0, 0.004, 0.95); dash.frustumCulled = false; { const m = new THREE.Matrix4(); for (let i = 0; i < 16; i++) dash.setMatrixAt(i, m.makeTranslation((i - 8) * 2.2, 0, 0)); } out.add(dash);

  /* torch */
  const torch = new THREE.Group(); torch.visible = false; scene.add(torch); const fT = { value: 0 }, fP = { value: 0 }, flameMat = (c1, c2, k) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { t: fT, p: fP, c1: { value: new THREE.Color(c1) }, c2: { value: new THREE.Color(c2) } }, vertexShader: 'varying vec2 v; varying float n; uniform float t; void main(){ v = uv; vec3 q = position; float w = 1.0 - uv.y; q.xz += vec2(sin(t * 41.0 + q.y * 90.0), cos(t * 37.0 + q.y * 70.0)) * 0.0022 * (1.0 - w); vec3 nn = normalize(normalMatrix * normal); vec4 m = modelViewMatrix * vec4(q, 1.0); n = abs(dot(nn, normalize(-m.xyz))); gl_Position = projectionMatrix * m; }', fragmentShader: `varying vec2 v; varying float n; uniform vec3 c1, c2; uniform float p; void main(){ float a = pow(n, 1.6) * smoothstep(1.0, 0.25, v.y) * ${k.toFixed(2)} * p; gl_FragColor = vec4(mix(c1, c2, v.y), a); }` });
  const cone = (r, h, m) => { const g = new THREE.Mesh(new THREE.ConeGeometry(r, h, 24, 10, true).translate(0, h / 2, 0), m); torch.add(g); return g; }; cone(0.021, 0.165, flameMat('#5f9cff', '#ff8a3c', 0.7)); cone(0.007, 0.062, flameMat('#ffffff', '#9cc4ff', 1.6)); torch.add(new THREE.Mesh(tube(V(0, -0.15), V(0, -0.004), 0.0075, 0.0055, 16), new THREE.MeshStandardMaterial({ color: '#dca748', roughness: 0.2, metalness: 1 })));
  torch.quaternion.setFromUnitVectors(V(0, 1), V(-0.62, 0.62, -0.46).normalize()); const fire = new THREE.PointLight('#ff9a4a', 0, 1.6, 2); scene.add(fire);
  const F0 = bike.F, dir = F0.bb.clone().sub(F0.dt1).normalize(), jp = F0.dt1.clone().addScaledVector(dir, 0.047), bead = new THREE.Mesh(new THREE.TorusGeometry(0.0184, 0.0024, 10, 90), new THREE.MeshStandardMaterial({ color: '#e9a53a', roughness: 0.18, metalness: 1, emissive: '#ff8a20', emissiveIntensity: 0 })); bead.quaternion.setFromUnitVectors(V(0, 0, 1), dir); bead.rotateZ(-0.6); bead.position.copy(jp); bead.visible = false; scene.add(bead);
  const weld = { heat: 0, fill: 0, on: false, near: 0, auto: false, at: jp.clone().add(V(0.02, -0.02, 0.02)), done: false };

  /* ---- state ---- */
  const st = { k: 0, e: 0, kk: 0, yaw: 0, yawV: 0, yawT: 0, hand: null, w: 0, dist: 0, go: 0, bare: 0, ap: 0, tu: 0, lift: 0, steer: 0, look: 1 }, ptr = { x: 0.5, y: 0.5, in: false }, c1 = new THREE.Color(), c2 = new THREE.Color(), va = V(0, 0), vb = V(0, 0), ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(V(0, 0, 1), -0.018);
  const where = () => { const y = scrollY, vh = innerHeight; for (let i = stops.length - 1; i >= 0; i--) { const s = stops[i], t = s.offsetTop, h = s.offsetHeight; if (y >= t - 1 || i === 0) { const room = h - vh, q = y - t; if (q <= room) return [i, room > 0 ? clamp(q / room) : 0]; const f = (q - room) / vh; return i === stops.length - 1 ? [i, 1] : [i + clamp(f), f > 0.5 ? 0 : 1]; } } return [0, 0]; };

  let bareSteel = false; function dressFor(k) { const want = k > 1.5 && k < 2.6; if (want !== bareSteel) { bareSteel = want; bike.set(want ? { paint: 'steel', lug: 'steel' } : { paint: mine.paint, lug: mine.lug }, { instant: want || reduced }); B.word = !want; } }
  const ctr = {}; function centres() { const b = new THREE.Box3(); for (const [k, g] of Object.entries(bike.parts)) { b.setFromObject(g); if (!b.isEmpty()) ctr[k] = b.getCenter(V(0, 0)).sub(g.position); } } bike.root.updateMatrixWorld(true); centres();

  function step(dt, t) {
    const [k1, e1] = where(); st.k = k1; st.e = e1; const jump = Math.abs(st.k - st.kk) > 1.3; st.kk = jump || reduced ? st.k : st.kk + (st.k - st.kk) * (1 - Math.exp(-dt * 8)); const k = st.kk, i = Math.min(5, Math.floor(k)), f = smooth(k - i), a = S[i], b = S[i + 1], near = Math.round(k), E = near === Math.round(st.k) ? st.e : 0; dressFor(k);
    // camera
    const px = phone || reduced ? 0 : (ptr.x - 0.5), py = phone || reduced ? 0 : (ptr.y - 0.5), mix = (n) => lerp(a[n], b[n], f); va.set(...a.p).lerp(vb.set(...b.p), f); const pull = Math.sin(f * Math.PI) * (k > 1 && k < 3 ? 0.25 : 0.5); va.x += px * 0.10 * va.z / 3; va.y -= py * 0.05 * va.z / 3; va.z += pull; cam.position.copy(va); va.set(...a.t).lerp(vb.set(...b.t), f); cam.lookAt(va);
    // light and colour
    const wallOf = (n) => (n === 3 ? PAINTS[mine.paint].wall : S[n].wall), W = door.userData.u; c1.set(wallOf(i)).lerp(c2.set(wallOf(i + 1)), f); W.uCol.value.lerp(c1, jump || !dt ? 1 : 1 - Math.exp(-dt * 6)); ground.material.color.set(a.floor).lerp(c2.set(b.floor), f); key.intensity = mix('key') * st.look; hemi.intensity = mix('hemi') * (0.3 + 0.7 * st.look); key.color.set(a.kc).lerp(c2.set(b.kc), f); key.angle = mix('ang'); scene.environmentIntensity = lerp(i === 0 ? 0.55 : i === 2 ? 0.5 : 1, i + 1 === 2 ? 0.5 : 1, f);
    // taken apart
    const tA = k > 0.5 && k < 1.5 ? smooth(clamp((st.k < 1 ? 0 : E) * 1.7 + (st.held ?? 0))) : 0, ap = st.together ? 0 : tA; st.ap += (ap - st.ap) * (1 - Math.exp(-dt * 9)); st.tu += ((ap > 0.55 ? clamp((ap - 0.55) / 0.45) : 0) - st.tu) * (1 - Math.exp(-dt * 7)); if (reduced || !dt) { st.ap = ap; st.tu = clamp((ap - 0.55) / 0.45); } B.apart = st.ap; B.tubes = st.tu;
    const br = k > 1.45 && k < (phone ? 2.75 : 2.7) ? 1 : 0; st.bare += (br - st.bare) * (1 - Math.exp(-dt * 6)); if (reduced || !dt) st.bare = br; B.bare = st.bare < 0.002 ? 0 : st.bare;
    // hands
    st.yawV += ((st.hand === 'yaw' ? 0 : -(st.yaw - st.yawT)) * 16 - st.yawV * 6) * dt * (st.hand === 'yaw' ? 0 : 1); if (st.hand !== 'yaw') st.yaw += st.yawV * dt; bike.root.rotation.y = lerp(a.yaw, b.yaw, f) + st.yaw * (near === 0 || near === 3 || near === 5 ? 1 : 0);
    const steer = near === 0 && ptr.in && !phone ? clamp((ptr.x - 0.62) * -0.9, -0.5, 0.5) : near === 6 ? Math.sin(t * 1.1) * 0.02 : 0; st.steer += (steer - st.steer) * (1 - Math.exp(-dt * 4)); B.steer = reduced ? 0 : st.steer * (1 - B.bare);
    // pedalling
    if (near === 4) { if (st.hand !== 'pedal') st.w *= Math.exp(-dt * 0.35); if (st.hand !== 'pedal' && st.w < 0.02) st.w = 0; const turn = Math.max(0, st.w) * dt; if (st.hand !== 'pedal' && st.drive > 0) { st.drive -= dt; st.w += (7.3 - st.w) * (1 - Math.exp(-dt * 1.6)); } B.pedal += turn; B.roll += turn * bike.ratio(); } else st.w = 0;
    // out into the morning
    const lift = k > 5.15 ? smooth(clamp((k - 5.15) / 0.75)) : 0; door.userData.u.uLift.value = lift * 3.62; out.visible = lift > 0.001; st.go += ((k > 5.85 ? 1 : 0) - st.go) * (1 - Math.exp(-dt * 1.2)); if (k > 5.85 && !reduced) { const v = 3.6 * st.go * dt; st.dist += v; bike.ride(v); B.pedal += v / 0.342 / bike.ratio(); } else if (k < 5.6) st.dist = 0; if (reduced && k > 5.85) st.dist = 8;
    if (out.visible) { const d = st.dist; for (const h of hills) h.g.position.x = -((d * h.v) % h.w); poles.position.x = -((d * 0.8) % 5.5); dash.position.x = -(d % 2.2); dash.visible = d > 5.2; c2.set('#5b4a63'); ground.material.color.lerp(c2, clamp((d - 2) / 5)); } room.position.x = -st.dist; room.visible = st.dist < 13; bike.body.position.y = near === 6 && st.go > 0.05 ? Math.abs(Math.sin(st.dist * 2.1)) * 0.0022 : 0; 
    // flame
    const inWeld = k > 1.6 && k < 2.5; torch.visible = inWeld; bead.visible = k > 1.5 && k < 2.62; if (inWeld) welding(dt, t); else { fire.intensity = 0; hot(Math.max(0, weld.heat -= dt)); }
    bike.tick(dt); if (near === 1) tags(); renderer.render(scene, cam);
  }
  const hot = (v) => { for (const m of [bike.paint, bike.lugP]) m.userData.u.uHot.value.set(jp.x, jp.y, 0.012, v); };
  function welding(dt, t) {
    const aim = weld.auto ? va.copy(jp).add(V(0.012, -0.012, 0.016)) : weld.at; torch.position.lerp(aim, 1 - Math.exp(-dt * 14)); const d = torch.position.distanceTo(va.copy(jp).setZ(0.016)), lit = weld.on || weld.auto || (!phone && ptr.in), close = lit ? clamp(1.35 - d / 0.05) : 0; fP.value += ((lit ? 1 : 0.16) - fP.value) * (1 - Math.exp(-dt * 9)); fT.value = t; weld.near = close;
    weld.heat = clamp(weld.heat + (close > 0.1 ? close * 0.75 : -0.28) * dt); if (weld.heat > 0.72 && !weld.done && close > 0.1) weld.fill = clamp(weld.fill + dt * 0.42); fire.position.copy(torch.position).add(va.set(0.01, 0, 0.05)); fire.intensity = fP.value * (0.10 + 0.02 * Math.sin(t * 47)); hot(weld.heat * (weld.done ? 0.9 : 1));
    const idx = bead.geometry.index.count; bead.geometry.setDrawRange(0, Math.floor(weld.fill * idx / 3) * 3); bead.material.emissiveIntensity = weld.heat * 1.6;
    if (weld.fill >= 1 && !weld.done) { weld.done = true; weld.auto = false; say('#weld-say', 'Done. That joint will outlast both of us.'); $('#weld').textContent = 'Do another'; } else if (!weld.done && near(weld.heat, weld.last || 0)) { weld.last = weld.heat; say('#weld-say', weld.fill > 0.02 ? 'There it goes. Keep it moving.' : weld.heat > 0.45 ? 'Dull red. A little more.' : weld.heat > 0.1 ? 'Warming up.' : 'Bring the flame to the bright edge of the sleeve.'); }
  }
  const near = (a, b) => Math.abs(a - b) > 0.08, say = (s, t) => { const n = $(s); if (n.textContent !== t) n.textContent = t; };
  $('#weld').addEventListener('click', () => { if (weld.done) Object.assign(weld, { done: false, fill: 0, heat: 0.2, last: 0 }); weld.auto = true; $('#weld').textContent = 'Braze it for me'; });

  /* labels on the pieces in the air */
  const tagBox = $('#tags'), tagEls = PARTS.map(([id, name, note], i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'tag'; b.dataset.i = i; b.setAttribute('aria-pressed', 'false'); const s = document.createElement('span'); s.textContent = name; b.append(s); b.addEventListener('click', () => pick(i)); b.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && pick(i)); tagBox.append(b); return b; });
  function pick(i) { PARTS.forEach(([id], j) => { const g = bike.parts[id]; if (g) g.userData.poke = i === j ? 1 : 0; tagEls[j].setAttribute('aria-pressed', i === j); }); $('#part-name').textContent = PARTS[i][1]; $('#part-note').textContent = PARTS[i][2]; }
  function tags() { const w = canvas.clientWidth, h = canvas.clientHeight, on = st.ap > 0.75 && Math.abs(st.k - 1) < 0.35; tagBox.classList.toggle('on', on); if (!on) return; PARTS.forEach(([id], i) => { const g = bike.parts[id], c = ctr[id]; if (!g || !c) return; va.copy(g.position).add(c); va.z = 0; va.project(cam); tagEls[i].style.transform = `translate(${((va.x * 0.5 + 0.5) * w).toFixed(1)}px, ${((0.5 - va.y * 0.5) * h).toFixed(1)}px) translate(-22px, -50%)`; }); }
  $('#whole').addEventListener('click', (e) => { st.together = !st.together; e.currentTarget.textContent = st.together ? 'Take it apart' : 'Put it back together'; });

  /* paint */
  const keep = () => { saved.set(mine); for (const a of $$('[data-build]')) a.href = toLink(mine); };
  const colour = () => { const p = PAINTS[mine.paint]; $('#paint-name').textContent = p.name; document.documentElement.style.setProperty('--room', p.wall); for (const r of $$('#paints input')) r.checked = r.value === mine.paint; for (const r of $$('#lugs input')) r.checked = r.value === mine.lug; };
  $('#paints').addEventListener('change', (e) => { mine.paint = e.target.value; bike.set({ paint: mine.paint }, { instant: reduced }); colour(); keep(); }); $('#lugs').addEventListener('change', (e) => { mine.lug = e.target.value; bike.set({ lug: mine.lug }, { instant: reduced }); colour(); keep(); });

  /* gears */
  const lever = $('#gear'), speed = () => { const r = bike.ratio(), v = 70 * r * Math.PI * 2 * 0.342 * 60 / 1000; $('#kmh').textContent = v.toFixed(0); $('#gear-note').textContent = GEAR_NOTE[B.gear]; lever.setAttribute('aria-valuetext', `Gear ${B.gear + 1}, ${GEAR_NOTE[B.gear].toLowerCase()}`); $$('#notches i').forEach((n, i) => n.classList.toggle('on', i === B.gear)); };
  lever.addEventListener('input', () => { B.gear = +lever.value - 1; if (st.w < 2) st.w = 3; speed(); }); $('#pedal').addEventListener('click', () => { st.drive = 3.2; if (reduced) { B.pedal += 1; B.roll += bike.ratio(); } });

  /* four ways */
  const card = (s) => { $('#way-name').textContent = s.name; $('#way-for').textContent = s.for; $('#way-text').textContent = s.text; $('#way-price').textContent = `From ${pounds(s.price)}`; const t = sum(s.cfg); $('#way-kg').textContent = `${t.kg.toFixed(1)} kg, ${t.weeks} weeks to build`; for (const r of $$('#ways input')) r.checked = r.value === s.id; };
  const choose = (s) => { mine = { ...s.cfg }; bike.set(mine, { instant: reduced }); lever.max = B.cogs.length; lever.value = B.gear + 1; $('#lever').classList.toggle('one', B.cogs.length === 1); card(s); colour(); speed(); keep(); if (!reduced) st.yawV += 2.4; };
  $('#ways').addEventListener('change', (e) => choose(STARTS.find((s) => s.id === e.target.value)));

  /* pointer: turn it, pedal it, or hold the flame, depending on the stop */
  const world = (e) => { const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(ndc, cam); return ray.ray; };
  let last = null; const crankAngle = (e) => { va.copy(bike.F.bb).applyMatrix4(bike.root.matrixWorld).project(cam); const r = canvas.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - (0.5 - va.y * 0.5) * r.height, e.clientX - r.left - (va.x * 0.5 + 0.5) * r.width); };
  const flame = (e) => { if (world(e).intersectPlane(plane, va)) weld.at.copy(va); };
  addEventListener('pointermove', (e) => { ptr.x = e.clientX / innerWidth; ptr.y = e.clientY / innerHeight; ptr.in = e.pointerType === 'mouse'; const n = Math.round(st.k); if (n === 2 && (ptr.in || weld.on)) { if (!weld.auto) flame(e); } if (!last) return; const dx = e.clientX - last.x, dt = Math.max(8, e.timeStamp - last.t) / 1000; if (st.hand === 'yaw') { const a = dx / innerWidth * (phone ? 5 : 4.2); st.yaw += a; st.yawV = a / dt; } else if (st.hand === 'pedal') { const a = crankAngle(e); let d = a - last.a; d = Math.atan2(Math.sin(d), Math.cos(d)); last.a = a; if (d > 0) { B.pedal += d; B.roll += d * bike.ratio(); st.w = lerp(st.w, Math.min(14, d / dt), 0.35); } else B.pedal += d; } last.x = e.clientX; last.t = e.timeStamp; }, { passive: true });
  canvas.addEventListener('pointerdown', (e) => { const n = Math.round(st.k); last = { x: e.clientX, t: e.timeStamp, a: crankAngle(e) }; if (n === 2) { weld.on = true; weld.auto = false; flame(e); if (e.pointerType !== 'mouse') canvas.setPointerCapture(e.pointerId); } else if (n === 4) { st.hand = 'pedal'; st.drive = 0; } else if ([0, 3, 5].includes(n)) { st.hand = 'yaw'; st.yawV = 0; } else if (n === 6) ring(); canvas.classList.add('held'); });
  const up = () => { if (st.hand === 'yaw') { const full = Math.PI * 2; st.yawT = Math.round((st.yaw + st.yawV * 0.25) / full) * full; } st.hand = null; weld.on = false; last = null; canvas.classList.remove('held'); }; addEventListener('pointerup', up); addEventListener('pointercancel', up); document.addEventListener('mouseleave', () => { ptr.in = false; });
  onShake(() => { ring(); st.yawV += 3; });

  // lights: the hero has its own switch
  $('#lights').addEventListener('click', (e) => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', on); e.currentTarget.textContent = on ? 'Lights off' : 'Lights on'; S[0] = on ? { ...S[0], wall: '#e8b23c', floor: '#cf8d7c', hemi: 1, ang: 0.5, key: 105 } : { ...D[0], ...(phone ? P[0] : {}) }; stops[0].dataset.ink = on ? 'dark' : 'light'; });

  // let the touch that holds a flame stay on the flame
  canvas.addEventListener('touchmove', (e) => { if (weld.on && e.cancelable) e.preventDefault(); }, { passive: false });

  colour(); speed(); card(STARTS[0]); pick(3); for (const p of Object.values(bike.parts)) p.userData.poke = 0;
  const run = loop(renderer, canvas, (w, h) => { cam.aspect = w / h; cam.updateProjectionMatrix(); }, step, { phone });
  // upload everything before the shutter is up
  { const vis = []; scene.traverse((o) => { vis.push([o, o.visible]); o.visible = true; }); step(0, 0); vis.forEach(([o]) => { o.visible = true; }); try { await Promise.race([renderer.compileAsync(scene, cam), new Promise((r) => setTimeout(r, 2500))]); renderer.render(scene, cam); } catch { /* compiled on first use instead */ } vis.forEach(([o, v]) => { o.visible = v; }); }
  step(0, 0); if (reduced) { addEventListener('scroll', () => step(0, 0), { passive: true }); } run.start(); canvas.classList.add('ready'); document.documentElement.classList.add('gl');
  const api = { st, B, bike, weld, choose, pick, renderer, stops, set drive(v) { st.drive = v; } }; window.__ostler = api; if (REEL) reel(api); return api;
}

/* a hands-free tour for filming: index.html?reel */
async function reel(api) {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)), to = (y, ms) => new Promise((r) => { const a = scrollY, t0 = performance.now(), f = (t) => { const k = clamp((t - t0) / ms); scrollTo({ top: a + (y - a) * smooth(k), behavior: 'instant' }); k < 1 ? requestAnimationFrame(f) : r(); }; requestAnimationFrame(f); });
  const at = (i, e = 0) => { const s = api.stops[i]; return s.offsetTop + Math.max(0, s.offsetHeight - innerHeight) * e; };
  await wait(1600); api.st.yawV = 5; await wait(1800); await to(at(1, 0.9), 2600); for (const i of [0, 4, 2]) { api.pick(i); await wait(700); } await to(at(2, 0.3), 1900); $('#weld').click(); await wait(4200); await to(at(3, 0.3), 1700); for (const p of ['custard', 'plum', 'primer', 'sky']) { $(`#paints input[value=${p}]`).click(); await wait(1150); }
  await to(at(4, 0.3), 1600); $('#pedal').click(); await wait(900); for (const g of [3, 9, 6]) { $('#gear').value = g; $('#gear').dispatchEvent(new Event('input')); await wait(1000); } await to(at(5, 0.3), 1600); for (const s of [1, 2, 3, 0]) { api.choose(STARTS[s]); await wait(1500); } await to(at(6, 1), 2400); await wait(4000);
}
