// A line between two players through our own relay (server/pair.js), for networks that block direct play. To the rest of the game it looks like a PeerJS connection.
// The relay hangs up every few minutes, sometimes without a word: a line that stays silent counts as cut. Then both dial again, and whatever the other one has not confirmed is sent once more; positions are not worth repeating.
export const word = () => Array.from(crypto.getRandomValues(new Uint8Array(28)), b => 'abcdefghijklmnopqrstuvwxyz234567'[b & 31]).join('');
export const isWord = w => typeof w === 'string' && /^[a-z2-7]{28}$/.test(w);
// Two calls in the same instant can reach different machines there, which don't know each other. So 'a' calls first and stays, and 'b' follows and calls again quickly until it finds 'a'.
export function relayLine(url, token, side, { Socket = WebSocket, first = 14000, again = 12000, beat = 1000, mute = 3500, pair = 3500, hop = 700, pause = 100 } = {}) {
  const on = {}, emit = (k, v) => on[k]?.forEach(f => f(v)); let ws, live = false, over = false, out = [], sent = 0, got = 0, end = setTimeout(stop, first), alone, heard = 0, tick = 0;
  const pulse = setInterval(() => { const now = performance.now(), slept = now - tick > beat * 2.5; tick = now; if (!live) return; if (slept) heard = now; /* our own tab was busy, that silence is ours */ if (now - heard > mute) { const s = ws; cut(); try { s.close(); } catch {} } else ws.send(`[0,${got}]`); }, beat);
  const put = (n, m) => ws.send(JSON.stringify([n, got, m]));
  function stop() { if (over) return; over = true; clearInterval(pulse); live = c.open = false; clearTimeout(end); clearTimeout(alone); const s = ws; ws = null; try { s?.close(); } catch {} emit('close'); }
  /** This line is gone: get another one. */
  function cut() { live = false; clearTimeout(alone); end ||= setTimeout(stop, again); ws = null; setTimeout(dial, side === 'a' ? pause : pause + hop); }
  function dial() {
    if (over) return; let s; try { s = ws = new Socket(`${url}?c=${token}&s=${side}`); } catch { return stop(); }
    const away = () => { if (s !== ws || live) return; ws = null; try { s.close(); } catch {} dial(); }; alone = setTimeout(away, pair + 1500);
    s.onopen = () => { if (s !== ws || live) return; clearTimeout(alone); alone = setTimeout(away, side === 'a' ? pair : hop); if (side === 'a') emit('dialed'); };
    s.onmessage = e => {
      if (s !== ws) return; heard = performance.now(); if (e.data === '!') { clearTimeout(alone); clearTimeout(end); end = 0; live = true; for (const [n, m] of out) put(n, m); if (!c.open) { c.open = true; emit('open'); } return; }
      let f; try { f = JSON.parse(e.data); } catch { return; } if (!Array.isArray(f)) return; const [n, ack, m] = f; if (n === -1) return stop(); out = out.filter(x => x[0] > ack); if (n > 0) { if (n <= got) return; got = n; } if (f.length > 2) emit('data', m);
    };
    s.onclose = () => { if (s === ws) cut(); };
  }
  const c = {
    open: false, relay: true, on(k, f) { (on[k] ??= []).push(f); }, dataChannel: { get bufferedAmount() { return live ? ws.bufferedAmount : Infinity; } },
    send(m) { if (over) return; if (m.t === 's' || m.t === 'S') { if (live) put(0, m); return; } out.push([++sent, m]); if (live) put(sent, m); if (out.length > 600) stop(); },
    close() { if (live) ws.send('[-1]'); stop(); },
  };
  dial(); return c;
}
