// Where a frame's time goes, for finding stutters. Off in normal play: F8 shows it, Shift+F8 saves what it recorded as a file on this computer. ?perf in the address starts it at once.
const N = 1800, KINDS = ['all', 'sim', 'ai', 'draw', 'hud', 'submit', 'net', 'gpu'], r1 = v => Math.round(v * 10) / 10;
/** Average, median, 95th and 99th percentile, and the 1% low (mean of the slowest hundredth, as pictures a second) of frame times in ms. */
export function stats(list) {
  if (!list.length) return { n: 0, avg: 0, med: 0, p95: 0, p99: 0, low1: 0, fps: 0, worst: [] }; const s = Float32Array.from(list).sort(), at = k => s[Math.min(s.length - 1, s.length * k | 0)], sum = a => a.reduce((x, y) => x + y, 0), bad = s.slice(-Math.max(1, s.length * .01 | 0)), avg = sum(s) / s.length;
  return { n: s.length, avg: r1(avg), fps: r1(1000 / avg), med: r1(at(.5)), p95: r1(at(.95)), p99: r1(at(.99)), low1: r1(1000 / (sum(bad) / bad.length)), worst: [...s.slice(-5)].reverse().map(r1) };
}
/** A list that never grows past `max`: the oldest entry makes room. */
export const bounded = max => { const l = []; return { l, put(x) { if (l.length >= max) l.shift(); l.push(x); } }; };
/** The graphics chip's own clock. Answers arrive a few frames later through got(ms, id), so nothing ever waits for it. ok = false where the browser has none (most phones, Safari). */
export function gpuClock(gl, got) {
  const ext = gl.getExtension?.('EXT_disjoint_timer_query_webgl2'), wait = []; let open = null;
  return { ok: !!ext, start(id) { if (!ext || open || wait.length > 8) return; open = { q: gl.createQuery(), id }; gl.beginQuery(ext.TIME_ELAPSED_EXT, open.q); }, end() { if (!open) return; gl.endQuery(ext.TIME_ELAPSED_EXT); wait.push(open); open = null; },
    poll() { if (!wait.length) return; if (gl.getParameter(ext.GPU_DISJOINT_EXT)) { for (const w of wait) gl.deleteQuery(w.q); wait.length = 0; return; } while (wait.length && gl.getQueryParameter(wait[0].q, gl.QUERY_RESULT_AVAILABLE)) { const w = wait.shift(); got(gl.getQueryParameter(w.q, gl.QUERY_RESULT) / 1e6, w.id); gl.deleteQuery(w.q); } } };
}
/** ask() = what is going on in the game right now, asked only for the display and at a spike. */
export function createPerf(renderer, ask, limit = 34) {
  const ring = Object.fromEntries(KINDS.map(k => [k, new Float32Array(N)])), cur = {}, spikes = bounded(120); let n = 0, on = false, box = null, shown = 0, progs = 0, note = '';
  const zero = () => { for (const k of KINDS) cur[k] = 0; }; zero();
  const last = (k, m = 600) => { const c = Math.min(n, m), o = []; for (let i = n - c; i < n; i++) { const v = ring[k][i % N]; if (k !== 'gpu' || v > 0) o.push(v); } return o; }, mid = k => stats(last(k, 180)).med;
  const api = {
    get on() { return on; }, spikes: spikes.l, get n() { return n; }, /** Milliseconds of the graphics chip for frame `at`. */ gpu(ms, at) { if (!on || at < 0) return; ring.gpu[at % N] = ms; const s = spikes.l.find(s => s.frame === at); if (s) s.gpu = r1(ms); },
    set on(v) { on = v; if (v && !box) { box = document.body.appendChild(document.createElement('pre')); box.id = 'perf'; } if (box) box.hidden = !v; n = 0; progs = renderer.info.programs.length; if (v) renderer.info.autoReset = false; else renderer.info.autoReset = true; },
    /** Time one part of the frame. */
    run(k, f) { if (!on) return f(); const t = performance.now(); try { return f(); } finally { cur[k] += performance.now() - t; } },
    add(k, ms) { if (on) cur[k] += ms; },
    /** What the automatic picture did, shown and kept with the spikes. */
    decided(t) { note = `${t} (${new Date().toTimeString().slice(0, 8)})`; },
    frame(raw) {
      if (!on) return; cur.all = raw * 1000; for (const k of KINDS) ring[k][n % N] = k === 'gpu' ? 0 : cur[k]; const p = renderer.info.programs.length;
      if (raw * 1000 > limit && raw < 2 && n > 5) spikes.put({ frame: n, at: r1(performance.now() / 1000), ms: r1(raw * 1000), ...Object.fromEntries(KINDS.slice(1, 7).map(k => [k, r1(cur[k])])), newShaders: p - progs, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, ...ask() });
      progs = p; n++; zero(); if (performance.now() - shown > 250) { shown = performance.now(); draw(); } renderer.info.reset();
    },
    report: () => ({ made: new Date().toISOString(), limit, frames: stats(last('all', N)), parts: Object.fromEntries(KINDS.slice(1).map(k => [k, stats(last(k, N))])), now: ask(), spikes: spikes.l, note }),
    save() { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(api.report(), null, 1)], { type: 'application/json' })); a.download = 'redline-riot-frames.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); },
  };
  function draw() {
    const s = stats(last('all')), a = ask(), i = renderer.info, m = performance.memory;
    box.textContent = `${s.fps} fps   now ${r1(cur.all || ring.all[(n - 1) % N])}  median ${s.med}  P95 ${s.p95}  P99 ${s.p99} ms   1% low ${s.low1}\nworst ${s.worst.join(' ')}   spikes over ${limit} ms: ${spikes.l.length}\nphysics ${mid('sim')}  bots ${mid('ai')}  scene ${mid('draw')}  hud ${mid('hud')}  submit ${mid('submit')}  net ${mid('net')}  gpu ${stats(last('gpu', 180)).n ? mid('gpu') : 'no timer'} ms\ncalls ${i.render.calls}  triangles ${(i.render.triangles / 1e6).toFixed(2)}M  textures ${i.memory.textures}  geometries ${i.memory.geometries}  shaders ${i.programs.length}${m ? `  heap ${m.usedJSHeapSize / 1e6 | 0} MB` : ''}\n` + Object.entries(a).map(([k, v]) => `${k} ${v}`).join('  ') + `\nautomatic: ${note || 'nothing changed'}`;
  }
  return api;
}
