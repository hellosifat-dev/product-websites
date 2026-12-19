// The workshop: light to reflect, a floor, and the roller shutter that is the back wall of every scene.
import * as THREE from '../vendor/three.min.js';
import { REEL } from './core.js';
export { THREE };

export function studio(canvas, { phone = false, shadow = 2048, alpha = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.debug.checkShaderErrors = false; const scene = new THREE.Scene();
  // what chrome sees: two strip lights, a warm window, a plum floor
  const env = new THREE.Scene(), glow = (w, h, d, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); env.add(m); };
  const room = new THREE.Mesh(new THREE.BoxGeometry(12, 7, 12), new THREE.MeshBasicMaterial({ color: '#8b6a76', side: THREE.BackSide })); room.position.y = 2; env.add(room); glow(12, 0.1, 12, 0, -1.4, 0, '#3a2038', 1); glow(8, 0.1, 0.5, 0, 5, 1.6, '#fff2dc', 16); glow(8, 0.1, 0.5, 0, 5, -2.2, '#fff2dc', 9); glow(0.1, 3.2, 3.6, 5.8, 2.2, 1.5, '#ffd9a0', 6); glow(0.1, 3, 2.4, -5.8, 2, 2, '#bcdcf2', 5); glow(5, 2.2, 0.1, 0, 1.6, 5.8, '#ffe9cf', 2.6);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, 0.02).texture; pm.dispose(); env.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  const key = new THREE.SpotLight('#fff3e0', 130, 0, 0.42, 0.55, 2); key.position.set(1.6, 4.4, 3.4); key.target.position.set(0.05, 0.4, 0); key.castShadow = true; key.shadow.mapSize.set(phone ? 1024 : shadow, phone ? 1024 : shadow); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.006; key.shadow.radius = 3.5; key.shadow.camera.near = 2; key.shadow.camera.far = 9; const hemi = new THREE.HemisphereLight('#fff6e8', '#b98a80', 0.7); key.map = panes(); scene.add(key, key.target, hemi);
  return { renderer, scene, key, hemi };
}

/* pictures of surfaces, read off the main thread */
const PIC = new Map(); export const fresh = { n: 0 }; export const flat1 = (v) => { const t = new THREE.DataTexture(new Uint8Array(v), 1, 1); t.needsUpdate = true; return t; };
export function pic(name, { srgb = false, w = 0, wrap = true } = {}) {
  if (!PIC.has(name)) PIC.set(name, (async () => { const b = await (await fetch(new URL(`../tex/${name}.webp`, import.meta.url))).blob(), o = { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }, im = await createImageBitmap(b, w ? { ...o, resizeWidth: w, resizeQuality: 'high' } : o), t = new THREE.Texture(im); t.flipY = false; t.wrapS = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.wrapT = srgb ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; fresh.n++; return t; })());
  return PIC.get(name);
}

