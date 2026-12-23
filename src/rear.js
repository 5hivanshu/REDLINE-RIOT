// The view you race with is the back of your car. These bodies come with a bare one, so this wraps lamps, grille and exhausts onto its real shape.
import * as THREE from 'three';
const NX = 56, NY = 32, STYLE = { hyper: 0, wedge: 1, concept: 2, endurance: 0 };

/** Looks at the car from straight behind and returns the rear face as a grid mesh lying just off the surface; uv spans the face. parts = [[geometry, role]], size = [w, h, l] */
export function rearFace(parts, size) {
  const [W, H, L] = size, z = new Float32Array(NX * NY).fill(9), dx = W / (NX - 1), dy = H / (NY - 1);
  for (const [g] of parts) {
    const p = g.attributes.position, I = g.index, n = I ? I.count : p.count, at = i => I ? I.getX(i) : i;
    for (let i = 0; i < n; i += 3) {
      const a = at(i), b = at(i + 1), c = at(i + 2), az = p.getZ(a), bz = p.getZ(b), cz = p.getZ(c); if (Math.min(az, bz, cz) > -L / 2 + .7) continue;
      const ax = (p.getX(a) + W / 2) / dx, ay = p.getY(a) / dy, bx = (p.getX(b) + W / 2) / dx, by = p.getY(b) / dy, cx = (p.getX(c) + W / 2) / dx, cy = p.getY(c) / dy, d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(d) < 1e-9) continue;
      for (let y = Math.max(0, Math.ceil(Math.min(ay, by, cy))); y <= Math.min(NY - 1, Math.max(ay, by, cy)); y++) for (let x = Math.max(0, Math.ceil(Math.min(ax, bx, cx))); x <= Math.min(NX - 1, Math.max(ax, bx, cx)); x++) {
        const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / d, v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / d; if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue; const k = y * NX + x; z[k] = Math.min(z[k], u * az + v * bz + (1 - u - v) * cz);
      }
    }
  }
  // The face is the block of rows, around the middle, that faces backwards rather than sloping away.
  const back = Math.min(...z), ok = (x, y) => z[y * NX + x] < back + .42, share = y => { let n = 0; for (let x = NX >> 2; x < NX * .75; x++) n += ok(x, y); return n / (NX / 2); };
  let best = [0, -1]; for (let y = 0, s = -1; y <= NY; y++) { if (y < NY && share(y) > .8) { if (s < 0) s = y; } else if (s >= 0) { if (y - 1 - s > best[1] - best[0]) best = [s, y - 1]; s = -1; } }
  const [y0, y1] = best; if (y1 - y0 < 4) return null; let x0 = NX, x1 = 0; const mid = (y0 + y1) >> 1; for (let x = 0; x < NX; x++) if (ok(x, mid)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
  const w = x1 - x0 + 1, h = y1 - y0 + 1, pos = [], uv = [], ix = [], good = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = z[(y + y0) * NX + x + x0]; good.push(v < back + .6); pos.push((x + x0) * dx - W / 2, (y + y0) * dy, Math.min(v, back + .6) - .014); uv.push(1 - x / (w - 1), y / (h - 1)); }
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) { const a = y * w + x, q = [a, a + 1, a + w, a + w + 1], zs = q.map(i => pos[i * 3 + 2]); if (q.every(i => good[i]) && Math.max(...zs) - Math.min(...zs) < .22) ix.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); g.userData.size = [w * dx, h * dy]; return g;
}

