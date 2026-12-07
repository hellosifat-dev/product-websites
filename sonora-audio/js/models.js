// Procedural 3D models of the Sonora lineup.
// Everything is built from code: a swept headband, tube yokes, lathe ear cups,
// torus cushions, a knit grille texture drawn on a 2D canvas, the internals for the
// exploded view, an earbud pair with its case, and an engraving decal drawn live.
import * as THREE from '../vendor/three.min.js';
import { RoundedBoxGeometry } from '../vendor/three.min.js';

const CUP_X = 0.97;           // distance of each ear cup centre from the middle
const OVAL = [1, 1.12, 0.94]; // ear cups are slightly oval (taller than deep)
const COLOUR_KEYS = ['shell', 'metal', 'soft', 'knit'];

// ---------- textures ----------
function knitTexture() {
  // A knit of V-shaped stitches, drawn large enough to hold up in a close-up.
  const S = 256, cell = 16;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  g.fillStyle = '#6e6e6e';
  g.fillRect(0, 0, S, S);
  for (let y = -cell; y < S + cell; y += cell) {
    for (let x = 0; x < S; x += cell) {
      for (const side of [-1, 1]) {
        const cx = x + cell / 2 + side * cell * 0.22, cy = y + cell / 2;
        const grd = g.createLinearGradient(cx - 4, cy - 6, cx + 4, cy + 6);
        grd.addColorStop(0, '#f2f2f2'); grd.addColorStop(0.55, '#cfcfcf'); grd.addColorStop(1, '#9a9a9a');
        g.fillStyle = grd;
        g.save(); g.translate(cx, cy); g.rotate(side * 0.5);
        g.beginPath(); g.ellipse(0, 0, cell * 0.2, cell * 0.46, 0, 0, Math.PI * 2); g.fill();
        g.restore();
      }
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4, 4);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function shadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(20,18,40,0.5)');
  grd.addColorStop(0.5, 'rgba(20,18,40,0.16)');
  grd.addColorStop(1, 'rgba(20,18,40,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---------- materials (shared by every viewer so a colour change updates all) ----------
export function createMaterials(colour) {
  const knitMap = knitTexture();
  const m = {
    shell: new THREE.MeshPhysicalMaterial({ color: colour.shell, roughness: 0.4, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.12 }),
    metal: new THREE.MeshStandardMaterial({ color: colour.metal, metalness: 1, roughness: 0.27 }),
    soft: new THREE.MeshPhysicalMaterial({ color: colour.soft, roughness: 0.75, sheen: 1, sheenRoughness: 0.42, sheenColor: new THREE.Color('#ffffff') }),
    knit: new THREE.MeshStandardMaterial({ color: colour.knit, roughness: 0.92, map: knitMap, bumpMap: knitMap, bumpScale: 2.2 }),
    engrave: new THREE.MeshStandardMaterial({ color: colour.metal, metalness: 1, roughness: 0.3, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
    dark: new THREE.MeshStandardMaterial({ color: '#16161c', roughness: 0.55, metalness: 0.2 }),
    steel: new THREE.MeshStandardMaterial({ color: '#b9bcc4', metalness: 1, roughness: 0.35 }),
    cone: new THREE.MeshPhysicalMaterial({ color: '#2a2c33', metalness: 0.6, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.1, side: THREE.DoubleSide }),
    copper: new THREE.MeshStandardMaterial({ color: '#c77d4f', metalness: 1, roughness: 0.32 }),
    cell: new THREE.MeshStandardMaterial({ color: '#2d3a52', metalness: 0.35, roughness: 0.45 }),
    label: new THREE.MeshStandardMaterial({ color: '#e9e6f2', roughness: 0.6 }),
    led: new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#7cf0c4', emissiveIntensity: 2.2 }),
  };
  m.targets = {};
  for (const k of COLOUR_KEYS) m.targets[k] = new THREE.Color(colour[k]);
  return m;
}

export function setColourTargets(mats, colour, instant = false) {
  for (const k of COLOUR_KEYS) {
    mats.targets[k].set(colour[k]);
    if (instant) mats[k].color.copy(mats.targets[k]);
  }
  if (instant) mats.engrave.color.copy(mats.targets.metal);
}

// Returns true while colours are still moving.
export function stepColours(mats, dt) {
  const k = 1 - Math.exp(-dt * 7);
  let moving = false;
  const pairs = COLOUR_KEYS.map(key => [mats[key].color, mats.targets[key]]);
  pairs.push([mats.engrave.color, mats.targets.metal]);
  for (const [c, t] of pairs) {
    const d = Math.abs(c.r - t.r) + Math.abs(c.g - t.g) + Math.abs(c.b - t.b);
    if (d > 0.002) { c.lerp(t, k); moving = true; } else c.copy(t);
  }
  return moving;
}

// Cushion / tip material character.
export function setSoftStyle(mats, style) {
  const s = mats.soft;
  const looks = {
    knit: { roughness: 0.75, sheen: 1, clearcoat: 0 },
    leather: { roughness: 0.38, sheen: 0, clearcoat: 0.35 },
    velour: { roughness: 0.95, sheen: 1, clearcoat: 0 },
    silicone: { roughness: 0.48, sheen: 0, clearcoat: 0.2 },
    foam: { roughness: 0.98, sheen: 0.35, clearcoat: 0 },
  };
  const l = looks[style] || looks.knit;
  s.roughness = l.roughness; s.sheen = l.sheen; s.clearcoat = l.clearcoat;
}

// ---------- geometry helpers ----------
function roundedRect(w, h, r, seg = 4) {
  const pts = [];
  const cx = w / 2 - r, cy = h / 2 - r;
  const corners = [[cx, cy, 0], [-cx, cy, Math.PI / 2], [-cx, -cy, Math.PI], [cx, -cy, Math.PI * 1.5]];
  for (const [x, y, a0] of corners) {
    for (let k = 0; k <= seg; k++) {
      const a = a0 + (k / seg) * Math.PI / 2;
      pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
    }
  }
  return pts;
}

// Sweep a 2D profile along a curve in the XY plane (u: in-plane normal, v: Z).
function sweep(curve, profile, segs) {
  const pos = [], uv = [], idx = [];
  const P = profile.length;
  const T = new THREE.Vector3(), N = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const p = curve.getPointAt(t);
    curve.getTangentAt(t, T);
    N.crossVectors(Z, T).normalize();
    for (let j = 0; j < P; j++) {
      const [u, v] = profile[j];
      pos.push(p.x + N.x * u, p.y + N.y * u, p.z + v);
      uv.push(t * 6, j / P);
    }
  }
  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < P; j++) {
      const a = i * P + j, b = i * P + ((j + 1) % P), c = (i + 1) * P + j, d = (i + 1) * P + ((j + 1) % P);
      idx.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const alongX = (geo) => geo.rotateZ(-Math.PI / 2); // lathe/cylinder axis Y -> X
const oval = (geo) => geo.scale(OVAL[0], OVAL[1], OVAL[2]);

class YokeCurve extends THREE.Curve {
  constructor(ry = 0.8, rz = 0.7) { super(); this.ry = ry; this.rz = rz; }
  getPoint(t, target = new THREE.Vector3()) {
    const a = t * Math.PI;
    return target.set(0, this.ry * Math.sin(a), this.rz * Math.cos(a));
  }
}

function part(name, base, offset) {
  const g = new THREE.Group();
  g.name = name;
  g.position.copy(base);
  g.userData.base = base.clone();
  g.userData.offset = offset.clone();
  return g;
}

// ---------- engraving decal ----------
function makeEngraving(m, w, h, mirrored) {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = Math.round(512 * h / w);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (mirrored) { tex.repeat.x = -1; tex.offset.x = 1; }
  const mat = m.engrave.clone();
  mat.map = tex;
  m.engraveClones = m.engraveClones || [];
  m.engraveClones.push(mat);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.visible = false;
  return { mesh, canvas, tex, mat };
}

export function setEngraving(model, text) {
  const e = model.engrave;
  if (!e) return;
  const t = (text || '').trim();
  e.mesh.visible = !!t;
  const g = e.canvas.getContext('2d');
  g.clearRect(0, 0, e.canvas.width, e.canvas.height);
  if (!t) { e.tex.needsUpdate = true; return; }
  let size = e.canvas.height * 0.62;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const font = (s) => `600 ${s}px "Bricolage Grotesque", "Hanken Grotesk", system-ui, sans-serif`;
  g.font = font(size);
  while (g.measureText(t).width > e.canvas.width * 0.92 && size > 12) { size -= 2; g.font = font(size); }
  g.fillStyle = '#ffffff';
  g.fillText(t, e.canvas.width / 2, e.canvas.height / 2);
  e.tex.needsUpdate = true;
}

// Keep engraving clones in step with the metal colour.
export function syncEngraveColour(m) {
  for (const c of m.engraveClones || []) c.color.copy(m.engrave.color);
}

// ---------- over-ear headphones (Sonora One and Air) ----------
export function buildHeadphones(m, { quality = 1, variant = 'one' } = {}) {
  const air = variant === 'air';
  const q = (n) => Math.max(8, Math.round(n * quality));
  const root = new THREE.Group();
  const parts = [];
  const anchors = {};
  let engrave = null;
  const cupS = air ? 0.88 : 1;

  // Headband
  const headband = part('headband', new THREE.Vector3(), new THREE.Vector3(0, 0.66, 0));
  const bandCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-CUP_X, 0.98, 0), new THREE.Vector3(-1.0, 1.28, 0), new THREE.Vector3(-0.88, 1.62, 0),
    new THREE.Vector3(-0.52, 1.86, 0), new THREE.Vector3(0, 1.95, 0), new THREE.Vector3(0.52, 1.86, 0),
    new THREE.Vector3(0.88, 1.62, 0), new THREE.Vector3(1.0, 1.28, 0), new THREE.Vector3(CUP_X, 0.98, 0),
  ], false, 'centripetal');
  headband.add(new THREE.Mesh(sweep(bandCurve, roundedRect(air ? 0.06 : 0.075, air ? 0.28 : 0.36, air ? 0.028 : 0.034), q(110)), m.shell));
  const padCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.8, 1.57, 0), new THREE.Vector3(-0.5, 1.755, 0), new THREE.Vector3(0, 1.85, 0),
    new THREE.Vector3(0.5, 1.755, 0), new THREE.Vector3(0.8, 1.57, 0),
  ], false, 'centripetal');
  headband.add(new THREE.Mesh(sweep(padCurve, roundedRect(0.1, air ? 0.21 : 0.27, 0.046), q(70)), air ? m.knit : m.soft));
  for (const s of [-1, 1]) {
    const block = new THREE.Mesh(new RoundedBoxGeometry(0.13, 0.16, air ? 0.24 : 0.3, 3, 0.04), air ? m.shell : m.metal);
    block.position.set(s * CUP_X, 0.98, 0);
    headband.add(block);
  }
  root.add(headband);
  parts.push(headband);
  anchors.headband = { obj: headband, point: new THREE.Vector3(0, 1.97, 0) };

  for (const s of [1, -1]) {
    const side = new THREE.Group();
    side.position.x = s * CUP_X;
    side.scale.x = s;
    root.add(side);

    // Frame
    const frame = part('frame', new THREE.Vector3(), new THREE.Vector3(0, 0.34, 0));
    frame.add(new THREE.Mesh(new THREE.TubeGeometry(new YokeCurve(0.8 * cupS, 0.7 * cupS), q(56), air ? 0.028 : 0.034, 10, false), m.metal));
    for (const z of [-0.7, 0.7]) {
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.07, q(24)), m.metal);
      hub.rotation.x = Math.PI / 2;
      hub.position.set(0, 0, z * 0.97 * cupS);
      frame.add(hub);
    }
    const stemLen = 0.98 - 0.8 * cupS + 0.08;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, stemLen, q(16)), m.steel);
    stem.position.set(0, 0.8 * cupS + stemLen / 2 - 0.04, 0);
    frame.add(stem);
    side.add(frame);
    parts.push(frame);
    if (s === 1) anchors.frame = { obj: frame, point: new THREE.Vector3(0, 0.8 * cupS, 0) };

    // Everything that belongs to the cup is scaled for Air.
    const cup = new THREE.Group();
    cup.scale.setScalar(cupS);
    side.add(cup);

    // Shell
    const shell = part('shell', new THREE.Vector3(), new THREE.Vector3());
    const prof = [
      [0.52, -0.17], [0.58, -0.165], [0.615, -0.13], [0.63, -0.06], [0.625, 0.03], [0.6, 0.11], [0.55, 0.17], [0.49, 0.2], [0.45, 0.205],
      [0.44, 0.19], [0.47, 0.1], [0.5, 0.0], [0.5, -0.12], [0.5, -0.165], [0.52, -0.17],
    ].map(([r, h]) => new THREE.Vector2(r, h));
    shell.add(new THREE.Mesh(oval(alongX(new THREE.LatheGeometry(prof, q(72)))), m.shell));
    if (s === -1) {
      const onRim = (phi, h, r = 0.628) => ({
        dir: new THREE.Vector3(0, Math.sin(phi) * OVAL[1], Math.cos(phi) * OVAL[2]).normalize(),
        p: new THREE.Vector3(h, Math.sin(phi) * r * OVAL[1], Math.cos(phi) * r * OVAL[2]),
      });
      for (const phi of [-0.42, -0.72]) {
        const { dir, p } = onRim(phi, 0.03);
        const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.04, q(20)), m.metal);
        btn.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        btn.position.copy(p);
        shell.add(btn);
      }
      const l = onRim(-1.0, 0.03);
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), m.led);
      led.position.copy(l.p);
      shell.add(led);
      const u = onRim(-Math.PI / 2, 0.02, 0.62);
      const port = new THREE.Mesh(new RoundedBoxGeometry(0.13, 0.03, 0.045, 2, 0.012), m.dark);
      port.position.copy(u.p);
      shell.add(port);
    }
    cup.add(shell);
    parts.push(shell);

    // Back plate
    const back = part('back', new THREE.Vector3(0.205, 0, 0), new THREE.Vector3(0.6, 0, 0));
    back.add(new THREE.Mesh(oval(alongX(new THREE.CylinderGeometry(0.455, 0.455, 0.03, q(72)))), m.shell));
    const ring = new THREE.Mesh(oval(new THREE.TorusGeometry(0.452, 0.013, 8, q(80)).rotateY(Math.PI / 2)), m.metal);
    ring.position.x = 0.016;
    back.add(ring);
    const mark = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.008, 6, q(36)).rotateY(Math.PI / 2), m.metal);
    mark.position.set(0.018, 0.16, 0);
    back.add(mark);
    const markDot = new THREE.Mesh(new THREE.CircleGeometry(0.03, q(20)).rotateY(Math.PI / 2), m.metal);
    markDot.position.set(0.017, 0.16, 0);
    back.add(markDot);
    if (s === -1) {
      engrave = makeEngraving(m, 0.66, 0.2, true);
      engrave.mesh.geometry.rotateY(Math.PI / 2);
      engrave.mesh.position.set(0.0175, -0.1, 0);
      back.add(engrave.mesh);
    }
    cup.add(back);
    parts.push(back);

    // Driver
    const driver = part('driver', new THREE.Vector3(-0.08, 0, 0), new THREE.Vector3(-0.26, 0, 0));
    driver.add(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.024, 8, q(56)).rotateY(Math.PI / 2), m.steel));
    const dome = [[0.001, -0.055], [0.06, -0.05], [0.12, -0.036], [0.19, -0.016], [0.26, -0.003], [0.3, 0.004]].map(([r, h]) => new THREE.Vector2(r, h));
    driver.add(new THREE.Mesh(alongX(new THREE.LatheGeometry(dome, q(48))), m.cone));
    const magnet = new THREE.Mesh(alongX(new THREE.CylinderGeometry(0.14, 0.14, 0.09, q(36))), m.steel);
    magnet.position.x = 0.06;
    driver.add(magnet);
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.014, 8, q(40)).rotateY(Math.PI / 2), m.copper);
    coil.position.x = 0.01;
    driver.add(coil);
    for (let i = 0; i < 3; i++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.3, 0.02), m.steel);
      spoke.rotation.x = (i / 3) * Math.PI;
      spoke.position.x = 0.03;
      driver.add(spoke);
    }
    cup.add(driver);
    parts.push(driver);
    if (s === 1) anchors.driver = { obj: driver, point: new THREE.Vector3(-0.05, 0, 0) };

    // Knit grille
    const grille = part('grille', new THREE.Vector3(-0.16, 0, 0), new THREE.Vector3(-0.34, 0, 0));
    grille.add(new THREE.Mesh(oval(new THREE.CircleGeometry(0.5, q(64)).rotateY(-Math.PI / 2)), m.knit));
    cup.add(grille);
    parts.push(grille);

    // Cushion
    const cushion = part('cushion', new THREE.Vector3(-0.27, 0, 0), new THREE.Vector3(-0.47, 0, 0));
    cushion.add(new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.135, q(20), q(72)).rotateY(Math.PI / 2).scale(0.78, OVAL[1], OVAL[2]), m.soft));
    cup.add(cushion);
    parts.push(cushion);
    if (s === 1) anchors.cushion = { obj: cushion, point: new THREE.Vector3(0, 0.6, 0) };

    // Battery (left cup)
    if (s === -1) {
      const battery = part('battery', new THREE.Vector3(0.06, -0.04, 0), new THREE.Vector3(0.34, 0, 0));
      battery.add(new THREE.Mesh(new RoundedBoxGeometry(0.075, 0.38, 0.27, 3, 0.022), m.cell));
      const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.16).rotateY(Math.PI / 2), m.label);
      lbl.position.set(0.039, 0.05, 0);
      battery.add(lbl);
      const tab = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.06, 0.1), m.copper);
      tab.position.set(0, 0.21, 0.05);
      battery.add(tab);
      cup.add(battery);
      parts.push(battery);
      anchors.battery = { obj: battery, point: new THREE.Vector3(0, 0, 0) };
    }
  }

  return { root, parts, anchors, engrave, frame: { halfH: 1.55, halfW: 1.75, y: -0.62, shadowY: -1.42 } };
}

