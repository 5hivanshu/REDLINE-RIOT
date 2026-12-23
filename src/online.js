// Optional accounts: sign-in by e-mail code (no passwords anywhere), the same progress on every device, friends. Talks plain HTTPS to a Supabase project; without one configured, nothing here runs.
import { clean, fresh } from './progress.js';
const HOLD = 45e3, b64 = u => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const HANDLE = /^[a-z0-9_]{3,16}$/;
/** A key that may do anything must never be in a page. Old keys say their role inside, new ones by their name. */
export const secret = key => { if (/^sb_secret_/.test(key)) return true; try { return JSON.parse(atob(key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role !== 'anon'; } catch { return false; } };
/** env = { url, key, google }, save = createSave(), local = localStorage, go(url) leaves the page for the Google sign-in, tell() = something changed, draw again. */
export function createOnline({ url = '', key = '', google = false }, { save, local, http = (...a) => fetch(...a), now = () => Date.now(), go = u => location.assign(u), tell = () => {} }) {
  url = url.replace(/\/+$/, ''); const on = /^https:\/\/|^http:\/\/(localhost|127\.0\.0\.1)(:|$)/.test(url) && !!key && !secret(key);
  const get = k => { try { return JSON.parse(local.getItem(k)); } catch { return null; } }, put = (k, v) => { try { v == null ? local.removeItem(k) : local.setItem(k, JSON.stringify(v)); } catch { /* then signed in for this visit only */ } };
  let ses = on ? get('rr.auth') : null, me = null, state = 'idle', turning = null, syncing = null, lastSync = 0, lastSeen = '';
  const fail = (code, text) => Object.assign(new Error(text || code), { code });
  const raw = async (path, { method = 'GET', body, token, head = {} } = {}) => { let r; try { r = await http(url + path, { method, headers: { apikey: key, 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }), ...head }, body: body && JSON.stringify(body), signal: AbortSignal.timeout?.(12e3) }); } catch { throw fail('offline', 'Can\'t reach the account server.'); } const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch { /* no JSON: the status says enough */ } if (!r.ok) throw fail(r.status === 429 ? 'slow' : r.status === 401 || r.status === 403 ? 'denied' : j?.code || 'error', r.status === 429 ? 'Too many tries. Wait a minute.' : j?.msg || j?.message || `Server error ${r.status}`); return j; };
  const keepSes = s => { if (!s?.access_token || !s.user?.id) throw fail('error', 'The sign-in didn\'t complete.'); ses = { a: s.access_token, r: s.refresh_token, t: now() + (s.expires_in || 3600) * 1e3, id: s.user.id, mail: s.user.email || '' }; put('rr.auth', ses); };
  const drop = () => { ses = me = null; put('rr.auth', null); state = 'idle'; tell(); };
  /** A valid ticket. One renewal at a time: a second one with the same old ticket would sign the player out. */
  const token = async () => { if (!ses) throw fail('out', 'Sign in first.'); if (now() < ses.t - 6e4) return ses.a; turning ??= raw('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: ses.r } }).then(keepSes, e => { if (e.code !== 'offline' && e.code !== 'slow') drop(); throw e; }).finally(() => turning = null); await turning; return ses.a; };
  const db = async (path, o = {}) => raw('/rest/v1/' + path, { ...o, token: await token() }), rpc = (f, body) => db('rpc/' + f, { method: 'POST', body }), upsert = (t, body, on) => db(`${t}?on_conflict=${on}`, { method: 'POST', body, head: { Prefer: 'resolution=merge-duplicates,return=minimal' } });
  /** Joins what is here with what the account has, then stores the result there. Two devices at once: the later one sees that the number has moved on, joins again and retries. */
  const sync = async () => {
    const id = ses.id, other = get('rr.owner'); let first = !!other && other !== id; for (let i = 0; i < 4; i++) {
      const [far] = await db(`saves?user_id=eq.${id}&select=rev,data`); if (ses?.id !== id) return; if (first) { save.swap(far ? clean(far.data) : fresh()); first = false; } /* this browser's progress belongs to somebody else's account */ else if (far) save.join(clean(far.data)); put('rr.owner', id);
      const data = save.p, r = far ? await db(`saves?user_id=eq.${id}&rev=eq.${far.rev}`, { method: 'PATCH', body: { rev: far.rev + 1, data }, head: { Prefer: 'return=representation' } }) : await db('saves', { method: 'POST', body: { user_id: id, rev: 1, data }, head: { Prefer: 'return=representation' } }).catch(e => { if (e.code === '23505') return []; throw e; });
      if (r?.length) { lastSync = now(); return; }
    } throw fail('busy', 'Another device is saving right now. Trying again later.');
  };
  const O = {
    on, google: on && google, get user() { return ses && { id: ses.id, mail: ses.mail }; }, get me() { return me; }, get state() { return state; },
    /** Send the code. The first time this also makes the account. */
    mail: email => raw('/auth/v1/otp', { method: 'POST', body: { email: email.trim(), create_user: true } }),
    async code(email, c) { keepSes(await raw('/auth/v1/verify', { method: 'POST', body: { type: 'email', email: email.trim(), token: c.trim() } })); await O.start(); },
    async withGoogle(back) { const v = b64(crypto.getRandomValues(new Uint8Array(48))), h = b64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v)))); put('rr.pkce', v); go(`${url}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(back)}&code_challenge=${h}&code_challenge_method=s256`); },
    /** Back from Google with a code in the address. Only taken when this browser asked for it. */
    async returned(code) { const v = get('rr.pkce'); put('rr.pkce', null); if (!on || !v || !code) return false; keepSes(await raw('/auth/v1/token?grant_type=pkce', { method: 'POST', body: { auth_code: code, code_verifier: v } })); await O.start(); return true; },
    /** Signed in from before, or just now. */
    async start() { if (!on || !ses) return; try { [me = null] = await db(`profiles?id=eq.${ses.id}&select=*`); await O.sync(); } catch (e) { if (!ses) return; state = e.code; } tell(); },
    /** Brings both sides together, at most one run at a time. soft = only when the last one is a while ago. */
    sync(soft) { if (!on || !ses || soft && now() - lastSync < HOLD) return Promise.resolve(false); return syncing ??= (state = 'syncing', tell(), sync().then(() => { state = 'synced'; return true; }, e => { state = ses ? e.code : 'idle'; return false; }).finally(() => { syncing = null; tell(); })); },
    /** Signing out keeps the progress on this device; the account has it too. */
    async out() { await O.sync().catch(() => {}); const a = ses?.a; drop(); if (a) await raw('/auth/v1/logout?scope=local', { method: 'POST', token: a }).catch(() => {}); },
    async erase() { await rpc('account_delete', {}); put('rr.owner', null); drop(); },
    async profile(o) { if ('handle' in o && !HANDLE.test(o.handle)) throw fail('handle', '3 to 16 letters, numbers or _.'); const body = { id: ses.id, ...(me && { handle: me.handle, privacy: me.privacy }), ...o }; if (!body.handle) return; try { [me] = await db('profiles?on_conflict=id', { method: 'POST', body, head: { Prefer: 'resolution=merge-duplicates,return=representation' } }); } catch (e) { throw e.code === '23505' ? fail('taken', 'That name is taken.') : e; } tell(); },
    /** Friends with where they are, requests both ways, invitations of the last ten minutes. */
    async friends() {
      const id = ses.id, l = await db('friendships?select=a,b,asked_by,status'), ids = l.map(f => f.a === id ? f.b : f.a), who = ids.length ? await db(`profiles?id=in.(${ids})&select=id,handle,name,avatar,title,level`) : [], at = ids.length ? await db(`presence?user_id=in.(${ids})&select=*`) : [], inv = await db(`invites?to_id=eq.${id}&at=gt.${new Date(now() - 6e5).toISOString()}&select=from_id,room`);
      const all = l.map((f, i) => { const p = who.find(p => p.id === ids[i]), s = at.find(s => s.user_id === ids[i]), live = s && now() - Date.parse(s.seen_at) < 15e4; return p && { ...p, status: f.status, mine: f.asked_by === id, live, where: live ? s.state : '', room: live ? s.room : null, call: f.status === 'friends' && inv.find(v => v.from_id === p.id)?.room || null }; }).filter(Boolean); return all.sort((a, b) => !!b.call - !!a.call || !!b.live - !!a.live || a.name.localeCompare(b.name));
    },
    /** Players whose name starts like this. */ find: async q => HANDLE.test(q.padEnd(3, '_')) ? (await db(`profiles?handle=like.${q.replace(/_/g, '\\_')}*&id=neq.${ses.id}&select=id,handle,name,avatar,level&limit=8`)) : [],
    ask: handle => rpc('friend_ask', { their_handle: handle }), answer: (them, yes) => rpc('friend_answer', { them, yes }),
    block: whom => db('blocks', { method: 'POST', body: { who: ses.id, whom }, head: { Prefer: 'return=minimal' } }), blocks: async () => db('blocks?select=whom'), unblock: whom => db(`blocks?whom=eq.${whom}`, { method: 'DELETE' }),
    invite: (to, room) => upsert('invites', { from_id: ses.id, to_id: to, room }, 'from_id,to_id'), done: from => db(`invites?from_id=eq.${from}&to_id=eq.${ses.id}`, { method: 'DELETE' }),
    /** Where I am, told to friends only, and only when there is a profile. */
    async here(st, room = null, force) { if (!on || !ses || !me) return; const k = st + room; if (k === lastSeen && !force) return; lastSeen = k; await upsert('presence', { user_id: ses.id, state: st, room }, 'user_id').catch(() => { lastSeen = ''; }); },
    record: (board, value, car) => on && ses && me ? upsert('records', { user_id: ses.id, board, value, car }, 'user_id,board').catch(() => {}) : Promise.resolve(),
    board: async b => (await db(`records?board=eq.${encodeURIComponent(b)}&select=value,car,profiles(name,handle,id)&order=value.${b.startsWith('lap:') ? 'asc' : 'desc'}&limit=50`)).map(r => ({ value: +r.value, car: r.car, name: r.profiles?.name || r.profiles?.handle || '?', me: r.profiles?.id === ses.id })),
  }; return O;
}
