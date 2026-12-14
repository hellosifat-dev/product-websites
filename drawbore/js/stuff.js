// What things are made of: timber that is solid all the way through, woven wool, limewash and painted boards.
import * as THREE from '../vendor/three.min.js';

const col = (h) => new THREE.Color(h), mix = (a, b, t) => a + (b - a) * t, smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// a is the pale early growth, b the dark line where the year ends, c the odd streak. rings per metre, pore: how open the grain is, loud: how much the years show.
export const WOODS = {
  ash: { name: 'Ash', a: '#D9C6A6', b: '#AE9068', c: '#E6DAC2', rings: 250, pore: .8, loud: .62, note: 'Pale, springy, and loud in the grain.' },
  oak: { name: 'Oak', a: '#BF9A69', b: '#8F6B43', c: '#CFB083', rings: 380, pore: 1, loud: .5, note: 'Heavy. Goes honey-coloured near a window.' },
  cherry: { name: 'Cherry', a: '#B5764F', b: '#8C5034', c: '#C8936B', rings: 330, pore: .22, loud: .42, note: 'Pink the day it leaves us, deep red by its third summer.' },
  walnut: { name: 'Walnut', a: '#6E4C37', b: '#3F2A1D', c: '#8C674C', rings: 260, pore: .62, loud: .7, note: 'Dark from the start. Shows dust, hides wine.' },
  blue: { name: 'Blue ash', a: '#4A60B2', b: '#2A3C82', c: '#7085C6', rings: 250, pore: .8, loud: .62, note: 'Ash, stained with the blue from our chalk lines.' },
};
export const CLOTHS = {
  undyed: { name: 'Undyed', hex: '#DDD5C5' }, moss: { name: 'Moss', hex: '#6B6F4E' }, plum: { name: 'Plum', hex: '#6F3F5B' }, marigold: { name: 'Marigold', hex: '#D39C38' }, slate: { name: 'Slate', hex: '#4A586C' },
};

/* ---------- one small block of noise, used by everything ---------- */
const NOISE = (() => {
  const n = 32, d = new Uint8Array(n ** 3 * 4); let s = 7919; for (let i = 0; i < d.length; i++) { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; d[i] = s >> 16; }
  const t = new THREE.Data3DTexture(d, n, n, n); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
})();
const uN = { value: NOISE }, AO = { value: 1 };
const GN = `
uniform highp sampler3D uN;
vec4 N(vec3 p){return texture(uN,p/32.);}
vec4 NS(vec3 p){vec3 i=floor(p),f=p-i;return texture(uN,(i+f*f*(3.-2.*f)+.5)/32.);}
`;
const VERT = (s) => s.replace('#include <common>', '#include <common>\nattribute vec3 gp;attribute vec3 gx;varying vec3 vGp;varying vec3 vGx;varying vec3 vWp;')
  .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGp=gp;vGx=gx;\n#ifdef USE_INSTANCING\nvWp=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;\n#else\nvWp=(modelMatrix*vec4(position,1.)).xyz;\n#endif');
// a height in metres becomes a tilt of the surface; what is hidden in a corner loses the sky first and the sun last
const BUMP = '#include <normal_fragment_maps>\n#ifdef FINE\n{vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),r1=cross(dy,normal),r2=cross(normal,dx);float det=dot(dx,r1);normal=normalize(abs(det)*normal-sign(det)*(dFdx(gH)*r1+dFdy(gH)*r2));}\n#endif';
const SHUT = '#include <aomap_fragment>\nfloat oc=clamp(vGx.y,0.,1.)*uAo;reflectedLight.indirectDiffuse*=1.-oc*.92;reflectedLight.indirectSpecular*=1.-oc;reflectedLight.directDiffuse*=1.-oc*.3;reflectedLight.directSpecular*=1.-oc*.6;';

