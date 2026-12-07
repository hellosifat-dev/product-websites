// Build your own blend: a form that drives a 3D tea tin with a live label.
import { boot, reduced, addToCart, setErr, liveClear } from './common.js';
import { BASES, BOTANICALS, money } from './data.js';

const $ = s => document.querySelector(s);
boot({ solidAfter: () => scrollY > 40 });

const COLORS = [
  { id: 'saffron', name: 'Saffron', hex: '#E8A33D' },
  { id: 'maroon', name: 'Masala maroon', hex: '#7A1626' },
  { id: 'leaf', name: 'Leaf green', hex: '#5E9A33' },
  { id: 'rose', name: 'Dusty rose', hex: '#CF8792' },
  { id: 'indigo', name: 'Monsoon indigo', hex: '#2E3F7F' },
  { id: 'cream', name: 'Milk cream', hex: '#F1E4C8' }
];
const SIZES = [
  { id: 's50', label: '50 g tin', f: 0.55, scale: 0.84 },
  { id: 's100', label: '100 g tin', f: 1, scale: 1 },
  { id: 's250', label: '250 g tin', f: 2.2, scale: 1.14 }
];
const STRENGTH = ['A pinch', 'Balanced', 'Bold'];
const AXES = [['malt', 'Malt'], ['floral', 'Floral'], ['citrus', 'Citrus'], ['fresh', 'Fresh'], ['spice', 'Spice']];

const form = $('form[data-form=build]');
$('#bases').innerHTML = BASES.map((b, i) => `<label><input type="radio" name="base" value="${b.id}" ${i === 0 ? 'checked' : ''}>${b.name}<small>from ${money(Math.round(b.price * 0.55 / 10) * 10)}</small></label>`).join('');
$('#bots').innerHTML = BOTANICALS.map(b => `<div class="bot" data-bot="${b.id}">
  <label><input type="checkbox" name="bot" value="${b.id}">${b.name}</label>
  <input type="range" min="0" max="2" step="1" value="1" name="amt-${b.id}" aria-label="${b.name} amount" aria-valuetext="${STRENGTH[1]}" disabled>
  <span class="amt" aria-hidden="true">${STRENGTH[1]}</span></div>`).join('');
$('#swatches').innerHTML = COLORS.map((c, i) => `<label style="--sw:${c.hex}"><input type="radio" name="color" value="${c.id}" ${i === 0 ? 'checked' : ''} aria-label="${c.name}"><span></span></label>`).join('');
$('#b-sizes').innerHTML = SIZES.map((s, i) => `<label><input type="radio" name="size" value="${s.id}" ${i === 1 ? 'checked' : ''}><span>${s.label}</span></label>`).join('');