const art = new Map();
/** Paints one rear end: [colour, glow]. Drawn once per style and proportion. */
function paintRear(style, ratio, text) {
  const key = style + '|' + ratio.toFixed(1) + '|' + text; if (art.has(key)) return art.get(key); const w = 1024, h = Math.round(w / ratio), mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d'); }, a = mk(), e = mk(), u = h / 100; e.fillStyle = '#000'; e.fillRect(0, 0, w, h);
  const T = h * .2, B = h * .6, rr = (x, X, Y, W, H, r) => { x.beginPath(); x.roundRect(X, Y, W, H, r); }, both = f => { f(1); for (const x of [a, e]) { x.save(); x.translate(w, 0); x.scale(-1, 1); } f(-1); a.restore(); e.restore(); };
  // gloss panel with honeycomb
  rr(a, w * .035, T, w * .93, B - T, u * 9); const g = a.createLinearGradient(0, T, 0, B); g.addColorStop(0, '#1b1e23'); g.addColorStop(.15, '#0a0b0e'); g.addColorStop(1, '#050608'); a.fillStyle = g; a.fill(); a.save(); a.clip(); a.strokeStyle = '#30353d'; a.lineWidth = 2.4; const s = u * 4.4;
  for (let r = 0, y = T; y < B + s; r++, y += s * 1.5) for (let x = w * .27 + (r % 2) * s * .87; x < w * .73; x += s * 1.73) { a.beginPath(); for (let k = 0; k < 7; k++) { const q = k * Math.PI / 3 + Math.PI / 6; a.lineTo(x + Math.cos(q) * s * .9, y + Math.sin(q) * s * .9); } a.stroke(); } a.restore();
  a.strokeStyle = '#59616c'; a.lineWidth = 3; rr(a, w * .035, T, w * .93, B - T, u * 9); a.stroke();
  // lamps: dark red lens on the colour sheet, light on the glow sheet
  const M = (T + B) / 2; both(() => {
    if (style === 0) for (const [x, r] of [[.105, 14.5], [.205, 12]]) { const X = w * x, R = u * r; a.fillStyle = '#2a0406'; a.beginPath(); a.arc(X, M, R, 0, 7); a.fill(); a.strokeStyle = '#8b939d'; a.lineWidth = u * 1; a.stroke(); e.strokeStyle = '#fff'; e.lineWidth = u * 3.4; e.beginPath(); e.arc(X, M, R * .72, 0, 7); e.stroke(); e.fillStyle = '#777'; e.beginPath(); e.arc(X, M, R * .26, 0, 7); e.fill(); }
    if (style === 1) for (let k = 0; k < 4; k++) { const y = T + (B - T) * (.16 + k * .19), X = w * .06, W = w * .19; a.fillStyle = '#3a0608'; rr(a, X, y, W, u * 5, u * 1.5); a.fill(); e.fillStyle = '#ddd'; rr(e, X + u, y + u * 1.2, W - u * 2, u * 2.6, u); e.fill(); }
    if (style === 2) { a.strokeStyle = '#3a0608'; e.strokeStyle = '#fff'; for (const [x, lw] of [[a, 6.5], [e, 2.8]]) { x.lineWidth = u * lw; x.lineJoin = x.lineCap = 'round'; for (const k of [0, 1]) { const o = u * 9 * k; x.beginPath(); x.moveTo(w * .27 - o, T + u * 8 + o); x.lineTo(w * .08 + o * .6, T + u * 8 + o); x.lineTo(w * .065 + o, B - u * 8 - o * .5); x.lineTo(w * .16, B - u * 8 - o * .5); x.stroke(); } } }
    // exhaust: brushed ring, black throat
    for (const x of style === 1 ? [.33] : [.36, .43]) { const X = w * x, Y = h * .815, R = u * 7.6, m = a.createLinearGradient(X - R, Y - R, X + R, Y + R); m.addColorStop(0, '#eef1f5'); m.addColorStop(.5, '#6d747e'); m.addColorStop(1, '#c9ced5'); a.fillStyle = m; a.beginPath(); a.arc(X, Y, R, 0, 7); a.fill(); a.fillStyle = '#050505'; a.beginPath(); a.arc(X, Y, R * .74, 0, 7); a.fill(); }
    // side vents
    a.fillStyle = '#07080a'; for (let k = 0; k < 4; k++) { a.beginPath(); a.moveTo(w * .07, h * (.68 + k * .065)); a.lineTo(w * (.24 - k * .012), h * (.68 + k * .065)); a.lineTo(w * (.235 - k * .012), h * (.71 + k * .065)); a.lineTo(w * .078, h * (.71 + k * .065)); a.fill(); }
  });
  a.fillStyle = '#dfe4ea'; a.textAlign = 'center'; a.textBaseline = 'middle'; a.font = `italic 600 ${u * 13}px "Barlow Condensed",sans-serif`; a.letterSpacing = `${u * 3}px`; a.fillText(text, w / 2, M, w * .42);
  const out = [a, e].map(x => { const t = new THREE.CanvasTexture(x.canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }); art.set(key, out); return out;
}
const faces = new Map();
/** A ready mesh for this body, or null when the body already has a detailed rear. */
export function buildRear(base, key, parts, size, text, wrap) {
  if (!(base in STYLE)) return null; if (!faces.has(key)) faces.set(key, rearFace(parts, size)); const g = faces.get(key); if (!g) return null;
  const [map, emissiveMap] = paintRear(STYLE[base], Math.min(6, Math.max(2, g.userData.size[0] / g.userData.size[1])), text);
  return new THREE.Mesh(g, wrap(new THREE.MeshPhysicalMaterial({ map, emissiveMap, emissive: '#ff2014', emissiveIntensity: 1.6, alphaTest: .5, roughness: .28, metalness: .35, clearcoat: .7, side: 2 })));
}
