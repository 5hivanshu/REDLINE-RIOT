// Looks at the running dev server from a browser without a window: node tools/shoot.mjs steps.json outdir [WxH] [touch]
// steps = [{ js, wait, shot }]. Starts its own Edge or Chrome with an empty profile and closes it again. SAFE=0,59,21,59 adds the notch of an iPhone.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import WebSocket from 'ws';
const [, , file, out, size = '1280x720', touch] = process.argv, [W, H] = size.split('x').map(Number), steps = JSON.parse(fs.readFileSync(file, 'utf8')), sleep = t => new Promise(r => setTimeout(r, t));
const exe = process.env.BROWSER_EXE || ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome'].find(f => fs.existsSync(f)), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shoot-'));
const p = spawn(exe, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, `--window-size=${W},${H}`, '--no-first-run', '--mute-audio', '--enable-gpu', '--ignore-gpu-blocklist', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] }), hard = setTimeout(() => { console.log('took too long, stopped'); p.kill(); process.exit(1); }, 105000);
try {
  const port = await new Promise((ok, no) => { let s = ''; p.stderr.on('data', d => { s += d; const m = s.match(/127\.0\.0\.1:(\d+)/); if (m) ok(m[1]); }); setTimeout(() => no(Error('the browser did not start: ' + s.slice(0, 300))), 15000); });
  const tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page'), ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(r => ws.on('open', r)); let id = 0, bad = 0; const wait = new Map();
  ws.on('message', d => { const m = JSON.parse(d); if (m.id) { wait.get(m.id)?.(m); wait.delete(m.id); } else if (m.method === 'Runtime.exceptionThrown') bad++, console.log('ERROR', m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') console.log('console', m.params.args.map(a => a.value || a.description).join(' ').slice(0, 900)); });
  const cdp = (method, params = {}) => new Promise(r => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  await cdp('Runtime.enable'); await cdp('Page.enable'); await cdp('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: !!touch }); if (touch) await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  if (process.env.SAFE) await cdp('Emulation.setSafeAreaInsetsOverride', { insets: Object.fromEntries(process.env.SAFE.split(',').map((v, i) => [['top', 'right', 'bottom', 'left'][i], +v])) }); // the notch and the bar of an iPhone
  const t0 = Date.now(); await cdp('Page.navigate', { url: process.env.PAGE || 'http://localhost:5173/' }); for (let i = 0; i < 80; i++) { await sleep(400); if (bad) throw Error("the page has an error"); const r = await cdp('Runtime.evaluate', { expression: '!!window.__rr&&!!document.querySelector("#load.off")' }); if (r.result?.result?.value) break; if (i === 79) console.log('never got to the menu'); } console.log('menu after', Date.now() - t0, 'ms');
  for (const s of steps) {
    if (s.js) { const r = await cdp('Runtime.evaluate', { expression: `(async()=>{const p=await import('/tools/play.js'),R=window.__rr;${s.js}})()`, awaitPromise: true, returnByValue: true }); console.log(s.shot || '-', Date.now() - t0, JSON.stringify(r.result?.exceptionDetails?.exception?.description || r.result?.result?.value)); }
    if (s.wait) await sleep(s.wait); if (s.shot) { const r = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 82 }); fs.writeFileSync(path.join(out, s.shot + '.jpg'), Buffer.from(r.result.data, 'base64')); }
  }
  await cdp('Browser.close');
} catch (e) { console.log('failed', e.message); }
clearTimeout(hard); p.kill(); await sleep(700); try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* still closing: the system clears its temp folder */ } process.exit(0);
