// Friend rooms over WebRTC. One player's browser is the hub: the others talk to it and it relays to everyone else.
// PeerJS's free public server only introduces the players; race data then goes browser to browser, or through our own relay where networks don't allow that.
// Nobody is irreplaceable: whoever drops out keeps the place for a while, and when the hub itself goes, the next player in line takes over.
import { retry } from './load.js';
import { sanitize } from './cfg.js';
import { MAX } from './race.js';
import { STUN } from './ice.js';
import { isWord, word as secretWord } from './relay.js';
import { cleanPlay, suits } from './modes/setup.js';

const PRE = 'redline-riot-v5-', VERSION = 5, ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const WHY = { 'peer-unavailable': 'No room with that code. Check it with your friend.', network: 'Can\'t reach the matchmaking server. Check your internet.', 'server-error': 'Matchmaking server is having a moment. Try again.', 'browser-incompatible': 'This browser can\'t do online play. Try Chrome or Edge.' };
const NO = { version: 'Your game versions differ. Both reload the page, then try again.', full: 'That room is full (6 cars max).', duo: 'That 1v1 already has two players.', racing: 'They\'re mid-race. Try again when it ends.' };
const QUIET = 20000, SOON = 15000; // ms of silence before someone counts as gone (a phone building an arena can be silent for a while), and the longest wait for a room
/** Fingerprint of a player's secret. Everyone knows the fingerprint, only the player knows the secret, so nobody can take another's place. shortcut: not a cryptographic hash, enough for a room among friends. */
export function mark(s) { let a = 0xdeadbeef, b = 0x41c6ce57; for (const ch of s) { const c = ch.charCodeAt(0); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909); b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); }
/** on = callbacks; getPeer loads PeerJS, only once somebody plays online. */
export function createNet(on, getPeer = () => retry('online play', () => import('peerjs')).then(m => m.default), getIce = async () => STUN, getRelay = null) {
  let Peer = null, relayed = !!getRelay?.only, ice = STUN, turn = 0, beat = 0, began = 0, lag = null, play = cleanPlay(), match = 0, peer, door, hub, conns = new Map(), players = [], me = 0, up = false, arena = suits('classic'), waiting = null, sent = 0;
  let key = '', gen = 0, hostId = 0, phase = 'lobby', loaded = false, last = null, busy = false, away = new Map(); // gen = how often the room has changed hands; phase = lobby, load or race; last = how the match was set up; away = timers of the places kept
  const now = () => performance.now(), wait = ms => new Promise(r => setTimeout(r, ms)), secret = () => Array.from(crypto.getRandomValues(new Uint32Array(4)), v => v.toString(36)).join('-'), addr = id => PRE + n.code + '-h' + id, humans = () => players.filter(p => !p.bot && p.id !== me);
  const n = {
    code: '', role: null, get arena() { return arena; }, get me() { return me; }, /** Who runs the room now, and how often that has changed. */ get host_() { return hostId; }, get gen() { return gen; }, get phase() { return phase; }, /** Looking for the room again. */ get lost() { return busy; }, /** Chosen mode and rules; the number of the match now being played. */ get play() { return play; }, get match() { return match; }, get players() { return players; },
    /** Round trip in ms: to the host, or on the host to the slowest guest. null = nobody answered lately. */ get lag() { return lag; },
    /** How long things may take, in ms: one try to connect, waiting for the next in line, keeping a place, between tries, before a bot takes the wheel after a change of host, waiting for slow loaders. */ T: { link: 3500, line: 9000, hold: 30000, pause: 500, grace: 4000, load: 25000, direct: 4000, relay: 14000 },
    async host(cfg, a) {
      n.leave(); arena = a; match = gen = 0; n.role = 'host'; me = hostId = 0; key = secret(); players = [{ id: 0, cfg, h: mark(key) }]; const mine = ++turn; on.lobby([]); if (!await lib(mine)) return; players[0].cfg = n.cfg || cfg; let tries = 0;
      const t = setTimeout(() => mine === turn && !up && fail({ type: 'network' }), SOON);
      const open = () => { n.code = Array.from(crypto.getRandomValues(new Uint8Array(5)), b => ABC[b % ABC.length]).join(''); const p = peer = listen(PRE + n.code, () => { clearTimeout(t); if (up) return; up = true; pulse(); on.lobby(players); }, e => { if (peer !== p) return; if (e.type === 'unavailable-id' && tries++ < 4) { p.destroy(); open(); } else if (!up) { clearTimeout(t); fail(e); } }); }; open();
    },
    async join(code, cfg) {
      n.leave(); n.role = 'guest'; n.code = code; n.cfg = cfg; key = secret(); gen = 0; hostId = 0; const mine = ++turn; on.lobby([]); if (!await lib(mine)) return; const r = await link(PRE + code, SOON, undefined, true); if (mine !== turn || r.k === 'ok') return;
      fail(r.k === 'none' ? { type: 'peer-unavailable' } : r.k === 'no' ? { msg: NO[r.why] || NO.racing } : r.type ? r : { msg: 'Couldn\'t connect. Couldn\'t reach your friend. Both reload the page, then try again.' });
    },
    /** What this tab needs to find its place again after a reload. */
    get ticket() { return n.role && n.code && players.length ? { code: n.code, key, id: me, host: hostId, gen, who: players.filter(p => !p.bot).map(p => ({ id: p.id, h: p.h })) } : null; },
    async resume(t, cfg) { if (!t || !/^[A-Z2-9]{5}$/.test(t.code) || typeof t.key !== 'string' || !Array.isArray(t.who)) return; n.leave(); n.role = 'guest'; Object.assign(n, { code: t.code, cfg }); key = t.key; me = t.id | 0; hostId = t.host | 0; gen = t.gen | 0; players = t.who.slice(0, MAX).map(p => ({ id: p?.id | 0, h: word(p?.h), cfg })); const mine = ++turn; if (await lib(mine)) recover(null, hostId === me); },
    setCfg(cfg) { n.cfg = cfg; if (!players.length) return; if (n.role === 'host') { players.find(p => p.id === me).cfg = cfg; lobby(); } else hub?.open && hub.send({ t: 'cfg', cfg }); },
    /** The host's choice of mode and rules. */
    setPlay(p, a) { play = cleanPlay(p); arena = suits(play.mode, a); if (n.role === 'host' && up) lobby(); },
    /** Ready or not, and which mode this player would like next ('again' = the same once more). */
    say(o) { const p = players.find(p => p.id === me); if (!p) return; if ('ready' in o) p.ready = !!o.ready; if ('vote' in o) p.vote = word(o.vote); if (n.role === 'host') lobby(); else { if (hub?.open) hub.send({ t: 'say', ready: !!p.ready, vote: p.vote || '' }); on.lobby(players); } },
    /** One of the ready-made lines (its number). The host passes it on and keeps an eye on how many come. */
    quick(i) { if (n.role === 'host') { on.quick?.(me, i); cast({ t: 'say2', id: me, i }); } else if (hub?.open) hub.send({ t: 'say2', i }); },
    setArena(a) { arena = suits(play.mode, a); if (n.role === 'host' && up) lobby(); },
    go(roster, m = {}) { match++; for (const p of players) p.ready = false, p.vote = ''; phase = 'load'; loaded = false; began = 0; for (const c of conns.values()) c.racing = c.rdy = false; waiting = new Set(conns.keys()); last = { roster, arena, play, match, turn: m.turn | 0, series: m.series }; cast({ t: 'go', ...last }); return match; },
    /** Everyone loads first; the host starts the race once all are ready (or after 25 s). */
    ready() { loaded = true; if (n.role === 'guest') { if (hub?.open) hub.send({ t: 'rdy' }); return; } if (!waiting) return; waiting.add(me); clearTimeout(n.timer); n.timer = setTimeout(begin, n.T.load); check(me); },
    back() { for (const c of conns.values()) c.racing = false; phase = 'lobby'; waiting = last = null; clearTimeout(n.timer); cast({ t: 'back' }); lobby(); },
    /** Positions are only worth sending while the line is free: old ones queued up would arrive late and in a burst. */
    states(a) { if (n.role === 'host') { for (const c of conns.values()) if (c.open && free(c)) c.send({ t: 'S', m: match, a }); } else if (hub?.open && free(hub)) hub.send({ t: 's', m: match, a: a[0] }); },
    event(e) { const m = { t: 'ev', m: match, e, n: ++sent }; if (n.role === 'host') cast(m); else if (hub?.open) hub.send(m); },
    /** for good: nobody keeps the place. Otherwise (the page is closing, perhaps only to reload) the others wait a little. */
    leave(good = true) {
      turn++; clearInterval(beat); lag = null; if (busy) on.lost?.(false); const old = [peer, door], bye = { t: 'bye', good, next: line()[0]?.id }, told = n.role === 'host' ? [...conns.values()] : hub ? [hub] : []; for (const c of told) if (c.open) c.send(bye); for (const t of away.values()) clearTimeout(t);
      peer = hub = door = null; conns = new Map(); away = new Map(); players = []; me = hostId = gen = 0; n.cfg = null; n.role = null; n.code = ''; phase = 'lobby'; up = busy = loaded = false; waiting = last = null; clearTimeout(n.timer);
      const end = () => old.forEach(p => p?.destroy()); told.length && good ? setTimeout(end, 350) : end(); // the goodbye has to get out first
    },
  };
  Object.assign(n, { quiet: QUIET, every: 2000 });
  /** Loads PeerJS once. */
  async function lib(mine) { try { [Peer, ice] = await Promise.all([Peer ?? getPeer(), getIce()]); /* asked every time: passwords for relays run out */ } catch { if (mine === turn) fail({ type: 'network' }); return false; } await null; /* once loaded there is no pause above, and the answer must not be older than the caller's next step */ return mine === turn; }
  /** Who takes over if the host goes: the longest in the room, the same answer on every machine. */
  const line = () => players.filter(p => !p.bot && !p.away && p.id !== hostId).sort((a, b) => a.id - b.id);
  const free = c => !((c.dataChannel?.bufferedAmount || 0) > 32768);
  function listen(id, opened, err) { const p = new Peer(id, { config: { iceServers: ice } }); p.on('open', () => (p === peer || p === door) && opened?.()); p.on('connection', c => { const w = c.metadata?.relay; if (!w) return accept(c); if (!getRelay || !isWord(w) || lines(p) > 11) return; relayed = true; accept(tied(p, getRelay(w, 'b'))); }); p.on('disconnected', () => { if (!p.destroyed) setTimeout(() => !p.destroyed && p.disconnected && p.reconnect(), 1500); }); p.on('error', e => err?.(e)); return p; }
  /** A line through the relay ends when its peer does. */
  const lines = p => p.lines?.size || 0, tied = (p, c) => { if (!p.lines) { p.lines = new Set(); const end = p.destroy; p.destroy = function () { for (const c of [...p.lines]) c.close(); end.call(p); }; } p.lines.add(c); c.on('close', () => p.lines.delete(c)); return c; };
  /** One try to reach a host. fits(answer) may turn it down. Gives { k: ok | none | no | silent }, net = the matchmaking server answered. */
  function link(to, ms, fits = m => (m.gen | 0) >= gen, first = false) {
    return new Promise(res => {
      const mine = turn, p = new Peer(undefined, { config: { iceServers: ice } }); let c = null, done = false, net = false; const end = r => { if (done) return; done = true; clearTimeout(t); clearTimeout(soon); if (r.k !== 'ok') p.destroy(); res(r); }, late = () => end({ k: 'silent', net }); let t = setTimeout(late, ms), soon = 0;
      p.on('error', e => end(e.type === 'peer-unavailable' ? { k: 'none', net: true } : { k: 'silent', net: false, type: e.type }));
      const talk = x => { c = x; c.on('open', () => x === c && c.send({ t: 'hi', v: VERSION, cfg: n.cfg || players.find(p => p.id === me)?.cfg, key, have: phase === 'lobby' ? 0 : match }));
        c.on('data', m => { if (x !== c) return; if (done) { if (hub === c && peer === p) hear(m); return; } if (!m || typeof m !== 'object') return; if (mine !== turn) return end({ k: 'silent', net }); if (m.t === 'no') return end({ k: 'no', why: m.why }); if (m.t !== 'you') return; if (!fits(m)) return end({ k: 'none', net }); attach(p, c, m); end({ k: 'ok' }); });
        const over = () => { if (x !== c) return; if (!done) first && !x.relay && getRelay ? detour() : end({ k: 'silent', net }); else if (hub === c) lose(); }; c.on('close', over); c.on('error', over); };
      /** Tell the host over the matchmaking server which line to pick up. */ const detour = () => { if (done || c?.relay) return; clearTimeout(soon); clearTimeout(t); t = setTimeout(late, first ? n.T.relay : ms + 2500); const w = secretWord(), was = c; relayed = true; talk(tied(p, getRelay(w, 'a'))); was?.close(); let told = false; c.on('dialed', () => { if (told || done) return; told = true; p.connect(to, { reliable: true, metadata: { relay: w } }); }); };
      p.on('open', () => { if (done || c) return; net = true; if (relayed && getRelay) return detour(); talk(p.connect(to, { reliable: true })); if (first && getRelay) soon = setTimeout(() => c.open || detour(), n.T.direct); });
    });
  }
  /** We have a host. */
  function attach(p, c, m) {
    const was = n.role, old = [peer, door]; for (const t of away.values()) clearTimeout(t); away = new Map(); conns = new Map(); clearTimeout(n.timer); waiting = null; door = null; peer = p; hub = c; me = m.id | 0; hostId = m.host | 0; gen = m.gen | 0; n.role = 'guest'; up = busy = false; for (const o of old) if (o !== p) o?.destroy(); if (was === 'host') on.demoted?.(); pulse(); on.lost?.(false);
    const theirs = ['load', 'race'].includes(m.phase) ? m.phase : 'lobby'; if (theirs === 'lobby') { if (phase !== 'lobby') { phase = 'lobby'; on.back(); } } else if (phase !== 'lobby' && m.match === match) { if (loaded && phase === 'load') c.send({ t: 'rdy' }); if (m.snap) on.placed?.(m.snap); }
  }
  /** Everything a guest hears from the host. */
  function hear(m) {
    if (!m || typeof m !== 'object' || !fresh(hub, m)) return;
    if (m.t === 'lobby' && Array.isArray(m.players)) { players = m.players.slice(0, MAX).map(clean); play = cleanPlay(m.play); arena = suits(play.mode, m.arena); on.lobby(players); }
    else if (m.t === 'go' && Array.isArray(m.roster)) { play = cleanPlay(m.play); arena = suits(play.mode, m.arena); match = m.match | 0; phase = 'load'; loaded = false; hub.racing = false; last = { roster: m.roster.slice(0, MAX).map(clean), arena, play, match, turn: m.turn | 0, series: table(m.series) }; on.go(last.roster, arena, { play, match, turn: last.turn, series: last.series }); }
    else if (m.t === 'start') { if (phase !== 'load') return; const late = Number.isFinite(m.late) ? Math.max(0, m.late) : 0; phase = 'race'; hub.racing = true; began = now() - late * 1e3; on.start(late, m.snap); }
    else if (m.t === 'S' && m.m === match && Array.isArray(m.a)) on.states(m.a); else if (m.t === 'ev' && m.m === match && m.e && typeof m.e === 'object') on.event(m.e); else if (m.t === 'say2' && Number.isInteger(m.i)) on.quick?.(m.id | 0, m.i);
    else if (m.t === 'back') { phase = 'lobby'; last = null; hub.racing = false; on.back(); } else if (m.t === 'bye') lose({ good: !!m.good, next: m.next });
  }
  /* ---------- losing and finding the room ---------- */
  function lose(bye) { if (n.role !== 'guest' || busy) return; const p = peer; peer = hub = null; p?.destroy(); recover(bye); }
  /** Look for the host, then for whoever follows, then become it. self = we were the host ourselves before a reload. */
  async function recover(bye, self) {
    busy = true; lag = null; clearInterval(beat); const mine = turn, end = now() + n.T.hold; let none = 0, mute = 0; on.lost?.(true);
    if (!bye && !self) for (;;) { const r = await link(hostId || gen ? addr(hostId) : PRE + n.code, n.T.link); if (mine !== turn || r.k === 'ok') return; if (r.k === 'no') return fail({ msg: 'You were away too long and your place is gone.' }); if (r.k === 'none' ? ++none > 2 : r.net && ++mute > 1) break; if (now() > end) return fail({ msg: 'Lost the connection, and it didn\'t come back. Check your internet.' }); await wait(n.T.pause); if (mine !== turn) return; }
    const l = self ? players.filter(p => p.id !== me) : line(); if (bye?.next !== undefined) l.sort((a, b) => (b.id === bye.next) - (a.id === bye.next)); if (!self && !l.some(p => p.id === me)) l.push({ id: me });
    for (const [i, c] of l.entries()) {
      if (c.id === me) { if (!bye) for (const o of players) if (o.id !== me && o.id !== hostId && !o.bot) { const r = await link(addr(o.id), n.T.link / 3); if (mine !== turn || r.k === 'ok') return; } return promote(i, bye); }
      for (const till = now() + n.T.line; now() < till;) { const r = await link(addr(c.id), n.T.link); if (mine !== turn || r.k === 'ok') return; if (r.k === 'no') return fail({ msg: 'You were away too long and your place is gone.' }); await wait(n.T.pause); if (mine !== turn) return; }
    } fail({ msg: 'The room closed while you were away.' });
  }
  /** This machine runs the room from now on. */
  function promote(i, bye) {
    const mine = turn, old = hostId; n.role = 'host'; hostId = me; gen += 1 + i; hub = null; conns = new Map(); up = false; busy = false; sent += 1e4; if (!players.some(p => p.id === me)) players.push({ id: me, cfg: n.cfg, h: mark(key) }); if (bye?.good) players = players.filter(p => p.id !== old); for (const p of players) if (p.id !== me && !p.bot) keep(p, p.id !== old); let tries = 0;
    const open = () => { const p = peer = listen(addr(me), () => { up = true; lobby(); }, e => { if (peer === p && e.type === 'unavailable-id' && tries++ < 12) { p.destroy(); setTimeout(() => mine === turn && n.role === 'host' && open(), 1500); } }); }; open(); front(mine); pulse();
    if (phase === 'load') { waiting = new Set(loaded ? [] : [me]); if (loaded) n.timer = setTimeout(begin, n.T.grace); } on.promoted?.(old); on.lost?.(false); on.lobby(players); seek(mine);
  }
  /** The room code leads newcomers to its first address; take that over as soon as the old host has let go of it. */
  function front(mine) { if (mine !== turn || n.role !== 'host') return; const p = door = listen(PRE + n.code, null, e => { if (door !== p) return; if (e.type === 'unavailable-id' || e.type === 'network') { p.destroy(); setTimeout(() => door === p && front(mine), 6000); } }); }
  /** Keep the place of somebody who dropped out. soft = a moment longer before a bot drives, because everybody is just finding each other again. */
  function keep(p, soft) { p.away = true; p.ready = false; clearTimeout(away.get(p.id)); away.set(p.id, setTimeout(() => { away.delete(p.id); players = players.filter(q => q !== p); lobby(); }, n.T.hold)); if (soft) setTimeout(() => p.away && n.role === 'host' && on.left(p.id, true), n.T.grace); else on.left(p.id, true); }
  /** Everybody gone at once: perhaps it was us who dropped out, and the room goes on elsewhere. Two hosts never last: the one who is alone gives way. */
  async function seek(mine = turn) { if (seek.on) return; seek.on = true; try { while (mine === turn && n.role === 'host' && !conns.size && away.size) { for (const to of [...players.filter(p => p.id !== me && !p.bot).map(p => addr(p.id)), ...gen && door?.open !== true ? [PRE + n.code] : []]) { await link(to, n.T.link, m => conns.size === 0 && ((m.gen | 0) > gen || m.n > 0 || (m.gen | 0) === gen && (m.host | 0) < me)); if (mine !== turn || n.role !== 'host' || conns.size) return; } await wait(n.T.pause * 4); } } finally { seek.on = false; } }

  /** Every message shows its sender is alive. Pings are answered here, and an event that was already handled is dropped. */
  const fresh = (c, m) => {
    c.heard = now(); if (m.t === 'p') { if (c.open) c.send({ t: 'q', k: m.k }); return false; } if (m.t === 'q') { if (Number.isFinite(m.k)) c.lag = Math.max(0, c.heard - m.k); return false; }
    if (m.t === 'ev' && Number.isFinite(m.n)) { if (m.n <= (c.seen || 0)) return false; c.seen = m.n; } return true;
  };
  const pulse = () => { clearInterval(beat); const all = () => n.role === 'host' ? [...conns.values()] : hub ? [hub] : []; for (const c of all()) c.heard = now(); let was = now(); beat = setInterval(() => {
    const at = now(); if (n.role === 'host') { let ch = false; for (const [id, c] of conns) { const p = players.find(p => p.id === id), ms = Math.round((c.lag || 0) / 10) * 10; if (p && p.ms !== ms) { p.ms = ms; ch = true; } } if (ch && phase === 'lobby') lobby(); } const slept = at - was > 6000; was = at; // our own tab was asleep: that silence is ours, not theirs
    for (const c of all()) { if (slept) c.heard = at; if (c.open) c.send({ t: 'p', k: at }); if (at - (c.heard ??= at) > n.quiet * (c.racing ? .25 : 1)) /* on track nobody has a reason to be silent */ c.lost ? c.lost() : lose(); }
    const l = all(); lag = l.length && l.every(c => at - c.heard < 6000) ? Math.round(Math.max(...l.map(c => c.lag || 0))) : null; on.ping?.(lag, l.length);
  }, n.every); };
  const word = v => typeof v === 'string' ? v.slice(0, 20) : '';
  /** Points of a cup from the host: numbers only. */
  const table = s => { if (!s || typeof s !== 'object') return undefined; const t = {}; for (const [k, v] of Object.entries(s.table || {}).slice(0, MAX)) if (Number.isFinite(v?.pts) && Array.isArray(v.places)) t[k | 0] = { pts: v.pts, places: v.places.filter(Number.isInteger).slice(0, 5) }; return { round: Math.max(1, Math.min(5, s.round | 0)), of: s.of === 5 ? 5 : 3, table: t }; };
  const begin = () => { clearTimeout(n.timer); if (!waiting) return; waiting = null; began = now(); phase = 'race'; for (const c of conns.values()) if (c.racing = !!c.rdy) c.open && c.send({ t: 'start' }); /* whoever still loads is told when they are ready */ on.start(0); }, check = id => { if (waiting?.delete(id) && !waiting.size) begin(); };
  const clean = p => ({ id: p.id | 0, bot: !!p.bot, cfg: sanitize(p.cfg), ready: !!p.ready, vote: word(p.vote), ms: Number.isFinite(p.ms) ? p.ms : 0, h: word(p.h), away: !!p.away });
  const cast = (m, skip) => { for (const [id, c] of conns) if (id !== skip && c.open) c.send(m); };
  const lobby = () => { cast({ t: 'lobby', players, arena, play }); on.lobby(players); };
  const fail = e => { const msg = e.msg || WHY[e.type] || 'Connection failed. Try again.'; n.leave(); on.fail(msg); };
  function accept(c) {
    let id = -1, talk = []; const P = () => players.find(p => p.id === id), own = () => conns.get(id) === c;
    c.on('data', m => {
      if (!m || typeof m !== 'object' || n.role !== 'host' || !fresh(c, m)) return;
      if (m.t === 'hi' && id < 0) {
        const h = typeof m.key === 'string' && m.key.length > 8 ? mark(m.key) : ''; if (h && h === mark(key)) return c.close(); /* our own knock: seek() can reach the door that front() has just opened */ const old = h && players.find(p => p.h === h && p.id !== me), inGo = old && last?.roster.some(p => p.id === old.id), hello = { t: 'you', host: me, gen, phase: phase === 'lobby' || old && !inGo ? 'lobby' : phase, match, n: conns.size };
        if (old && m.v === VERSION) { // someone we know: same place, same car
          id = old.id; const before = conns.get(id), gap = old.away, have = m.have === match && phase !== 'lobby'; conns.set(id, c); if (before && before !== c) before.close(); clearTimeout(away.get(id)); away.delete(id); old.away = false; if (have) { c.rdy = c.racing = phase === 'race'; c.send({ ...hello, id, snap: gap && phase === 'race' ? on.snap?.(id) : undefined }); on.returned?.(id); } else { c.send({ ...hello, id }); if (hello.phase !== 'lobby') c.send({ t: 'go', ...last }); } lobby(); return;
        }
        const why = m.v !== VERSION ? 'version' : phase !== 'lobby' ? 'racing' : play.duo && players.length > 1 ? 'duo' : players.length >= MAX ? 'full' : ''; if (why) { c.send({ t: 'no', why }); setTimeout(() => c.close(), 800); return; }
        id = [0, 1, 2, 3, 4, 5].find(i => !players.some(p => p.id === i)); conns.set(id, c); players.push({ id, cfg: sanitize(m.cfg), h }); c.send({ ...hello, id }); lobby(); on.joined?.(players.at(-1));
      } else if (id < 0 || !own()) return;
      else if (m.t === 'rdy') { c.rdy = true; if (!waiting && phase === 'race') { c.racing = true; c.send({ t: 'start', late: (now() - began) / 1000, snap: on.snap?.(id, true) }); on.returned?.(id); } /* slower than everyone waits for: drop in where the race is now */ else check(id); }
      else if (m.t === 'say') { const p = P(); if (!p) return; p.ready = !!m.ready; p.vote = word(m.vote); lobby(); } else if (m.t === 'say2' && Number.isInteger(m.i)) { talk = talk.filter(t => now() - t < 10000); if (talk.length < 4) { talk.push(now()); on.quick?.(id, m.i); cast({ t: 'say2', id, i: m.i }); } }
      else if (m.t === 'cfg') { const p = P(); if (p) { p.cfg = sanitize(m.cfg); lobby(); } } else if (m.t === 'bye') gone(!!m.good);
      else if (m.t === 's' && m.m === match && Array.isArray(m.a)) { m.a[0] = id; on.states([m.a]); }
      else if (m.t === 'ev' && m.m === match && m.e && typeof m.e === 'object' && m.e.k !== 'md') { const e = { ...m.e, id }; on.event(e); cast({ t: 'ev', m: match, e, n: ++sent }, id); }
    });
    const gone = good => { if (id < 0 || !own()) return; conns.delete(id); const p = P(); if (p && !good) keep(p); else { players = players.filter(q => q !== p); on.left(id, false); } check(id); lobby(); if (!conns.size && !good) seek(); }; c.lost = () => { gone(false); c.close(); }; c.on('close', () => gone(false)); c.on('error', () => gone(false));
  }
  globalThis.addEventListener?.('pagehide', () => { if (n.ticket) try { sessionStorage.setItem('seat', JSON.stringify({ ...n.ticket, at: Date.now() })); } catch { /* then a reload is a goodbye */ } if (n.role) n.leave(false); }); return n;
}
