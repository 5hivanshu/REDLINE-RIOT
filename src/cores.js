// Ability Cores: what you drive through to choose a skill. Three armoured claws (attack red, defence blue, speed amber) hold a bright core; three cards in front say "you choose".
// Everything is drawn in four calls, however many there are, and nothing is compiled when one is taken.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SHADE } from './paint.js';
import { SUN } from './world.js';
import { built } from './coreTime.js';
import { lite } from './tier.js';

const { PI, min, max, hypot } = Math, MAX = 72, TAKE = .36;
/** x, y, z, build and burst of everything to draw: cores near the eye, then those being taken. */
export function layout(orbs, takes, eye, far = 250) {
  const l = []; for (const b of orbs) { const d = eye ? hypot(b.x - eye.x, b.z - eye.z) : 0; if (d < far && l.length < MAX - takes.length) l.push({ b, d, k: built(b.off), burst: 0 }); }
  for (const t of takes) if (t.t > 0) l.push({ b: t, d: eye ? hypot(t.x - eye.x, t.z - eye.z) : 0, k: 1, burst: 1 - t.t / TAKE, to: t.car }); return l;
}
/** kind: 0 dark metal, 1 bright edge, 2 strip in the claw's colour, 3 core. turn: 0 the claws, 1 and 2 the rings, 3 the core. */
function part(g, kind, turn, dir = [0, 0, 0], tint = [1, 1, 1]) {
  g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, f = (v, s) => { const a = new Float32Array(n * s); for (let i = 0; i < n; i++) a.set(v, i * s); return new THREE.BufferAttribute(a, s); };
  g.deleteAttribute('uv'); g.setAttribute('kind', f([kind, turn], 2)); g.setAttribute('dir', f(dir, 3)); g.setAttribute('tint', f(tint, 3)); return g;
}
function device() {
  const l = [], C = [[2.6, .16, .08], [.1, .55, 2.6], [2.4, 1.05, .08]], s = lite ? 5 : 8;
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * 2 * PI, to = [Math.sin(a), 0, Math.cos(a)], put = g => g.translate(0, 0, 0).rotateY(a), arc = (r, w, deg) => new THREE.TorusGeometry(r, w, 4, s, deg).rotateZ(-deg / 2).rotateY(-PI / 2);
    l.push(part(put(arc(.86, .13, 2.2)), 0, 0, to), part(put(arc(1, .045, 1.7)), 2, 0, to, C[i]));
    for (const y of [-1, 1]) l.push(part(put(new THREE.BoxGeometry(.24, .2, .26).rotateX(y * .5).translate(0, y * .74, .5)), 1, 0, [to[0] * .8, y * .6, to[2] * .8]));
    l.push(part(put(new THREE.BoxGeometry(.3, .26, .2).translate(0, 0, .92)), 0, 0, to));
  }
  l.push(part(new THREE.TorusGeometry(.62, .035, 4, lite ? 16 : 28).rotateX(PI / 2), 1, 1), part(new THREE.TorusGeometry(.5, .028, 4, lite ? 14 : 24), 1, 2), part(new THREE.IcosahedronGeometry(.33, 1), 3, 3)); return mergeGeometries(l);
}
const TURN = `mat3 ry(float a){ float c=cos(a),s=sin(a); return mat3(c,0.,-s,0.,1.,0.,s,0.,c); } mat3 rx(float a){ float c=cos(a),s=sin(a); return mat3(1.,0.,0.,0.,c,s,0.,-s,c); }
  attribute vec4 aAt; attribute vec4 aTo; attribute float aK; attribute vec2 kind; attribute vec3 dir; uniform float uT; varying float vB;
  // aAt = place and seed, aTo = way to the car and how far the taking is, aK = how far rebuilt
  mat3 spin(float t){ return kind.y<.5?ry(t*.9):kind.y<1.5?rx(.5*sin(t*.7))*ry(-t*1.7):kind.y<2.5?ry(t*1.3)*rx(t*1.9):ry(-t*1.2)*rx(t); }
  vec3 pose(vec3 p,out mat3 M){ float b=aTo.w,t=uT+aAt.w*7.; M=spin(t); vB=b; float open=smoothstep(.2,.6,b)*(1.-smoothstep(.6,1.,b))*1.1+(1.-aK)*1.4,s=mix(1.,.8,smoothstep(0.,.2,b)*(1.-smoothstep(.2,.35,b)));
    vec3 q=M*(p*s*mix(.25,1.,aK)+dir*open); if(kind.y>2.5) q*=mix(1.,1.5,smoothstep(0.,.2,b))*(1.-smoothstep(.55,1.,b))*smoothstep(.4,1.,aK); else q*=(1.-smoothstep(.5,1.,b))*step(.001,aK); q*=smoothstep(2.5,6.5,distance(cameraPosition,aAt.xyz)); /* never a claw across the lens */ return q+aAt.xyz+vec3(0.,sin(t*1.6)*.07,0.)+aTo.xyz*smoothstep(.35,1.,b)*(kind.y>2.5?1.:.45); }`;
