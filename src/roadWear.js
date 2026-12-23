// What years of racing leave on a road, drawn once while a map loads: repairs, tar, cracks, stains, joints and drains. One small picture that repeats every 64 m; reading it costs one look-up, whatever is on it.
import * as THREE from 'three';
/** Metres of road before the picture repeats. */
export const WEAR = 64;
/** R = brightness (half is unchanged), G = tar and open cracks, B = smoothness (half is unchanged). town: joints, drains and utility cuts. */
export function wearMap(half, { town = false, small = false, seed = 7 } = {}) {
  const W = small ? 512 : 1024, H = small ? 1024 : 2048, X = W / (half * 2), Y = H / WEAR; let q = seed * 7919; const rnd = () => (q = q * 16807 % 2147483647) / 2147483647, R = (a, b) => a + (b - a) * rnd();
  const sheet = bg => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = bg; g.fillRect(0, 0, W, H); g.lineJoin = g.lineCap = 'round'; return g; }, tone = sheet('#808080'), tar = sheet('#000'), gloss = sheet('#808080');
  /** Draw at x metres from the left edge, y metres along; again one length up and down so that the picture joins up with itself. */
  const at = (y, f) => { for (const o of [-WEAR, 0, WEAR]) if (y + o > -22 && y + o < WEAR + 22) f(y + o); }, grey = (v, a) => { const n = Math.round(v * 255); return `rgba(${n},${n},${n},${a})`; };
  const blot = (g, x, y, rx, ry, v, a) => at(y, y => { g.save(); g.translate(x * X, y * Y); g.scale(rx * X, ry * Y); const d = g.createRadialGradient(0, 0, 0, 0, 0, 1); d.addColorStop(0, grey(v, a)); d.addColorStop(.6, grey(v, a * .6)); d.addColorStop(1, grey(v, 0)); g.fillStyle = d; g.fillRect(-1, -1, 2, 2); g.restore(); });
  const path = (g, pts, w, style) => { g.strokeStyle = style; g.lineWidth = Math.max(.8, w * X); g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x * X, y * Y)); g.stroke(); };
  const crack = (x, y, a, len, w, depth = 0) => { const p = [[x, y]]; let t = 0; while (t < len) { const s = R(.15, .5); a += R(-.75, .75) * .8; x += Math.sin(a) * s; y += Math.cos(a) * s; t += s; p.push([x, y]); if (depth < 2 && rnd() < .1) crack(x, y, a + (rnd() < .5 ? 1 : -1) * R(.6, 1.3), len * R(.15, .4), w * .7, depth + 1); } for (const o of [-WEAR, 0, WEAR]) { const m = p.map(([x, y]) => [x, y + o]); path(tone, m, w * 3.4, grey(.3, .3)); path(tar, m, w, grey(1, .8)); } };
  const w = half * 2;
  // sun-bleached and stained areas, metres across, so the road never has one colour
  for (let i = 0; i < 60; i++) blot(tone, R(0, w), R(0, WEAR), R(1, 4.5), R(3, 11), rnd() < .5 ? .72 : .27, R(.12, .32));
  // two worn wheel tracks per lane: darker and smoother where tyres pass, grey and rough between them
  for (const l of [-4.3, -1.7, 1.7, 4.3]) for (let y = 0; y < WEAR; y += 2) { const x = half + l + R(-.12, .12); blot(tone, x, y, .62, 2.6, .22, .16); blot(gloss, x, y, .6, 2.6, .78, .2); } for (let y = 0; y < WEAR; y += 2) blot(tone, half, y, .7, 2.6, .8, .1);
  // resurfaced sections: another batch of asphalt, sealed all round
  const patch = (x, y, a, b, v, seal = .055) => at(y, y => { tone.fillStyle = grey(v, .86); tone.fillRect(x * X, y * Y, a * X, b * Y); gloss.fillStyle = grey(v < .5 ? .62 : .4, .8); gloss.fillRect(x * X, y * Y, a * X, b * Y); const c = [[x, y], [x + a, y], [x + a, y + b], [x, y + b], [x, y]].map(([x, y]) => [x + R(-.03, .03), y + R(-.05, .05)]); path(tar, c, seal, grey(1, .95)); path(gloss, c, seal, grey(.9, 1)); });
  patch(half + .1, 6, half - 1.2, 15, .27); patch(1.1, 33, half - 1.3, 11, .7); patch(half - 2.4, 50, 4.6, 7.5, .32); for (let i = 0; i < 7; i++) patch(R(1, w - 3), R(0, WEAR), R(.7, 2.2), R(1, 3.4), rnd() < .7 ? R(.2, .33) : .72, .04);
  // cracks: long ones sealed with tar, fine ones open, and two places where the surface breaks up like dry mud
  for (let i = 0; i < 9; i++) crack(R(1, w - 1), R(0, WEAR), rnd() < .5 ? R(-.4, .4) : R(1.2, 1.9), R(4, 11), .05); for (let i = 0; i < 26; i++) crack(R(.8, w - .8), R(0, WEAR), R(0, 6.3), R(1, 4), .018);
  for (const [x, y] of [[half - 3.6, 27], [half + 4.4, 59]]) for (let i = 0; i < 46; i++) crack(x + R(-.9, .9), y + R(-2, 2), R(0, 6.3), R(.3, .9), .02, 2);
  // oil drips down the middle of a lane, a few spills
  for (let i = 0; i < 70; i++) { const x = half + (rnd() < .5 ? -3 : 3) + R(-.35, .35), y = R(0, WEAR), r = R(.03, .16); blot(tone, x, y, r, r * 1.3, .1, .75); blot(gloss, x, y, r, r * 1.3, .85, .6); } for (let i = 0; i < 3; i++) { const x = R(2, w - 2), y = R(0, WEAR); blot(tone, x, y, .8, 1.3, .14, .6); blot(gloss, x, y, .8, 1.3, .8, .6); }
  // scraped by something heavy
  for (let i = 0; i < 6; i++) { const x = R(1, w - 1), y = R(0, WEAR), a = R(-.5, .5), l = R(1, 4); for (let k = 0; k < 4; k++) at(y, y => path(tone, [[x + k * .07, y], [x + k * .07 + a, y + l]], .016, grey(.95, .5))); }
  if (town) { for (let y = 0; y < WEAR; y += 16) at(y, y => { path(tar, [[0, y], [w, y]], .07, grey(1, 1)); path(tone, [[0, y + .1], [w, y + .1]], .1, grey(.7, .5)); }); for (let y = 8; y < WEAR; y += 32) for (const x of [1.15, w - 1.15]) at(y, y => { tone.fillStyle = grey(.24, 1); tone.fillRect((x - .3) * X, y * Y, .6 * X, .9 * Y); for (let k = 0; k < 6; k++) path(tar, [[x - .22, y + .12 + k * .13], [x + .22, y + .12 + k * .13]], .05, grey(1, 1)); }); patch(half + 2.2, 24, .75, 20, .24); }
  const a = [tone, tar, gloss].map(g => g.getImageData(0, 0, W, H).data), out = new Uint8Array(W * H * 4); for (let i = 0; i < out.length; i += 4) { out[i] = a[0][i]; out[i + 1] = a[1][i]; out[i + 2] = a[2][i]; out[i + 3] = 255; }
  const t = new THREE.DataTexture(out, W, H); t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = small ? 4 : 8; t.needsUpdate = true; return t;
}
