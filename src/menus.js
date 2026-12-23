// The pause menu and the settings window: the same settings from the garage and from the middle of a race.
import { PICKING } from './abilityHud.js';
import { RIOT_CAMS } from './director.js';
import { HUD } from './touch.js';
import { ACTIONS, FPS, KEYS, PROFILES, bind, keyName } from './settings.js';
const el = (t, o = {}, ...k) => { const e = Object.assign(document.createElement(t), o); e.append(...k); return e; }, $ = s => document.querySelector(s);
/** g = { opts, changed(part), auto(), hint(), calm(), resume(), restart(), garage(), online(), click() } */
export function createMenus(g) {
  const { opts } = g, box = $('#set'), pz = $('#pause'); let tab = 0, catching = null;
  const seg = (label, list, get, put) => { const b = list.map(([v, t]) => { const x = el('button', { type: 'button', textContent: t, onclick: () => { g.click(); put(v); mark(); } }); x.v = v; return x; }), mark = () => b.forEach(x => x.setAttribute('aria-pressed', x.v === get())); mark(); const d = el('div', { className: 'seg', role: 'group', ariaLabel: label }, ...b); return el('div', { className: 'opt' }, el('span', { textContent: label }), d); };
  const slide = (label, a, b, step, get, put, show) => { const o = el('output', { textContent: show(get()) }); return el('label', { className: 'opt sl' }, el('span', {}, label, o), el('input', { type: 'range', min: a, max: b, step, value: get(), oninput: e => { put(+e.target.value); o.textContent = show(get()); } })); };
  const sw = (label, get, put) => el('label', { className: 'chk' }, el('input', { type: 'checkbox', checked: get(), onchange: e => { g.click(); put(e.target.checked); } }), label);
  const pc = v => `${Math.round(v * 100)}%`, put = (part, o, k) => v => { o[k] = v; g.changed(part); };
  const TABS = {
    Graphics: () => { const note = el('p', { className: 'hint' }), say = () => { note.textContent = g.hint(); }; say(); return [
      seg('Picture quality', [['auto', 'Automatic'], ...Object.entries(PROFILES).map(([k, p]) => [k, p.n])], () => opts.gfx, v => { put('gfx', opts, 'gfx')(v); say(); }), note,
      seg('Frames per second, at most', FPS.map(f => [f, f ? String(f) : 'No limit']), () => opts.fps, put('fps', opts, 'fps'))]; },
    Sound: () => [sw('Mute everything', () => opts.mute, put('sound', opts, 'mute')), ...[['all', 'Everything'], ['engine', 'Engines'], ['effects', 'Effects'], ['trans', 'Transformations'], ['music', 'Music'], ['ui', 'Buttons and menus'], ['voice', 'Announcer']].map(([k, n]) => slide(n, 0, 1, .05, () => opts.vol[k], put('sound', opts.vol, k), pc)), sw('Hide quick messages from friends', () => opts.hush, put('sound', opts, 'hush')), sw('Reduced range: loud and quiet closer together, for small speakers and late nights', () => opts.tight, put('sound', opts, 'tight'))],
    Camera: () => [slide('Camera shake', 0, 1.5, .1, () => opts.shake, put('cam', opts, 'shake'), pc), slide('Distance behind the car', .8, 1.5, .05, () => opts.dist, put('cam', opts, 'dist'), pc), slide('Field of view', -12, 15, 1, () => opts.fov, put('cam', opts, 'fov'), v => (v > 0 ? '+' : '') + v + '°'), seg('Camera when your car transforms', Object.entries(RIOT_CAMS), () => opts.riotCam, put('cam', opts, 'riotCam')), sw('Speed blur', () => opts.blur, put('cam', opts, 'blur')), sw('Reduced motion: no shake, slow motion or flashes', () => g.calm(), put('cam', opts, 'calm'))],
    Screen: () => { const h = opts.hud, set = k => v => { h[k] = v; g.changed('hud'); }, thumbs = g.touch ? [slide('Size of the controls', .75, 1.3, .05, () => h.size, set('size'), pc), slide('How clearly they show', .3, 1, .05, () => h.alpha, set('alpha'), pc), slide('Steering sensitivity', .6, 1.6, .05, () => h.sens, set('sens'), pc), sw('Simple controls: nitro and skills fire by themselves, you steer and brake', () => h.easy, v => { opts.skills = null; set('easy')(v); }), sw('Left-handed: wheel on the right, pedals on the left', () => h.left, set('left')), el('button', { type: 'button', textContent: 'Move the controls', onclick: () => { g.click(); if (pz.open) { done = g.move; pz.close(); } else { box.close(); g.move(); } } })] : [];
      return [...thumbs, seg('Ability selection', Object.entries(PICKING), () => g.skills(), v => { opts.skills = v; g.changed('hud'); }), el('p', { className: 'hint', textContent: 'Manual: you choose and use. Assisted: the best card is taken for you, you use it. Automatic: the game does both and tells you.' }), slide('Size of the displays', .8, 1.25, .05, () => h.scale, set('scale'), pc), slide('Size of the map', .6, 1.4, .05, () => h.map, set('map'), pc), sw('Compact: only what you need to drive', () => h.compact, set('compact')), el('button', { type: 'button', textContent: 'Back to the standard layout', onclick: () => { Object.assign(h, HUD, { at: {} }); g.changed('hud'); draw(); } })]; },
    Controls: () => {
      const err = el('p', { className: 'hint', role: 'status', textContent: 'Press a key to change it, then the new key.' }), rows = Object.entries(ACTIONS).map(([a, n]) => el('div', { className: 'bind' }, el('span', { textContent: n }), ...[0, 1].map(i => { const b = el('button', { type: 'button', textContent: keyName(opts.keys[a][i] || 'None'), onclick: () => { stop(); b.textContent = 'Press a key'; b.classList.add('on'); catching = { b, a, i, err }; } }); b.setAttribute('aria-label', `${n}, key ${i + 1}: ${b.textContent}`); return b; })));
      return [err, el('div', { className: 'binds' }, ...rows), el('p', { className: 'hint', textContent: 'Always the same: Esc pauses, 1 2 3 choose a skill. On a phone: wheel, pedals and round buttons.' }), el('button', { type: 'button', textContent: 'Back to the standard keys', onclick: () => { opts.keys = structuredClone(KEYS); g.changed('keys'); draw(); } })];
    },
  };
  const stop = () => { if (!catching) return; const { b, a, i } = catching; catching = null; b.classList.remove('on'); b.textContent = keyName(opts.keys[a][i] || 'None'); };
  addEventListener('keydown', e => { if (!catching) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; const { a, i, err } = catching; if (e.code !== 'Escape') { const w = bind(opts.keys, a, Math.min(i, opts.keys[a].length), e.code); err.textContent = w || `${ACTIONS[a]}: ${keyName(e.code)}`; if (!w) g.changed('keys'); } stop(); }, true);
  function draw() { const names = Object.keys(TABS); $('#settabs').replaceChildren(...names.map((n, i) => { const b = el('button', { type: 'button', textContent: n, onclick: () => { stop(); tab = i; g.click(); draw(); $('#settabs').children[i].focus(); } }); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', i === tab); return b; })); $('#setbody').replaceChildren(...TABS[names[tab]]()); $('#setbody').scrollTop = 0; }
  const open = t => { tab = t; draw(); if (!box.open) box.showModal(); };
  box.addEventListener('close', stop);
  /** Leaving a race that is still on takes two presses. */
  const sure = (b, text, f) => { let t = 0; const calm = () => { clearTimeout(t); t = 0; b.textContent = text; b.classList.remove('warn'); }; pz.addEventListener('close', calm); b.onclick = () => { g.click(); if (t) { calm(); done = f; pz.close(); } else { b.textContent = 'Sure? Press again'; b.classList.add('warn'); t = setTimeout(calm, 3500); } }; return calm; };
  let done = null; const b = k => $(`#pause [data-p=${k}]`), garage = b('garage'), again = b('restart'); sure(again, 'Restart race', () => g.restart()); let leave = () => {};
  b('resume').onclick = () => { g.click(); pz.close(); }; ['controls', 'graphics', 'sound'].forEach(k => { b(k).onclick = () => { g.click(); open({ graphics: 0, sound: 1, controls: g.touch ? 3 : 4 }[k]); }; });
  b('photo').onclick = () => { g.click(); done = g.photo; pz.close(); };
  pz.addEventListener('close', () => { const f = done; done = null; box.open && box.close(); g.resume(); f?.(); });
  return {
    settings: () => open(0), get open() { return pz.open || box.open; }, close() { done = null; if (box.open) box.close(); if (pz.open) pz.close(); },
    pause() { const on = g.online(); $('#pause h2').textContent = on ? 'Menu' : 'Paused'; $('#pause p').hidden = !on; again.hidden = b('photo').hidden = on; leave = sure(garage, on ? 'Leave race' : 'Back to garage', () => g.garage()); leave(); pz.showModal(); b('resume').focus(); },
  };
}