/* ---------- timber ---------- */
const WOOD = `
varying vec3 vGp;varying vec3 vGx;varying vec3 vWp;uniform vec3 uA,uB,uC,uA2,uB2,uC2;uniform vec3 uR,uR2;uniform float uWipe,uAo;float gRough,gH;
vec3 timber(vec3 p,float bd,float end,vec3 a,vec3 b,vec3 c,vec3 k3){
  vec4 w=NS(p*vec3(1.5,7.,7.)+bd*9.),w2=NS(p*vec3(4.5,42.,42.)+3.7);
  vec2 q=p.yz+vec2(.11,.17)+(w.xy-.5)*.036+(w2.xy-.5)*.0042;
  float R=length(q)*k3.x,r=R+(NS(vec3(R*.19,.4+bd*7.,.7)).x-.5)*3.,aa=fwidth(r),f=fract(r);
  float year=N(vec3(floor(r)*3.37+.5,bd*31.,.5)).x;
  float late=smoothstep(.2,.86,f)*(1.-smoothstep(.93,1.,f));late=mix(late*mix(.45,1.15,year),.4,smoothstep(.3,.9,aa));
  vec4 fb=N(p*vec3(9.,330.,330.)+5.),fb2=N(p*vec3(34.,1500.,1500.));
  float po=smoothstep(.57,.8,N(p*vec3(26.,900.,900.)+1.).z)*(1.-smoothstep(.1,.62,f))*k3.y*(1.-smoothstep(.35,.9,aa));
  float lum=.5+(fb.x-.5)*1.15+(fb2.y-.5)*.8;
  vec3 k=mix(a,b,clamp(late*k3.z+(w.z-.5)*.34+(fb.y-.5)*.2,0.,1.));k=mix(k,c,smoothstep(.52,.9,w.w)*.42);
  k*=.9+.2*lum;k*=1.-.3*po;k*=mix(.86,1.11,fract(bd*7.31));k*=mix(vec3(1.035,.995,.94),vec3(.975,1.,1.045),fract(bd*3.77));
  if(end>.02){float an=atan(q.y,q.x);float ray=smoothstep(.56,.72,N(vec3(an*210.,R*.35,3.)).y),dt=smoothstep(.55,.75,N(vec3(1.,p.yz*1300.)).w);
    vec3 e=mix(a,b,.36+.5*late)*(.74+.12*ray-.2*dt*k3.y);k=mix(k,e,smoothstep(.45,.85,end));}
  gRough=.47+.1*(fb.y-.5)+.1*(w2.z-.5)+.2*po+.3*smoothstep(.45,.85,end);
  gH=(-po*.00007+(late-.4)*.000012+(fb2.y-.5)*.000035+(fb.x-.5)*.00004)*(1.-smoothstep(.5,1.4,aa));return k;}
`;
/** Wood whose colours are shared uniforms: change them once and every part changes, from the floor up. */
export function timber(fine = true) {
  const v3 = () => ({ value: new THREE.Vector3(120, 1, 1) }), c3 = () => ({ value: col('#fff') });
  const u = { uA: c3(), uB: c3(), uC: c3(), uA2: c3(), uB2: c3(), uC2: c3(), uR: v3(), uR2: v3(), uWipe: { value: 9 }, uN, uAo: AO };
  const m = new THREE.MeshStandardMaterial({ roughness: .5, metalness: 0 }); m.defines = { ...m.defines, ...(fine ? { FINE: 1 } : {}) };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, m.userData.extra || {}); s.vertexShader = VERT(s.vertexShader);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + GN + WOOD + (m.userData.head || ''))
      .replace('#include <color_fragment>', `bool nw=vWp.y+(NS(vWp*9.).x-.5)*.1<uWipe;diffuseColor.rgb=timber(vGp,vGx.x,vGx.z,nw?uA2:uA,nw?uB2:uB,nw?uC2:uC,nw?uR2:uR);${m.userData.body || ''}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRough;').replace('#include <normal_fragment_maps>', BUMP).replace('#include <aomap_fragment>', SHUT);
  };
  let id = '', raf = null; const put = (w, s) => { u['uA' + s].value.set(w.a); u['uB' + s].value.set(w.b); u['uC' + s].value.set(w.c); u['uR' + s].value.set(w.rings, w.pore, w.loud); };
  return { mat: m, u, get id() { return id; }, busy: () => raf !== null,
    set(k, now) { const w = WOODS[k] || WOODS.ash; if (k === id) return; if (!id || now || still) { put(w, ''); put(w, '2'); u.uWipe.value = 9; } else { put(WOODS[id], ''); put(w, '2'); u.uWipe.value = -.1; raf = 0; } id = k; },
    tick(dt) { if (raf === null) return false; raf += dt / .75; u.uWipe.value = mix(-.1, 2, smooth(raf) ** 1.4); if (raf >= 1) { raf = null; u.uWipe.value = 9; } return true; } };
}

/* ---------- things drawn once by the graphics card and then only looked up ---------- */
const FILM = {};
function bake(r, name, w, h, body, wrap = THREE.RepeatWrapping) {
  if (FILM[name]) return FILM[name]; const t = new THREE.WebGLRenderTarget(w, h, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: wrap, wrapT: wrap, depthBuffer: false, anisotropy: Math.min(8, r.capabilities.getMaxAnisotropy()) });
  const m = new THREE.ShaderMaterial({ uniforms: { uN }, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 vU;${GN}${body}`, depthTest: false, toneMapped: false }), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), s = new THREE.Scene(), was = r.getRenderTarget(); q.frustumCulled = false; s.add(q);
  r.setRenderTarget(t); r.render(s, new THREE.Camera()); r.setRenderTarget(was); m.dispose(); q.geometry.dispose(); return (FILM[name] = t.texture);
}
// a two and two twill, 36 yarns to twelve centimetres: height, colour of the yarn, depth between yarns
const WEAVE = `
float rn(float n){return fract(sin(n*91.17+4.1)*43758.5453);}
void main(){vec2 p=vU*36.,i=floor(p),f=p-i-.5;float over=step(mod(i.x+i.y,4.),1.5);vec2 y=over>.5?vec2(f.x,f.y):vec2(f.y,-f.x);float id=over>.5?i.x:i.y+40.,al=over>.5?p.y:p.x;
  float run=mod(i.x+i.y,4.)-(over>.5?0.:2.)+(over>.5?f.y:f.x)+.5,arch=sin(clamp(run/2.,0.,1.)*3.1416);
  float body=sqrt(max(0.,1.-pow(abs(y.x)*1.9,2.))),tw=sin((al*1.6+y.x*2.4)*6.2832),fz=N(vec3(vU*512.,3.)).x;
  float h=body*(.45+.55*arch)+tw*.07+(fz-.5)*.22,slub=NS(vec3(id*5.3,al/36.*32.,2.)).y,tone=.5+(rn(id)-.5)*.5+(slub-.5)*.5+(fz-.5)*.5+tw*.05;
  gl_FragColor=vec4(h*.8+.1,tone,body*(.4+.6*arch),1.);}`;
