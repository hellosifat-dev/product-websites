// What makes the people look photographed: a studio to reflect, skin that light goes into, cloth with a nap, hair made of strands.
import * as THREE from '../vendor/three.min.js';
export const lowEnd = matchMedia('(max-width: 760px)').matches;

/* ---------- a studio to reflect: a grey room, one big soft box, a fill card and a rim strip ---------- */
let envTex = null;
export function studio(R) {
  if (envTex) return envTex;
  const s = new THREE.Scene(), box = new THREE.Mesh(new THREE.BoxGeometry(14, 8, 14), new THREE.MeshBasicMaterial({ color: '#5d5753', side: THREE.BackSide }));
  box.position.y = 2.6; s.add(box);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshBasicMaterial({ color: '#3a3532' })); floor.rotation.x = -Math.PI / 2; floor.position.y = -1.3; s.add(floor);
  const panel = (w, h, col, k, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 1, 0); s.add(m); };
  panel(3.6, 2.6, '#fff4e6', 9, -3.6, 4.2, 4.2);     // the key, high and to the left
  panel(2.4, 3.2, '#e9eef8', 2.2, 5.2, 1.6, 2.4);    // a white card on the right
  panel(0.9, 4.2, '#fff8ef', 6, 2.6, 2.2, -5.4);     // a strip behind for the edge of the hair and shoulders
  panel(8, 1.2, '#f2ebe2', 1.4, 0, 6.4, 0);          // ceiling bounce
  const g = new THREE.PMREMGenerator(R); envTex = g.fromScene(s, 0.035).texture; g.dispose(); return envTex;
}

/* ---------- noise, shared by every shader below ---------- */
const NOISE = `
float hh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}
${lowEnd ? "float fb(vec3 p){return vn(p)*.62+vn(p*2.03)*.38;}" : "float fb(vec3 p){return vn(p)*.5+vn(p*2.03)*.27+vn(p*4.11)*.15+vn(p*8.3)*.08;}"}
vec3 bumpN(vec3 n,vec3 pos,float hgt){vec3 dx=dFdx(pos),dy=dFdy(pos),r1=cross(dy,n),r2=cross(n,dx);float det=dot(dx,r1);float bx=dFdx(hgt),by=dFdy(hgt);vec3 g=sign(det)*(bx*r1+by*r2);return normalize(abs(det)*n-g);}
`;
// every material here learns where its point sat on the body before it moved: the patterns stay put on the skin and cloth
const withPos = (s) => { s.vertexShader = 'varying vec3 vP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;'); s.fragmentShader = 'varying vec3 vP;\n' + NOISE + s.fragmentShader; };
const chain = (m, fn) => { const prev = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { prev?.(s, r); fn(s); }; return m; };
export const plain = (o) => (lowEnd ? new THREE.MeshStandardMaterial(o) : new THREE.MeshPhysicalMaterial(o));
const strip = (o) => { if (lowEnd) for (const k of ['sheen', 'sheenRoughness', 'sheenColor', 'sheenColorMap', 'clearcoat', 'clearcoatRoughness']) delete o[k]; return o; };

