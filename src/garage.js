// Puts a drivable car on screen from its recipe: real 3D models or code-built bodies, plus kit, wheels, dents, lights and power effects.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import meta from './carmeta.json';
import { buildRear } from './rear.js';
import { lite } from './tier.js';
import { CARS } from './roster.js';
import { MEME0 } from './cfg.js';
import { once, retry } from './load.js';
import { LIGHT, SHADE, carUniforms, dress, paint, time } from './paint.js';
import { createShell, cut, regions, relief } from './shell.js';
import { createRig } from './transformation.js';
import { createDamage } from './damage.js';
import { hueOf } from './cosmetics.js';
import { breathe, buildWear, flameOf, metalOf, plateMesh, plateOf, prism, rimOf } from './wear.js';
import { RIOT, archOf, profileOf, stageAt, stageTime } from './riotProfiles.js';
import { M, buildKit, buildMeme, buildTop, buildWheel, std, C } from './cars.js';

const { PI, min, max, hypot, abs, sin, exp, sign } = Math, cl = (v, a = 0, b = 1) => min(b, max(a, v)), loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), cache = new Map(), base = import.meta.env.BASE_URL;
/** Loads a model once and flattens it to {body: [[geometry, role]], wheels: [...4]}, in metres. */
/** The files store surface directions in coarse steps, which shows as ragged highlights on glossy paint. Rebuild them from the shape, then even them out; real creases stay (anything turning more than ~14 degrees). */
export function smooth(geo) {
  const P = geo.attributes.position.array, N = geo.attributes.normal.array, I = geo.index.array, n = N.length / 3, id = new Uint32Array(n), seen = new Map(), S = 2e3;
  for (let i = 0; i < n; i++) { const o = i * 3, k = `${Math.round(P[o] * S)},${Math.round(P[o + 1] * S)},${Math.round(P[o + 2] * S)},${Math.round(N[o] * 5)},${Math.round(N[o + 1] * 5)},${Math.round(N[o + 2] * 5)}`; let j = seen.get(k); if (j === undefined) seen.set(k, j = i); id[i] = j; } // copies of one point act as one
  const step = add => { const A = new Float32Array(N.length); for (let t = 0; t < I.length; t += 3) add(A, id[I[t]] * 3, id[I[t + 1]] * 3, id[I[t + 2]] * 3); for (let i = 0; i < n; i++) { const o = i * 3, q = id[i] * 3, l = Math.hypot(A[q], A[q + 1], A[q + 2]); if (l > 1e-12 && (A[q] * N[o] + A[q + 1] * N[o + 1] + A[q + 2] * N[o + 2]) / l > .97) { A[q] /= l; A[q + 1] /= l; A[q + 2] /= l; for (let c = 0; c < 3; c++) N[o + c] = A[q + c]; } } };
  step((A, a, b, c) => { const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1; for (const q of [a, b, c]) if ((x * N[q] + y * N[q + 1] + z * N[q + 2]) / l > .97) { A[q] += x; A[q + 1] += y; A[q + 2] += z; } });
  for (let k = 0; k < 3; k++) step((A, a, b, c) => { for (const [p, q] of [[a, b], [b, c], [c, a], [b, a], [c, b], [a, c]]) { const d = N[p] * N[q] + N[p + 1] * N[q + 1] + N[p + 2] * N[q + 2]; for (let i = 0; i < 3; i++) A[p + i] += N[p + i] + (d > .97 ? N[q + i] : N[p + i]); } });
}
/** Phones: a rival's glass, trim and lamps become one coloured mesh, a third of the draw calls. Paint and brake lights stay their own. */
const FLAT = { glass: '#0a0d12', light: '#eef4ff', metal: null, misc: null };
function fewer(parts, role) {
  const keep = parts.filter(([, r]) => !(r in FLAT)), rest = parts.filter(([, r]) => r in FLAT); if (rest.length < 2) return parts;
  for (const [g, r] of rest) if (!g.attributes.color) { const c = new THREE.Color(FLAT[r] || '#777'), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
  return [...keep, [mergeGeometries(rest.map(([g]) => g)), role]];
}
export function model(id, lod) {
  const key = id + (lod ? '.lod' : '');
  return once(cache, key, () => retry(`car ${key}`, () => loader.loadAsync(`${base}cars/${key}.glb`)).then(g => {
    const out = { body: [], wheels: [[], [], [], []] }; g.scene.updateMatrixWorld(true);
    g.scene.traverse(m => {
      if (!m.isMesh) return; const geo = new THREE.BufferGeometry(), src = m.geometry; for (const k of ['position', 'normal', 'color']) { const a = src.attributes[k]; if (!a) continue; const n = k === 'color' ? 3 : a.itemSize, f = new Float32Array(a.count * n); for (let i = 0; i < a.count; i++) for (let j = 0; j < n; j++) f[i * n + j] = a.getComponent(i, j); geo.setAttribute(k, new THREE.BufferAttribute(f, n)); }
      geo.setIndex(src.index); geo.applyMatrix4(m.matrixWorld); if (!lod && /paint/.test(m.material.name)) smooth(geo); let o = m; while (o.parent && !/^(body|w\d)$/.test(o.name)) o = o.parent; (o.name[0] === 'w' ? out.wheels[+o.name[1]] : out.body).push([geo, m.material.name]);
    }); if (lite && lod) { out.body = fewer(out.body, 'mix'); out.wheels = out.wheels.map(w => fewer(w, 'misc')); } return out;
  }));
}
const isMeme = cfg => cfg.body >= MEME0;
if (!lite) dress(M.black, carUniforms({ paint: '#3a3d44', accent: '#000' }), 5); // wings, splitters and diffusers are woven carbon
export const ready = (cfg, lod) => isMeme(cfg) ? Promise.resolve() : model(CARS[cfg.body].base, lod);

let blob; const glowTex = () => { if (blob) return blob; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.45, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return blob = new THREE.CanvasTexture(c); };
let under; /** Soft shadow under a car: dark belly, darkest where the four tyres touch. */
const underTex = () => { if (under) return under; const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d'), blur = (b, f) => { x.filter = `blur(${b}px)`; f(); }; x.fillStyle = '#fff'; blur(11, () => { x.globalAlpha = .85; x.fillRect(24, 30, 80, 196); }); x.globalAlpha = 1; blur(5, () => { for (const q of [30, 98]) for (const y of [66, 192]) { x.beginPath(); x.ellipse(q, y, 12, 17, 0, 0, 7); x.fill(); } }); return under = new THREE.CanvasTexture(c); };
// These bodies come with flat wheel covers; a forged twin-spoke rim goes over them.
const FORGED = ['hyper', 'wedge', 'endurance'], coverM = new THREE.MeshStandardMaterial({ color: '#0b0c0e', metalness: .5, roughness: .5 });
const forgedG = mergeGeometries([new THREE.TorusGeometry(.95, .05, 8, 44).rotateY(PI / 2), new THREE.CylinderGeometry(.17, .2, .16, 20).rotateZ(PI / 2), ...Array.from({ length: 10 }, (_, i) => new THREE.CylinderGeometry(.062, .045, .82, 6).scale(1.1, 1, 1).translate(0, .53, 0).rotateX((i >> 1) * PI * .4 + (i % 2 ? .2 : -.2)))]);
const discG = new THREE.CylinderGeometry(1, 1, .03, 40).rotateZ(PI / 2), caliperG = new THREE.BoxGeometry(.2, .26, .62), discM = new THREE.MeshStandardMaterial({ color: '#9aa0a6', metalness: .9, roughness: .35 }); // brakes, seen through the spokes
const bubbleGeo = new THREE.SphereGeometry(1, 40, 24), flameGeo = new THREE.LatheGeometry([[.055, 0], [.1, .12], [.125, .3], [.122, .55], [.1, .85], [.065, 1.15], [.028, 1.38], [0, 1.5]].map(p => new THREE.Vector2(...p)), lite ? 10 : 18).rotateX(-PI / 2);
/** A shield of six-sided cells: they light up one after another, ring outwards where something hits, flicker before the end and break apart. Clear in the middle, so the car and the road stay visible. */
const bubbleMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, ...LIGHT, uniforms: { uT: time, uC: { value: C('#3fa9ff') }, uOn: { value: 0 }, uOff: { value: 0 }, uLeft: { value: 9 }, uHit: { value: new THREE.Vector4(0, 0, 1, 9) } }, vertexShader: 'varying vec3 n,v,o; uniform float uOff; void main(){ o=position; n=normalize(normalMatrix*normal); vec4 p=modelViewMatrix*vec4(position*(1.+uOff*.16),1.); v=normalize(-p.xyz); gl_Position=projectionMatrix*p; }',
  fragmentShader: `varying vec3 n,v,o; uniform float uT,uOn,uOff,uLeft; uniform vec3 uC; uniform vec4 uHit; float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
    void main(){ float f=pow(1.-abs(dot(normalize(n),normalize(v))),2.4); vec3 d=normalize(o); vec2 p=vec2(atan(d.x,d.z)*5.093,asin(d.y)*5.2),r=vec2(1.,1.732),A=mod(p,r)-r*.5,B=mod(p-r*.5,r)-r*.5,q=dot(A,A)<dot(B,B)?A:B,id=p-q; vec2 s=abs(q); float e=max(dot(s,vec2(.5,.866)),s.x),line=smoothstep(.43,.49,e),c=h(floor(id*3.+.5)),pole=smoothstep(.95,.8,abs(d.y));
      float born=smoothstep(c*.55+.2*(1.-d.y)*.5,c*.55+.2*(1.-d.y)*.5+.18,uOn),flash=born*(1.-smoothstep(0.,.35,uOn-c*.55-.1)),gone=1.-smoothstep(c*.6,c*.6+.4,uOff);
      float w=acos(clamp(dot(d,normalize(uHit.xyz)),-1.,1.)),ring=exp(-pow((w-uHit.w*4.2)*3.4,2.))*exp(-uHit.w*2.6)+exp(-w*w*7.)*exp(-uHit.w*7.); float end=uLeft<1.3?.55+.45*step(0.,sin(uLeft*31.)):1.;
      float k=f*.95+line*pole*(.05+.3*f+1.5*ring)+ring*.75+flash*.7+.012; gl_FragColor=vec4((uC*k+vec3(.7,.9,1.)*(ring*line*pole+flash*line)*.8)*born*gone*end,1.); }` });
