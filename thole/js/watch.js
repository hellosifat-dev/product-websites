// The watch itself: loads the model, dresses the metal, and runs the wheels at their real ratios.
import * as THREE from '../vendor/three.min.js';
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);

/* ---------- the metal: one physical material with a machine finish worked into it ---------- */
const FIN = { plain: 0, geneva: 1, perlage: 2, circular: 3, sun: 4, brush: 5, snail: 6, leather: 7, dial: 8, back: 9, dome: 10 };
const HEAD_V = 'attribute float aA; attribute float aS; attribute vec2 aUv; varying vec3 vP; varying vec3 vO; varying vec2 vAo; varying vec2 vL;\n';
const HEAD_F = `varying vec3 vP; varying vec3 vO; varying vec2 vAo; varying vec2 vL; uniform mat3 normalMatrix; uniform float uE, uTaps; uniform vec3 uK; uniform sampler2D uInk, uHide; uniform vec3 uInk1, uInk2, uInk3; uniform vec3 uLamp;
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f)*2.-1.;}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
vec3 gTilt=vec3(0.),gGroove=vec3(0.);float gSpread=0.;\n`;
const SURF = `
float flatTop=smoothstep(.96,.995,abs(vO.z)); float fw=length(fwidth(vP.xy));
#if FIN==1
  { float u=dot(vP.xy,vec2(.819,.574))/1.55, f=fract(u)-.5, along=dot(vP.xy,vec2(-.574,.819)); float fine=1.-smoothstep(.02,.12,fw);
    gTilt=vec3(.819,.574,0.)*(f*.30+n1(u*38.+n1(along*.5)*1.5)*.035*fine)*flatTop; roughnessFactor=mix(roughnessFactor*.35,roughnessFactor+n1(u*23.)*.03*fine,flatTop); gGroove=vec3(-.574,.819,0.); gSpread=.10*flatTop; }
#elif FIN==2
  { vec2 q=vP.xy/.54; float best=-1.; vec2 bd=vec2(0.); for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 c=floor(q)+vec2(i,j);vec2 ce=c+.5+vec2(mod(c.y,2.)*.5-.25,0.);vec2 d=q-ce;if(dot(d,d)<.62&&c.y*64.+c.x+4096.>best){best=c.y*64.+c.x+4096.;bd=d;}}
    float fine=1.-smoothstep(.05,.3,fw); float l=length(bd)+1e-4; gTilt=vec3(bd/l*(l*.11+n1(l*34.)*.065),0.)*flatTop*fine; roughnessFactor+=.06; }
#elif FIN==3
  { float l=length(vP.xy)+1e-4; float fine=1.-smoothstep(.02,.1,fw); gTilt=vec3(vP.xy/l*n1(l*46.)*.06*fine,0.)*flatTop; gGroove=vec3(-vP.y,vP.x,0.)/l; gSpread=.16*flatTop; roughnessFactor=mix(roughnessFactor*.5,roughnessFactor,flatTop); }
#elif FIN==4
  { float l=length(vP.xy)+1e-4,a=atan(vP.y,vP.x); gTilt=vec3(-vP.y,vP.x,0.)/l*n1(a*160.)*.03*flatTop; gGroove=vec3(vP.xy/l,0.); gSpread=.22*flatTop; }
#elif FIN==5
  { float side=1.-smoothstep(.3,.75,abs(vO.z)); float fine=1.-smoothstep(.02,.16,fw); gTilt=vec3(0.,0.,1.)*(n1(vP.z*24.)*.05+n1(vP.z*61.)*.04)*side*fine; roughnessFactor=mix(roughnessFactor*.42,roughnessFactor,side); gGroove=normalize(cross(vec3(0.,0.,1.),vO)+1e-4); gSpread=.12*side; }
#elif FIN==6
  { float l=length(vP.xy)+1e-4,a=atan(vP.y,vP.x); float s=a+l*.42; float fine=1.-smoothstep(.02,.12,fw); vec2 rd=vP.xy/l,tg=vec2(-rd.y,rd.x); vec2 g=normalize(rd+tg*.42*l); gTilt=vec3(vec2(-g.y,g.x)*n1(s*95.)*.05*fine,0.)*flatTop; roughnessFactor=mix(roughnessFactor*.45,roughnessFactor,flatTop); gGroove=vec3(g,0.); gSpread=.40*flatTop; }
#elif FIN==7
  { vec3 t=texture2D(uInk,vL*vec2(.034,.034)).rgb; gTilt=vec3((t.r-.5)*1.5,(t.g-.5)*1.5,0.); diffuseColor.rgb*=mix(.52,1.12,t.b)*(1.-.22*smoothstep(7.6,9.6,abs(vL.x)))*(.90+.13*n2(vL*.35)+.09*n2(vL*1.7+9.)); roughnessFactor=clamp(roughnessFactor+(.75-t.b)*.35,.3,1.); }
#elif FIN==8
  { vec3 k=texture2D(uInk,vP.xy/33.6+.5).rgb*step(.5,vO.z); float l=length(vP.xy)+1e-4; bool sub=length(vP.xy-vec2(0.,-7.))<4.05&&vP.z<.4; vec2 c=sub?vP.xy-vec2(0.,-7.):vP.xy; l=length(c)+1e-4;
    diffuseColor.rgb*=1.-.20*smoothstep(9.,16.5,length(vP.xy)); if(sub){float fine=1.-smoothstep(.03,.12,fw);gTilt=vec3(c/l*sin(l*34.)*.09*fine,0.);diffuseColor.rgb*=.86;}else{float a=atan(c.y,c.x);gGroove=vec3(c/l,0.);gSpread=.40;gTilt=vec3(-c.y,c.x,0.)/l*(n1(a*190.)*.022+n1(a*47.)*.02);}
    float m=max(k.r,max(k.g,k.b)); diffuseColor.rgb=mix(diffuseColor.rgb,(uInk1*k.r+uInk2*k.g+uInk3*k.b)/max(m,.001),m); roughnessFactor=mix(roughnessFactor,.55,m); metalnessFactor*=1.-m; gSpread*=1.-m; }
#elif FIN==9
  { float on=step(vO.z,-.9); vec2 uv=vec2(-vP.x,vP.y)/34.+.5; float e=.0012; float k=texture2D(uInk,uv).r*on; float gx=texture2D(uInk,uv+vec2(e,0.)).r-texture2D(uInk,uv-vec2(e,0.)).r,gy=texture2D(uInk,uv+vec2(0.,e)).r-texture2D(uInk,uv-vec2(0.,e)).r; float l=length(vP.xy); gGroove=vec3(-vP.y,vP.x,0.)/l; gSpread=.16*flatTop; roughnessFactor=mix(roughnessFactor*.5,roughnessFactor,flatTop); gTilt=(vec3(vP.xy/l*n1(l*40.)*.04,0.)+vec3(-gx,gy,0.)*-.8*on)*flatTop; diffuseColor.rgb*=1.-.62*k; roughnessFactor+=.2*k; }
#elif FIN==10
  { float top=smoothstep(.9,.99,vO.z); gTilt=vec3(clamp(vP.x*.62,-.34,.34)+n1(vP.x*30.)*.012,vP.y*.006,0.)*top; gGroove=vec3(0.,1.,0.); gSpread=.05*top; }
#endif
roughnessFactor=clamp(roughnessFactor,.03,1.);
`;
const IBL = THREE.ShaderChunk.lights_fragment_maps.replace('vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );', `
 vec3 iblRadiance; if(gSpread>.001){ vec3 gd=normalize(normalMatrix*gGroove); vec3 sd=normalize(cross(gd,geometryNormal)); iblRadiance=vec3(0.); float w=0.; for(float i=-4.;i<=4.;i+=1.){ float k=exp(-i*i*.11); iblRadiance+=k*getIBLRadiance(geometryViewDir,normalize(geometryNormal+sd*i*gSpread*.62),material.roughness); w+=k; } iblRadiance/=w; } else iblRadiance=getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );`);