export function createCores(scene, layTo) {
  const base = device(), at = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), to = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), k = new THREE.InstancedBufferAttribute(new Float32Array(MAX), 1), uT = { value: 0 }, uDay = { value: 1 }, takes = Array.from({ length: 8 }, () => ({ t: 0 })); let th = 0;
  for (const a of [at, to, k]) a.setUsage(THREE.DynamicDrawUsage);
  const inst = g => { const o = new THREE.InstancedBufferGeometry(); o.index = g.index; for (const n in g.attributes) o.setAttribute(n, g.attributes[n]); o.setAttribute('aAt', at); o.setAttribute('aTo', to); o.setAttribute('aK', k); o.instanceCount = 0; return o; }, geo = inst(base), add = (g, m, order) => { const x = new THREE.Mesh(g, m); x.frustumCulled = false; x.renderOrder = order; scene.add(x); return x; };
  const body = add(geo, new THREE.ShaderMaterial({ uniforms: { uT, uSun: { value: SUN }, uDay }, vertexShader: `${TURN} attribute vec3 tint; varying vec3 vN,vV,vC; varying float vM; void main(){ mat3 M; vec3 p=pose(position,M); vN=M*normal; vV=cameraPosition-p; vC=tint; vM=kind.x; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `varying vec3 vN,vV,vC; varying float vM,vB; uniform vec3 uSun; uniform float uDay,uT; void main(){ vec3 n=normalize(vN),v=normalize(vV); float d=max(0.,dot(n,uSun)),f=pow(1.-max(0.,dot(n,v)),3.),s=pow(max(0.,dot(reflect(-uSun,n),v)),24.),up=n.y*.5+.5; vec3 amb=mix(vec3(.05,.055,.065),vec3(.2,.23,.28),up)*mix(.75,1.5,uDay);
      vec3 c=vM<.5?vec3(.10,.11,.13)*(amb*3.+d*1.2*uDay)+s*.5*uDay+f*.16:vM<1.5?vec3(.75,.77,.8)*(amb*1.6+d*.7*uDay)+s*.7*uDay:vM<2.5?vC*(.55+.2*sin(uT*3.))*mix(.75,1.,uDay):mix(vec3(1.5,1.25,.75),vec3(2.4,2.3,2.1),pow(max(0.,dot(n,v)),2.))*mix(.7,1.,uDay); c+=vec3(1.6,1.3,.8)*smoothstep(0.,.15,vB)*smoothstep(.4,.15,vB); gl_FragColor=vec4(c,1.); }` }), 0);
  // The rim: dark by day against bright roads and snow, light at night against dark ones.
  const rim = add(geo, new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { uT, uDay }, vertexShader: `${TURN} void main(){ mat3 M; vec3 p=pose(position,M); float d=distance(cameraPosition,p); p+=M*normal*(kind.x>2.5?0.:.016+d*.0011); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`, fragmentShader: 'uniform float uDay; varying float vB; void main(){ gl_FragColor=vec4(mix(vec3(.42,.46,.52),vec3(.008,.009,.012),uDay),1.); }' }), 0);
  // Three cards in front of the core, always facing you and never smaller than you can read at speed.
  const card = add(inst(new THREE.PlaneGeometry(2, 2)), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, ...SHADE, uniforms: { uT, uDay }, vertexShader: 'attribute vec4 aAt,aTo; attribute float aK; uniform float uT; varying vec2 u; varying float a; void main(){ u=position.xy; vec4 p=viewMatrix*vec4(aAt.xyz+vec3(0.,sin((uT+aAt.w*7.)*1.6)*.07,0.),1.); float d=-p.z; a=step(.999,aK)*step(aTo.w,.0001)*smoothstep(3.,6.,d)*smoothstep(250.,200.,d); p.xyz*=max(.1,1.-1.15/length(p.xyz)); p.xy+=position.xy*clamp(d*.016,.62,2.3)*a; gl_Position=projectionMatrix*p; }',
    fragmentShader: `varying vec2 u; varying float a; uniform float uT,uDay; float box(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; } mat2 R(float a){ float c=cos(a),s=sin(a); return mat2(c,s,-s,c); }
      void main(){ vec4 o=vec4(0.); float px=fwidth(u.x)*1.2; for(int i=0;i<3;i++){ int n=i==0?0:i==1?2:1; float s=float(n)-1.; vec2 p=R(s*.3)*(u-vec2(s*.5,-.06*abs(s)+(n==1?.04:0.))); float d=box(p,vec2(.3,.44),.09); vec3 c=n==0?vec3(1.15,.12,.07):n==1?vec3(1.2,.62,.06):vec3(.08,.4,1.25);
          float e=smoothstep(px,-px,d-.1); o=mix(o,vec4(vec3(.006),1.),e*.92); float f=smoothstep(px,-px,d); o=mix(o,vec4(c,1.),f);
          float g=n==0?max(abs(p.x)*1.7+p.y-.2,-p.y-.2):n==1?min(max(abs(p.y-.1+abs(p.x)*.8)-.06,abs(p.x)-.2),max(abs(p.y+.12+abs(p.x)*.8)-.06,abs(p.x)-.2)):max(max(abs(p.x)-.19,p.y-.2),(abs(p.x)*1.1-p.y-.24)); o.rgb=mix(o.rgb,vec3(1.5),smoothstep(px,-px,g)*f); }
        o.rgb*=mix(.75,1.,uDay); gl_FragColor=o*a; }` }), 6);
  // On the road: a soft shadow, a slim ring with three marks; while the core is gone only a faint ring that fills up until it is back.
  const flat = inst(new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2)), qa = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), wait = new THREE.InstancedBufferAttribute(new Float32Array(MAX), 1), lay = new WeakMap(), dummy = new THREE.Object3D(); flat.setAttribute('aQ', qa); flat.setAttribute('aW', wait);
  const foot = add(flat, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, ...SHADE, uniforms: { uT, uDay }, vertexShader: 'attribute vec4 aAt,aTo,aQ; attribute float aK,aW; varying vec2 u; varying float on,w,b; void main(){ u=position.xz; on=step(.999,aK); w=aW; b=aTo.w; vec3 p=position*(1.45+b*2.6); p+=2.*cross(aQ.xyz,cross(aQ.xyz,p)+aQ.w*p); vec4 q=viewMatrix*vec4(aAt.xyz+vec3(0.,-1.12,0.)+p,1.); gl_Position=projectionMatrix*q; }',
    fragmentShader: `varying vec2 u; varying float on,w,b; uniform float uT,uDay; void main(){ float r=length(u),a=atan(u.x,u.y),e=fwidth(r)+.004; vec4 o=vec4(0.); if(b>0.){ float g=smoothstep(.16,0.,abs(r-.82))*(1.-b); o=vec4(vec3(1.3,.95,.4)*g,g*.3); }
      else if(on>.5){ float sh=smoothstep(.95,.1,r)*.62; float t=a-uT*.8,k=step(.55,cos(t*3.)),g=smoothstep(.035+e,.035,abs(r-.86))*(.45+.55*k); o=vec4(vec3(1.25,.85,.28)*g,max(sh,g*.8)); }
      else { float g=smoothstep(.02+e,.02,abs(r-.62)),q=step((a+3.14159)/6.28318,w); o=vec4(vec3(.5,.5,.52)*g*mix(.12,.7,q),g*mix(.18,.6,q)); } gl_FragColor=o; }` }), 2);
  const api = {
    /** b has been taken by car: the housing opens, the core flies to it. Only looks: the skill is there already. */
    take(b, car) { Object.assign(takes[th++ % takes.length], { t: TAKE, x: b.x, y: b.y, z: b.z, s: b.s, car }); }, clear() { for (const t of takes) t.t = 0; },
    draw(orbs, t, dt, eye, day, wait0 = 6) {
      uT.value = t; uDay.value = day; for (const q of takes) if (q.t > 0) q.t -= dt; const l = layout(orbs, takes, eye); let i = 0;
      for (const { b, k: n, burst, to: car } of l) { let q = lay.get(b); if (!q) { dummy.position.set(b.x, b.y, b.z); dummy.quaternion.identity(); layTo?.(dummy); lay.set(b, q = dummy.quaternion.toArray()); } at.setXYZW(i, b.x, b.y + 1.15, b.z, (b.s || 0) % 1); to.setXYZW(i, car ? car.vis.x - b.x : 0, car ? car.vis.y - b.y - .6 : 0, car ? car.vis.z - b.z : 0, burst); k.setX(i, n); qa.setXYZW(i, ...q); wait.setX(i, b.off > 0 ? 1 - min(1, b.off / wait0) : 0); i++; }
      for (const m of [body, rim, card, foot]) { m.geometry.instanceCount = i; m.visible = i > 0; } for (const a of [at, to, k, qa, wait]) a.needsUpdate = true;
    },
  };
  return api;
}
