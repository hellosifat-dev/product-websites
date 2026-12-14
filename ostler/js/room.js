// The workshop: light to reflect, a floor, and the roller shutter that is the back wall of every scene.
import * as THREE from '../vendor/three.min.js';
export { THREE };

export function studio(canvas, { phone = false, shadow = 2048, alpha = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; const scene = new THREE.Scene();
  // what chrome sees: two strip lights, a warm window, a plum floor
  const env = new THREE.Scene(), glow = (w, h, d, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); env.add(m); };
  const room = new THREE.Mesh(new THREE.BoxGeometry(12, 7, 12), new THREE.MeshBasicMaterial({ color: '#8b6a76', side: THREE.BackSide })); room.position.y = 2; env.add(room); glow(12, 0.1, 12, 0, -1.4, 0, '#3a2038', 1); glow(8, 0.1, 0.5, 0, 5, 1.6, '#fff2dc', 16); glow(8, 0.1, 0.5, 0, 5, -2.2, '#fff2dc', 9); glow(0.1, 3.2, 3.6, 5.8, 2.2, 1.5, '#ffd9a0', 6); glow(0.1, 3, 2.4, -5.8, 2, 2, '#bcdcf2', 5); glow(5, 2.2, 0.1, 0, 1.6, 5.8, '#ffe9cf', 2.6);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, 0.02).texture; pm.dispose(); env.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  const key = new THREE.SpotLight('#fff3e0', 130, 0, 0.42, 0.55, 2); key.position.set(1.6, 4.4, 3.4); key.target.position.set(0.05, 0.4, 0); key.castShadow = true; key.shadow.mapSize.set(phone ? 1024 : shadow, phone ? 1024 : shadow); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.006; key.shadow.radius = 3.5; key.shadow.camera.near = 2; key.shadow.camera.far = 9; const hemi = new THREE.HemisphereLight('#fff6e8', '#b98a80', 0.7); scene.add(key, key.target, hemi);
  return { renderer, scene, key, hemi };
}

/* a roller shutter: slats in the shader, rolls up into its box */
export function shutter({ w = 9, h = 3.6, z = -1.5, x = 0.05 } = {}) {
  const u = { uCol: { value: new THREE.Color('#f2d27a') }, uLift: { value: 0 }, uH: { value: h } }, mat = new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.62, metalness: 0.0, envMapIntensity: 0.28 });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position.xy;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vP; uniform vec3 uCol; uniform float uLift, uH;\nfloat slat(float y){ return fract(y / 0.105); }')
      .replace('#include <color_fragment>', 'if (vP.y + uH * 0.5 < uLift) discard; float yy = vP.y - uLift; float sl = slat(yy); float gap = smoothstep(0.0, 0.05, sl) * smoothstep(1.0, 0.94, sl); float foot = step(vP.y + uH * 0.5 - uLift, 0.09); diffuseColor.rgb = uCol * mix(0.70, 1.0, max(gap, foot)) * (1.0 - 0.12 * foot); float n1 = fract(sin(dot(floor(vec2(vP.x * 0.7, yy / 0.105)), vec2(12.9, 78.2))) * 43758.5); diffuseColor.rgb *= 0.975 + 0.05 * n1;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n float bend = (sl - 0.5) * 0.5 * (1.0 - foot); normal = normalize(normal + vec3(0.0, -bend, 0.0));');
  };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, h / 2, z); m.receiveShadow = true; m.userData.u = u; return m;
}

/* floor: painted concrete with a little wear, takes shadow and a soft sheen */
export function floor(w = 40, d = 26) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 512); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(60,20,50,${r() * 0.05})`; x.beginPath(); x.arc(r() * 512, r() * 512, 1 + r() * 16, 0, 7); x.fill(); } for (let i = 0; i < 60; i++) { x.strokeStyle = `rgba(60,20,50,${0.04 + r() * 0.1})`; x.lineWidth = 0.5 + r(); x.beginPath(); const a = r() * 512, b = r() * 512; x.moveTo(a, b); x.lineTo(a + (r() - 0.5) * 160, b + (r() - 0.5) * 30); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(14, 9); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ color: '#d9a9a0', roughness: 0.55, map: t, envMapIntensity: 0.16 })); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; return m;
}

/* a loop that stops when nobody can see it and lowers its resolution when the machine struggles */
export function loop(renderer, canvas, size, step, { phone = false } = {}) {
  let raf = 0, last = 0, on = false, seen = true, slow = 0, n = 0, pr = 1; const cap = () => Math.min(devicePixelRatio || 1, phone ? 1.5 : 1.75) * pr;
  const fit = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setPixelRatio(cap()); renderer.setSize(w, h, false); size(w, h); };
  const go = (t) => { raf = requestAnimationFrame(go); const raw = (t - last) / 1000; last = t; step(Math.min(0.05, raw), t / 1000); if (++n > 60 && raw < 0.2) { slow = slow * 0.95 + raw * 0.05; if (slow > 0.0235 && pr > 0.55) { pr -= 0.15; slow = 0.014; n = 0; fit(); } } };
  const want = () => { const w = on && seen && !document.hidden; if (w && !raf) { last = performance.now(); raf = requestAnimationFrame(go); } else if (!w && raf) { cancelAnimationFrame(raf); raf = 0; } };
  new ResizeObserver(() => { fit(); if (!raf) step(0, last / 1000); }).observe(canvas); new IntersectionObserver((e) => { seen = e[0].isIntersecting; want(); }).observe(canvas); document.addEventListener('visibilitychange', want); fit();
  return { start() { on = true; want(); }, stop() { on = false; want(); }, fit };
}
