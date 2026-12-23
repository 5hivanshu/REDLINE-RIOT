import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { pairs } from './server/pair.js';
/** The physics engine comes with its 3 MB of WebAssembly written out as text inside the script. The build uses the real file from the same package instead: a fifth less to download, and compiled while it arrives. */
const wasm = () => ({
  name: 'rapier-wasm', apply: 'build', enforce: 'pre',
  transform(code, id) {
    if (!/rapier3d-compat.dist.rapier\.mjs/.test(id)) return; const TEXT = /\w+\.toByteArray\("([A-Za-z0-9+/=]{5000,})"\)\.buffer/, m = TEXT.exec(code), sum = b => createHash('sha256').update(b).digest('hex');
    if (!m || sum(Buffer.from(m[1], 'base64')) !== sum(readFileSync(new URL('rapier_wasm3d_bg.wasm', 'file:///' + id.replace(/\\/g, '/').replace(/^\//, ''))))) this.error('rapier has changed how it is packed: look at the wasm plugin in vite.config.js');
    return { code: code.replace(TEXT, 'new URL("./rapier_wasm3d_bg.wasm",import.meta.url)'), map: null };
  },
  transformIndexHtml: { order: 'post', handler: (html, { bundle }) => { const f = Object.keys(bundle || {}).find(n => n.endsWith('.wasm')); return f ? [{ tag: 'link', attrs: { rel: 'preload', as: 'fetch', crossorigin: '', type: 'application/wasm', href: '/' + f }, injectTo: 'head' }] : []; } },
});
// Safari 15 and up; without this only iOS 16.4+ could start the game. The libraries get a file of their own: it stays in the browser's cache when only the game changes.
const relay = { name: 'relay', configureServer: s => { pairs(s.httpServer, '/api/relay'); }, configurePreviewServer: s => { pairs(s.httpServer, '/api/relay'); } };
export default { plugins: [wasm(), relay], build: { target: ['es2022', 'safari15'], cssTarget: 'safari15', chunkSizeWarningLimit: 1000, rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'engine', test: /node_modules[\\/](three|@dimforge)[\\/]/ }] } } } } };
