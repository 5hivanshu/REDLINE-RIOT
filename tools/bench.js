// Runs inside the game (npm run bench): real frame times on this computer, and the memory check. Results are shown on the page and returned as JSON.
const w = ms => new Promise(r => setTimeout(r, ms)), until = async (f, ms = 40000) => { const t = performance.now(); while (!f()) { if (performance.now() - t > ms) throw new Error('waited too long'); await w(25); } };
const R = () => window.__rr, ready = () => document.querySelector('#load').classList.contains('off'), ctx = () => R().renderer.info;
export const counts = () => { const i = ctx(), a = R().au.debug(); return { geometries: i.memory.geometries, textures: i.memory.textures, programs: i.programs.length, sceneObjects: (() => { let n = 0; R().scene.traverse(() => n++); return n; })(), engines: a.live.size, pageNodes: document.getElementsByTagName('*').length, heapMB: Math.round((performance.memory?.usedJSHeapSize || 0) / 1e6) }; };
const pct = (a, k) => a[Math.min(a.length - 1, a.length * k | 0)], r1 = v => Math.round(v * 10) / 10;
/** One race on one map, driven by the game's own bot. `fixed` switches the automatic adjustment off, so two versions draw the same picture. */
export async function race(map, secs = 20, fixed = true) {
  const g = R(); await g.setArena(map); await until(ready); const t0 = performance.now(); g.solo(); await until(() => g.state === 'race'); const start = performance.now() - t0; g.mine.bot = true; g.pre = fixed ? .2 : 3; if (fixed) { g.busy(true); g.post.eco = 1; g.step(1 / 60, 20); } await until(() => g.race.live); if (!fixed) await w(1500); const i = ctx(), d = [], calls = [], tris = []; i.autoReset = false; let last = 0, on = true;
  await new Promise(done => { const f = t => { if (last) { d.push(t - last); calls.push(i.render.calls); tris.push(i.render.triangles); } const dt = Math.min(.1, (t - (last || t - 16)) / 1000); last = t; i.reset(); if (fixed) g.step(dt, 1); on ? requestAnimationFrame(f) : done(); }; requestAnimationFrame(f); setTimeout(() => { on = false; }, secs * 1000); }); i.autoReset = true;
  const s = d.slice(1).sort((a, b) => a - b), avg = s.reduce((a, b) => a + b, 0) / s.length, worst = s.slice(-Math.max(1, s.length * .01 | 0)), m = a => pct([...a].sort((x, y) => x - y), .5), c = g.renderer.domElement;
  const out = { map, frames: s.length, fps: r1(1000 / avg), median: r1(pct(s, .5)), p95: r1(pct(s, .95)), p99: r1(pct(s, .99)), low1: r1(1000 / (worst.reduce((a, b) => a + b, 0) / worst.length)), over50ms: s.filter(x => x > 50).length, calls: m(calls), triangles: m(tris), size: `${c.width}x${c.height}`, startMs: Math.round(start) }; if (fixed) g.busy(false); document.querySelector('#quit').click(); await until(ready); return out;
}
/** Does anything pile up? Restarts, map changes and car changes, with the counts before and after each. */
export async function memory(part, n) {
  const g = R(), rows = [], ids = ['coast', 'canyon', 'frost', 'harbor', 'bay', 'shinra', 'cloud', 'solar'], note = k => rows.push([k, counts()]);
  if (part === 'restarts') { g.solo(); await until(() => g.state === 'race'); await w(600); note(0); for (let i = 1; i <= n; i++) { g.restart(); await w(30); await until(() => g.state === 'race'); await w(200); if (i % 5 === 0) note(i); } g.quit(); await until(ready); }
  if (part === 'maps') for (let i = 0; i <= n; i++) { await g.setArena(ids[i % ids.length]); await until(ready); await w(150); if (i % 5 === 0) note(i); }
  if (part === 'cars') { note(0); for (let i = 1; i <= n; i++) { g.change({ body: i % 25, l: 1, w: 1, h: 1, driver: i % 7 }); await until(() => !g.busySwap); if (i % 25 === 0) { await w(300); note(i); } } }
  return rows;
}
export async function all() {
  const box = document.body.appendChild(Object.assign(document.createElement('pre'), { style: 'position:fixed;inset:10px auto auto 10px;z-index:99;background:#000d;color:#fff;padding:14px;font:14px monospace;user-select:text;pointer-events:none' })), gl = R().renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'), res = performance.getEntriesByType('resource');
  const out = { gpu: x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : '?', window: `${innerWidth}x${innerHeight} @${devicePixelRatio}`, picture: R().opts?.gfx, garageMs: Math.round(performance.getEntriesByName('garage')[0]?.startTime || 0), loadedMB: r1(res.reduce((a, r) => a + (r.transferSize || 0), 0) / 1e6), races: [] }, want = new URLSearchParams(location.search).get('bench'), maps = want && want !== 'all' ? [want] : ['coast', 'canyon', 'frost', 'harbor', 'bay'];
  for (const m of maps) { box.textContent = `Measuring ${m}. Keep this window in front.\n` + JSON.stringify(out, null, 1); out.races.push(await race(m, 15, new URLSearchParams(location.search).has('fixed'))); } box.textContent = JSON.stringify(out, null, 1); box.style.pointerEvents = 'auto'; console.log('BENCH', JSON.stringify(out)); return out;
}
/** Time to draw one picture, start to finish, waiting for the graphics chip: not rounded by the screen's refresh. Same dice, same grid, same moment in every version. riot = 0 normal, 6 = all cars in Riot Mode, 'boom' = that and three wrecks. */
export async function cost(map, { riot = 0, n = 50, gfx = 'medium' } = {}) {
  const g = R(), own = Math.random; if (g.opts.gfx !== gfx) throw new Error(`picture is ${g.opts.gfx}`); await g.setArena(map); await until(ready); let s = 7; Math.random = () => (s = s * 16807 % 2147483647) / 2147483647;
  try {
    g.solo(); await until(() => g.state === 'race'); g.busy(true); await w(50); g.mine.bot = true; g.pre = .01; g.post.eco = 1; g.sim(1 / 60, 400); g.step(1 / 60, 5); if (riot) for (const c of g.race.cars) { c.riot = 0; c.riotCd = 0; c.guard = 0; g.race.riot.gain(c, 100); g.race.riot.activate(c); } g.step(1 / 60, riot ? 80 : 20);
    if (riot === 'boom') for (const c of g.race.cars.filter(c => c !== g.mine).slice(0, 3)) g.race.strike(c, 0, 3, 0, 200, g.mine.id, 'ram'); const gl = g.renderer.getContext(), px = new Uint8Array(4), d = [], cpu = []; let calls = 0;
    for (let i = 0; i < n; i++) { ctx().autoReset = false; ctx().reset(); const t = performance.now(); g.step(1 / 60, 1); cpu.push(performance.now() - t); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); d.push(performance.now() - t); calls = Math.max(calls, ctx().render.calls); if (i % 10 === 9) await w(0); } const m = a => r1(pct([...a].sort((x, y) => x - y), .5));
    return { map, riot, best: r1(pct([...d].sort((x, y) => x - y), .2)), ms: m(d), cpuBest: r1(pct([...cpu].sort((x, y) => x - y), .2)), calls, p95: r1(pct([...d].sort((x, y) => x - y), .95)), cpu: m(cpu), size: `${g.renderer.domElement.width}x${g.renderer.domElement.height}` };
  } finally { ctx().autoReset = true; Math.random = own; g.busy(false); g.quit(); await until(ready); }
}
