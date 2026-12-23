// A line between two players through our own relay (server/pair.js), for networks that block direct play. To the rest of the game it looks like a PeerJS connection.
// The relay hangs up every few minutes. Then both dial again, and whatever the other one has not confirmed is sent once more; positions are not worth repeating.
export const word = () => Array.from(crypto.getRandomValues(new Uint8Array(28)), b => 'abcdefghijklmnopqrstuvwxyz234567'[b & 31]).join('');
export const isWord = w => typeof w === 'string' && /^[a-z2-7]{28}$/.test(w);
export function relayLine(url, token, side, { Socket = WebSocket, first = 14000, again = 8000, pair = 4000, pause = 250 } = {}) {
  const on = {}, emit = (k, v) => on[k]?.forEach(f => f(v)); let ws, live = false, over = false, out = [], sent = 0, got = 0, end = setTimeout(stop, first), alone;
  const put = (n, m) => ws.send(JSON.stringify([n, got, m]));
  function stop() { if (over) return; over = true; live = c.open = false; clearTimeout(end); clearTimeout(alone); const s = ws; ws = null; try { s?.close(); } catch {} emit('close'); }
  function dial() {
    if (over) return; let s; try { s = ws = new Socket(`${url}?c=${token}&s=${side}`); } catch { return stop(); }
    alone = setTimeout(() => s === ws && !live && s.close(), pair + Math.random() * 1000); // perhaps the two of us reached different machines
    s.onmessage = e => {
      if (s !== ws) return; if (e.data === '!') { clearTimeout(alone); clearTimeout(end); end = 0; live = true; for (const [n, m] of out) put(n, m); if (!c.open) { c.open = true; emit('open'); } return; }
      let f; try { f = JSON.parse(e.data); } catch { return; } if (!Array.isArray(f)) return; const [n, ack, m] = f; if (n === -1) return stop(); out = out.filter(x => x[0] > ack); if (n > 0) { if (n <= got) return; got = n; } emit('data', m);
    };
    s.onclose = () => { if (s !== ws) return; live = false; clearTimeout(alone); end ||= setTimeout(stop, again); setTimeout(dial, pause); };
  }
  const c = {
    open: false, relay: true, on(k, f) { (on[k] ??= []).push(f); }, dataChannel: { get bufferedAmount() { return live ? ws.bufferedAmount : Infinity; } },
    send(m) { if (over) return; if (m.t === 's' || m.t === 'S') { if (live) put(0, m); return; } out.push([++sent, m]); if (live) put(sent, m); if (out.length > 600) stop(); },
    close() { if (live) ws.send('[-1]'); stop(); },
  };
  dial(); return c;
}
