// Loading that survives a bad connection: every request has a time limit and a few spaced-out tries, and what went wrong is kept for diagnosis.
export const trouble = [];
export const note = (what, e) => { trouble.push({ at: new Date().toISOString(), what, why: String(e?.message || e?.type || e) }); if (trouble.length > 50) trouble.shift(); console.warn('Loading:', what, e?.message || e?.type || e); };
const wait = ms => new Promise(r => setTimeout(r, ms));
/** Run make() until it works: at most `tries` times, each up to `limit` ms, waiting 0.5 s, 1 s, 2 s... in between. */
export async function retry(what, make, { tries = 3, limit = 20000, gap = 500 } = {}) {
  for (let i = 1; ; i++) {
    let t; try { return await Promise.race([make(), new Promise((_, no) => { t = setTimeout(() => no(new Error(`no answer in ${limit / 1000} s`)), limit); })]); }
    catch (e) { note(`${what} (try ${i} of ${tries})`, e); if (i >= tries) throw e; } finally { clearTimeout(t); } await wait(gap * 2 ** (i - 1));
  }
}
/** One shared promise per key. A failure is forgotten, so asking again really tries again. */
export const once = (map, key, make) => { if (!map.has(key)) map.set(key, make().catch(e => { map.delete(key); throw e; })); return map.get(key); };
