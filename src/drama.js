// The film part: air streaking past at speed, blasts that light the road and throw wreckage, and a moment of its own for every ability.
import * as THREE from 'three';
import { LIGHT } from './paint.js';
import { lite } from './tier.js';

const { sin, cos, PI, min, max, hypot, exp, random: rnd } = Math, R = (a = 1) => (rnd() - .5) * 2 * a, some = lite ? .55 : 1; // phones get fewer pieces
/** People who ask their device for less motion get no shaking, slow motion or flashes. */
const still = matchMedia('(prefers-reduced-motion:reduce)').matches; export let calm = still;
/** true, false, or null to follow the device. */
export const setCalm = v => { calm = v ?? still; document.documentElement.classList.toggle('calm', calm); };

export function createDrama(scene, fx, lamp) {
  const vert = 'varying vec3 vN,vV; varying vec2 vU; varying float vD; void main(){ vU=uv; vec4 p=modelViewMatrix*vec4(position,1.); vD=-p.z; vV=normalize(-p.xyz); vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*p; }';
  const pool = (n, geo, frag) => { const l = Array.from({ length: n }, () => { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, ...LIGHT, uniforms: { uC: { value: new THREE.Color() }, uK: { value: 0 } }, vertexShader: vert, fragmentShader: `varying vec3 vN,vV; varying vec2 vU; varying float vD; uniform vec3 uC; uniform float uK; void main(){ ${frag} }` })); m.visible = false; m.renderOrder = 5; scene.add(m); return { m, t: 0 }; }); let i = 0; return { l, next: () => l[i++ % n] }; };
  const domes = pool(6, new THREE.SphereGeometry(1, 28, 14), 'float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),4.5); gl_FragColor=vec4(uC*f*uK*smoothstep(1.,6.,vD),1.);');
  const beams = pool(4, new THREE.CylinderGeometry(1, 1, 1, 20, 1, true).translate(0, .5, 0), 'float f=pow(abs(dot(normalize(vN),normalize(vV))),2.)*pow(1.-vU.y,1.6); gl_FragColor=vec4(uC*f*uK*smoothstep(3.,11.,vD),1.);');
  const pools = pool(5, new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2), 'float d=length(vU-.5)*2.; gl_FragColor=vec4(uC*pow(max(0.,1.-d),2.)*uK,1.);');
  const grow = (p, x, y, z, color, o) => { const e = p.next(); Object.assign(e, { t: o.d, d: o.d, from: 1, to: 1, h: 0, k: 1, car: null, y: 0, ...o }); e.m.position.set(x, y, z); if (p === pools) fx.lay?.(e.m); e.m.material.uniforms.uC.value.set(color); e.m.visible = true; };
  const dome = (x, y, z, c, r, d = .6, o) => grow(domes, x, y + .4, z, c, { from: .5, to: r, d, k: 1.1, ...o }), pillar = (x, y, z, c, r = 1.6, h = 26, d = .7, car = null) => grow(beams, x, y, z, c, { from: r, to: r * .25, h, d, k: 2.4, car }), glow = (x, y, z, c, r, d, o) => grow(pools, x, y + .12, z, c, { from: r * .7, to: r, d, k: 1.1, ...o });

  // Air: a box of dust that stays put in the world, drawn as long as the camera moves during one film exposure.
  const N = lite ? 60 : 130, ap = new Float32Array(N * 12), ae = new Float32Array(N * 8), ix = []; for (let i = 0; i < N; i++) { const p = [rnd() * 44, rnd() * 14, rnd() * 44]; for (let q = 0; q < 4; q++) { ap.set(p, (i * 4 + q) * 3); ae.set([q % 2 ? 1 : -1, q > 1 ? 1 : 0], (i * 4 + q) * 2); } const o = i * 4; ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
  const ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.BufferAttribute(ap, 3)); ag.setAttribute('e', new THREE.BufferAttribute(ae, 2)); ag.setIndex(ix); const vel = new THREE.Vector3(), air = new THREE.Mesh(ag, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, ...LIGHT, uniforms: { uV: { value: vel }, uK: { value: 0 }, uC: { value: new THREE.Color('#cfe0ff') } },
    vertexShader: 'attribute vec2 e; uniform vec3 uV; varying float a,s; void main(){ vec3 b=vec3(44.,14.,44.),c=cameraPosition+vec3(0.,4.,0.),q=mod(position-c,b)-b*.5+c; vec4 h=viewMatrix*vec4(q,1.),t=viewMatrix*vec4(q+uV,1.); vec4 p=mix(h,t,e.y); vec2 d=t.xy/-min(t.z,-.3)-h.xy/-min(h.z,-.3); d=normalize(d+1e-5); p.xy+=vec2(-d.y,d.x)*e.x*.012*max(1.,-p.z*.12); float z=-h.z; a=smoothstep(22.,10.,z)*smoothstep(1.5,4.,min(z,-t.z))*smoothstep(1.2,3.4,length(h.xy)); s=e.x; gl_Position=projectionMatrix*p; }',
    fragmentShader: 'varying float a,s; uniform float uK; uniform vec3 uC; void main(){ gl_FragColor=vec4(uC*a*uK*(1.-s*s),1.); }' })); air.frustumCulled = false; air.renderOrder = 6; air.visible = false; scene.add(air); const airC = air.material.uniforms.uC.value;

  // Wreckage: panels that tumble, bounce and trail smoke
  const CN = 36, D = new THREE.Object3D(), col = new THREE.Color(), chunk = new THREE.InstancedMesh(new THREE.BoxGeometry(1, .12, .7), new THREE.MeshStandardMaterial({ metalness: .5, roughness: .45 }), CN); chunk.frustumCulled = false; chunk.visible = false; const bits = Array.from({ length: CN }, () => ({ t: 0 })); let bh = 0; D.scale.setScalar(0); D.updateMatrix(); for (let i = 0; i < CN; i++) { chunk.setMatrixAt(i, D.matrix); chunk.setColorAt(i, col.set('#1a1b1d')); } scene.add(chunk);
  const wreckage = (x, y, z, vx, vz, paint, n) => { for (let i = 0; i < n; i++) { const k = bh++ % CN; Object.assign(bits[k], { t: 2.6 + rnd(), x: x + R(), y: y + .8, z: z + R(), fy: y, vx: vx * .5 + R(10), vy: 6 + rnd() * 9, vz: vz * .5 + R(10), a: rnd() * 6, b: rnd() * 6, wa: R(14), wb: R(11), s: .25 + rnd() * .55, hot: i % 3 === 0 }); chunk.setColorAt(k, col.set(i % 3 ? paint : '#1a1b1d')); } chunk.instanceColor.needsUpdate = true; };

  const tint = new THREE.Color(0, 0, 0), wave = { x: 0, y: 0, z: 0, t: 0, d: 1, k: 0 }; let lit = 0, slowT = 0, slowTo = 1, later = [];
  const ripple = (x, y, z, k = .03, d = .55) => { if (!calm) Object.assign(wave, { x, y: y + 1, z, k, d, t: d }); };
  /** One light, already part of the scene, borrowed for the flash so surroundings really light up. */
  const flash = (x, y, z, color, power) => { lit = power; lamp.color.set(color); lamp.angle = 1.25; lamp.distance = 60; lamp.position.set(x, y + 8, z); lamp.target.position.set(x, y, z); };
  const wash = (color, k) => { if (!calm) { col.set(color); k = min(k, .06 / max(.1, col.r * .3 + col.g * .6 + col.b * .1)); /* yellow and white wash out far more than violet at the same strength */ tint.setRGB(max(tint.r, col.r * k), max(tint.g, col.g * k), max(tint.b, col.b * k)); } };
  const many = (n, f) => { for (let i = 0, m = n * some; i < m; i++) f(i, i / m); }, S = fx.spawn, after = (t, f) => later.push({ t, f });
  const circle = (n, r, f) => many(n, (i, q) => { const a = q * 2 * PI + R(.1); f(sin(a), cos(a), r, i); });
  const bolt = (x, y, z, color, h = 24) => { let bx = R(5), bz = R(5); many(46, (i, q) => { bx += R(.9) - bx * q * .12; bz += R(.9) - bz * q * .12; const e = 1 - q; S(x + bx * e, y + h * e, z + bz * e, 0, 0, 0, { life: .16 + rnd() * .14, s: .42, c: i % 3 ? color : '#ffffff', k: 7 }); }); fx.sparks(x, y + .6, z, 26 * some | 0, color, 12); glow(x, y, z, color, 7, .4); };

  // Each ability, seen from the outside: b(x) = a point x metres behind the car, F = its forward direction.
  const ABILITY = {
    surge: (c, p) => { const [x, z] = p.b(2.4); many(34, () => S(x + R(.5), p.y + .4, z + R(.5), c.vx * .6 - p.fx * (8 + rnd() * 16) + R(3), rnd() * 2.5, c.vz * .6 - p.fz * (8 + rnd() * 16) + R(3), { life: .25 + rnd() * .35, s: .9, grow: 1.2, c: ['#6fb6ff', '#ff8a2a', '#ff5a10'][rnd() * 3 | 0], k: 2.4, drag: 1.5, fl: 1, n: 1 })); dome(x, p.y, z, '#ff8a3a', 5, .35); },
    missile: (c, p) => { const [x, z] = p.b(-2.4); many(16, () => S(x + R(.5), p.y + 1, z + R(.5), c.vx * .7 + R(5), 1 + rnd() * 2, c.vz * .7 + R(5), { life: .7 + rnd() * .5, s: .7, grow: 3, c: '#d8d4cc', k: .8, a: .35, drag: 2 })); fx.sparks(x, p.y + 1, z, 24, '#ff9a4a', 11); },
    shield: (c, p) => { dome(p.x, p.y, p.z, '#3fa9ff', 6, .7, { car: c }); circle(26, 2.6, (s, k, r) => S(p.x + s * r, p.y + .1, p.z + k * r, c.vx, 4 + rnd() * 2, c.vz, { life: .7, s: .22, c: '#8fd0ff', k: 6 })); },
    shock: (c, p) => { dome(p.x, p.y, p.z, '#ffd23f', 26, .8, { car: c, k: 2.6 }); dome(p.x, p.y, p.z, '#fff4d0', 13, .5, { car: c, k: 2 }); fx.ring(p.x + c.vx * .3, p.y, p.z + c.vz * .3, '#fff0b0', 20, .6); circle(60, 3, (s, k, r) => S(p.x + s * r, p.y + .3, p.z + k * r, c.vx * 1.15 + s * 27, 1 + rnd() * 4, c.vz * 1.15 + k * 27, { life: .8 + rnd() * .5, s: 1.4, grow: 3.4, c: '#a89f90', k: .8, a: .4, drag: 1.7 })); ripple(p.x, p.y, p.z, .05, .7); },
    oil: (c, p) => { const [x, z] = p.b(3); many(34, () => S(x, p.y + .5, z, c.vx * .3 - p.fx * 6 + R(5), 3 + rnd() * 5, c.vz * .3 - p.fz * 6 + R(5), { life: .9, s: .16 + rnd() * .25, c: '#0b0910', a: 1, g: 16 })); },
    grapple: (c, p) => { const o = c.hookTo; if (o) many(40, (i, q) => S(c.x + (o.x - c.x) * q, c.y + .7, c.z + (o.z - c.z) * q, R(2), R(2), R(2), { life: .3 + q * .3, s: .3, c: '#5fe08a', k: 7 })); if (o) { fx.sparks(o.x, o.y + .7, o.z, 26, '#5fe08a', 9); fx.ring(o.x, o.y, o.z, '#5fe08a', 5, .4); } },
    ghost: (c, p) => { fx.ring(p.x, p.y, p.z, '#cfe6ff', 9, .55, true); circle(30, 4.5, (s, k, r) => S(p.x + s * r, p.y + .3 + rnd() * 1.6, p.z + k * r, c.vx - s * 8, .5, c.vz - k * 8, { life: .6, s: .8, grow: 1.4, c: '#cfe0f4', k: .8, a: .25 })); },
    repair: (c, p) => { pillar(p.x, p.y, p.z, '#4ade80', 1.9, 9, .9, c); many(46, (i, q) => { const a = q * 14; S(p.x + sin(a) * 1.9, p.y + q * 3, p.z + cos(a) * 1.9, c.vx, 1.5, c.vz, { life: .5 + q * .6, s: .26, c: '#8affb4', k: 6 }); }); },
    leap: (c, p) => { circle(34, 1.4, (s, k, r) => S(p.x + s * r, p.y + .2, p.z + k * r, c.vx * .8 + s * 13, .8, c.vz * .8 + k * 13, { life: .7, s: .9, grow: 3, c: '#c9c2b4', k: .8, a: .4, drag: 2.4 })); pillar(p.x, p.y, p.z, '#ffb86b', 1.7, 7, .5, c); dome(p.x, p.y, p.z, '#ffb86b', 7, .4, { car: c }); },
    emp: (c, p) => { dome(p.x, p.y, p.z, '#38d6ff', 40, .8); dome(p.x, p.y, p.z, '#bff2ff', 8, .4, { car: c }); circle(30, 1.6, (s, k, r) => S(p.x + s * r, p.y + .4 + rnd(), p.z + k * r, c.vx + s * 24, R(2), c.vz + k * 24, { life: .3, s: .28, c: '#7fe4ff', k: 7 })); ripple(p.x, p.y, p.z, .035, .6); },
    warp: (c, p) => { const [x, z] = p.b(32); pillar(x, p.y, z, '#b98cff', 2.4, 34, .8); pillar(p.x, p.y, p.z, '#e6d4ff', 2.6, 34, .6); many(50, (i, q) => S(x + (p.x - x) * q + R(.8), p.y + .3 + rnd(), z + (p.z - z) * q + R(.8), R(), 1, R(), { life: .3 + q * .5, s: .4, c: '#c9a4ff', k: 6 })); ripple(p.x, p.y, p.z, -.06, .6); },
    rail: (c, p) => { for (const s of [.85, -.85]) many(24, (i, q) => S(p.x + p.fz * s - p.fx * q * 9, p.y + .1, p.z - p.fx * s - p.fz * q * 9, c.vx * .4, 1 + rnd() * 2, c.vz * .4, { life: .5 - q * .2, s: .22, c: '#d8ecff', k: 8 })); dome(p.x, p.y, p.z, '#e8ecf5', 5, .4, { car: c }); },
    titan: (c, p) => { fx.ring(p.x, p.y, p.z, '#ff5a2b', 15, .7); circle(40, 2, (s, k, r) => S(p.x + s * r, p.y + .2, p.z + k * r, c.vx * .8 + s * 15, 2 + rnd() * 5, c.vz * .8 + k * 15, { life: 1, s: .3 + rnd() * .3, c: '#3a332c', k: .8, a: 1, g: 14 })); pillar(p.x, p.y, p.z, '#ff7a3a', 3, 16, .7, c); fx.puff(p.x, p.y, p.z, '#8a7f70', 22); },
    well: (c, p) => { dome(p.x, p.y, p.z, '#8a5cff', 30, 1.1, { from: 30, to: 1, car: c, k: 3 }); circle(50, 13, (s, k, r) => S(p.x + s * r, p.y + 1 + R(.8), p.z + k * r, c.vx - s * 15 + k * 9, 0, c.vz - k * 15 - s * 9, { life: .85, s: .3, c: '#a884ff', k: 6 })); ripple(p.x, p.y, p.z, -.05, .9); },
    blaze: (c, p) => { circle(30, 1.6, (s, k, r) => S(p.x + s * r, p.y + .3, p.z + k * r, c.vx * .7 + s * 6, 3 + rnd() * 5, c.vz * .7 + k * 6, { life: .5 + rnd() * .3, s: 1.2, grow: 1, c: rnd() < .5 ? '#ff5a10' : '#ffa030', k: 2, fl: 1, n: 1 })); },
  };

  const api = {
    bolt, wreckage, ripple, tint, wave,
    /** Slow the film to k for t seconds; the caller decides when that is fair. */
    slow(k, t) { if (!calm) { slowTo = k; slowT = t; } },
    pace(dt, now) { if (slowT > 0) slowT -= dt; return now + ((slowT > 0 ? slowTo : 1) - now) * min(1, dt * (slowT > 0 ? 22 : 5)); },
    skill(c, k, color, me, big) {
      const fx_ = sin(c.h), fz = cos(c.h), p = { x: c.x, y: c.loc.y, z: c.z, fx: fx_, fz, b: d => [c.x - fx_ * d, c.z - fz * d] }; ABILITY[k]?.(c, p); glow(p.x, p.y, p.z, color, big ? 11 : 7, .6, { car: c }); if (me) { flash(p.x, p.y, p.z, color, big ? 260 : 120); wash(color, big ? .22 : .08); }
    },
    blast(x, y, z, near, car) {
      const k = near > .5 && near < 1 ? .5 : 1; fx.boom(x, y, z, k); flash(x, y, z, '#ff9a4a', 420 * k); glow(x, y, z, '#ff7a2a', 17, 1.1); if (near > .2) { ripple(x, y, z, .05 * near, .65); wash('#ff8a3a', .35 * near * k); }
      wreckage(x, y, z, car?.vx || 0, car?.vz || 0, car?.cfg.paint || '#5a5f66', lite ? 4 : 7); // small scrap only: the car's own panels fly too
      for (const t of [.16, .34]) after(t, () => { const q = x + R(2.4), w = z + R(2.4); many(8 * k, () => S(q + R(.7), y + 1 + rnd(), w + R(.7), R(6), 4 + rnd() * 8, R(6), { life: .7 + rnd() * .7, s: .9, grow: 3, c: '#fff', drag: 2.4, n: 1 })); fx.sparks(q, y + 1, w, 22 * some | 0, '#ffc060', 15); lit = max(lit, 220 * k); });
      many(40, () => S(x + R(5), y + 1 + rnd() * 5, z + R(5), R(2.5), 2 + rnd() * 3, R(2.5), { life: 2 + rnd() * 2, s: .09, c: '#ff8a2a', k: 6, drag: .8, fl: 1 })); // embers hang in the air
    },
    /** Rear jets, a ring and a kick when nitro lights. */
    ignite(c) { const x = c.x - sin(c.h) * 2.4, z = c.z - cos(c.h) * 2.4; dome(x, c.y, z, '#8fd0ff', 2.4, .26); glow(c.x, c.loc.y, c.z, '#ff8a3a', 6, .5, { car: c }); fx.sparks(x, c.y + .4, z, 20 * some | 0, '#9fd4ff', 9); },
    update(dt, cam, car, v, hot, color) {
      for (let i = later.length; i--;) if ((later[i].t -= dt) <= 0) later.splice(i, 1)[0].f();
      for (const p of [domes, beams, pools]) for (const e of p.l) if (e.t > 0) { e.t -= dt; const q = 1 - max(0, e.t) / e.d, s = e.from + (e.to - e.from) * (1 - (1 - q) ** 2.4); if (e.car) e.m.position.set(e.car.vis.x, e.car.vis.y + (p === domes ? .4 : .12), e.car.vis.z); e.m.scale.set(s, e.h || s, s); e.m.material.uniforms.uK.value = e.k * (e.from > e.to && !e.h ? min(1, q * 5) * (1 - q) * 2 : (1 - q) ** 1.5); if (e.t <= 0) e.m.visible = false; }
      let any = false; for (let i = 0; i < CN; i++) { const b = bits[i]; if (b.t <= 0) continue; any = true; b.t -= dt; b.vy -= 17 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.a += b.wa * dt; b.b += b.wb * dt; if (b.y < b.fy + .1 && b.vy < 0) { b.y = b.fy + .1; if (b.vy < -4) fx.sparks(b.x, b.y, b.z, 4, '#ffb347', 4); b.vy *= -.38; b.vx *= .6; b.vz *= .6; b.wa *= .5; b.wb *= .5; } if (b.hot && b.t > 1.4 && rnd() < dt * 24) S(b.x, b.y, b.z, 0, 1, 0, { life: .8, s: .3, grow: 1.4, c: '#3a3532', k: .7, a: .4 }); D.position.set(b.x, b.y, b.z); D.rotation.set(b.a, b.b, 0); D.scale.setScalar(b.s * min(1, max(0, b.t) * 3)); D.updateMatrix(); chunk.setMatrixAt(i, D.matrix); } if (any || chunk.visible) chunk.instanceMatrix.needsUpdate = true; chunk.visible = any;
      lit *= exp(-6.5 * dt); if (lit < 3) lit = 0; lamp.intensity = lit; const f = exp(-5 * dt); tint.multiplyScalar(f); if (wave.t > 0) wave.t -= dt;
      const k = car ? min(1, max(0, (v - 24) / 50)) * .16 + (hot ? .22 : 0) : 0, u = air.material.uniforms.uK; u.value += (k - u.value) * min(1, dt * 6); air.visible = u.value > .01; if (car && air.visible) { vel.set(car.vx, car.vy, car.vz).multiplyScalar(hot ? .045 : .03); airC.lerp(col.set(hot ? color : '#cfe0ff'), min(1, dt * 4)); }
    },
    reset() { later = []; lit = slowT = wave.t = 0; tint.setRGB(0, 0, 0); air.visible = chunk.visible = false; air.material.uniforms.uK.value = 0; for (const b of bits) b.t = 0; for (const p of [domes, beams, pools]) for (const e of p.l) { e.t = 0; e.m.visible = false; } D.scale.setScalar(0); D.updateMatrix(); for (let i = 0; i < CN; i++) chunk.setMatrixAt(i, D.matrix); chunk.instanceMatrix.needsUpdate = true; lamp.angle = .7; lamp.distance = 40; lamp.color.set('#a9c8ff'); },
  }; return api;
}
