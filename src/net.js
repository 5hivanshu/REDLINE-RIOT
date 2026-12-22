// Friend rooms over WebRTC. The host's browser is the hub: guests talk to it and it relays to everyone else.
// PeerJS's free public server only introduces the players; race data then goes browser to browser.
import { retry } from './load.js';
import { sanitize } from './cfg.js';
import { MAX } from './race.js';
import { cleanPlay, suits } from './modes/setup.js';

const PRE = 'redline-riot-v4-', VERSION = 4, ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const WHY = { 'peer-unavailable': 'No room with that code. Check it with your friend.', network: 'Can\'t reach the matchmaking server. Check your internet.', 'server-error': 'Matchmaking server is having a moment. Try again.', 'browser-incompatible': 'This browser can\'t do online play. Try Chrome or Edge.' };

const QUIET = 20000, SOON = 15000; // ms of silence before someone counts as gone (a phone building an arena can be silent for a while), and the longest wait for a room
/** on = callbacks; getPeer loads PeerJS, only once somebody plays online. */
export function createNet(on, getPeer = () => retry('online play', () => import('peerjs')).then(m => m.default)) {
  let turn = 0, beat = 0, began = 0, lag = null, play = cleanPlay(), match = 0, peer, hub, conns = new Map(), players = [], me = 0, locked = false, up = false, arena = suits('classic'), waiting = null;
  const n = {
    code: '', role: null, get arena() { return arena; }, get me() { return me; }, /** Chosen mode and rules; the number of the match now being played. */ get play() { return play; }, get match() { return match; }, get players() { return players; },
    /** Round trip in ms: to the host, or on the host to the slowest guest. null = nobody answered lately. */ get lag() { return lag; },
    async host(cfg, a) {
      n.leave(); arena = a; match = 0; n.role = 'host'; me = 0; players = [{ id: 0, cfg }]; let tries = 0; const mine = ++turn; on.lobby([]); let Peer; try { Peer = await getPeer(); } catch { if (mine === turn) fail({ type: 'network' }); return; } if (mine !== turn) return; players[0].cfg = n.cfg || cfg;
      const t = setTimeout(() => mine === turn && !up && fail({ type: 'network' }), SOON);
      const open = () => {
        n.code = Array.from(crypto.getRandomValues(new Uint8Array(5)), b => ABC[b % ABC.length]).join('');
        const p = peer = new Peer(PRE + n.code);
        p.on('open', () => { if (peer !== p) return; clearTimeout(t); if (up) return; up = true; pulse(); on.lobby(players); }); p.on('connection', accept); p.on('disconnected', () => { if (!p.destroyed) setTimeout(() => !p.destroyed && p.disconnected && p.reconnect(), 1500); });
        p.on('error', e => { if (peer !== p) return; if (e.type === 'unavailable-id' && tries++ < 4) { p.destroy(); open(); } else if (!up) { clearTimeout(t); fail(e); } });
      }; open();
    },
    async join(code, cfg) {
      n.leave(); n.role = 'guest'; n.code = code; const mine = ++turn; on.lobby([]); let Peer; try { Peer = await getPeer(); } catch { if (mine === turn) fail({ type: 'network' }); return; } if (mine !== turn) return; const p = peer = new Peer(); let ok = false;
      const t = setTimeout(() => !ok && peer === p && fail({ msg: 'Couldn\'t connect. One of you may be on a network that blocks direct play; try another Wi-Fi or a phone hotspot.' }), SOON);
      p.on('error', e => { if (peer === p && !ok) { clearTimeout(t); fail(e); } });
      p.on('open', () => {
        if (peer !== p || hub) return; hub = p.connect(PRE + code, { reliable: true }); hub.on('open', () => hub?.send({ t: 'hi', v: VERSION, cfg: n.cfg || cfg }));
        hub.on('data', m => {
          if (peer !== p || !m || !fresh(hub, m)) return; if (m.t === 'start') hub.racing = true; if (m.t === 'go' || m.t === 'back') hub.racing = false;
          if (m.t === 'you') { ok = true; clearTimeout(t); me = m.id | 0; pulse(); }
          else if (m.t === 'no') { ok = true; clearTimeout(t); fail({ msg: m.why === 'version' ? 'Your game versions differ. Both reload the page, then try again.' : m.why === 'full' ? 'That room is full (6 cars max).' : 'They\'re mid-race. Try again when it ends.' }); }
          else if (m.t === 'lobby' && Array.isArray(m.players)) { players = m.players.slice(0, MAX).map(clean); play = cleanPlay(m.play); arena = suits(play.mode, m.arena); on.lobby(players); }
          else if (m.t === 'go' && Array.isArray(m.roster)) { play = cleanPlay(m.play); arena = suits(play.mode, m.arena); match = m.match | 0; on.go(m.roster.slice(0, MAX).map(clean), arena, { play, match, turn: m.turn | 0, series: table(m.series) }); } else if (m.t === 'start') on.start(Number.isFinite(m.late) ? Math.max(0, m.late) : 0);
          else if (m.t === 'S' && m.m === match && Array.isArray(m.a)) on.states(m.a); else if (m.t === 'ev' && m.m === match && m.e && typeof m.e === 'object') on.event(m.e); else if (m.t === 'back') on.back();
        });
        const over = () => { if (peer === p && ok) fail({ msg: 'The host left, so the room closed.' }); }; hub.on('close', over); hub.on('error', over);
      });
    },
    setCfg(cfg) { n.cfg = cfg; if (!players.length) return; if (n.role === 'host') { players[0].cfg = cfg; lobby(); } else hub?.open && hub.send({ t: 'cfg', cfg }); },
    /** The host's choice of mode and rules. */
    setPlay(p, a) { play = cleanPlay(p); arena = suits(play.mode, a); if (n.role === 'host' && up) lobby(); },
    /** Ready or not, and which mode this player would like next ('again' = the same once more). */
    say(o) { const p = players.find(p => p.id === me); if (!p) return; if ('ready' in o) p.ready = !!o.ready; if ('vote' in o) p.vote = word(o.vote); if (n.role === 'host') lobby(); else { if (hub?.open) hub.send({ t: 'say', ready: !!p.ready, vote: p.vote || '' }); on.lobby(players); } },
    setArena(a) { arena = suits(play.mode, a); if (n.role === 'host' && up) lobby(); },
    go(roster, m = {}) { match++; for (const p of players) p.ready = false, p.vote = ''; locked = true; began = 0; for (const c of conns.values()) c.racing = false; waiting = new Set(conns.keys()); cast({ t: 'go', roster, arena, play, match, turn: m.turn | 0, series: m.series }); return match; },
    /** Everyone loads first; the host starts the race once all are ready (or after 25 s). */
    ready() { if (n.role === 'guest') { if (hub?.open) hub.send({ t: 'rdy' }); return; } waiting?.add(0); clearTimeout(n.timer); n.timer = setTimeout(begin, 25000); check(0); },
    back() { for (const c of conns.values()) c.racing = false; locked = false; waiting = null; clearTimeout(n.timer); cast({ t: 'back' }); lobby(); },
    /** Positions are only worth sending while the line is free: old ones queued up would arrive late and in a burst. */
    states(a) { if (n.role === 'host') { for (const c of conns.values()) if (c.open && free(c)) c.send({ t: 'S', m: match, a }); } else if (hub?.open && free(hub)) hub.send({ t: 's', m: match, a: a[0] }); },
    event(e) { const m = { t: 'ev', m: match, e, n: ++sent }; if (n.role === 'host') cast(m); else if (hub?.open) hub.send(m); },
    leave() { turn++; clearInterval(beat); lag = null; n.cfg = null; const p = peer; peer = hub = null; p?.destroy(); conns = new Map(); players = []; me = 0; n.role = null; n.code = ''; locked = up = false; waiting = null; clearTimeout(n.timer); },
  };
  let sent = 0;
  const free = c => !((c.dataChannel?.bufferedAmount || 0) > 32768);
  /** Every message shows its sender is alive. Pings are answered here, and an event that was already handled is dropped. */
  const fresh = (c, m) => {
    c.heard = performance.now(); if (m.t === 'p') { if (c.open) c.send({ t: 'q', k: m.k }); return false; } if (m.t === 'q') { if (Number.isFinite(m.k)) c.lag = Math.max(0, c.heard - m.k); return false; }
    if (m.t === 'ev' && Number.isFinite(m.n)) { if (m.n <= (c.seen || 0)) return false; c.seen = m.n; } return true;
  };
  const pulse = () => { clearInterval(beat); const all = () => n.role === 'host' ? [...conns.values()] : hub ? [hub] : []; for (const c of all()) c.heard = performance.now(); let was = performance.now(); beat = setInterval(() => {
    const now = performance.now(); if (n.role === 'host') { let ch = false; for (const [id, c] of conns) { const p = players.find(p => p.id === id), ms = Math.round((c.lag || 0) / 10) * 10; if (p && p.ms !== ms) { p.ms = ms; ch = true; } } if (ch && !locked) lobby(); } const slept = now - was > 6000; was = now; // our own tab was asleep: that silence is ours, not theirs
    for (const c of all()) { if (slept) c.heard = now; if (c.open) c.send({ t: 'p', k: now }); if (now - (c.heard ??= now) > n.quiet * (c.racing ? .45 : 1)) /* on track nobody has a reason to be silent */ c.lost ? c.lost() : fail({ msg: 'Lost the connection to the host.' }); }
    const l = all(); lag = l.length && l.every(c => now - c.heard < 6000) ? Math.round(Math.max(...l.map(c => c.lag || 0))) : null; on.ping?.(lag, l.length);
  }, n.every); };
  Object.assign(n, { quiet: QUIET, every: 2000 });
  const word = v => typeof v === 'string' ? v.slice(0, 20) : '';
  /** Points of a cup from the host: numbers only. */
  const table = s => { if (!s || typeof s !== 'object') return undefined; const t = {}; for (const [k, v] of Object.entries(s.table || {}).slice(0, MAX)) if (Number.isFinite(v?.pts) && Array.isArray(v.places)) t[k | 0] = { pts: v.pts, places: v.places.filter(Number.isInteger).slice(0, 5) }; return { round: Math.max(1, Math.min(5, s.round | 0)), of: s.of === 5 ? 5 : 3, table: t }; };
  const begin = () => { clearTimeout(n.timer); if (!waiting) return; waiting = null; began = performance.now(); cast({ t: 'start' }); on.start(0); }, check = id => { if (waiting?.delete(id) && !waiting.size) begin(); };
  const clean = p => ({ id: p.id | 0, bot: !!p.bot, cfg: sanitize(p.cfg), ready: !!p.ready, vote: word(p.vote), ms: Number.isFinite(p.ms) ? p.ms : 0 });
  const cast = (m, skip) => { for (const [id, c] of conns) if (id !== skip && c.open) c.send(m); };
  const lobby = () => { cast({ t: 'lobby', players, arena, play }); on.lobby(players); };
  const fail = e => { const msg = e.msg || WHY[e.type] || 'Connection failed. Try again.'; n.leave(); on.fail(msg); };
  function accept(c) {
    let id = -1;
    c.on('data', m => {
      if (!m || typeof m !== 'object' || !fresh(c, m)) return;
      if (m.t === 'hi' && id < 0) {
        const why = m.v !== VERSION ? 'version' : locked ? 'racing' : players.length >= MAX ? 'full' : ''; if (why) { c.send({ t: 'no', why }); setTimeout(() => c.close(), 800); return; }
        id = [1, 2, 3, 4, 5].find(i => !players.some(p => p.id === i)); conns.set(id, c); players.push({ id, cfg: sanitize(m.cfg) }); c.send({ t: 'you', id }); lobby(); on.joined?.(players.at(-1));
      } else if (id < 0) return;
      else if (m.t === 'rdy') { c.racing = true; if (!waiting && locked && began) c.send({ t: 'start', late: (performance.now() - began) / 1000 }); /* slower than everyone waits for: drop in where the race is now */ else check(id); }
      else if (m.t === 'say') { const p = players.find(p => p.id === id); p.ready = !!m.ready; p.vote = word(m.vote); lobby(); }
      else if (m.t === 'cfg') { players.find(p => p.id === id).cfg = sanitize(m.cfg); lobby(); }
      else if (m.t === 's' && m.m === match && Array.isArray(m.a)) { m.a[0] = id; on.states([m.a]); }
      else if (m.t === 'ev' && m.m === match && m.e && typeof m.e === 'object' && m.e.k !== 'md') { const e = { ...m.e, id }; on.event(e); cast({ t: 'ev', m: match, e, n: ++sent }, id); }
    });
    const gone = () => { if (id < 0 || conns.get(id) !== c) return; conns.delete(id); players = players.filter(p => p.id !== id); on.left(id); check(id); lobby(); }; c.lost = () => { gone(); c.close(); }; c.on('close', gone); c.on('error', gone);
  }
  globalThis.addEventListener?.('pagehide', () => peer?.destroy()); return n;
}