const shared = { uE: { value: 0 }, uTaps: { value: 5 }, uLamp: { value: new THREE.Vector3() } };
const white = (() => { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); t.needsUpdate = true; return t; })();
export function metal(o = {}) {
  const { fin = 'plain', color = '#fff', rough = 0.2, metal: m = 1, ink = white, extra = {}, glass, ...rest } = o;
  const M = new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: m, ...rest });
  M.userData.u = { ...shared, uInk: { value: ink }, uInk1: { value: new THREE.Color('#fff') }, uInk2: { value: new THREE.Color('#16245c') }, uInk3: { value: new THREE.Color('#b3123c') }, uK: { value: new THREE.Vector3() }, uHide: { value: white }, ...extra };
  M.defines = { ...M.defines, FIN: FIN[fin] }; M.customProgramCacheKey = () => 'thole' + FIN[fin] + (glass ? 'g' : '');
  M.onBeforeCompile = s => {
    Object.assign(s.uniforms, M.userData.u);
    s.vertexShader = HEAD_V + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position*60.; vO=normal; vAo=vec2(aA,aS); vL=aUv*163.835;');
    s.fragmentShader = HEAD_F + s.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>' + SURF)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(normal+normalize(normalMatrix[0])*gTilt.x+normalize(normalMatrix[1])*gTilt.y+normalize(normalMatrix[2])*gTilt.z);')
      .replace('#include <lights_fragment_maps>', IBL)
      .replace('#include <aomap_fragment>', 'float ao=mix(vAo.x,vAo.y,uE); ao=ao*.86+.14; float aoS=clamp(pow(ao,.8)*1.15,0.,1.); reflectedLight.indirectDiffuse*=ao; reflectedLight.indirectSpecular*=mix(vec3(aoS),vec3(1.),diffuseColor.rgb*aoS*(1.-aoS));\n#ifdef USE_CLEARCOAT\nclearcoatSpecularIndirect*=aoS;\n#endif');
    if (glass) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float ga=pow(1.-abs(dot(normal,geometryViewDir)),3.)*.5+.02; diffuseColor.a=ga; outgoingLight=totalSpecular*uK.x+vec3(.62,.74,.78)*ga*uK.y;\n#include <opaque_fragment>');
  };
  return M;
}