/* ---------- skin ---------- */
// the face is found from where the head sits: f.xyz is its centre, f.w its radius
export function skin(u, face) {
  const m = plain(strip({ vertexColors: true, roughness: 0.52, metalness: 0, sheen: 0.55, sheenRoughness: 0.75, sheenColor: new THREE.Color('#ff9a7a'), envMapIntensity: 0.55 }));
  Object.assign(u, { uFace: { value: new THREE.Vector4(face.x, face.y, face.z, face.w) }, uLip: { value: new THREE.Color(face.lip) }, uBrow: { value: new THREE.Color(face.brow) }, uMy: { value: face.my }, uMood: { value: new THREE.Vector3() }, uBeard: { value: face.beard || 0 }, uFreck: { value: face.freck || 0 }, uAge: { value: face.age || 0 } });
  return chain(m, (s) => {
    Object.assign(s.uniforms, u); withPos(s);
    s.vertexShader = 'uniform vec4 uFace;uniform vec3 uMood;uniform float uMy;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      {vec3 q=(position-uFace.xyz)/uFace.w;if(q.z>.2&&length(q)<1.4){vec2 c=vec2(abs(q.x),q.y-uMy);float m=exp(-dot(c-vec2(.2,0.),c-vec2(.2,0.))*60.);transformed.y+=(uMood.x*.035-uMood.y*.01)*uFace.w*m;transformed.x+=sign(q.x)*uMood.x*.012*uFace.w*m;
       float lo=exp(-pow(c.x/.16,2.)-pow((c.y+.07)/.07,2.));transformed.y-=uMood.y*.07*uFace.w*lo;}}`);
    s.fragmentShader = 'uniform vec4 uFace;uniform vec3 uLip,uBrow,uMood;uniform float uMy,uBeard,uFreck,uAge;\n' + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 q=(vP-uFace.xyz)/uFace.w;float onHead=step(length(q*vec3(1.,.9,1.)),1.35)*step(-.3,q.z);
      // blood under the skin: warmer at the cheeks, nose, ears and knuckles, paler on the forehead
      float bl=fb(vP*38.);diffuseColor.rgb*=.94+bl*.12;
      float warm=onHead*(exp(-dot(vec2(abs(q.x)-.42,q.y+.12),vec2(abs(q.x)-.42,q.y+.12))*9.)*.8+exp(-dot(q.xy-vec2(0.,-.12),q.xy-vec2(0.,-.12))*30.)*.6*step(.6,q.z)+exp(-pow((abs(q.x)-.86)*5.,2.))*.7);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.1,.86,.82),clamp(warm,0.,1.)*.55);
      // freckles and the odd mole
      float fr=smoothstep(.72,.8,vn(vP*420.))*uFreck*onHead*smoothstep(.0,.5,q.z);diffuseColor.rgb*=1.-fr*.32*vec3(.5,.8,1.);
      // lips: a soft edge, darker at the line where they meet
      vec2 lc=vec2(q.x,q.y-uMy);float lip=onHead*step(.55,q.z)*(1.-smoothstep(.85,1.05,length(lc/vec2(.24,.075+.03*uMood.y))));float seam=exp(-pow((lc.y+.004+uMood.y*.03*(1.-pow(abs(lc.x)/.24,2.)))/.012,2.))*step(abs(lc.x),.22);
      diffuseColor.rgb=mix(diffuseColor.rgb,uLip*(.9+bl*.15),lip*.62);diffuseColor.rgb*=1.-seam*.5*onHead;
      float inside=onHead*uMood.y*step(.55,q.z)*(1.-smoothstep(.7,1.,length(vec2(lc.x/.17,(lc.y+.02)/(.02+.05*uMood.y)))));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.03,.03),inside);
      // brows: short hairs that lie outwards
      for(int s=0;s<2;s++){float sx=s==0?1.:-1.;vec2 b=vec2(q.x*sx-.33,q.y-.27+.02*(q.x*sx-.33)*(q.x*sx-.33)*8.);float bw=(1.-smoothstep(.0,1.,length(b/vec2(.2,.045))))*step(.55,q.z)*onHead;float hs=vn(vec3(q.x*sx*90.-q.y*60.,q.y*240.,1.));diffuseColor.rgb=mix(diffuseColor.rgb,uBrow,bw*smoothstep(.25,.7,hs)*.92);}
      // a day's beard
      float bd=uBeard*onHead*step(.3,q.z)*smoothstep(-.05,-.28,q.y)*(1.-smoothstep(.0,1.,length(lc/vec2(.26,.11))))*(1.-step(.2,q.y));diffuseColor.rgb=mix(diffuseColor.rgb,uBrow*.7,bd*smoothstep(.45,.75,vn(vP*900.))*.7);
      `)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor=clamp(roughnessFactor+(fb(vP*90.)-.5)*.22-onHead*(.12*exp(-dot(q.xy-vec2(0.,.55),q.xy-vec2(0.,.55))*4.)+.14*exp(-dot(q.xy-vec2(0.,-.12),q.xy-vec2(0.,-.12))*24.))+lip*-.18,.25,.9);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      normal=bumpN(normal,-vViewPosition,(vn(vP*1400.)*.00012+fb(vP*260.)*.0003+uAge*onHead*smoothstep(.2,.5,q.z)*vn(vec3(q.x*6.,q.y*80.,0.))*.0007)*(1.-lip));`)
      // light that goes into the skin comes out redder at the edge of the shadow
      .replace('#include <opaque_fragment>', `float Lm=dot(outgoingLight,vec3(.3,.59,.11));outgoingLight+=diffuseColor.rgb*vec3(.5,.11,.05)*.35*smoothstep(.0,.12,Lm)*(1.-smoothstep(.12,.45,Lm));
      #include <opaque_fragment>`);
  });
}

