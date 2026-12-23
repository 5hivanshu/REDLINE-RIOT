// What you have earned, bolted onto the car: spoilers, attachments, the rear plate, and how the glow under it breathes. Looks only.
import * as THREE from 'three';
import { Kit, M, box, cyl, sph } from './cars.js';
import { ofKind } from './cosmetics.js';
const { PI, sin, cos, max, min, floor } = Math, at = (kind, i) => ofKind(kind)[i]?.v, gold = new THREE.MeshStandardMaterial({ color: '#e0a83a', metalness: 1, roughness: .2 }), bone = new THREE.MeshStandardMaterial({ color: '#e8dcc0', roughness: .45 }), duck = new THREE.MeshStandardMaterial({ color: '#ffc81e', roughness: .35 }), beak = new THREE.MeshStandardMaterial({ color: '#f0641a', roughness: .5 });
/** The finish of the rims, or null for the car's own. */
export const rimOf = cfg => at('rim', cfg.rimf) || null;
export const metalOf = cfg => at('metal', cfg.metal) || null;
export const plateOf = cfg => ofKind('plate')[cfg.plate]?.n || 'REDLINE';
/** Colour of the nitro flame, or '' for the chosen trail. 'prism' runs through all of them. */ export const flameOf = cfg => at('exhaust', cfg.exh) || '';
const wing = (k, w, y, z, d, a, m, ends = .16) => { k.add_(box(w, .028, d, .01), M.black, 0, y, z, a); k.add_(box(w, .012, .03, .004), m, 0, y + sin(a) * d * .5 + .012, z - d * .48, a); if (ends) k.both(box(.022, ends, d * 1.25, .008), m, w / 2, y, z); };
const SPOILER = [null,
  (k, a, { W, L, top }) => { const y = top(0, .2 - L / 2); k.add_(box(W * .74, .05, .3, .02), a, 0, y + .035, .14 - L / 2, .34); k.add_(box(W * .7, .014, .05, .005), M.black, 0, y + .1, -.01 - L / 2, .34); },
  (k, a, { W, L, top }) => { const y = top(0, .3 - L / 2), h = max(y + .36, 1.05); wing(k, W * .92, h, .1 - L / 2, .3, .16, a); for (const s of [.24, -.24]) { k.add_(box(.026, h - y + .1, .1, .01), M.dark, s * W, (h + y) / 2 + .04, .34 - L / 2, .16); k.add_(box(.026, .05, .3, .01), M.dark, s * W, h + .09, .2 - L / 2); } },
  (k, a, { W, L, top }) => { const y = top(0, .3 - L / 2); wing(k, W * .86, y + .26, .12 - L / 2, .26, .12, a, 0); wing(k, W * .86, y + .46, .04 - L / 2, .24, .26, a, 0); k.both(box(.03, .44, .36, .012), a, W * .43, y + .3, .1 - L / 2); k.both(box(.028, .3, .1, .01), M.dark, W * .2, y + .12, .2 - L / 2, .1); },
  (k, a, { W, L, top }) => { const y = top(0, .15 - L / 2) - .07; k.add_(box(W * .72, .05, .62, .02), M.black, 0, y, -.2 - L / 2, -.05); k.add_(box(W * .72, .02, .05, .006), a, 0, y - .02, -.5 - L / 2); k.both(box(.03, .24, .66, .012), a, W * .36, y + .07, -.16 - L / 2, -.05); k.add_(box(.024, .3, .8, .01), a, 0, y + .13, -.08 - L / 2, -.05); },
  (k, a, { W, L, top }) => { const s = new THREE.Shape([[0, 0], [.62, 0], [-.02, .52], [-.2, .5]].map(p => new THREE.Vector2(...p))); for (const q of [1, -1]) { const g = new THREE.ExtrudeGeometry(s, { depth: .03, bevelSize: .006, bevelThickness: .006, bevelSegments: 1 }).rotateY(-PI / 2).translate(.015, 0, 0); k.add_(g, a, q * W * .33, top(W * .33, .35 - L / 2) - .03, .1 - L / 2, 0, 0, q * -.2); } },
];
const EXTRA = [null,
  (k, a, { W, L, top }) => { const z = L / 2 - .5, y = top(0, z) + .1; k.add_(cyl(.014, .014, W * .62), M.dark, 0, y - .03, z - .04, 0, 0, PI / 2); for (const x of [-.27, -.09, .09, .27]) { const h = max(y, top(x * W, z) + .1); k.add_(cyl(.085, .07, .08), M.dark, x * W, h, z, PI / 2); k.add_(cyl(.074, .074, .012), M.head, x * W, h, z + .044, PI / 2); } },
  (k, a, { L, side }) => { for (const y of [.25, .35]) k.both(cyl(.038, .038, L * .3), M.chrome, side(y, 0) + .02, y, -.05, PI / 2); k.both(cyl(.062, .044, .16), M.chrome, side(.3, 0) + .05, .3, -L * .17, -PI / 2, -.3); },
  (k, a, { peak, top }) => { const y = top(0, peak - .1); k.add_(box(.74, .2, 1.18, .09), a, 0, y + .17, peak - .15); k.add_(box(.76, .02, 1.2, .008), M.dark, 0, y + .15, peak - .15); for (const z of [.25, -.55]) k.add_(box(1.02, .03, .05, .01), M.dark, 0, y + .05, peak + z); },
  (k, a, { W, L, top }) => { k.add_(new THREE.TorusGeometry(.055, .017, 8, 18), M.red, W * .26, .32, -.05 - L / 2, 0, PI / 2); const p = new Kit(), y = top(W * .36, .3 - L / 2); p.position.set(W * .36, y, .3 - L / 2); p.add_(cyl(.009, .012, 1.1), M.dark, 0, .55, 0); const f = p.add_(box(.012, .22, .36, .004), a, 0, .97, -.19); f.userData.live = p.userData.live = true; k.add(p); k.anim.push((t, v) => { p.rotation.x = -.1 * v + sin(t * 9) * .03 * (1 + v); f.rotation.y = sin(t * (6 + v * 12)) * .3; }); },
  (k, a, { L, top, hat, peak }) => { const z = hat ? L * .24 : peak, y = top(0, z), s = 1.15, p = new Kit(); p.position.set(0, y, z); p.scale.setScalar(s); p.add_(sph(.15), duck, 0, .1, -.02, 0, 0, 0, 1, .8, 1.25); p.add_(sph(.095), duck, 0, .27, .09); p.add_(box(.09, .03, .08, .012), beak, 0, .255, .19); p.both(sph(.014), M.black, .045, .3, .165); p.add_(box(.08, .05, .1, .02), duck, 0, .16, -.2, .5); p.fuse(); p.userData.live = true; k.add(p); k.anim.push((t, v) => { p.rotation.z = sin(t * 5) * .05 * (1 + v); }); },
  (k, a, { L, top }) => { const z = L * .25, y = top(0, z); k.add_(box(.52, .15, .62, .05), a, 0, y + .05, z, .06); k.add_(box(.42, .09, .03, .01), M.black, 0, y + .06, z + .305, .06); k.add_(box(.012, .09, .05, .003), M.chrome, 0, y + .06, z + .31, .06); },
  (k, a, { W, L, top, side }) => { const z = L / 2 - .42, y = top(0, z) + .02; k.add_(new THREE.TorusGeometry(.11, .016, 8, 28), gold, 0, y + .1, z, -.5); for (let i = 0; i < 5; i++) { const q = i * PI * .4; k.add_(box(.02, .1, .02, .006), gold, -sin(q) * .05, y + .1 + cos(q) * .045, z + cos(q) * -.025, -.5, 0, q); } k.both(box(.035, .03, .5, .01), gold, W * .2, top(W * .2, z - .25) + .03, z - .25, .06); for (const h of [.34, .44]) k.both(box(.2, .016, .24, .006), gold, side(h, L / 2 - .55) + .04, h, L / 2 - .55, -.18); },
  (k, a, { W, L, top }) => { const z = L / 2 - .5, y = top(0, z) + .03; k.add_(box(W * .3, .08, .14, .03), M.dark, 0, y, z); for (const s of [1, -1]) for (let i = 0; i < 9; i++) { const q = i / 8, r = .06 * (1 - q * .82); k.add_(cyl(r * .93, r, .1), i > 6 ? M.dark : bone, s * (W * .15 + .36 * sin(q * 1.5)), y + .02 + .42 * q * q, z + .08 * q, 0, 0, s * -(1.5 - q * 1.45)); } },
];
/** ground = relief() of the body. Returns { back, front, low, anim }: groups to add to the body, or null when nothing is worn. */
export function buildWear(cfg, ground, accent) {
  const [W, , L] = ground.size; if (!(W > 0) || !cfg.spoil && !cfg.extra) return null; let peak = 0; for (let z = -L * .25; z < L * .2; z += .1) if (ground.top(0, z) > ground.top(0, peak) + .01) peak = z; const G = { W, L, top: ground.top, side: ground.side, peak, hat: cfg.top > 0 }, mk = (f, group) => { const k = new Kit(); k.anim = []; f?.(k, accent, G); k.fuse(); group.add(k); return k; };
  const back = new THREE.Group(), front = new THREE.Group(), low = new THREE.Group(), l = [mk(SPOILER[cfg.spoil], back), mk(EXTRA[cfg.extra], cfg.extra === 2 ? low : cfg.extra === 3 || cfg.extra === 4 ? back : front)];
  return { back, front, low, anim: l.flatMap(k => k.anim), dispose() { for (const k of l) k.traverse(m => m.geometry?.dispose()); } };
}
const plates = new Map();
/** A plate for bodies whose rear has none painted on. */
export function plateMesh(text) {
  if (!plates.has(text)) { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#e9e6dc'; x.beginPath(); x.roundRect(3, 3, 506, 122, 16); x.fill(); x.strokeStyle = '#15171b'; x.lineWidth = 6; x.stroke(); x.fillStyle = '#b3121d'; x.fillRect(12, 12, 44, 104); x.fillStyle = '#15171b'; x.font = 'italic 700 92px "Barlow Condensed",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 282, 70, 430); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; plates.set(text, new THREE.MeshStandardMaterial({ map: t, roughness: .45 })); }
  return new THREE.Mesh(new THREE.PlaneGeometry(.56, .14).rotateY(PI), plates.get(text));
}
const rainbow = (c, t) => c.setHSL(t % 1, 1, .5); export const prism = (c, t) => rainbow(c, t * .22);
/** Underglow at time t: writes the colour, returns the strength. a = chosen colour, b = accent. */
export function breathe(kind, t, c, a, b) {
  c.copy(a); switch (kind) {
    case 1: return .45 + .55 * (.5 + .5 * sin(t * 2.6)); case 2: { const q = t * 1.15 % 1; return .3 + .9 * (max(0, 1 - Math.abs(q - .08) * 14) + .7 * max(0, 1 - Math.abs(q - .26) * 11)); }
    case 3: { const n = sin(floor(t * 17) * 12.9) * 43758.5; return sin(t * .9) > .1 && n - floor(n) < .45 ? .12 : 1; } case 4: c.lerp(b, .5 + .5 * sin(t * 1.4)); return 1; case 5: c.setHSL(.38 + .17 * sin(t * .5) + .06 * sin(t * 1.3), .9, .5); return .75 + .25 * sin(t * .8); case 6: prism(c, t); return 1;
  } return 1;
}