/* ---------- file ---------- */
let file;
export const loadWatch = (url = new URL('../model/watch.bin', import.meta.url)) => file ||= fetch(url).then(r => { if (!r.ok) throw new Error('model ' + r.status); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }).then(buf => {
  const dv = new DataView(buf), n = dv.getUint32(4, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))), geo = {}, at = {};
  for (const p of head.parts) {
    let o = 8 + n + p.o; const g = new THREE.BufferGeometry(), all = new Uint8Array(buf);
    // stored as differences, low bytes first, then high bytes
    const wide = (count, ch, Out) => { const a = new Out(count * ch), N = count * ch; for (let c = 0, i = o; c < ch; c++) for (let k = 0, s = 0; k < count; k++, i++) { const z = all[i] | all[i + N] << 8; s = s + ((z >>> 1) ^ (z & 1 ? 0x7fff : 0) | (z & 1) << 15) & 65535; a[k * ch + c] = s; } o += N * 2; return a; };
    const thin = (count, ch) => { const a = new Int8Array(count * ch); for (let c = 0; c < ch; c++) for (let k = 0, s = 0; k < count; k++, o++) { s = s + all[o] & 255; a[k * ch + c] = s; } return a; };
    const a = new THREE.InterleavedBuffer(wide(p.v, 4, Int16Array), 4), b = new THREE.InterleavedBuffer(thin(p.v, 4), 4);
    g.setAttribute('position', new THREE.InterleavedBufferAttribute(a, 3, 0, true)); g.setAttribute('aA', new THREE.InterleavedBufferAttribute(a, 1, 3, true)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(b, 3, 0, true)); g.setAttribute('aS', new THREE.InterleavedBufferAttribute(b, 1, 3, true));
    if (p.u) g.setAttribute('aUv', new THREE.BufferAttribute(wide(p.v, 2, Int16Array), 2, true));
    g.setIndex(new THREE.BufferAttribute(wide(p.i, 1, Uint16Array), 1)); g.computeBoundingSphere(); geo[p.n] = g; at[p.n] = p.at;
  }
  return { head, geo, at };
});