/* ---------- cloth ---------- */
// what each kind of cloth does with light
export const FABRIC = {
  wool: { roughness: 0.92, sheen: 1, sheenRoughness: 0.4, nap: 0.00022, knit: 0.0002 },
  cotton: { roughness: 0.82, sheen: 0.55, sheenRoughness: 0.6, nap: 0.00012, knit: 0.0001 },
  waxed: { roughness: 0.55, sheen: 0.3, sheenRoughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.5, nap: 0.0003, knit: 0.0001 },
  nylon: { roughness: 0.42, sheen: 0.2, sheenRoughness: 0.4, clearcoat: 0.15, clearcoatRoughness: 0.4, nap: 0.0002, knit: 0.00008 },
  rubber: { roughness: 0.38, sheen: 0, clearcoat: 0.55, clearcoatRoughness: 0.32, nap: 0.0, knit: 0.00004 },
  leather: { roughness: 0.4, sheen: 0, clearcoat: 0.6, clearcoatRoughness: 0.28, nap: 0.0, knit: 0.00018 },
  straw: { roughness: 0.75, sheen: 0.2, sheenRoughness: 0.6, nap: 0.0002, knit: 0.0009 },
};
export function fabricOf(piece) {
  const t = (piece.made || []).join(' ').toLowerCase() + ' ' + (piece.name || '').toLowerCase();
  if (/rubber|welli|clog|pvc/.test(t)) return 'rubber';
  if (/leather|suede|patent/.test(t)) return 'leather';
  if (/wax|oilskin|ripstop|nylon|shell|parka/.test(t)) return /nylon|ripstop|parka|shell/.test(t) ? 'nylon' : 'waxed';
  if (/straw|raffia/.test(t)) return 'straw';
  if (/linen|canvas|chino|twill|denim|jean|cord/.test(t)) return 'linen';
  if (/wool|knit|jumper|beanie|roll-neck|tweed|felt|beret|lambswool|mohair|merino|moquette|towel/.test(t)) return 'wool';
  return 'cotton';
}
// the weave itself: the relief of a photographed cloth (Poly Haven, CC0), one per family, shared by every piece
const WEAVE = { cotton: ['jersey', 1, 9], wool: ['boucle', 1.6, 7], linen: ['linen', 1.2, 8], waxed: ['linen', 0.5, 8], nylon: ['linen', 0.3, 10], leather: ['leather', 0.8, 6], straw: ['linen', 1.4, 5], rubber: ['jersey', 0, 9] };
const weaves = {};
function weave(name) { if (!weaves[name]) { const t = new THREE.TextureLoader().load(new URL(`../img/weave/${name}.webp`, import.meta.url).href); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; weaves[name] = t; } return weaves[name]; }
export function cloth(u, map, normalMap, kind = 'cotton') {
  const f = FABRIC[kind] || FABRIC.cotton;
  const m = plain(strip({ map: map || null, vertexColors: true, roughness: f.roughness, metalness: 0, sheen: f.sheen, sheenRoughness: f.sheenRoughness ?? 0.5, sheenColor: new THREE.Color(0.55, 0.55, 0.55), sheenColorMap: map || null, clearcoat: f.clearcoat || 0, clearcoatRoughness: f.clearcoatRoughness || 0, normalMap: normalMap || null, envMapIntensity: 0.6 }));
  if (normalMap) m.normalScale.set(1.1, 1.1);
  return chain(m, (s) => {
    const [wn, wa, wk] = WEAVE[kind] || WEAVE.cotton;
    withPos(s); s.uniforms.uKnit = { value: f.knit * 0.4 }; s.uniforms.uNap = { value: f.nap }; s.uniforms.uWeave = { value: weave(wn) }; s.uniforms.uWv = { value: new THREE.Vector2(wa * 0.00055, wk) };
    s.fragmentShader = 'uniform float uKnit,uNap;uniform sampler2D uWeave;uniform vec2 uWv;\n' + s.fragmentShader;
    s.fragmentShader = s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
      // dye is never quite even, and a little dust collects in the folds
      diffuseColor.rgb*=.95+fb(vP*24.)*.1;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      // creases that hang with the weight of the cloth, then the nap of the weave
      float cr=fb(vec3(vP.x*26.,vP.y*5.,vP.z*26.));float wv=mix(texture2D(uWeave,vP.xy*uWv.y).r,texture2D(uWeave,vP.zy*uWv.y).r,smoothstep(.3,.7,abs(normal.x)));
      normal=bumpN(normal,-vViewPosition,cr*.0045+vn(vP*vec3(700.,700.,700.))*uKnit+vn(vP*2600.)*uNap+(wv-.5)*uWv.x);`);
  });
}

/* ---------- hair ---------- */
export function hair(u, col, crown) {
  const c = new THREE.Color(col), m = plain(strip({ vertexColors: true, roughness: 0.48, metalness: 0, sheen: 1, sheenRoughness: 0.3, sheenColor: c.clone().lerp(new THREE.Color('#fff2e0'), 0.5), envMapIntensity: 0.7 }));
  Object.assign(u, { uCrown: { value: crown.clone() } });
  return chain(m, (s) => {
    Object.assign(s.uniforms, u); withPos(s);
    s.fragmentShader = 'uniform vec3 uCrown;\n' + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 hq=vP-uCrown;float ha=atan(hq.x,hq.z),hr=length(hq);float strand=vn(vec3(ha*90.,hr*14.,0.))*.6+vn(vec3(ha*260.,hr*30.,3.))*.4;
      diffuseColor.rgb*=.62+strand*.62;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(.5-strand)*.3,.25,.8);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=bumpN(normal,-vViewPosition,strand*.0016);');
  });
}
// loose strands on the outside of the hair: the same shape drawn again, a little bigger each time, with holes in it
export function fuzz(u, col, crown, layer, of) {
  const m = plain(strip({ vertexColors: true, roughness: 0.55, metalness: 0, sheen: 1, sheenRoughness: 0.35, sheenColor: new THREE.Color(col).lerp(new THREE.Color('#fff2e0'), 0.5), envMapIntensity: 0.7, alphaTest: 0.5 }));
  const k = (layer + 1) / of;
  return chain(m, (s) => {
    Object.assign(s.uniforms, u, { uCrown: { value: crown.clone() }, uK: { value: k }, uL: { value: layer } }); withPos(s);
    s.vertexShader = 'uniform float uK;\n' + s.vertexShader.replace('#include <skinning_vertex>', `transformed+=objectNormal*(.0016+uK*.007);\n#include <skinning_vertex>`);
    s.fragmentShader = 'uniform vec3 uCrown;uniform float uK,uL;\n' + s.fragmentShader.replace('#include <alphatest_fragment>', `
      vec3 hq=vP-uCrown;float ha=atan(hq.x,hq.z),hr=length(hq);float strand=vn(vec3(ha*170.,hr*9.,uL))*.7+vn(vec3(ha*420.,hr*22.,1.))*.3;
      diffuseColor.a=step(.42+uK*.4,strand);diffuseColor.rgb*=.75+.5*strand+uK*.25;
      #include <alphatest_fragment>`);
  });
}