const lum = hex => { const n = parseInt(hex.slice(1), 16); const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const inkFor = hex => (lum(hex) > 0.28 ? '#1E1006' : '#FBF1E1');

function state() {
  const base = BASES.find(b => b.id === form.base.value) || BASES[0];
  const bots = [...form.querySelectorAll('input[name=bot]:checked')].map(cb => {
    const b = BOTANICALS.find(x => x.id === cb.value);
    return { ...b, amt: +form.querySelector(`input[name="amt-${b.id}"]`).value };
  });
  const color = COLORS.find(c => c.id === form.color.value) || COLORS[0];
  const size = SIZES.find(s => s.id === form.size.value) || SIZES[1];
  const name = form.blendname.value.trim().replace(/\s+/g, ' ');
  const per100 = base.price + bots.reduce((s, b) => s + b.price * (0.6 + b.amt * 0.4), 0);
  const price = Math.round(per100 * size.f / 10) * 10;
  return { base, bots, color, size, name, price };
}

function renderUI() {
  const s = state();
  const count = s.bots.length;
  form.querySelectorAll('.bot').forEach(el => {
    const cb = el.querySelector('input[type=checkbox]'), rg = el.querySelector('input[type=range]');
    el.classList.toggle('on', cb.checked);
    rg.disabled = !cb.checked;
    cb.disabled = !cb.checked && count >= 3;
    const t = STRENGTH[+rg.value]; el.querySelector('.amt').textContent = t; rg.setAttribute('aria-valuetext', t);
  });
  const prof = {};
  AXES.forEach(([k]) => { prof[k] = s.base.profile[k] * 1.2; });
  s.bots.forEach(b => AXES.forEach(([k]) => { prof[k] += b.profile[k] * (0.5 + b.amt * 0.5); }));
  const max = Math.max(8, ...Object.values(prof));
  $('#profile').innerHTML = AXES.map(([k, label]) => `<div><span>${label}</span><i role="img" aria-label="${label} ${Math.round(prof[k] / max * 10)} out of 10"><b style="width:${(prof[k] / max * 100).toFixed(0)}%"></b></i></div>`).join('');
  $('#b-price').textContent = money(s.price);
  $('#cap-size').textContent = s.size.label;
  $('#tin-fallback').textContent = s.name || 'Your blend';
  $('#tin-fallback').style.setProperty('--tin-color', s.color.hex);
  $('#tin-fallback').style.color = inkFor(s.color.hex);
  $('#tin-stage').style.setProperty('--tin-glow', s.color.hex + '66');
  $('#tin-alt').textContent = `A ${s.size.label} in ${s.color.name.toLowerCase()} with the label "${s.name || 'Your blend'}", ${s.base.name}${s.bots.length ? ' with ' + s.bots.map(b => b.name.toLowerCase()).join(', ') : ''}.`;
  if (tin) tin.update(s);
}

form.addEventListener('input', renderUI);
form.addEventListener('change', e => {
  if (e.target.name === 'bot') $('#bots-err').textContent = state().bots.length >= 3 ? 'That is three. Untick one to swap it for another.' : '';
  renderUI();
});
liveClear(form);

form.addEventListener('submit', e => {
  e.preventDefault();
  const s = state();
  const ok = form.querySelector('.form-ok'); ok.textContent = '';
  const nameInput = form.blendname;
  let msg = '';
  if (s.name.length < 2) msg = 'Give your blend a name of at least 2 letters.';
  else if (s.name.length > 24) msg = 'Keep the name to 24 letters so it fits the label.';
  else if (!/^[\p{L}\p{N} '&.-]+$/u.test(s.name)) msg = 'Letters, numbers, spaces and - & \' . only, please.';
  setErr(nameInput, msg);
  if (s.bots.length > 3) { $('#bots-err').textContent = 'Three botanicals at most.'; return; }
  if (msg) { nameInput.focus(); return; }
  const detail = [s.base.name, ...s.bots.map(b => `${b.name.toLowerCase()} (${STRENGTH[b.amt].toLowerCase()})`)].join(', ');
  const key = 'custom-' + [s.base.id, ...s.bots.map(b => b.id + b.amt), s.color.id, s.size.id, s.name.toLowerCase().replace(/[^a-z0-9]+/g, '')].join('-');
  addToCart({ key, id: 'custom', name: s.name, size: s.size.label, price: s.price, color: s.color.hex, ink: inkFor(s.color.hex), letter: s.name[0], detail });
  ok.textContent = `"${s.name}" is in your cart, ${money(s.price)}.`;
  if (tin) tin.spin();
});

/* ---------- 3D tin ---------- */
let tin = null;
const stage = $('#tin-stage');
(async () => {
  try {
    const THREE = await import('./vendor/three.min.js');
    tin = await makeTin(THREE, $('#tin'));
    renderUI();
  } catch (err) {
    stage.classList.add('no-webgl');
  }
})();
renderUI();

async function makeTin(THREE, canvas) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true }) || canvas.getContext('webgl', { antialias: true, alpha: true });
  if (!gl) throw new Error('no webgl');
  const mobile = innerWidth < 700 || matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.75;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0.9, 9.2); camera.lookAt(0, 0, 0);
  const key = new THREE.DirectionalLight(0xfff1dd, 2.2); key.position.set(3, 4, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffc68a, 2.4); rim.position.set(-4, 2, -3); scene.add(rim);
  scene.add(new THREE.HemisphereLight(0xfff4e2, 0x2a1408, 0.5));

  // label texture
  const lc = document.createElement('canvas'); lc.width = 2048; lc.height = 760;
  const ctx = lc.getContext('2d');
  const labelTex = new THREE.CanvasTexture(lc);
  labelTex.colorSpace = THREE.SRGBColorSpace;
  labelTex.anisotropy = 8;
  const R = 1, H = 2.3;
  const metal = new THREE.MeshPhysicalMaterial({ color: 0xC9A26A, metalness: 1, roughness: 0.28, clearcoat: 0.4 });
  const lidMat = new THREE.MeshPhysicalMaterial({ color: 0xE8A33D, metalness: 0.55, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.15 });
  const labelMat = new THREE.MeshPhysicalMaterial({ map: labelTex, roughness: 0.42, metalness: 0.05, clearcoat: 0.6, clearcoatRoughness: 0.2 });

  const group = new THREE.Group(); scene.add(group);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 96, 1, true, Math.PI, Math.PI * 2), labelMat);
  group.add(body);
  const bottom = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.012, R * 1.012, 0.14, 96), metal); bottom.position.y = -H / 2 + 0.05; group.add(bottom);
  const lid = new THREE.Group(); group.add(lid);
  const lidSide = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.05, R * 1.05, 0.42, 96), lidMat); lid.add(lidSide);
  const lidTop = new THREE.Mesh(new THREE.TorusGeometry(R * 0.82, 0.035, 12, 96), metal); lidTop.rotation.x = Math.PI / 2; lidTop.position.y = 0.215; lid.add(lidTop);
  const lidRim = new THREE.Mesh(new THREE.TorusGeometry(R * 1.05, 0.03, 12, 96), metal); lidRim.rotation.x = Math.PI / 2; lidRim.position.y = -0.21; lid.add(lidRim);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.16, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), metal); knob.position.y = 0.21; lid.add(knob);
  lid.position.y = H / 2 + 0.12;
  // soft contact shadow
  const sc = document.createElement('canvas'); sc.width = sc.height = 128;
  const sx = sc.getContext('2d'); const g = sx.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); sx.fillStyle = g; sx.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -H / 2 - 0.02; scene.add(shadow);
  // a few loose leaves around the tin
  const leafShape = new THREE.Shape(); leafShape.moveTo(0, -0.5); leafShape.quadraticCurveTo(0.32, 0, 0, 0.5); leafShape.quadraticCurveTo(-0.32, 0, 0, -0.5);
  const leafGeo = new THREE.ShapeGeometry(leafShape, 12);
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x4E7A2A, roughness: 0.55, side: THREE.DoubleSide });
  const leaves = [];
  for (let i = 0; i < 7; i++) {
    const m = new THREE.Mesh(leafGeo, leafMat);
    const a = i / 7 * Math.PI * 2;
    m.userData = { a, r: 1.9 + (i % 3) * 0.35, y: -0.9 + (i * 0.37) % 2.1, s: 0.35 + (i % 4) * 0.08, sp: 0.15 + (i % 3) * 0.05 };
    m.scale.setScalar(m.userData.s); scene.add(m); leaves.push(m);
  }

  let fontReady = false;
  document.fonts.load('italic 600 150px "Bodoni Moda"').then(() => { fontReady = true; if (last) { drawLabel(last); if (!running) render(); } }).catch(() => {});

  function fitText(text, font, maxW, start) {
    let size = start;
    do { ctx.font = font.replace('$', size); size -= 4; } while (ctx.measureText(text).width > maxW && size > 30);
  }
  let last = null;
  function drawLabel(s) {
    last = s;
    const W = lc.width, Hc = lc.height, bg = s.color.hex, ink = inkFor(bg);
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, Hc);
    // subtle hill lines across the whole wrap
    ctx.strokeStyle = ink; ctx.globalAlpha = 0.12; ctx.lineWidth = 3;
    for (let r = 0; r < 7; r++) { ctx.beginPath(); for (let x = 0; x <= W; x += 16) { const y = Hc - 60 - r * 22 - Math.sin(x / W * Math.PI * 6 + r) * 18; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); }
    ctx.globalAlpha = 1;
    ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const cx = W / 2;
    ctx.font = '600 34px "Instrument Sans", sans-serif';
    ctx.fillText('S H O N A L I   C H A', cx, 92);
    ctx.fillRect(cx - 60, 128, 120, 3);
    const serif = fontReady ? '"Bodoni Moda", Georgia, serif' : 'Georgia, serif';
    const name = s.name || 'Your blend';
    fitText(name, `italic 600 $px ${serif}`, 660, 150);
    ctx.fillText(name, cx, 300);
    ctx.font = '500 34px "Instrument Sans", sans-serif';
    ctx.fillText(s.base.name, cx, 420);
    const bots = s.bots.map(b => b.name.toLowerCase()).join(' · ');
    if (bots) { fitText(bots, '400 $px "Instrument Sans", sans-serif', 640, 30); ctx.fillText(bots, cx, 470); }
    ctx.font = '600 30px "Instrument Sans", sans-serif';
    ctx.fillText(`${s.size.label.replace(' tin', '').toUpperCase()}   ·   SRIMANGAL, SYLHET`, cx, 560);
    // back of the tin
    ctx.font = '500 28px "Instrument Sans", sans-serif'; ctx.textAlign = 'left';
    const lines = ['Hand blended to order.', 'Steep 1 tsp in 200 ml', 'for 3 to 4 minutes.', '', 'shonalicha.example'];
    lines.forEach((l, i) => ctx.fillText(l, 120, 230 + i * 46));
    ctx.textAlign = 'right';
    lines.forEach((l, i) => ctx.fillText(l, W - 120, 230 + i * 46));
    labelTex.needsUpdate = true;
  }

  const target = { scale: 1 }; let scale = 1;
  const lidColor = new THREE.Color(), lidTarget = new THREE.Color(0xE8A33D);
  function update(s) {
    drawLabel(s);
    lidTarget.set(s.color.hex).lerp(new THREE.Color(0xC9A26A), 0.25);
    target.scale = s.size.scale;
    if (reduced || !running) { lidMat.color.copy(lidTarget); scale = target.scale; group.scale.setScalar(scale); render(); }
  }

  // drag to rotate
  let rotY = 0, vel = 0, drag = null, spinT = 0;
  canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, r: rotY, t: performance.now(), lx: e.clientX, decided: e.pointerType === 'mouse' }; if (drag.decided) canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; });
  canvas.addEventListener('pointermove', e => {
    if (!drag) return;
    if (!drag.decided) { const dx = Math.abs(e.clientX - drag.x), dy = Math.abs(e.clientY - drag.y); if (dx + dy < 6) return; if (dy > dx) { drag = null; return; } drag.decided = true; canvas.setPointerCapture(e.pointerId); }
    const dx = e.clientX - drag.lx; drag.lx = e.clientX;
    rotY += dx * 0.012; vel = dx * 0.012;
    if (!running) render();
  });
  const end = () => { drag = null; canvas.style.cursor = ''; };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = w / h < 0.9 ? 10.5 : 9.2;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(() => { resize(); if (!running) render(); }).observe(canvas);
  resize();

  let running = false, raf = 0, tPrev = performance.now(), time = 0;
  function render() { renderer.render(scene, camera); }
  function frame(now) {
    const dt = Math.min(0.1, (now - tPrev) / 1000); tPrev = now; time += dt;
    if (!drag) { vel *= Math.pow(0.04, dt); rotY += vel; }
    if (spinT > 0) { spinT = Math.max(0, spinT - dt); rotY += dt * 9 * (spinT / 0.9); }
    group.rotation.y = rotY + Math.sin(time * 0.45) * 0.6;
    group.position.y = Math.sin(time * 1.1) * 0.06;
    lid.position.y = H / 2 + 0.12 + (spinT > 0 ? Math.sin(spinT / 0.9 * Math.PI) * 0.5 : 0);
    scale += (target.scale - scale) * (1 - Math.pow(0.002, dt)); group.scale.setScalar(scale);
    lidMat.color.lerp(lidTarget, 1 - Math.pow(0.01, dt));
    shadow.scale.setScalar(scale * (1 - group.position.y * 0.3));
    leaves.forEach((m, i) => {
      const u = m.userData, a = u.a + time * u.sp;
      m.position.set(Math.cos(a) * u.r * scale, u.y + Math.sin(time * 0.8 + i) * 0.15, Math.sin(a) * u.r * scale * 0.7);
      m.rotation.set(time * 0.4 + i, time * 0.3 + i * 2, i);
    });
    render();
    raf = requestAnimationFrame(frame);
  }
  function start() { if (running || reduced) return; running = true; tPrev = performance.now(); raf = requestAnimationFrame(frame); }
  function stop() { running = false; cancelAnimationFrame(raf); }
  new IntersectionObserver(([e]) => { if (e.isIntersecting && !document.hidden) start(); else stop(); }).observe(canvas);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else if (canvas.getBoundingClientRect().bottom > 0) start(); });

  // reduced motion: one still frame with leaves placed
  leaves.forEach((m, i) => { const u = m.userData; m.position.set(Math.cos(u.a) * u.r, u.y, Math.sin(u.a) * u.r * 0.7); m.rotation.set(i, i * 2, i); });
  group.rotation.y = rotY;
  await renderer.compileAsync?.(scene, camera);
  render();
  return { update, spin() { if (!reduced) spinT = 0.9; }, start, stop };
}