/* ---------- light: a tent with two soft boxes and a dark card, as a watch is photographed ---------- */
export function studio(renderer) {
  const s = new THREE.Scene(), P = new THREE.PMREMGenerator(renderer), box = new THREE.BoxGeometry(1, 1, 1);
  const wall = new THREE.Mesh(new THREE.SphereGeometry(30, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;void main(){vec3 n=normalize(d);float up=n.y*.5+.5;vec3 c=mix(vec3(.105,.11,.115),vec3(.64,.655,.66),smoothstep(.12,.95,up));c+=vec3(.31,.31,.30)*pow(max(n.z,0.),2.)*smoothstep(-.4,.7,n.y+.2);c*=1.-.72*smoothstep(.16,.02,abs(n.x*.8+n.y*.35-.05))*step(0.,n.z);gl_FragColor=vec4(c,1.);}' })); s.add(wall);
  const lamp = (x, y, z, w, h, v, c = '#fff') => { const m = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(v) })); m.position.set(x, y, z); m.scale.set(w, h, 0.1); m.lookAt(0, 0, 0); s.add(m); };
  lamp(-9, 13, 9, 13, 8, 7.5, '#fffaf0'); lamp(15, 3, 6, 3.2, 14, 6, '#f2f8ff'); lamp(-16, -2, 2, 2.5, 12, 2.6); lamp(2, 16, -8, 14, 4, 4.5); lamp(3, -14, 7, 9, 2.4, 1.6, '#ffe8cf');
  lamp(-9, 13, -9, 12, 8, 6.5, '#fffaf0'); lamp(14, 4, -8, 3.2, 14, 5, '#f2f8ff');
  const t = P.fromScene(s, 0.012).texture; P.dispose(); return t;
}

/* ---------- how far each part travels when the watch comes apart, in mm along its own axis ---------- */
export const APART = { crystal: 66, bezel: 55, rehaut: 55, cap: 47, minute: 44.5, minutelume: 44.5, hour: 41.5, hourlume: 41.5, second: 38, index: 31, indexlume: 31, dial: 25, dialrim: 26.5, case: 9, crown: 9, plate: -7, jewelsplate: -3.5, barrel: -13, mainspring: -13, fourth: -17, centre: -20, third: -23.5, escape: -21, lever: -21, stones: -21, palletbridge: -27, jewelpallet: -28.5, barrelbridge: -35, trainbridge: -35, jewels: -39, screws: -42, ratchet: -41, crownwheel: -41, screwswind: -45, balance: -47, weights: -47, roller: -47, hairspring: -51, cockfoot: -54, cock: -56, jewelcock: -59, shock: -61, screwscock: -61, back: -72, backglass: -72 };
const INSIDE = ['plate', 'jewelsplate', 'barrel', 'mainspring', 'fourth', 'centre', 'third', 'escape', 'lever', 'stones', 'palletbridge', 'jewelpallet', 'barrelbridge', 'trainbridge', 'jewels', 'screws', 'ratchet', 'crownwheel', 'screwswind', 'balance', 'weights', 'roller', 'hairspring', 'cockfoot', 'cock', 'jewelcock', 'shock', 'screwscock', 'back', 'backglass'];
const FACE = ['crystal', 'cap', 'minute', 'minutelume', 'hour', 'hourlume', 'second', 'index', 'indexlume', 'dial', 'dialrim', 'rehaut'];
const OUTER = new Set([...FACE, 'bezel', 'case', 'crown', 'back', 'backglass']);
export const MOVEMENT = INSIDE.filter(n => !/^back/.test(n));
// what turns, and how: seconds of watch time for one turn, + is anticlockwise seen from the dial
const TEETH = [['barrel', 72, 'centre', 12], ['centre', 80, 'third', 10], ['third', 75, 'fourth', 10], ['fourth', 96, 'escape', 8]];
const TURN = { barrel: 21600, centre: -3600, third: 450, fourth: -60, escape: 5 };
export const BEATS = 6;   // ticks a second: 21,600 an hour

