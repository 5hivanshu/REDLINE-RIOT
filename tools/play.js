// For checking modes by hand or from a test page: start a match with bots only and jump to a moment of it. Development only.
const w = window.w = ms => new Promise(r => setTimeout(r, ms)), OPEN = ['hotPotato', 'lastEngine', 'infection', 'juggernaut', 'copsAndRunners'];
export async function ready() { for (let i = 0; i < 100 && !(window.__rr && document.querySelector('#load.off')); i++) await w(300); return window.R = __rr; }
/** mode, and { at: arena, bot: false to stand still, ...rules } */
export async function play(mode, o = {}) { const R = await ready(); R.busy(false); R.quit(); R.play = { mode, ...o }; await R.setArena(o.at || (OPEN.includes(mode) ? 'pit' : 'coast')); R.solo(); for (let i = 0; i < 120 && R.state !== 'race'; i++) await w(250); await w(600); R.busy(true); R.pre = .01; R.mine.bot = o.bot !== false; R.sim(1 / 60, 10); document.querySelector('#keys').hidden = true; document.querySelector('#load').style.display = 'none'; return R; }
/** Run until f(mode state, race) holds, at most `secs`; then draw `n` frames. */
export function until(f, secs = 120, n = 20) { const R = __rr; let t = 0; while (t < secs && !f(R.race.mode?.S || {}, R.race)) { R.sim(1 / 60, 10); t += 1 / 6; } R.step(1 / 60, n); return { t: +R.race.t.toFixed(1), hit: t < secs }; }
/** Send the picture on screen to the receiver on this computer (docs screenshots, menu pictures). */
export async function shoot(name) { const R = __rr; R.step(1 / 60, 1); const b = await new Promise(r => R.renderer.domElement.toBlob(r, 'image/jpeg', .94)); await fetch('http://127.0.0.1:5199/' + name, { method: 'POST', body: b, mode: 'no-cors' }); return b.size; }