const flameMat = c => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, ...LIGHT, uniforms: { uT: time, uC: { value: C(c) } }, vertexShader: 'varying float z; varying vec3 n,e,o; uniform float uT; void main(){ z=-position.z/1.5; o=position; vec3 q=position; float w=z*z; q.x+=(sin(z*9.-uT*43.)+.6*sin(z*17.-uT*71.))*.035*w; q.y+=(cos(z*8.-uT*39.)+.6*sin(z*15.-uT*63.))*.035*w; n=normalize(normalMatrix*normal); vec4 p=modelViewMatrix*vec4(q,1.); e=normalize(-p.xyz); gl_Position=projectionMatrix*p; }',
  // White-blue core with the bright knots of a real jet, wrapped in torn flame that streams backwards.
  fragmentShader: 'varying float z; varying vec3 n,e,o; uniform float uT; uniform vec3 uC; float h(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5); } float vn(vec3 p){ vec3 i=floor(p),f=fract(p); f*=f*(3.-2.*f); vec2 k=vec2(1.,0.); return mix(mix(mix(h(i),h(i+k.xyy),f.x),mix(h(i+k.yxy),h(i+k.xxy),f.x),f.y),mix(mix(h(i+k.yyx),h(i+k.xyx),f.x),mix(h(i+k.yxx),h(i+1.),f.x),f.y),f.z); } void main(){ float f=abs(dot(normalize(n),normalize(e))),t=mod(uT,60.),v=vn(vec3(o.xy*16.,z*7.-t*19.))*.65+vn(vec3(o.xy*34.,z*15.-t*31.))*.35; float body=smoothstep(.15,.85,f*1.15+(v-.5)*(.5+z*1.5)-z*.62)*(1.-z)*smoothstep(0.,.05,z),core=pow(f,4.)*exp(-z*3.4),kn=pow(f,6.)*pow(.5+.5*cos(z*40.-1.2),5.)*exp(-z*2.6); gl_FragColor=vec4(mix(vec3(.16,.36,1.),uC,smoothstep(.06,.42,z+(v-.5)*.25))*body*2.7+vec3(.62,.8,1.)*core*3.2+vec3(1.,.86,.66)*kn*3.6,1.); }' });