export class Watch {
  constructor(d, { small = false } = {}) {
    this.d = d; this.root = new THREE.Group(); this.p = {}; this.mats = {}; this.T = 0; this.power = 1; this.amp = 1; this.e = 0; this.dark = 0; this.crownTurn = 0; this.windTurn = 0; this.solo = null; this.lift = {}; this.small = small; this.see = null;
    const steel = '#cfcdc8', silver = '#ece5d6', brass = '#e6cc9c', blue = '#2c468f', M = this.mats;
    M.case = metal({ fin: 'brush', color: steel, rough: 0.30 }); M.polish = metal({ color: '#d9d8d5', rough: 0.07 }); M.crown = metal({ color: steel, rough: 0.16 }); M.back = metal({ fin: 'back', color: steel, rough: 0.30 });
    M.crystal = metal({ glass: true, color: '#000', rough: 0.02, metal: 0, transparent: true, depthWrite: false, ior: 1.7, extra: { uK: { value: new THREE.Vector3(0.17, 0.2, 0) } } }); M.backglass = metal({ glass: true, color: '#000', rough: 0.02, metal: 0, transparent: true, depthWrite: false, extra: { uK: { value: new THREE.Vector3(0.4, 0.3, 0) } } });
    M.dial = metal({ fin: 'dial', color: '#e4761b', rough: 0.36, metal: 0.55, clearcoat: 0.14, clearcoatRoughness: 0.1 }); M.index = metal({ color: '#e6e4df', rough: 0.08 }); M.blue = metal({ color: blue, rough: 0.16 }); M.hands = metal({ fin: 'dome', color: blue, rough: 0.13 }); M.second = metal({ color: blue, rough: 0.2 });
    M.lume = metal({ color: '#eef0dc', rough: 0.7, metal: 0, emissive: '#5dffc0', emissiveIntensity: 0 });
    M.plate = metal({ fin: 'perlage', color: silver, rough: 0.24 }); M.bridge = metal({ fin: 'geneva', color: silver, rough: 0.27 }); M.under = metal({ fin: 'geneva', color: silver, rough: 0.27 }); M.under.userData.u.uE = this.bareE = { value: 0 }; M.brass = metal({ fin: 'circular', color: brass, rough: 0.27 }); M.barrel = metal({ fin: 'circular', color: brass, rough: 0.3 }); M.steelw = metal({ fin: 'snail', color: '#cfd0d2', rough: 0.22 }); M.steel = metal({ color: '#d2d3d6', rough: 0.14 }); M.gold = metal({ color: '#eac07a', rough: 0.16 }); M.balance = metal({ fin: 'circular', color: '#e8c791', rough: 0.2 });
    M.ruby = metal({ color: '#a80d33', rough: 0.06, metal: 0, clearcoat: 1, clearcoatRoughness: 0.03, emissive: '#5c0219', emissiveIntensity: 0.3, ior: 1.77 }); M.spring = metal({ color: '#2c49b8', rough: 0.2, side: THREE.DoubleSide }); M.main = metal({ color: '#b9bcc2', rough: 0.25, side: THREE.DoubleSide });
    M.leather = metal({ fin: 'leather', color: '#6d3a1e', rough: 0.7, metal: 0, sheen: 0.12, sheenRoughness: 0.7 }); M.thread = metal({ color: '#e9dfc6', rough: 0.9, metal: 0 });
    const W = { crystal: 'crystal', bezel: 'polish', rehaut: 'polish', case: 'case', crown: 'crown', back: 'back', backglass: 'backglass', dial: 'dial', dialrim: 'polish', index: 'index', indexlume: 'lume', hour: 'hands', minute: 'hands', hourlume: 'lume', minutelume: 'lume', second: 'second', cap: 'hands', plate: 'plate', barrelbridge: 'under', trainbridge: 'bridge', cock: 'bridge', cockfoot: 'plate', palletbridge: 'steel', screws: 'blue', screwscock: 'blue', screwswind: 'blue', jewels: 'ruby', jewelpallet: 'ruby', jewelcock: 'ruby', jewelsplate: 'ruby', stones: 'ruby', roller: 'ruby', shock: 'gold', barrel: 'barrel', ratchet: 'steelw', crownwheel: 'steelw', centre: 'brass', third: 'brass', fourth: 'brass', escape: 'steel', lever: 'steel', balance: 'balance', weights: 'gold', hairspring: 'spring', mainspring: 'main', strap12: 'leather', strap6: 'leather', stitch: 'thread', buckle: 'polish' };
    for (const n in d.geo) {
      const m = new THREE.Mesh(d.geo[n], M[W[n]]), g = new THREE.Group(); m.scale.setScalar(60); g.position.set(...d.at[n], 0); g.add(m); this.root.add(g); this.p[n] = g; g.mesh = m; m.name = n; const clear = /crystal|backglass/.test(n); m.castShadow = !clear && !/^(jewel|screw|stitch|stones|roller|shock|weights|hairspring|indexlume|hourlume|minutelume)/.test(n); m.receiveShadow = !clear; if (clear) m.renderOrder = 5;
    }
    for (const n of ['lever', 'stones', 'balance', 'weights', 'roller', 'hairspring']) this.p[n].rotation.z = d.head.line;
    this.p.crown.position.set(19.25, 0, -2); this.p.crown.rotation.set(0, Math.PI / 2, 0, 'YXZ'); this.p.mainspring.visible = false;
    /* set each wheel so its teeth stand in the gaps of the one before */
    this.zero = { barrel: 0 }; const at = d.at; for (const [a, na, b, nb] of TEETH) { const f = Math.atan2(at[b][1] - at[a][1], at[b][0] - at[a][0]), pa = ((f - this.zero[a]) * na / TAU) % 1; this.zero[b] = f + Math.PI - (0.5 - pa) * TAU / nb; }
    const esc = this.zero.escape, want = d.head.line, bite = TAU / 8; let best = 9; for (let k = 0; k < 8; k++) { const z = esc + k * bite, off = ((z - want) / (TAU / 15) % 1 + 1) % 1; const q = Math.abs(off - 0.35); if (q < best) { best = q; this.zero.escape = z; } }
    /* the spring breathes: turn the inside with the balance, hold the outside still */
    const hs = M.spring, old = hs.onBeforeCompile; hs.userData.u.uTwist = { value: 0 }; hs.onBeforeCompile = s => { old(s); s.vertexShader = 'uniform float uTwist;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{float r=length(position.xy)*60.;float k=1.-clamp((r-.45)/2.75,0.,1.);float a=uTwist*k*k;float c=cos(a),s=sin(a);float b=1.+uTwist*.03*k*(1.-k)*4.;transformed.xy=mat2(c,s,-s,c)*transformed.xy*b;}'); }; hs.customProgramCacheKey = () => 'thole-spring';
    { const a = d.geo.hairspring.attributes.position; let far = 0, end = 0; for (let i = 0; i < a.count; i++) { const r = Math.hypot(a.getX(i), a.getY(i)); if (r > far) { far = r; end = Math.atan2(a.getY(i), a.getX(i)); } } this.pin = Math.atan2(-0.9 - at.balance[1], -13.2 - at.balance[0]) - end; }
    this.noUv(); this.glow();
  }
  noUv() { for (const n in this.d.geo) { const g = this.d.geo[n]; if (!g.attributes.aUv) g.setAttribute('aUv', new THREE.BufferAttribute(new Int8Array(g.attributes.position.count * 2), 2, true)); } }
  /* light that spills round the lume when the lamp is out */
  glow() {
    const soft = (w, h, paint) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, w, h); paint(x); const t = new THREE.CanvasTexture(c); return new THREE.MeshBasicMaterial({ map: t, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, depthTest: false, opacity: 0, color: '#46f5b4', toneMapped: false }); };
    const px = 512, k = px / 44, bar = (x, a, r0, r1, w, off = 0) => { x.save(); x.translate(px / 2, px / 2); x.rotate(a); x.fillStyle = '#fff'; x.fillRect(off * k - w / 2 * k, -r1 * k, w * k, (r1 - r0) * k); x.restore(); };
    const dial = soft(px, px, x => { for (const [b, al] of [[26, 0.55], [9, 0.6]]) { x.filter = `blur(${b}px)`; x.globalAlpha = al; for (let h = 0; h < 12; h++) if (h !== 6) for (const o of h ? [0] : [-0.52, 0.52]) bar(x, h * TAU / 12, 12.2, 14.4, 0.8, o); } });
    const hand = (r0, r1, w) => soft(px, px, x => { for (const [b, al] of [[24, 0.6], [8, 0.6]]) { x.filter = `blur(${b}px)`; x.globalAlpha = al; bar(x, 0, r0, r1, w); } });
    const plane = new THREE.PlaneGeometry(44, 44); this.halo = [['index', dial, 1], ['hour', hand(2.7, 7.2, 1), 1.6], ['minute', hand(3.4, 11.4, 0.8), 1.8]].map(([n, m, z]) => { const q = new THREE.Mesh(plane, m); q.position.z = z; q.renderOrder = 8; q.visible = false; this.p[n].add(q); return q; });
  }
  setDial({ base, metal: m = 0.55, rough = 0.36, inkA, inkB, inkC, hands, lume }) {
    const u = this.mats.dial.userData.u; this.to = { base: new THREE.Color(base), m, rough, a: new THREE.Color(inkA), b: new THREE.Color(inkB), c: new THREE.Color(inkC), hands: new THREE.Color(hands), second: new THREE.Color(inkC) };
    if (!this.dressed) { this.dressed = true; this.mats.dial.color.copy(this.to.base); this.mats.dial.metalness = m; this.mats.dial.roughness = rough; u.uInk1.value.copy(this.to.a); u.uInk2.value.copy(this.to.b); u.uInk3.value.copy(this.to.c); this.mats.hands.color.copy(this.to.hands); this.mats.second.color.copy(this.to.hands); }
  }
  dress(dt) {
    const t = this.to; if (!t) return; const k = 1 - Math.exp(-dt * 7), M = this.mats, u = M.dial.userData.u; M.dial.color.lerp(t.base, k); M.dial.metalness = mix(M.dial.metalness, t.m, k); M.dial.roughness = mix(M.dial.roughness, t.rough, k); u.uInk1.value.lerp(t.a, k); u.uInk2.value.lerp(t.b, k); u.uInk3.value.lerp(t.c, k); M.hands.color.lerp(t.hands, k); M.second.color.lerp(t.hands, k); if (this.leather) M.leather.color.lerp(this.leather, k); if (this.thread) M.thread.color.lerp(this.thread, k);
    if (this.steel) for (const n of ['case', 'polish', 'crown', 'back']) M[n].color.lerp(this.steel, k);
  }
  setInk(tex) { this.mats.dial.userData.u.uInk.value = tex; } setEngraving(tex) { this.mats.back.userData.u.uInk.value = tex; } setLeather(tex) { this.mats.leather.userData.u.uInk.value = tex; }
  /* sec: watch time in seconds (its fraction decides where the balance is), day: seconds since midnight shown by the hands */
  run(sec, day) {
    const p = this.p, b = sec * BEATS, i = Math.floor(b), f = b - i, step = ease(clamp(f / 0.16)), T = (i + step) / BEATS, swing = Math.sin((b - 0.08) * Math.PI) * 4.4 * this.amp;
    for (const n in TURN) p[n].rotation.z = this.zero[n] + (T / TURN[n] * TAU) % TAU;
    p.ratchet.rotation.z = -this.windTurn * 0.35; p.crownwheel.rotation.z = this.windTurn * 0.7; p.crown.rotation.z = this.crownTurn; p.mainspring.rotation.z = p.barrel.rotation.z;
    const flip = (i % 2 ? 1 : -1) * mix(-1, 1, step) * 0.088; p.lever.rotation.z = p.stones.rotation.z = this.d.head.line + flip;
    for (const n of ['balance', 'weights', 'roller']) p[n].rotation.z = this.d.head.line + swing; p.hairspring.rotation.z = this.pin; this.mats.spring.userData.u.uTwist.value = swing;
    const D = Math.floor(day * BEATS) / BEATS + (step - 1) / BEATS; p.second.rotation.z = -(D % 60) / 60 * TAU; p.minute.rotation.z = p.minutelume.rotation.z = -(D % 3600) / 3600 * TAU; p.hour.rotation.z = p.hourlume.rotation.z = -(D % 43200) / 43200 * TAU;
  }
  /* e: the works apart, out: the case and dial apart, bare: the case and dial gone from sight, strap: 1 on, 0 off; front: does the dial face us? */
  pose({ e = 0, out = e, bare = 0, strap = 1, front = 1 }) {
    this.e = e; const p = this.p, only = this.see; const up = n => clamp((this.lift[n] || 0) / -20), E = clamp(Math.max(e, out) * 3.5); shared.uE.value = Math.max(E, up('barrelbridge')); this.bareE.value = Math.max(E, up('ratchet'));
    const late = (v, a) => ease(clamp(v * 1.35 - 0.35 * (1 - Math.abs(a) / 72)));
    for (const n in APART) { const a = APART[n], o = OUTER.has(n), z = a * late(o ? out : e, a) * (o ? 1 + bare * 5 : 1); p[n].position.z = z + (n === 'crown' ? -2 : 0) + (this.lift[n] || 0); }
    const off = 1 - strap; p.strap12.position.y = 80 * off * off; p.strap6.position.y = -80 * off * off; p.strap12.visible = p.strap6.visible = strap > 0.02; p.stitch.visible = p.buckle.visible = strap > 0.985;
    const apO = out > 0.0015 || bare > 0.001, apI = e > 0.0015; for (const n of INSIDE) p[n].visible = apI || apO || front < 0.12; for (const n of FACE) p[n].visible = apO || front > -0.12; if (bare > 0.995) for (const n of OUTER) p[n].visible = false;
    p.mainspring.visible = false; if (only) for (const n in p) p[n].visible = only.has(n);
    const lit = this.dark; this.mats.lume.emissiveIntensity = lit * 2.1; for (const h of this.halo) { h.visible = lit > 0.01 && front > 0.1; h.material.opacity = lit * 0.62; }
  }
}
export { THREE };
