// Keeps the profile safe in this browser: IndexedDB with two older copies beside it, a small copy in localStorage, and files you can carry elsewhere. Rule: nothing that was saved is ever replaced by less.
import { clean, fresh, merge } from './progress.js';
export const APP = 'redline-riot', FORMAT = 1;
/** Notices damage (a half written or truncated save). It is no protection against cheating, and nothing here pretends to be. */
export const sum = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return h.toString(36); };
export const pack = (data, rev, t = Date.now()) => { const body = JSON.stringify(data); return { app: APP, f: FORMAT, rev, t, sum: sum(body), body }; };
/** The profile in an envelope, or null when it is damaged, foreign, or from a newer version of the game. */
export function open(e) { try { if (typeof e === 'string') e = JSON.parse(e); if (e?.app !== APP || !(e.f <= FORMAT) || typeof e.body !== 'string' || sum(e.body) !== e.sum) return null; return { rev: e.rev | 0, t: +e.t || 0, data: clean(JSON.parse(e.body)) }; } catch { return null; } }
/** The browser's database as get and set. */
export const idb = (name = APP) => { let db = null; const on = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }), conn = () => db ??= new Promise((ok, no) => { const r = indexedDB.open(name, 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); db = null; }; r.result.onclose = () => db = null; ok(r.result); }; r.onerror = () => { db = null; no(r.error); }; r.onblocked = () => no(new Error('blocked')); });
  return { get: async k => on((await conn()).transaction('kv').objectStore('kv').get(k)), set: async (k, v) => { const t = (await conn()).transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); await new Promise((ok, no) => { t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error || new Error('aborted')); }); } }; };
/** store = idb() or anything with async get and set; local = localStorage or the like, may be missing. tell(state) hears 'saved', 'full', 'private' and 'recovered'. */
export function createSave({ store, local = null, tell = () => {}, wait = 700 }) {
  let p = fresh(), rev = 0, timer = 0, chain = Promise.resolve(), state = 'saved', blind = false; const say = s => { if (s !== state) { state = s; tell(s); } }, lget = () => { try { return local?.getItem('rr.save'); } catch { return null; } };
  const read = async k => { try { return await store.get(k); } catch { blind = true; return null; } };
  const write = async () => {
    const seen = open(await read('main')); if (seen && seen.rev !== rev) { Object.assign(p, merge(seen.data, p)); rev = Math.max(rev, seen.rev); } // another tab was here: keep both
    const e = pack(p, ++rev); let ok = false; try { if (seen) await store.set('prev', pack(seen.data, seen.rev, seen.t)); await store.set('main', e); ok = true; const day = open(await read('day')); if (!day || Date.now() - day.t > 864e5) await store.set('day', e); } catch (err) { if (/quota/i.test(err?.name + err?.message)) { try { await store.set('day', null); await store.set('main', e); ok = true; } catch { /* still full: the older save stays as it is */ } } }
    try { local?.setItem('rr.save', JSON.stringify(e)); ok = ok || !!local; } catch { /* full or blocked: IndexedDB has it */ } say(ok ? 'saved' : blind ? 'private' : 'full'); return ok;
  };
  const S = {
    get p() { return p; }, get state() { return state; }, get rev() { return rev; },
    /** Read the best save there is. seed = what older versions of the game left behind (settings, a record). */
    async load(seed = {}) {
      const raw = [await read('main'), await read('prev'), await read('day'), lget()], l = raw.map(open), hurt = raw.some((r, i) => r && !l[i]), good = l.filter(Boolean).sort((a, b) => b.rev - a.rev || b.t - a.t); if (raw[0] && !l[0]) try { await store.set('damaged', raw[0]); } catch { /* the original is still under main until the next save */ }
      if (good[0]) { p = good[0].data; rev = good[0].rev; if (hurt) say('recovered'); } else { p = clean({ v: 1, skill: seed.skill, name: seed.name }); rev = 0; } return p;
    },
    /** Something changed. Written shortly after, so ten changes are one write. */
    touch() { p.at = Date.now(); clearTimeout(timer); timer = setTimeout(S.flush, wait); },
    flush() { clearTimeout(timer); return chain = chain.then(write, write); },
    export: () => JSON.stringify(pack(p, rev)),
    /** A file made by export. It is joined with what is here, so it can only add. */
    import(text) { const e = open(text); if (!e) return false; p = merge(p, e.data); rev = Math.max(rev, e.rev); S.touch(); return true; },
    /** Another player's account on this browser: their profile instead of ours, nothing mixed. */ swap(data) { p = clean(data); S.touch(); return p; },
    /** Take over a profile from elsewhere (an account), joined with this one. */ join(data) { p = merge(p, data); S.touch(); return p; },
  }; return S;
}
