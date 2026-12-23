// Photo mode: the moment stands still and the camera is yours. Used in the garage, from the pause menu and from a highlight. Nothing it changes outlives it.
const el = (t, o = {}, ...k) => { const e = Object.assign(document.createElement(t), o); e.append(...k); return e; }, { sin, cos, min, max, PI } = Math, cl = (v, a, b) => min(b, max(a, v));
/** sat, shadows, highlights: multiplied onto the look of the place. */
export const GRADES = { Natural: [1, [1, 1, 1], [1, 1, 1]], Warm: [1.08, [1, .985, .96], [1.05, 1, .92]], Cold: [.92, [.95, .99, 1.04], [.94, 1, 1.06]], Bleach: [.55, [.98, .99, 1], [1.04, 1.02, .98]], Noir: [0, [.97, .97, .97], [1.03, 1.03, 1.03]], Redline: [1.15, [1.05, .94, .95], [1.06, .98, .95]] };
export const FRESH = { a: .7, up: .16, r: 7.5, x: 0, y: .75, fov: 38, exp: 0, dof: 0, roll: 0, grade: 'Natural', k: 0 };
/** The look of the picture with a grade on it. */
export const graded = (look, name) => { const [s, sh, hi] = GRADES[name] || GRADES.Natural, by = (a, b) => a.map((v, i) => v * b[i]); return { ...look, sat: look.sat * s, sh: by(look.sh, sh), hi: by(look.hi, hi) }; };
/** g = { cam, canvas, shot(w): draws one frame w pixels wide and hands back the canvas, inside(x,y,z): clear air there?, click(), ended() } */
export function createPhoto(g) {
  const box = document.querySelector('#photo'); let s = null, at = null, stage = null, ptr = new Map(), pinch = 0;
  const slide = (n, k, a, b, step) => el('label', {}, el('span', { textContent: n }), el('input', { type: 'range', min: a, max: b, step, value: s[k], oninput: e => { s[k] = +e.target.value; if (k === 'k') stage(s.k); } }));
  const draw = () => { const grades = el('div', { className: 'chips sm' }, ...Object.keys(GRADES).map(n => { const b = el('button', { type: 'button', textContent: n, onclick: () => { g.click(); s.grade = n; for (const x of grades.children) x.setAttribute('aria-pressed', x === b); } }); b.setAttribute('aria-pressed', n === s.grade); return b; }));
    box.replaceChildren(el('div', { className: 'ctl' }, slide('Zoom', 'fov', 14, 75, 1), slide('Distance', 'r', 2.2, 16, .1), slide('Side', 'x', -4, 4, .05), slide('Height', 'y', .1, 4, .05), slide('Tilt', 'roll', -.5, .5, .01), slide('Exposure', 'exp', -1.5, 1.5, .05), slide('Blur behind', 'dof', 0, 1, .02), ...(stage ? [slide('Transformation', 'k', 0, 1, .01)] : [])), grades,
      el('div', { className: 'row' }, el('button', { type: 'button', className: 'red', textContent: 'Save picture', onclick: () => save(3840) }), el('button', { type: 'button', textContent: 'Reset', onclick: () => { g.click(); s = { ...s, ...FRESH, a: s.a }; stage?.(0); draw(); } }), el('button', { type: 'button', textContent: 'Done', onclick: () => P.close() }))); };
  /** Goes to the player's own downloads and nowhere else. */
  const save = w => { g.click(); g.shot(w).toBlob(b => { if (!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'redline-riot.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3e4); }); };
  const cv = g.canvas; cv.addEventListener('pointerdown', e => { if (s) ptr.set(e.pointerId, [e.clientX, e.clientY]); }); for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { ptr.delete(e.pointerId); pinch = 0; });
  cv.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!s || !p) return; if (ptr.size === 1) { s.a -= (e.clientX - p[0]) * .006; s.up = cl(s.up + (e.clientY - p[1]) * .004, -.1, 1.45); } ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) s.r = cl(s.r * pinch / d, 2.2, 16); pinch = d; } });
  cv.addEventListener('wheel', e => { if (s) s.r = cl(s.r * (1 + e.deltaY * .001), 2.2, 16); }, { passive: true });
  const P = {
    get on() { return !!s; }, get s() { return s; },
    /** of = { x, y, z, h }: who stands in the middle. setStage(k) opens its machine, if it can. */
    open(of, setStage = null) { at = of; stage = setStage; s = { ...FRESH, a: of.h + FRESH.a }; ptr.clear(); draw(); box.hidden = false; document.body.classList.add('photo'); },
    close() { if (!s) return; stage?.(0); s = null; box.hidden = true; document.body.classList.remove('photo'); g.click(); g.ended(); },
    /** Place the camera. Returns { focus, blur, exposure, look(base) }. */
    aim() {
      const c = g.cam, px = at.x + cos(s.a) * s.x, pz = at.z - sin(s.a) * s.x, y = at.y + s.y; let r = s.r; const pos = q => [px + sin(s.a) * cos(s.up) * q, max(at.y + .12, y + sin(s.up) * q), pz + cos(s.a) * cos(s.up) * q]; for (; r > 2 && !g.inside(...pos(r)); r -= .3); c.position.set(...pos(r)); c.fov = s.fov; c.clearViewOffset(); c.lookAt(px, y, pz); if (s.roll) c.rotateZ(s.roll); return { focus: s.dof ? r + 2.2 : 0, blur: s.dof * .03, exposure: 2 ** s.exp, look: b => graded(b, s.grade) };
    },
  }; return P;
}