// ---------- earbuds with charging case (Sonora Buds) ----------
export function buildBuds(m, { quality = 1 } = {}) {
  const q = (n) => Math.max(8, Math.round(n * quality));
  const root = new THREE.Group();

  // Case: base and lid, a seam, a hinge and a status light.
  const caseG = new THREE.Group();
  const base = new THREE.Mesh(new RoundedBoxGeometry(1.7, 0.74, 0.68, 5, 0.3), m.shell);
  base.position.y = 0.37;
  const lid = new THREE.Mesh(new RoundedBoxGeometry(1.7, 0.42, 0.68, 5, 0.2), m.shell);
  lid.position.y = 0.95;
  const seam = new THREE.Mesh(new RoundedBoxGeometry(1.6, 0.035, 0.58, 2, 0.012), m.dark);
  seam.position.y = 0.75;
  const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, q(16)).rotateZ(Math.PI / 2), m.metal);
  hinge.position.set(0, 0.75, -0.33);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), m.led);
  led.position.set(0, 0.6, 0.342);
  const port = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.05, 0.08, 2, 0.02), m.dark);
  port.position.set(0, 0.012, 0);
  caseG.add(base, lid, seam, hinge, led, port);
  const engrave = makeEngraving(m, 0.95, 0.22, false);
  engrave.mesh.position.set(0, 0.36, 0.342);
  caseG.add(engrave.mesh);
  root.add(caseG);

  // A bud: rounded body, metal-ringed touch surface, stem, nozzle and tip.
  const buildBud = () => {
    const bud = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.3, q(36), q(24)).scale(0.78, 0.92, 0.92), m.shell);
    bud.add(body);
    const face = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.2, 0.05, q(36)).rotateZ(-Math.PI / 2), m.shell);
    face.position.x = 0.215;
    bud.add(face);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.014, 8, q(40)).rotateY(Math.PI / 2), m.metal);
    ring.position.x = 0.24;
    bud.add(ring);
    const pad = new THREE.Mesh(new THREE.CircleGeometry(0.16, q(32)).rotateY(Math.PI / 2), m.knit);
    pad.position.x = 0.241;
    bud.add(pad);
    const stem = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.42, 6, q(16)), m.shell);
    stem.position.set(0.08, -0.36, 0.02);
    stem.rotation.z = 0.16;
    bud.add(stem);
    const stemTip = new THREE.Mesh(new THREE.CylinderGeometry(0.077, 0.077, 0.05, q(16)), m.metal);
    stemTip.position.set(0.035, -0.6, 0.02);
    stemTip.rotation.z = 0.16;
    bud.add(stemTip);
    const nozzle = new THREE.Mesh(alongX(new THREE.CylinderGeometry(0.09, 0.11, 0.16, q(24))), m.shell);
    nozzle.position.x = -0.24;
    nozzle.rotation.y = -0.3;
    bud.add(nozzle);
    const tipProf = [[0.06, 0.0], [0.13, 0.02], [0.155, 0.07], [0.15, 0.13], [0.11, 0.17], [0.06, 0.18]].map(([r, h]) => new THREE.Vector2(r, h));
    const tip = new THREE.Mesh(alongX(new THREE.LatheGeometry(tipProf, q(32))).rotateY(Math.PI), m.soft);
    tip.position.x = -0.28;
    tip.rotation.y = -0.3;
    bud.add(tip);
    return bud;
  };
  for (const s of [1, -1]) {
    const holder = new THREE.Group();
    holder.position.set(s * 0.52, 1.8, 0.12);
    holder.scale.x = s;
    holder.rotation.z = s * -0.2;
    const bud = buildBud();
    bud.rotation.y = 0.35;
    holder.add(bud);
    root.add(holder);
  }

  return { root, parts: [], anchors: {}, engrave, frame: { halfH: 1.2, halfW: 1.25, y: -1.02, shadowY: -1.03 } };
}

export function buildModel(m, kind, opts) {
  if (kind === 'buds') return buildBuds(m, opts);
  return buildHeadphones(m, { ...opts, variant: kind === 'air' ? 'air' : 'one' });
}

export function applyExplode(parts, e) {
  for (const p of parts) p.position.copy(p.userData.base).addScaledVector(p.userData.offset, e);
}

export function makeContactShadow(w = 3.4, h = 1.6) {
  const mat = new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = -1;
  return mesh;
}