/* ---------- eyes ---------- */
let irisCanvas = null;
function irisPic() {
  if (irisCanvas) return irisCanvas;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), m = 64;
  g.fillStyle = '#f3ece6'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(190,60,60,${0.05 + Math.random() * 0.1})`; g.lineWidth = 0.6; g.beginPath(); const a = Math.random() * 6.28; g.moveTo(m + Math.cos(a) * 62, m + Math.sin(a) * 62); g.lineTo(m + Math.cos(a + 0.2) * 44, m + Math.sin(a + 0.2) * 44); g.stroke(); }
  const r = 30; const gr = g.createRadialGradient(m, m, 6, m, m, r); gr.addColorStop(0, '#fff'); gr.addColorStop(0.8, '#ddd'); gr.addColorStop(0.92, '#666'); gr.addColorStop(1, 'rgba(60,60,60,0)'); g.fillStyle = gr; g.beginPath(); g.arc(m, m, r + 2, 0, 7); g.fill();
  for (let i = 0; i < 160; i++) { const a = (i / 160) * 6.28, l = 0.5 + Math.random() * 0.5; g.strokeStyle = `rgba(0,0,0,${0.12 + Math.random() * 0.2})`; g.lineWidth = 0.8; g.beginPath(); g.moveTo(m + Math.cos(a) * 9, m + Math.sin(a) * 9); g.lineTo(m + Math.cos(a) * r * l, m + Math.sin(a) * r * l); g.stroke(); }
  g.fillStyle = '#050304'; g.beginPath(); g.arc(m, m, 9, 0, 7); g.fill();
  irisCanvas = c; return c;
}
const eyeMats = new Map();
export function eyeMaterial(iris) {
  if (eyeMats.has(iris)) return eyeMats.get(iris);
  const t = new THREE.CanvasTexture(irisPic()); t.colorSpace = THREE.SRGBColorSpace;
  const m = plain(strip({ map: t, roughness: 0.05, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.1 }));
  // the iris is painted on the front of the ball itself, so it turns with it and the clear coat lies over it like a cornea
  chain(m, (s) => { s.uniforms.uIris = { value: new THREE.Color(iris) }; s.vertexShader = 'varying vec3 vLp;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLp=position;'); s.fragmentShader = 'uniform vec3 uIris;varying vec3 vLp;\n' + s.fragmentShader.replace('#include <map_fragment>', `vec3 lp=normalize(vLp);vec2 iu=.5+lp.xy*.47;vec4 tc=texture2D(map,iu);float ir=(1.-smoothstep(.215,.245,length(iu-.5)))*step(0.,lp.z);vec3 scl=vec3(.9,.86,.83)*mix(.62,1.,smoothstep(-.2,.7,lp.z));diffuseColor.rgb=mix(scl,uIris*tc.rgb*1.5,ir);`); });
  eyeMats.set(iris, m); return m;
}