/* daylight through the glazing bars of an arch window, for the lamp to throw */
export function panes() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#b4aca6'; x.fillRect(0, 0, 256, 256); x.filter = 'blur(3.5px)'; x.save(); x.translate(128, 128); x.rotate(-0.16); x.transform(1, 0, -0.22, 1, 0, 0); x.beginPath(); x.moveTo(-92, 120); x.lineTo(-92, -20); x.arc(0, -20, 92, Math.PI, 0); x.lineTo(92, 120); x.closePath(); x.fillStyle = '#fff'; x.fill(); x.strokeStyle = '#b4aca6'; x.lineWidth = 6; for (const a of [-46, 0, 46]) { x.beginPath(); x.moveTo(a, -120); x.lineTo(a, 130); x.stroke(); } for (const a of [-66, -20, 26, 72]) { x.beginPath(); x.moveTo(-100, a); x.lineTo(100, a); x.stroke(); } x.restore(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* a steel roller shutter: curled laths, old paint, dents, and a bar along the bottom. It rolls up into its box */
export function shutter({ w = 9, h = 3.6, z = -1.5, x = 0.05 } = {}) {
  const u = { uCol: { value: new THREE.Color('#f2d27a') }, uLift: { value: 0 }, uH: { value: h }, uOld: { value: flat1([160, 0, 128, 255]) } }, mat = new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.5, metalness: 0.0, envMapIntensity: 0.42 });
  pic('shut').then((t) => { u.uOld.value = t; });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position.xy;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vP; uniform vec3 uCol; uniform float uLift, uH; uniform sampler2D uOld;\nconst float LATH = 0.078; float r1(float n){ return fract(sin(n * 91.7) * 43758.5); }')
      .replace('#include <color_fragment>', `float up = vP.y + uH * 0.5; if (up < uLift) discard; float yy = up - uLift + 0.02, id = floor(yy / LATH), sl = fract(yy / LATH), px = fwidth(yy / LATH);
        vec2 q = vec2(vP.x + (r1(id) - 0.5) * 0.5, yy); vec3 o1 = texture2D(uOld, q / vec2(3.1, 3.1)).rgb, o2 = texture2D(uOld, q / vec2(7.3, 5.9) + vec2(r1(id + 9.0) * 0.02, 0.31)).rgb;
        float lip = smoothstep(0.0, 0.05 + px, sl) * smoothstep(1.0, 0.93 - px, sl), hollow = smoothstep(0.0, 0.22, sl) * smoothstep(1.0, 0.80, sl); float dirt = clamp(o1.r * 0.55 + o2.r * 0.55, 0.0, 1.2);
        diffuseColor.rgb = uCol * mix(0.30, 1.0, lip) * mix(0.80, 1.0, hollow) * (0.965 + 0.07 * r1(id + 3.0)) * mix(0.74, 1.10, dirt) * (1.0 - 0.28 * exp(-yy * 3.2)); float lum = dot(uCol, vec3(0.3, 0.6, 0.1));
        float chip = o1.g * step(0.35, r1(id + 5.0)) * lip; diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.20, 0.17, 0.16), vec3(0.36, 0.34, 0.33), o2.r) * (0.35 + lum), chip * 0.5);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(roughness + (0.62 - dirt) * 0.5 + 0.25 * (1.0 - lip), 0.28, 1.0);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float c = sl * 2.0 - 1.0, b = c * abs(c) * 0.62 + c * 0.16; vec2 e = vec2(0.035, 0.0); vec2 k = vec2(vP.x, yy) / 2.3; float d0 = texture2D(uOld, k).b; vec2 dn = vec2(texture2D(uOld, k + e.xy).b - d0, texture2D(uOld, k + e.yx).b - d0) * 0.16; normal = normalize(normal + (viewMatrix * vec4(-dn.x * 1.5, b * smoothstep(0.9, 0.3, px) - dn.y * 1.5, 0.0, 0.0)).xyz); }`);
  };
  const g = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.y = h / 2; m.receiveShadow = true; const steel = new THREE.MeshStandardMaterial({ color: '#57505a', roughness: 0.42, metalness: 0.85 }), foot = new THREE.MeshStandardMaterial({ roughness: 0.5, envMapIntensity: 0.42 }), rubber = new THREE.MeshStandardMaterial({ color: '#4b3d42', roughness: 0.9 }), bar = new THREE.Group(), put = (gg, mm, X, Y, Z) => { const o = new THREE.Mesh(gg, mm); o.position.set(X, Y, Z); o.castShadow = o.receiveShadow = true; bar.add(o); };
  put(new THREE.BoxGeometry(w, 0.070, 0.012), foot, 0, 0.055, 0.010); put(new THREE.BoxGeometry(w, 0.010, 0.070), foot, 0, 0.022, 0.030); put(new THREE.BoxGeometry(w, 0.012, 0.044), rubber, 0, 0.011, 0.026); for (let i = 1; i <= 2; i++) { put(new THREE.CylinderGeometry(0.0065, 0.0065, 0.13, 10).rotateZ(Math.PI / 2), steel, i * 2.3 - 0.4, 0.064, 0.048); for (const k of [-1, 1]) put(new THREE.CylinderGeometry(0.0065, 0.0065, 0.034, 8).rotateX(Math.PI / 2), steel, i * 2.3 - 0.4 + k * 0.062, 0.064, 0.032); }
  foot.color = u.uCol.value; g.add(m, bar); g.position.set(x, 0, z); g.userData = { u, lift(v) { u.uLift.value = v; bar.position.y = v; } }; return g;
}