/** Wool cloth: you see yarn up close, a heathered colour further off and a soft edge of light round it. */
export function cloth(r, fine = true) {
  const n = fine ? 1024 : 512, u = { uK: { value: col('#E5DFD2') }, uY: { value: bake(r, 'weave', n, n, WEAVE) }, uN, uAo: AO }, to = col('#E5DFD2'); let on = false;
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, envMapIntensity: .8 }); m.defines = { ...m.defines, ...(fine ? { FINE: 1 } : {}) };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = VERT(s.vertexShader);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vGp;varying vec3 vGx;varying vec3 vWp;uniform vec3 uK;uniform sampler2D uY;uniform float uAo;float gH;${GN}`)
      .replace('#include <color_fragment>', `vec3 an=abs(normalize(cross(dFdx(vGp),dFdy(vGp))));vec2 wv=an.y>.6?vGp.xz:an.x>.6?vGp.zy:vGp.xy;vec4 lo=NS(vGp*11.),lo2=NS(vGp*38.+9.);wv+=(lo.xy-.5)*.012;vec3 yn=texture(uY,wv/.12).rgb;
      vec3 kk=uK*(.62+.62*yn.g);kk=mix(kk,vec3(dot(kk,vec3(.33)))*vec3(1.1,1.04,.94),.10+.16*(yn.g-.5));diffuseColor.rgb=kk*(.6+.5*yn.b)*(.93+.14*lo.z);gH=yn.r*.0011+(lo.w-.5)*.011+(lo2.x-.5)*.0016;`)
      .replace('#include <normal_fragment_maps>', BUMP).replace('#include <aomap_fragment>', SHUT)
      .replace('#include <opaque_fragment>', 'float rim=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.6);outgoingLight+=mix(uK,vec3(.8),.35)*rim*.34*(outgoingLight+.06);\n#include <opaque_fragment>');
  };
  return { mat: m, set(k, now) { to.set((CLOTHS[k] || CLOTHS.undyed).hex); if (now || still) u.uK.value.copy(to); on = true; }, tick(dt) { if (!on) return false; u.uK.value.lerp(to, 1 - Math.exp(-dt * 7)); const d = Math.abs(u.uK.value.r - to.r) + Math.abs(u.uK.value.g - to.g) + Math.abs(u.uK.value.b - to.b); if (d < .004) { u.uK.value.copy(to); on = false; } return true; } };
}
export const shut = AO;
/** Anything else with a rough skin. glsl gets P (metres on the object), Q (metres in the room) and G (which way it faces), and may change diffuseColor and gH, its height. */
export function rough(opt, glsl, uniforms = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: .95, metalness: 0, ...opt }); m.defines = { ...m.defines, FINE: 1 };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uN }, uniforms); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;varying vec3 vQ;varying vec3 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;vG=normal;vQ=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;varying vec3 vQ;varying vec3 vG;float gH;' + GN + Object.entries(uniforms).map(([k, v]) => `uniform ${v.value.isTexture ? 'sampler2D' : v.value.isVector3 ? 'vec3' : v.value.isVector2 ? 'vec2' : 'float'} ${k};`).join('')).replace('#include <color_fragment>', '#include <color_fragment>\nvec3 P=vP,Q=vQ,G=abs(vG);gH=0.;' + glsl).replace('#include <normal_fragment_maps>', BUMP);
  }; m.customProgramCacheKey = () => glsl; return m;
}
export const bark = () => rough({ color: '#fff' }, `float an=atan(P.z,P.y);vec3 b=vec3(P.x*7.,an*9.,1.);vec4 w=NS(b*vec3(1.,.5,1.));b.y+=(w.x-.5)*2.4;b.x+=(w.y-.5)*1.4;
  float r1=1.-abs(NS(b*vec3(1.,2.2,1.)).x*2.-1.),r2=1.-abs(NS(b*vec3(2.6,5.,1.)+4.).y*2.-1.),fi=N(vec3(P.x*90.,an*120.,2.)).z;float h=smoothstep(.15,.95,1.-r1*.7-r2*.35)+fi*.18;
  vec3 k=mix(vec3(.045,.032,.024),vec3(.24,.185,.14),h);k=mix(k,vec3(.30,.31,.24),smoothstep(.55,.8,NS(vec3(P.x*5.,an*2.,8.)).w)*.45*h);diffuseColor.rgb=k*(.8+.4*fi);gH=h*.0035;`);
export const films = (r) => ({ plaster: bake(r, 'plaster', 1024, 1024, PLASTER, THREE.MirroredRepeatWrapping), boards: bake(r, 'boards', 1024, 2048, BOARDS), weave: FILM.weave });

/* ---------- the place it all stands in ---------- */
const PLASTER = `
float hgt(vec2 p){vec2 w=(NS(vec3(p*5.,1.)).xy-.5)*.5;float a=NS(vec3((p+w*.16)*vec2(9.,15.),4.)).x,s=NS(vec3(dot(p+w*.3,vec2(.8,.6))*13.,dot(p+w*.3,vec2(-.6,.8))*52.,7.)).y;return a*.16+s*.11+N(vec3(p*150.,2.)).z*.1+N(vec3(p*420.,5.)).x*.07;}
void main(){vec2 p=vU;float e=1./900.,d=hgt(p+vec2(e,-e))-hgt(p-vec2(e,-e)),cl=NS(vec3(p*3.5,11.)).x*.6+NS(vec3(p*8.,13.)).y*.4;gl_FragColor=vec4(.5+d*1.5+(cl-.5)*.34,.5,.5,1.);}`;
// eight painted boards to a metre and a quarter, laid towards the wall
const BOARDS = `
float rn(float n){return fract(sin(n*91.17+4.1)*43758.5453);}
void main(){float bx=vU.x*8.,id=floor(bx),x=fract(bx)-.5,jo=fract(vU.y+rn(id+.3)),by=abs(jo-.5),g=N(vec3(vU.x*520.,vU.y*22.,id)).x*.5+N(vec3(vU.x*1500.,vU.y*60.,id+4.)).y*.5;
  float cup=x*x*-.28,gap=1.-smoothstep(.0,.02,.5-abs(x)),end=1.-smoothstep(.0,.0013,.5-by),lip=(smoothstep(.45,.485,x)-smoothstep(.45,.485,-x))*(1.-gap);
  float nail=0.;for(int k=0;k<1;k++){vec2 q=vec2((abs(x)-.3)*.16,(.5-by-.011)*2.56);nail=max(nail,1.-smoothstep(.0022,.0042,length(q)));}
  float wear=smoothstep(.55,.85,NS(vec3(vU*vec2(5.,7.),20.)).x)*smoothstep(.45,.7,N(vec3(vU.x*180.,vU.y*14.,9.)).z);
  float s=.5+(rn(id+floor(vU.y+rn(id+.3)+.5)*7.)-.5)*.13+(g-.5)*.17+cup*.7+lip*.1+wear*.07;s-=gap*.34+end*.3+nail*.12;gl_FragColor=vec4(s,.5+(g-.5)*.6-wear*.4-gap*.5,0.,1.);}`;
export const WALL = -1.95;
const SOFT = `varying vec3 vWp;uniform vec3 uT,uSd,uSc;uniform vec4 uL;uniform sampler2D uW,uF;uniform float uOp,uTx,uBl,uOut;
float soft(float pen){
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
  vec3 c=vDirectionalShadowCoord[0].xyz/vDirectionalShadowCoord[0].w;c.z+=directionalLightShadows[0].shadowBias;bool off=c.x<0.||c.y<0.||c.x>1.||c.y>1.||c.z>1.;
  float ph=interleavedGradientNoise(gl_FragCoord.xy)*6.2832,s=0.;vec2 q=pen*uTx/directionalLightShadows[0].shadowMapSize;for(int i=0;i<SOFT;i++)s+=textureLod(directionalShadowMap[0],vec3(c.xy+vogelDiskSample(i,SOFT,ph)*q,c.z),0.);return off?uOut:s/float(SOFT);
#else
  return 1.;
#endif
}
void main() {`;
const FLOOR = `
  vec3 v=normalize(cameraPosition-vWp);vec2 t=texture(uF,vWp.xz/vec2(1.28,2.56),uBl).rg;float lit=1.+(t.r-.5)*.78;
  float back=dot(vWp.xz,-normalize(uSd.xz+1e-5)),dw=vWp.z-(${WALL.toFixed(2)}),sh=soft(mix(.004,.05,clamp(back*.8,0.,1.)));
  float f=pow(1.-max(v.y,0.),4.);vec3 c=uT*.9*lit;c*=1.-.34*exp(-dw/.07)-.12*exp(-dw/.5);c=mix(c,uT*1.08,f*(.28+.5*(t.g-.5)));
  c*=mix(1.05,.82,smoothstep(.6,5.2,length(vWp.xz-vec2(-.2,.3))));`;
const LIME = `
  float y=vWp.y;vec2 t=texture(uW,vWp.xy/3.4,uBl).rg;float lit=1.+(t.r-.5)*.62,sk=1.-smoothstep(.148,.15+.02*uBl,y),sh=soft(.055);vec3 c=uT*lit;c*=1.-.1*exp(-y/.5);
  vec3 k=uT*1.05*(1.-.3*(1.-smoothstep(.126,.136,y))*smoothstep(.116,.126,y))*(1.+.08*smoothstep(.138,.146,y));k*=1.-.42*exp(-y/.012);c=mix(c*(1.-.2*exp(-(y-.15)/.012)*step(.15,y)),k,sk);
  c*=mix(1.06,.84,smoothstep(.4,4.6,length((vWp.xy-vec2(-.6,1.7))*vec2(.8,1.))));`;
const LAST = `
  c*=mix(vec3(1.),uSc,.22);c=mix(c,c*vec3(.46,.49,.63),(1.-sh)*uOp);
  if(uL.w>.001){vec3 d=vWp-uL.xyz;c+=(uT+.34)*vec3(1.,.60,.27)*lit*uL.w*.62/(.4+dot(d,d));}
  c*=1.+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)*.012;gl_FragColor=vec4(c,1.);`;
/** A limewashed wall and a painted floor, both the colour of whichever part of the page you are in. */
export class Place {
  constructor(W) {
    const r = W.r, f = !W.phone, n = f ? 1024 : 512, u = this.u = { uT: { value: col('#C9D6E8') }, uW: { value: bake(r, 'plaster', n, n, PLASTER, THREE.MirroredRepeatWrapping) }, uF: { value: bake(r, 'boards', n, n * 2, BOARDS) }, uSd: { value: new THREE.Vector3(0, 1, 0) }, uSc: { value: col('#fff') }, uOp: { value: .7 }, uTx: { value: 300 }, uBl: { value: 0 }, uOut: { value: 1 }, uL: { value: new THREE.Vector4(0, 1.28, 0, 0) } };
    this.to = u.uT.value.clone(); this.on = false; this.g = new THREE.Group();
    const mat = (floor) => {
      const m = new THREE.ShadowMaterial(); m.transparent = false; m.toneMapped = false; m.defines = { SOFT: f ? 12 : 6 };
      m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;');
        s.fragmentShader = s.fragmentShader.replace('void main() {', SOFT).replace('gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );', (floor ? FLOOR : LIME) + LAST);
      }; m.customProgramCacheKey = () => (floor ? 'floor' : 'wall') + f; return m;
    };
    const fl = this.floor = new THREE.Mesh(new THREE.PlaneGeometry(34, 24), mat(true)), wa = this.wall = new THREE.Mesh(new THREE.PlaneGeometry(34, 9), mat(false)); fl.rotation.x = -Math.PI / 2; fl.position.z = WALL + 12; wa.position.set(0, 4.5, WALL); fl.receiveShadow = wa.receiveShadow = true; this.g.add(fl, wa); W.scene.add(this.g);
  }
  tint(c, now) { this.to.set(c); if (now || still) this.u.uT.value.copy(this.to); this.on = true; }
  tick(dt) { if (!this.on) return false; const a = this.u.uT.value; a.lerp(this.to, 1 - Math.exp(-dt * 5)); if (Math.abs(a.r - this.to.r) + Math.abs(a.g - this.to.g) + Math.abs(a.b - this.to.b) < .003) { a.copy(this.to); this.on = false; } return true; }
}
