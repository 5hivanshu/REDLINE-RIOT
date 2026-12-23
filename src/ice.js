// Which servers help two browsers find each other. STUN only shows each one its own address; a relay (TURN) passes the data on when networks block direct play.
// PeerJS's own relays no longer have an address, so its list is replaced.
export const STUN = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
/** url = where a relay service hands out its servers: a list, or { iceServers }. A silent or broken service never stops a direct connection. */
export async function iceServers(url, get = fetch) {
  if (!url) return STUN;
  try { const r = await get(url, { signal: AbortSignal.timeout(4000) }); if (!r.ok) throw Error(`relay ${r.status}`); const j = await r.json(), l = [j?.iceServers ?? j].flat().filter(s => s?.username && s.credential && [s.urls].flat().some(u => /^turns?:/.test(u))); if (!l.length) throw Error('no relay in the answer'); return [...STUN, ...l]; }
  catch (e) { console.warn('Relay not available, direct play only:', e.message); return STUN; }
}