/* the ground: painted concrete indoors, a tarred lane outdoors, contact shadows under the tyres and, where the machine can, a soft reflection */
export function floor(w = 40, d = 26, { mirror = null } = {}) {
  const u = { uCon: { value: flat1([180, 128, 128, 255]) }, uRoad: { value: flat1([90, 128, 128, 255]) }, uShift: { value: 0 }, uEdge: { value: 1e3 }, uBack: { value: 0 }, uFoot: { value: 1 }, uW1: { value: new THREE.Vector4(0, 0, 1, 0) }, uW2: { value: new THREE.Vector4(0, 0, 1, 0) }, uAO: { value: 0 }, uMir: { value: mirror ? mirror.rt.texture : flat1([0, 0, 0, 255]) }, uMM: { value: mirror ? mirror.m : new THREE.Matrix4() }, uMK: { value: mirror ? 1 : 0 } };
  pic('floor').then((t) => { u.uCon.value = t; }); pic('road').then((t) => { u.uRoad.value = t; });
  const mat = new THREE.MeshStandardMaterial({ color: '#d9a9a0', roughness: 0.55, envMapIntensity: 0.3 });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG; varying vec4 vM; uniform mat4 uMM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG = (modelMatrix * vec4(position, 1.0)).xyz; vM = uMM * vec4(vG, 1.0);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vG; varying vec4 vM; uniform sampler2D uCon, uRoad, uMir; uniform float uShift, uEdge, uBack, uFoot, uAO, uMK; uniform vec4 uW1, uW2;
      float tread(vec4 w){ vec2 q = vG.xz - w.xy; q = vec2(dot(q, w.zw), dot(q, vec2(-w.w, w.z))); return 0.80 * exp(-dot(q * vec2(15.0, 46.0), q * vec2(15.0, 46.0))) + 0.34 * exp(-length(q * vec2(5.5, 15.0))); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 wp = vec2(vG.x + uShift, vG.z); float out1 = max(smoothstep(-0.006, 0.006, wp.x - uEdge), uBack * smoothstep(-1.455, -1.465, vG.z)); vec3 tn; float A, gloss;
        { vec3 a = texture2D(uCon, wp / 3.6).rgb, b = texture2D(uCon, wp.yx / 10.7 + 0.37).rgb; A = a.r * (0.52 + 0.66 * b.r) * 1.16; vec2 j = abs(fract(wp / vec2(3.4, 2.9) + vec2(0.23, 0.41)) - 0.5) * vec2(3.4, 2.9), f = fwidth(wp) * 0.7; float cut = max(smoothstep(0.0035 + f.x, 0.0, abs(1.70 - j.x)), smoothstep(0.0035 + f.y, 0.0, abs(1.45 - j.y))); A *= 1.0 - 0.5 * cut; tn = vec3(a.gb - 0.5, 0.0) * 0.5; gloss = smoothstep(0.35, 0.85, A); vec3 c1 = diffuseColor.rgb * mix(vec3(0.80, 0.78, 0.80), vec3(1.0), A) * A * 1.12;
          vec3 r = texture2D(uRoad, wp / 1.6).rgb, rb = texture2D(uRoad, wp / 7.7 + 0.2).rgb; float lane = 0.5 + 0.5 * cos((vG.z + 0.15) * 2.6); vec3 c2 = vec3(0.128, 0.134, 0.150) * (0.16 + 2.3 * r.r) * (0.66 + 0.8 * rb.r) * (0.88 + 0.18 * lane); float dz = abs(vG.z - 0.98), dx = fract(wp.x / 3.0), pt = smoothstep(0.052, 0.046, dz) * smoothstep(0.0, 0.004, dx) * smoothstep(0.50, 0.496, dx) * smoothstep(0.10, 0.26, r.r + rb.r * 0.55 - 0.10); c2 = mix(c2, vec3(0.70, 0.67, 0.60) * (0.62 + 0.6 * r.r), pt * 0.88); c2 = mix(c2, vec3(0.075, 0.072, 0.040), smoothstep(-1.62, -1.98, vG.z + (rb.r - 0.4) * 0.35) * 0.8);
          diffuseColor.rgb = mix(c1, c2, out1); tn = mix(tn, vec3(r.gb - 0.5, 0.0) * 2.2, out1); gloss = mix(gloss, 0.30 + 0.25 * lane * rb.r, out1); }
        float occ = 1.0 - uAO * min(0.94, tread(uW1) + tread(uW2)); occ *= 1.0 - uFoot * (1.0 - out1) * 0.42 * exp(-max(0.0, vG.z + 1.47) * 7.0); diffuseColor.rgb *= occ;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.74, 0.40, gloss);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + (viewMatrix * vec4(tn.x, 0.0, tn.y, 0.0)).xyz);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if (uMK > 0.0) { vec2 m = vM.xy / vM.w + tn.xy * 0.035; vec3 c = textureLod(uMir, m, 2.2).rgb * 0.4 + textureLod(uMir, m + vec2(0.0, 0.012), 2.8).rgb * 0.2 + textureLod(uMir, m - vec2(0.0, 0.012), 2.8).rgb * 0.2 + textureLod(uMir, m - vec2(0.0, 0.03), 3.6).rgb * 0.2; float f = pow(1.0 - max(0.0, dot(normalize(vViewPosition), normal)), 3.0); totalEmissiveRadiance += c * (0.035 + 0.40 * f) * (0.25 + 0.75 * gloss) * occ * uMK; }`);
  };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; m.userData.u = u; return m;
}
/* stand the two dark patches under the two tyres */
export function contact(ground, bike, k = 1) { const u = ground.userData.u, F = bike.F, c = Math.cos(bike.root.rotation.y), s = Math.sin(bike.root.rotation.y); u.uW1.value.set(F.ra.x * c, -F.ra.x * s, c, -s); u.uW2.value.set(F.fa.x * c, -F.fa.x * s, c, -s); u.uAO.value = k; }
/* what the polished floor sees: the room again from under it, small and then smeared */
export function reflection() {
  const rt = new THREE.WebGLRenderTarget(512, 320, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: 0 }), cam = new THREE.PerspectiveCamera(), m = new THREE.Matrix4(), bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1), d = new THREE.Vector3(), p = new THREE.Vector3();
  return { rt, m, size(w, h) { const k = Math.min(1, 820 / w); rt.setSize(Math.round(w * k), Math.round(h * k)); }, draw(renderer, scene, from, ground) { from.updateMatrixWorld(); from.getWorldDirection(d); p.setFromMatrixPosition(from.matrixWorld); cam.position.set(p.x, -p.y, p.z); cam.up.set(0, -1, 0); cam.lookAt(p.x + d.x, -p.y - d.y, p.z + d.z); cam.updateMatrixWorld(); cam.projectionMatrix.copy(from.projectionMatrix); cam.projectionMatrixInverse.copy(from.projectionMatrixInverse); m.copy(bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse); ground.visible = false; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(null); ground.visible = true; } };
}

/* draw only what moved: nothing new, no frame; nothing turned, no new shadow; the reflection follows on every other frame */
export function thrift(renderer, scene, cam, ground, mirror, { gap = 0 } = {}) { // gap: the least time between two new shadows, in ms, for phones
  let was = [], turned = [], n = 0, owe = false, cast = 0; renderer.shadowMap.autoUpdate = false; const differs = (a, b) => { if (a.length !== b.length) return true; for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 2e-5) return true; return false; };
  const draw = (view, body, { force = false, half = false } = {}) => {
    if (!draw.on) return false; // nothing is drawn before the shaders are ready
    const p = cam.position, q = cam.quaternion, v = [p.x, p.y, p.z, q.x, q.y, q.z, cam.aspect, fresh.n, ...view], now = performance.now(), b = force || differs(body, turned), a = b || differs(v, was); n++; if (!a && !owe) return false; if (b && (!half || n % 2 || force) && (force || now - cast >= gap)) { renderer.shadowMap.needsUpdate = true; turned = body; cast = now; } if (a) was = v;
    if (mirror) { if (n % 2 || force || !a) { mirror.draw(renderer, scene, cam, ground); owe = false; } else owe = true; } renderer.render(scene, cam); return true;
  }; return draw;
}
/* ask for every shader at once and let the driver work on them in the background, for the screen and for the reflection */
export async function warm(renderer, scene, cam, mirror) { const jobs = [renderer.compileAsync(scene, cam)]; if (mirror) { renderer.setRenderTarget(mirror.rt); jobs.push(renderer.compileAsync(scene, cam)); renderer.setRenderTarget(null); } await Promise.race([Promise.all(jobs), new Promise((r) => setTimeout(r, 9000))]);
  // then one material at a time, so no single task is long
  const all = [], one = new Map(), rest = () => new Promise((r) => setTimeout(r, 0)); scene.traverse((o) => { if (o.isMesh) { all.push([o, o.visible]); if (!one.has(o.material)) one.set(o.material, o); o.visible = false; } }); for (const o of one.values()) { o.visible = true; renderer.render(scene, cam); await rest(); o.visible = false; }
  // and every mesh once, a few at a time, so no shape is first sent to the GPU while someone scrolls
  const meshes = all.map(([o]) => o).filter((o) => !one.has(o.material) || one.get(o.material) !== o); for (let i = 0; i < meshes.length; i += 14) { const part = meshes.slice(i, i + 14); part.forEach((o) => { o.visible = true; }); renderer.render(scene, cam); part.forEach((o) => { o.visible = false; }); await rest(); }
  all.forEach(([o, v]) => { o.visible = v; }); }

/* paint an unseen copy of each part of the page for a few frames while the scene loads, so their first real appearance needs no new raster work on the GPU */
export async function warmPaint(parts) {
  const box = document.createElement('div'), fr = () => new Promise((r) => requestAnimationFrame(r)); box.setAttribute('aria-hidden', 'true'); box.inert = true; box.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;overflow:hidden;opacity:.004;pointer-events:none;z-index:-1';
  for (const p of parts) { const c = p.cloneNode(true); for (const e of [c, ...c.querySelectorAll('[name],[id]')]) { e.removeAttribute('name'); e.removeAttribute('id'); } c.style.cssText += ';position:absolute;left:0;top:0;width:100%;margin:0'; box.append(c); }
  document.body.append(box); await fr(); await fr(); await fr(); box.remove();
}

/* a loop that stops when nobody can see it and lowers its resolution when the machine struggles */
export function loop(renderer, canvas, size, step, { phone = false } = {}) {
  let raf = 0, last = 0, on = false, seen = true, slow = 0, n = 0, pr = 1, cost = 0, half = false, odd = false, T = 0; const cap = () => Math.min(devicePixelRatio || 1, phone ? 1.5 : 1.75) * pr;
  const fit = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setPixelRatio(cap()); renderer.setSize(w, h, false); size(w, h); };
  // a phone that needs more than 7 ms for one frame of the scene draws it every other frame, so the page itself keeps scrolling smoothly
  const go = (t) => { raf = requestAnimationFrame(go); if (half && (odd = !odd)) return; const raw = (t - last) / 1000; last = t; const w0 = performance.now(); step(Math.min(0.05, raw), t / 1000); T += raw; if (T > 2 && raw < 0.2) { cost = cost * 0.94 + (performance.now() - w0) * 0.06; if (!half && cost > 7) half = true; else if (half && cost < 3.5) half = false; } if (!half && ++n > 60 && raw < 0.2) { slow = slow * 0.95 + raw * 0.05; if (slow > 0.0235 && pr > 0.55 && !REEL) { pr -= 0.15; slow = 0.014; n = 0; fit(); } } };
  const want = () => { const w = on && seen && !document.hidden; if (w && !raf) { last = performance.now(); raf = requestAnimationFrame(go); } else if (!w && raf) { cancelAnimationFrame(raf); raf = 0; } };
  new ResizeObserver(() => { fit(); if (!raf) step(0, last / 1000); }).observe(canvas); new IntersectionObserver((e) => { seen = e[0].isIntersecting; want(); }).observe(canvas); document.addEventListener('visibilitychange', want); fit();
  return { start() { on = true; want(); }, stop() { on = false; want(); }, fit };
}
