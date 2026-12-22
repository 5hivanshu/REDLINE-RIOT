// Friend rooms over WebRTC. The host's browser is the hub: guests talk to it and it relays to everyone else.
// PeerJS's free public server only introduces the players; race data then goes browser to browser.
import Peer from 'peerjs';
import { sanitize } from './cfg.js';
import { MAX } from './race.js';
import { ARENAS } from './arenas.js';

const PRE = 'redline-riot-v2-', ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const WHY = { 'peer-unavailable': 'No room with that code. Check it with your friend.', network: 'Can\'t reach the matchmaking server. Check your internet.', 'server-error': 'Matchmaking server is having a moment. Try again.', 'browser-incompatible': 'This browser can\'t do online play. Try Chrome or Edge.' };

export function createNet(on) {
  let peer, hub, conns = new Map(), players = [], me = 0, locked = false, up = false, arena = ARENAS[0].id, waiting = null;
  const n = {
    code: '', role: null, get arena() { return arena; }, get me() { return me; }, get players() { return players; },
    host(cfg, a) {
      n.leave(); arena = a; n.role = 'host'; me = 0; players = [{ id: 0, cfg }]; let tries = 0;
      const open = () => {
        n.code = Array.from(crypto.getRandomValues(new Uint8Array(5)), b => ABC[b % ABC.length]).join('');
        const p = peer = new Peer(PRE + n.code);
        p.on('open', () => { up = true; on.lobby(players); }); p.on('connection', accept); p.on('disconnected', () => { if (!p.destroyed) setTimeout(() => !p.destroyed && p.disconnected && p.reconnect(), 1500); });
        p.on('error', e => { if (peer !== p) return; if (e.type === 'unavailable-id' && tries++ < 4) { p.destroy(); open(); } else if (!up) fail(e); });
      }; open();
    },
    join(code, cfg) {
      n.leave(); n.role = 'guest'; n.code = code; const p = peer = new Peer(); let ok = false;
      const t = setTimeout(() => !ok && peer === p && fail({ msg: 'Couldn\'t connect. One of you may be on a network that blocks direct play; try another Wi-Fi or a phone hotspot.' }), 15000);
      p.on('error', e => { if (peer === p && !ok) { clearTimeout(t); fail(e); } });
      p.on('open', () => {
        hub = p.connect(PRE + code, { reliable: true }); hub.on('open', () => hub.send({ t: 'hi', cfg }));
        hub.on('data', m => {
          if (peer !== p || !m) return;
          if (m.t === 'you') { ok = true; clearTimeout(t); me = m.id; }
          else if (m.t === 'no') { ok = true; clearTimeout(t); fail({ msg: m.why === 'full' ? 'That room is full (6 cars max).' : 'They\'re mid-race. Try again when it ends.' }); }
          else if (m.t === 'lobby') { players = m.players.slice(0, MAX).map(clean); arena = map(m.arena); on.lobby(players); }
          else if (m.t === 'go') on.go(m.roster.slice(0, MAX).map(clean), map(m.arena)); else if (m.t === 'start') on.start();
          else if (m.t === 'S' && Array.isArray(m.a)) on.states(m.a); else if (m.t === 'ev') on.event(m.e); else if (m.t === 'back') on.back();
        });
        hub.on('close', () => { if (peer === p && ok) fail({ msg: 'The host left, so the room closed.' }); });
      });
    },
    setCfg(cfg) { if (n.role === 'host') { players[0].cfg = cfg; lobby(); } else hub?.open && hub.send({ t: 'cfg', cfg }); },
    setArena(a) { arena = a; if (n.role === 'host') lobby(); },
    go(roster) { locked = true; waiting = new Set(conns.keys()); cast({ t: 'go', roster, arena }); },
    /** Everyone loads first; the host starts the race once all are ready (or after 25 s). */
    ready() { if (n.role === 'guest') { if (hub?.open) hub.send({ t: 'rdy' }); return; } waiting?.add(0); clearTimeout(n.timer); n.timer = setTimeout(begin, 25000); check(0); },
    back() { locked = false; waiting = null; clearTimeout(n.timer); cast({ t: 'back' }); lobby(); },
    states(a) { if (n.role === 'host') cast({ t: 'S', a }); else if (hub?.open) hub.send({ t: 's', a: a[0] }); },
    event(e) { if (n.role === 'host') cast({ t: 'ev', e }); else if (hub?.open) hub.send({ t: 'ev', e }); },
    leave() { const p = peer; peer = hub = null; p?.destroy(); conns = new Map(); players = []; me = 0; n.role = null; n.code = ''; locked = up = false; waiting = null; clearTimeout(n.timer); },
  };
  const map = a => ARENAS.some(x => x.id === a) ? a : ARENAS[0].id;
  const begin = () => { clearTimeout(n.timer); if (!waiting) return; waiting = null; cast({ t: 'start' }); on.start(); }, check = id => { if (waiting?.delete(id) && !waiting.size) begin(); };
  const clean = p => ({ id: p.id | 0, bot: !!p.bot, cfg: sanitize(p.cfg) });
  const cast = (m, skip) => { for (const [id, c] of conns) if (id !== skip && c.open) c.send(m); };
  const lobby = () => { cast({ t: 'lobby', players, arena }); on.lobby(players); };
  const fail = e => { const msg = e.msg || WHY[e.type] || 'Connection failed. Try again.'; n.leave(); on.fail(msg); };
  function accept(c) {
    let id = -1;
    c.on('data', m => {
      if (!m || typeof m !== 'object') return;
      if (m.t === 'hi' && id < 0) {
        const why = locked ? 'racing' : players.length >= MAX ? 'full' : ''; if (why) { c.send({ t: 'no', why }); setTimeout(() => c.close(), 800); return; }
        id = [1, 2, 3, 4, 5].find(i => !players.some(p => p.id === i)); conns.set(id, c); players.push({ id, cfg: sanitize(m.cfg) }); c.send({ t: 'you', id }); lobby(); on.joined?.(players.at(-1));
      } else if (id < 0) return;
      else if (m.t === 'rdy') check(id);
      else if (m.t === 'cfg') { players.find(p => p.id === id).cfg = sanitize(m.cfg); lobby(); }
      else if (m.t === 's' && Array.isArray(m.a)) { m.a[0] = id; on.states([m.a]); }
      else if (m.t === 'ev' && m.e && typeof m.e === 'object') { const e = { ...m.e, id }; on.event(e); cast({ t: 'ev', e }, id); }
    });
    const gone = () => { if (id < 0 || conns.get(id) !== c) return; conns.delete(id); players = players.filter(p => p.id !== id); on.left(id); check(id); lobby(); }; c.on('close', gone); c.on('error', gone);
  }
  addEventListener('pagehide', () => peer?.destroy()); return n;
}