export const TRAILC = ['#ff7a1a', '#ff4df0', '#8dff2a', '#38c8ff', '#ff3d7a'];

let carEnv = null, envK = 1; /** Reflections for car paint, set when an arena loads. */ export const setCarEnv = (t, k) => { carEnv = t; envK = k; };
const cuts = new Map(), reliefs = new Map(), kept = (map, k, f) => { if (!map.has(k)) map.set(k, f()); return map.get(k); };
/** scraps (damage.js) = this car goes racing: its panels can open and come off. simple = fewer added parts, for rivals on weak machines. */
export function buildCar(cfg, { lod = false, scraps = null, simple = false, env = null } = {}) {
  const envT = env || carEnv, envI = env ? 1 : envK;
  const spec = CARS[cfg.body], meme = isMeme(cfg), mt = meme ? null : meta[spec.base], size = mt ? mt.size : [1.9, 1.5, 4.3], u = carUniforms(cfg, mt);
  const root = new THREE.Group(), tilt = new THREE.Group(), body = new THREE.Group(); root.add(tilt); tilt.add(body); body.scale.set(cfg.w, cfg.h, cfg.l); root.visible = false; let dead = false, rear = null, tray = null, shell = null, rig = null, harm = null, kitG = null, dep = 0, since = 0, step = '', st = 0; const charge = new THREE.Color(hueOf(cfg, profileOf(cfg.body).hue)), rimF = rimOf(cfg), exh = flameOf(cfg); let wear = null;
  const accent = dress(std(cfg.accent, .32, .45), u), glow = new THREE.MeshBasicMaterial({ color: C(cfg.glow).multiplyScalar(2.2) }), own = [], anim = [], wheels = [];
  const mats = {
    paint: paint(cfg, u), paint2: spec.base === 'concept' && cfg.finish > 3 ? paint(cfg, u) : dress(new THREE.MeshPhysicalMaterial({ color: C(cfg.accent).lerp(C('#0b0c0e'), cfg.finish > 5 ? .55 : .1), metalness: .45, roughness: .34, clearcoat: .6 }), u), glass: dress(new THREE.MeshPhysicalMaterial({ color: '#0a0d12', roughness: .02, metalness: .35, clearcoat: 1 }), u),
    light: dress(new THREE.MeshStandardMaterial({ color: '#dfe6ee', roughness: .1, metalness: .2, emissive: '#eef4ff', emissiveIntensity: .7 }), u), tail: dress(new THREE.MeshStandardMaterial({ color: '#3a0508', roughness: .15, emissive: '#ff1a14', emissiveIntensity: .8 }), u),
    metal: dress(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .95, roughness: .3 }), u), misc: dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 }), u),
    rim: new THREE.MeshPhysicalMaterial(rimF ? { color: rimF.color, metalness: rimF.m, roughness: rimF.r, clearcoat: rimF.r > .4 ? 0 : .6, ...rimF.film && { iridescence: 1, iridescenceIOR: 1.9 }, ...rimF.e && { emissive: rimF.e, emissiveIntensity: .55 } } : { color: cfg.rim, metalness: .85, roughness: .24, clearcoat: .6 }), tyre: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92 }), mix: dress(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .3, roughness: .32 }), u), red: new THREE.MeshStandardMaterial({ color: '#5a0a0c', emissive: '#ff1a14', emissiveIntensity: .8 }),
  }; for (const [k, m] of Object.entries(mats)) { if (!meme) m.side = 2; if (lite && lod && m.isMeshPhysicalMaterial) m.clearcoat = 0; if (k !== 'misc' && k !== 'tyre') { m.envMap = envT; m.envMapIntensity = envI * (k === 'paint' ? .8 : 1); } else m.envMapIntensity = .25; }
  const mesh = (g, m, to) => { const x = new THREE.Mesh(g, m); x.receiveShadow = true; x.castShadow = !lite && !lod || m === mats.paint; /* phones and rivals: the shell alone gives the same shadow */ to.add(x); return x; };
  const addWheel = (x, y, z, r, parts, i) => { const piv = new THREE.Group(), sp = new THREE.Group(); piv.position.set(x, y, z); piv.add(sp); root.add(piv); let shoe = false; if (cfg.wheels || !parts) { const w = buildWheel(cfg.wheels, accent); w.scale.setScalar(r / .5); if (x < 0 && !w.shoe) w.scale.x *= -1; shoe = w.shoe; sp.add(w); own.push(w); } else for (const [g, role] of parts) mesh(g, role === 'metal' ? mats.rim : role === 'misc' ? mats.tyre : mats[role], sp); if (parts && !cfg.wheels && FORGED.includes(spec.base)) { let face = 0; for (const m of sp.children) if (m.material === mats.rim) { m.material = coverM; m.geometry.computeBoundingBox(); const q = m.geometry.boundingBox; face = max(face, q.max.x, -q.min.x); } if (!lite || !lod) { const m = mesh(forgedG, mats.rim, sp); m.scale.set(r * .6, r * .78, r * .78); m.position.x = sign(x) * (face - .01); m.castShadow = false; } } else if (parts && !cfg.wheels && !lod && !lite) { const s = sign(x) * -.05; mesh(discG, discM, sp).scale.set(1, r * .62, r * .62); const c = mesh(caliperG, accent, piv); c.scale.setScalar(r); c.position.set(s, r * .3, -r * .38); c.rotation.x = -.9; } piv.userData.home = piv.position.clone(); if (lite) flatten(piv); wheels.push({ piv, sp, r, x, y, shoe, front: z > 0, i, ph: [0, PI, PI, 0][i] }); };
  if (meme) { const m = buildMeme(cfg, u); body.add(m); own.push(m); anim.push(...m.anim); for (let i = 0; i < 4; i++) addWheel((i % 2 ? -.98 : .98) * cfg.w, .5, (i < 2 ? 1.45 : -1.45) * cfg.l, .5, null, i); crown(m.crown); put([]); arm([]); root.visible = true; }
  const done = meme ? Promise.resolve() : model(spec.base, lod).then(d => { if (dead) return; for (const [g, role] of d.body) mesh(g, mats[role] || mats.misc, body); rear = buildRear(spec.base, spec.base + lod, d.body, size, plateOf(cfg), m => { m.envMap = envT; m.envMapIntensity = envI; return dress(m, u); }); if (rear) { body.add(rear); tray = mesh(new THREE.BoxGeometry(size[0] * .8, .2, .5), M.black, body); tray.position.set(0, .27, -size[2] / 2 + .42); /* diffuser tray behind the fins */ } mt.wheels.forEach(([x, y, z, r], i) => addWheel(x * cfg.w, y, z * cfg.l, r, d.wheels[i], i)); crown({ y: size[1] - .03, z: -.35, s: .8 }); put(d.body); arm(d.body); root.visible = true; });
  function flatten(o) { o.traverse(m => m.castShadow = false); } // phones: see mesh()
  function crown(c) { const t = buildTop(cfg, accent); t.position.set(0, c.y, c.z); t.scale.setScalar(c.s); body.add(t); own.push(t); anim.push(...t.anim); const k = buildKit(cfg, meme ? [1.9, 1.35, 4.3] : size, accent, glow); body.add(k); own.push(k); anim.push(...k.anim); kitG = k; if (lite) { flatten(t); flatten(k); } }
  /** Earned parts follow the real shape of the body, so they sit right on every car. */
  function put(parts) {
    if (!rear && cfg.plate) { const p = plateMesh(plateOf(cfg)); p.position.set(0, meme ? .52 : max(.42, size[1] * .42), -size[2] / 2 - (meme ? .02 : .035)); body.add(p); own.push(p); }
    if (!cfg.spoil && !cfg.extra) return; let R; if (meme) { body.updateMatrixWorld(true); const inv = body.matrixWorld.clone().invert(), l = []; own[0].traverse(m => { if (m.isMesh && m.geometry.attributes.position) l.push(m.geometry.clone().applyMatrix4(inv.clone().multiply(m.matrixWorld))); }); R = relief(l, [2, 2.6, 4.3]); for (const g of l) g.dispose(); } else R = kept(reliefs, spec.base + (lod ? 'l' : ''), () => relief(parts.map(p => p[0]), size));
    wear = buildWear(cfg, R, accent); if (wear) { body.add(wear.back, wear.front, wear.low); anim.push(...wear.anim); if (lite) for (const k of ['back', 'front', 'low']) flatten(wear[k]); }
  }
  /** Get a car ready to fight: cut its panels free and fold its Riot Mode machinery away inside. */
  function arm(parts) {
    if (!scraps) return; const id = spec.base + (lod ? 'l' : ''), list = []; let R, box; body.updateMatrixWorld(true);
    if (meme) { const inv = body.matrixWorld.clone().invert(), geos = [], look = o => { if (o.userData.live) return; if (o.isMesh && o.geometry.attributes.position.count > 8) { o.updateWorldMatrix(true, false); const m = inv.clone().multiply(o.matrixWorld); if (!o.children.length && !cfg.any.startsWith('data:')) { o.geometry.applyMatrix4(m); o.position.set(0, 0, 0); o.quaternion.identity(); o.scale.setScalar(1); } geos.push([o, o.geometry]); } o.children.forEach(look); }; look(own[0]); const b = new THREE.Box3(); for (const [, g] of geos) { g.computeBoundingBox(); b.union(g.boundingBox); } const s = [min(2.4, max(b.max.x, -b.min.x) * 2), b.max.y, 4.3]; R = relief(geos.map(x => x[1]), s); box = regions(R, [[.98, .5, 1.45, .5], [-.98, .5, 1.45, .5], [.98, .5, -1.45, .5], [-.98, .5, -1.45, .5]], true); for (const [o] of geos) if (o.parent && !o.children.length) list.push([o, false]); }
    else { R = kept(reliefs, id, () => relief(parts.map(p => p[0]), size)); box = kept(reliefs, id + 'r', () => regions(R, mt.wheels)); body.children.forEach(o => { const p = parts.find(q => q[0] === o.geometry); if (p) list.push([o, !/^(paint2?|mix)$/.test(p[1])]); }); if (kitG) { const w = [-9, 9, R.top(0, .3 - size[2] / 2) + .06, 9, -9, -size[2] * .24]; box = { ...box, wing: w }; } }
    if (R.size[0] > 0) shell = createShell(body, list, box, meme ? undefined : (m, f) => kept(cuts, id + m.geometry.id, f), kitG ? kitG.children.filter(o => o.isMesh && !o.userData.live) : []); if (rear && shell.panels.rear) shell.keep(rear);
    rig = createRig(body, profileOf(cfg.body), shell, R, meme ? null : mt.wheels, meme ? 'm' + cfg.body + (cfg.body === MEME0 ? cfg.any.slice(0, 40) : '') : id, { color: charge, paint: mats.paint, accent, simple, shade: !lod, metal: metalOf(cfg), rainbow: cfg.hue === 7 ? prism : null }); harm = createDamage(shell, wheels, u, scraps);
  }
  const lay = new THREE.Group(), up = new THREE.Vector3(), rn = new THREE.Vector3(), al = new THREE.Quaternion(); root.add(lay); // shadow and glow lie on the road, however the car pitches
  const flat = (w, l, o, y, r) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), new THREE.MeshBasicMaterial({ map: glowTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, ...o })); m.rotation.x = -PI / 2; m.position.y = y; m.renderOrder = r; lay.add(m); return m; };
  const L = size[2] * cfg.l, W = size[0] * cfg.w, sh = flat(W * 1.5, L * 1.24, { color: '#000', map: underTex(), opacity: .96, ...SHADE }, .04, 3), g = flat(W * 1.9, L * 1.35, { color: C(cfg.glow).multiplyScalar(.3), ...LIGHT }, .05, 2);
  const glowC = C(cfg.glow), fm = flameMat(exh && exh !== 'prism' ? exh : TRAILC[cfg.trail]), fg = new THREE.SpriteMaterial({ map: glowTex(), color: C('#ffd2a0').multiplyScalar(1.6), transparent: true, depthWrite: false, ...LIGHT }), flames = [.36, -.36].map(x => { const f = new THREE.Mesh(flameGeo, fm); f.position.set(x * cfg.w, .36, -L / 2 + .12); const s = new THREE.Sprite(fg); s.scale.setScalar(.5); f.add(s); f.visible = false; tilt.add(f); return f; }); // cone of fire plus a hot soft glow at the pipe
  const bub = new THREE.Mesh(bubbleGeo, bubbleMat()); bub.scale.set(W * .85, 1.35, L * .66); bub.position.y = .6; bub.visible = false; bub.renderOrder = 5; root.add(bub);
  let beamK = .7, sq = 0, dn = 0, glowK = .3, bk = 0, sc = 1; const q = new THREE.Quaternion();
  return {
    root, cfg, done, size, mats, land(k = 1) { sq = min(1, k); }, /** Something hit the shield from direction x, z (car space). */ struck(x, z) { bub.material.uniforms.uHit.value.set(x, .25, z, 0); },
    /** Crumple the panel facing direction d (car space); a = damage points. */
    dent(d, a) { const hx = size[0] / 2, hy = size[1] * .42, hz = size[2] / 2, l = max(abs(d[0]) / hx, abs(d[1]) / hy, abs(d[2]) / hz, .01), p = u.uDent.value, x = d[0] / l + (Math.random() - .5) * .35, y = max(.25, .55 + d[1] / l * .5), z = d[2] / l + (Math.random() - .5) * .35, dep = min(.17, .025 + a * .0045); const near = p.find(v => v.w && hypot(v.x - x, v.z - z) < .7); if (near) near.w = min(.2, near.w + dep * .4); else p[dn++ % p.length].set(x, y, z, dep); },
    repair() { for (const v of u.uDent.value) v.w = 0; harm?.repair(); }, get rig() { return rig; }, get harm() { return harm; }, get shell() { return shell; }, get deployed() { return dep; }, /** Where the transformation is: '' spark press open lock free on. */ get step() { return step; }, get since() { return since; },
    /** Riot Mode and damage: follows the car's state, so it is right after a reset, a late packet or in a replay. */
    combat(c, dt, t) {
      if (!rig) return; const on = c.riot > 0 && !(c.out > 0); const pr = profileOf(cfg.body), all = stageTime(pr); if (c.out > 0) { if (dep) rig.hide(); dep = since = 0; step = ''; }
      else if (on) { const real = c.since ?? RIOT.time - c.riot; since = c.since !== undefined || abs(real - since) > .4 ? real : since + dt; /* right after a late packet too, and the same at any frame rate */ ({ step, k: dep } = stageAt(since, all)); } else { dep = max(0, dep - dt / .75); since = 0; step = ''; }
      // The body itself: it squats under the pressure, then springs into its new stance.
      const S = rig.stance, sq2 = on && since < all * .3 ? sin(min(1, since / (all * .3)) * PI) : 0, a1 = cl((dep - .3) / .5), k1 = on ? (dep > .3 ? a1 >= 1 ? 1 : 1 + 2.6 * (a1 - 1) ** 3 + 1.6 * (a1 - 1) ** 2 : 0) : dep * dep * (3 - 2 * dep); st = k1; body.position.y = S.drop * k1 - sq2 * .045; body.rotation.x = S.rake * k1;
      for (const w of wheels) if (w.piv.parent === root) { const s = sign(w.x); w.piv.position.x = w.x + s * S.track * k1; w.piv.rotation.z = s * S.camber * k1; w.piv.scale.x = 1 + (S.wide - 1) * k1; }
      if (wear) { const w = min(1, dep * 3.2), P = shell?.panels || {}, gone = n => P[n]?.flying; wear.back.position.y = wear.front.position.y = -.7 * w * w; wear.low.scale.x = 1 - .3 * w; wear.back.visible = w < 1 && !gone('wing') && !gone('deck') && !(c.out > 0); wear.front.visible = w < 1 && !gone('hoodL') && !gone('hoodR') && !(c.out > 0); wear.low.visible = w < 1; } // earned parts sink away before the machine comes out, and go when their panel goes
      const ajar = c.out > 0 ? 0 : c.stage === 4 ? 1 + .25 * sin(t * 9) : c.stage === 3 ? .45 + .25 * sin(t * 5) : 0; if (!(c.out > 0)) rig.set(dep, dt, t, on || dep ? 0 : ajar, on, on ? step === 'spark' ? 5 * (sin(t * 90) > 0) : 2.6 : 1 + ajar, { brake: c.braking ? 1 : 0, boost: c.boosting ? 1 : 0, steer: cl((c.wheel || 0) * 2.2, -1, 1), v: min(1, hypot(c.vx, c.vz) / 70), left: on ? c.riot / RIOT.time : 1 }); if (harm) harm.tick(c, t, dep > 0 || ajar > 0 ? rig.busy : null);
      const e = c.out > 0 ? 0 : step === 'spark' ? 1.6 * (sin(t * 90) > 0) : step === 'free' ? 1.4 : on ? .55 : c.stage >= 2 ? [0, 0, .1, .22, .4][c.stage] * (.6 + .4 * sin(t * (4 + c.stage * 2))) : 0; accent.emissive.copy(charge).multiplyScalar(e); if (harm) mats.light.emissiveIntensity = beamK * (step === 'spark' ? (sin(t * 90) > 0 ? 1.8 : .1) : harm.stage >= 3 ? 0 : harm.stage >= 1 && sin(t * 23) < -.3 ? .15 : 1);
    }, get dented() { return u.uDent.value.some(v => v.w > 0); },
    lights(k) { glowK = k; }, headOn(on) { mats.light.emissiveIntensity = beamK = on ? 5 : .7; },
    /** Pose from simulation state: c.vis is the interpolated transform. */
    sync(c, dt, t) {
      const p = c.vis, v = c.vx * sin(c.h) + c.vz * Math.cos(c.h), f = min(1, abs(v) / 70); root.position.set(p.x, p.y, p.z); root.quaternion.copy(q.set(p.q.x, p.q.y, p.q.z, p.q.w));
      u.uDirt.value = min(.5, u.uDirt.value + f * dt * .006); sq *= exp(-8 * dt); tilt.position.y = sin(t * 47 + c.slot * 9) * .004 * f - sq * .07;
      const want = (c.titan > 0 ? 1.35 : 1) * (c.mod?.size || 1); sc += (want - sc) * min(1, 7 * dt); root.scale.setScalar(sc);
      for (const w of wheels) {
        if (w.piv.parent !== root) continue; // torn off
        w.piv.position.y = w.y + max(-.16, min(.13, -(c.susp?.[w.i] ?? 0))); if (w.front) w.piv.rotation.y = (c.wheel ?? 0) * 1;
        if (w.shoe) { w.k = (w.k ?? 0) + dt * v * .55; const s = w.k + w.ph, o = min(1, f * 4); w.sp.rotation.x = -sin(s) * .75 * o; w.sp.position.set(0, max(0, Math.cos(s)) * .28 * o, sin(s) * .38 * o); } else w.sp.rotation.x += c.brakeK > .9 && c.slip > 3 ? 0 : v * (1 + (w.front ? 0 : (c.spun || 0) * 1.5)) * dt / w.r;
      }
      const br = c.braking || c.out > 0; bk += ((br ? 6 : 1.1) - bk) * min(1, dt * 14); mats.tail.emissiveIntensity = bk; if (rear) rear.material.emissiveIntensity = bk * 1.5;
      const hot = !(c.out > 0) && (c.boosting || c.nitro || c.bang > t || c.riot > 0); for (const m of flames) { m.visible = !!hot; const fk = .1 * sin(t * 57 + m.position.x) + .07 * sin(t * 91 + c.slot); if (c.boosting) m.scale.set(1.5, 1.5, 1.75 + fk * 2); else m.scale.set(1, 1, .75 + fk); }
      const near = !(c.air > .12), rd = c.loc; if (near && rd) { const nl = hypot(rd.slope, 1); up.set(0, 1, 0).applyQuaternion(q); rn.set(rd.tz * rd.bank - rd.slope * rd.tx / nl, 1 / nl, -rd.tx * rd.bank - rd.slope * rd.tz / nl).normalize(); al.setFromUnitVectors(up, rn).multiply(q); q.invert(); lay.quaternion.copy(q).multiply(al); lay.position.set(0, max(-.4, min(.4, rd.y - p.y)), 0).applyQuaternion(q); } sh.visible = near; g.visible = near && glowK > 0; g.material.opacity = glowK * (cfg.ug ? breathe(cfg.ug, t + c.slot, g.material.color, glowC, accent.color) : 1); if (cfg.ug) g.material.color.multiplyScalar(.3); if (exh === 'prism') prism(fm.uniforms.uC.value, t * 3); const bu = bub.material.uniforms; if (c.shield > 0) { bu.uOn.value = min(1, bu.uOn.value + dt / .5); bu.uOff.value = 0; bu.uLeft.value = c.shield; } else if (bu.uOn.value > 0) { bu.uOff.value += dt / .42; bu.uLeft.value = 9; if (bu.uOff.value > 1) bu.uOn.value = bu.uOff.value = 0; } bu.uHit.value.w += dt; bub.visible = bu.uOn.value > 0; const gh = c.ghost > 0 ? min(1, c.ghost * 3) : 0; u.uGhost.value += cl(gh - u.uGhost.value, -dt * 4, dt * 3.2); if (u.uGhost.value < .01) u.uGhost.value = 0; for (const fn of anim) fn(t + c.slot, f);
    },
    dispose() { dead = true; wear?.dispose(); harm?.repair(); rig?.dispose(); shell?.dispose(); rear?.material.dispose(); for (const m of [tray, sh, g]) m?.geometry.dispose(); for (const o of own) o.traverse(m => { m.geometry?.dispose(); if (m.material?.map && m.material.map !== blob) m.material.map.dispose(); }); for (const m of [...Object.values(mats), accent, glow, fm, fg, bub.material, sh.material, g.material]) m.dispose(); root.removeFromParent(); },
  };
}
