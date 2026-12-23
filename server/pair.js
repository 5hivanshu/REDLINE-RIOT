// The relay: puts two browsers that know the same long random word on one line and passes on what they say. It reads and keeps nothing.
import { WebSocketServer } from 'ws';
const WORD = /^[a-z0-9]{20,40}$/, ALONE = 12000, BURST = 400; // ms somebody may wait for the other one; messages per second
export function pairs(server, path) {
  const me = Math.random().toString(36).slice(2, 8), born = Date.now(), lines = new Map(), wss = new WebSocketServer({ noServer: true, maxPayload: 1 << 20 });
  server.on('upgrade', (req, sock, head) => {
    sock.on('error', () => sock.destroy()); // one broken line must not take the others with it
    let u; try { u = new URL(req.url, 'http://x'); } catch { return sock.destroy(); } if (path && u.pathname !== path) return; // the development server has other sockets of its own
    const word = u.searchParams.get('c') || '', side = u.searchParams.get('s'), from = req.headers.origin, host = req.headers['x-forwarded-host'] || req.headers.host; let own = false; try { own = new URL(from).host === host; } catch {}
    if (!own || !WORD.test(word) || side !== 'a' && side !== 'b') { sock.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n'); return; }
    wss.handleUpgrade(req, sock, head, ws => join(ws, word, side));
  });
  function join(ws, word, side) {
    const l = lines.get(word) || {}, other = () => l[side === 'a' ? 'b' : 'a'], old = l[side]; lines.set(word, l); l[side] = ws; old?.close(4003); let n = 0, at = Date.now(); const t = setTimeout(() => other() || ws.close(4001), ALONE);
    ws.on('message', (d, bin) => { const now = Date.now(); if (now - at > 1000) { at = now; n = 0; } if (++n > BURST) return ws.close(4008); const o = other(); if (o?.readyState === 1) o.send(d, { binary: bin }); });
    ws.on('close', () => { clearTimeout(t); if (l[side] !== ws) return; delete l[side]; if (other()) other().close(4002); else if (lines.get(word) === l) lines.delete(word); }); ws.on('error', () => ws.terminate());
    if (other()?.readyState === 1) for (const o of [ws, other()]) o.send(`!${me} ${Math.round((Date.now() - born) / 1000)}`); // which machine, and how long it has been up
  }
  return lines;
}
