// Effekseer (MIT, github.com/effekseer/EffekseerForWebGL): authored effects drawn inside our scene, behind and in front of things correctly.
import * as THREE from 'three';
import { note, retry } from './load.js';
const DIR = `${import.meta.env.BASE_URL}effekseer/`;
const FILES = { blow: 'Blow1.efkefc', cure: 'Cure1.efkefc', light: 'Light.efkefc', hit: 'ToonHit.efkefc', thunder: 'Laser02.efk' };
export function createEfk(renderer, scene, camera) {
  let ctx = null; const fx = {}, live = [];
  // Decoration only: it loads after the garage is up, and without it the built-in particles still play.
  const begin = () => window.effekseer.initRuntime(DIR + 'effekseer.wasm', () => {
    ctx = window.effekseer.createContext(); ctx.init(renderer.getContext(), { instanceMaxCount: 3000, squareMaxCount: 6000 });
    for (const k in FILES) { const e = ctx.loadEffect(DIR + FILES[k], 1, () => { fx[k] = e; }, (m, p) => note(`effect ${p}`, m)); }
  }, () => note('effects engine', 'did not start'));
  // An invisible last object: its draw callback runs while the scene's own colour and depth buffers are still bound.
  const hook = new THREE.Mesh(new THREE.PlaneGeometry(0, 0), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0 })); hook.frustumCulled = false; hook.renderOrder = 99; scene.add(hook);
  hook.onAfterRender = (r, s, c) => { if (!ctx || c !== camera || !live.length) return; ctx.setProjectionMatrix(c.projectionMatrix.elements); ctx.setCameraMatrix(c.matrixWorldInverse.elements); ctx.draw(); r.state.reset(); };
  return {
    fx, load: () => retry('effects engine', () => new Promise((ok, no) => { const s = document.createElement('script'); s.src = DIR + 'effekseer.min.js'; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('download failed')); }; document.head.append(s); })).then(begin).catch(() => {}),
    /** o: s = scale, h = heading, car = follow this car, to = [x, y, z] target, y = height above the car */
    play(k, x, y, z, o = {}) { if (!fx[k]) return; const h = ctx.play(fx[k], x, y, z); if (!h) return; const s = o.s || 1; h.setScale(s, s, s); h.setRotation(0, o.h || 0, 0); if (o.to) h.setTargetLocation(...o.to); live.push({ h, car: o.car, y: o.y || 0, t: 0, max: o.max || 6 }); },
    update(dt) { if (!ctx || !live.length) return; for (let i = live.length; i--;) { const e = live[i]; e.t += dt; if (!e.h.exists || e.t > e.max) { e.h.stop(); live.splice(i, 1); } else if (e.car) e.h.setLocation(e.car.vis.x, e.car.vis.y + e.y, e.car.vis.z); } ctx.update(dt * 60); },
    clear() { ctx?.stopAll(); live.length = 0; },
  };
}
