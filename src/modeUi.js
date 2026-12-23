// Everything about game modes outside the 3D picture: the mode window, the line at the top of the screen, watching others, the mode part of the results.
import { HOURS, SKIES, WEATHER, hoursOf } from './weather.js';
import { MODES, modeOf } from './modes/index.js';
import { cleanPlay, problem, TEAMS, venues } from './modes/setup.js';
import { standings } from './modes/grandPrix.js';
import { icon } from './icons.js';
const $ = s => document.querySelector(s), el = (t, o = {}, ...k) => { const e = Object.assign(document.createElement(t), o); e.append(...k.filter(Boolean)); return e; }, txt = (e, v) => { v = String(v); if (e.textContent !== v) e.textContent = v; }, base = import.meta.env.BASE_URL, ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th'];
const shot = (e, i) => { Object.assign(e.style, { backgroundImage: `url(${base}thumbs/modes.webp)`, backgroundSize: '300% 300%', backgroundPosition: `${i % 3 * 50}% ${Math.floor(i / 3) * 50}%` }); return e; };
/** What a car did in this mode, in two or three words. */
const did = (M, c) => { const s = M.S.n[c.id] || {}, S = M.S, n = (v, one, many = one) => `${v} ${v === 1 ? one : many}`; return { hotPotato: () => S.dead.includes(c.id) ? 'Blown up' : S.over ? 'Survived' : S.hold === c.id ? 'Bomb' : n(s.passes, 'pass', 'passes'), lastEngine: () => c.gone ? `Out, ${n(s.downs, 'takedown', 'takedowns')}` : n(s.downs, 'takedown', 'takedowns'), infection: () => c.id in S.inf ? n(s.hits, 'infected') : 'Clean', juggernaut: () => c.id === S.boss ? 'Juggernaut' : c.gone ? 'Out' : n(S.lives[c.id], 'life', 'lives'), elimination: () => c.gone ? 'Out' : 'Racing', copsAndRunners: () => S.cops.includes(c.id) ? `Cop, ${s.caught} caught` : S.free.includes(c.id) ? 'Got away' : S.dead.includes(c.id) ? 'Caught' : 'On the run' }[M.def.id]?.() || ''; };
/** g = { play(), set(play), role(), people(), click(), vote(id), votes(), myVote(), playing(), go() } */
export function createModeUi(g) {
  const box = $('#modes'), list = $('#modes .mlist'), view = $('#modes .mview'); let at = 'classic';
  const pick = id => { at = id; if (g.role() === 'guest') { draw(); return; } g.set(cleanPlay({ ...g.play(), mode: id })); draw(); };
  const seg = (label, l, key) => { const p = g.play(), off = g.role() === 'guest'; return el('div', { className: 'opt' }, el('span', { textContent: label }), el('div', { className: 'seg', role: 'group', ariaLabel: label }, ...l.map(([v, t]) => { const b = el('button', { type: 'button', textContent: t, disabled: off, onclick: () => { g.click(); g.set(cleanPlay({ ...g.play(), [key]: v })); draw(); } }); b.setAttribute('aria-pressed', p[key] === v); return b; }))); };
  function draw() {
    const p = g.play(), guest = g.role() === 'guest', online = !!g.role(), votes = g.votes(), m = modeOf(at), i = MODES.indexOf(m);
    const keep = list.scrollTop, had = list.contains(document.activeElement); list.replaceChildren(...MODES.map((d, k) => { const n = votes.filter(v => v === d.id).length, b = el('button', { type: 'button', onclick: () => { g.click(); pick(d.id); } }, shot(el('i'), k), el('span', {}, el('b', { textContent: d.name }), el('small', { textContent: d.min === d.max ? `${d.min} cars` : `${d.min} to ${d.max} cars` })), n ? el('em', { textContent: n === 1 ? '1 vote' : `${n} votes` }) : null); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', d.id === at); b.tabIndex = d.id === at ? 0 : -1; return b; })); list.scrollTop = keep; if (had) list.children[i].focus({ preventScroll: true });
    const bad = guest ? '' : problem(p, g.people()), mineV = g.myVote() === at;
    view.replaceChildren(shot(el('div', { className: 'mpic' }, el('h2', { textContent: m.name }), el('p', { textContent: m.line })), i),
      el('ol', { className: 'mtips' }, ...m.tip.map(t => el('li', { textContent: t }))),
      el('dl', { className: 'mfacts' }, ...[['Cars', m.min === m.max ? m.min : `${m.min} to ${m.max}`], ['Length', m.length], ['Where', venues(m.id).map(a => a.name).join(', ')]].map(([a, b]) => el('div', {}, el('dt', { textContent: a }), el('dd', { textContent: b })))),
      guest ? el('p', { className: 'hint', textContent: `The host has chosen ${modeOf(p.mode).name}.` }) : el('div', { className: 'mopts' }, m.series && seg('Races', [[3, '3'], [5, '5']], 'rounds'), m.opts.includes('time') && seg('Length', [[.7, 'Short'], [1, 'Normal'], [1.4, 'Long']], 'time'), !p.duo && seg(online ? 'Bots at most' : 'Bots', [0, 1, 2, 3, 4, 5].map(n => [n, String(n)]), 'bots'), !p.duo && seg('Bot level', [[0, 'Easy'], [1, 'Normal'], [2, 'Hard']], 'level'), seg('Pickups', [[.6, 'Few'], [1, 'Normal'], [1.8, 'Many']], 'pick'), seg('Riot Mode', [[true, 'On'], [false, 'Off']], 'riot'), TEAMS.includes(m.id) && seg('Friendly fire', [[false, 'Off'], [true, 'On']], 'ff'), seg('Arena', [[false, 'My choice'], [true, 'Random']], 'random'), m.on === 'track' && seg('Weather', [['map', 'As the map is'], ['random', 'Changes during the race'], ...(SKIES[g.at?.()] || []).slice(1).map(k => [k, WEATHER[k].n])], 'sky'), m.on === 'track' && seg('Time of day', [...hoursOf(g.at?.() || 'coast').map(k => [k, HOURS[k].n]), ...hoursOf(g.at?.() || 'coast').includes('golden') ? [['flow', 'Evening falls']] : []], 'hour')),
      bad ? el('p', { className: 'bad', role: 'alert', textContent: bad }) : '',
      el('div', { className: 'row' }, guest ? el('button', { type: 'button', className: 'big', textContent: mineV ? 'Voted' : 'Vote for this one', onclick: () => { g.click(); g.vote(mineV ? '' : at); } }) : el('button', { type: 'button', className: 'big', disabled: !!bad && !(p.duo && m.min < 3 && !g.playing()), textContent: online && !g.playing() ? 'Use this mode' : 'Play', onclick: () => { g.click(); box.close(); if (!online || g.playing()) g.go(); } }), el('button', { type: 'button', textContent: 'Close', onclick: () => box.close() })));
  }
  list.addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const i = (MODES.findIndex(m => m.id === at) + d + MODES.length) % MODES.length; pick(MODES[i].id); list.children[i].focus(); list.children[i].scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
  const T = { t: $('#mode b'), say: $('#mode p'), left: $('#mode span'), bar: $('#mode u'), box: $('#mode') }; let barOf = '';
  return {
    open() { at = g.play().mode; draw(); if (!box.open) box.showModal(); list.children[MODES.findIndex(m => m.id === at)]?.scrollIntoView({ block: 'nearest', inline: 'center' }); }, refresh() { if (box.open) draw(); }, close() { if (box.open) box.close(); }, get isOpen() { return box.open; },
    button() { const p = g.play(), d = modeOf(p.mode), b = $('#modebtn'); shot(b.firstElementChild, MODES.indexOf(d)); txt(b.querySelector('b'), d.name); txt(b.querySelector('small'), d.line); b.setAttribute('aria-label', `Game mode: ${d.name}. Change`); },
    /** The line at the top of the screen. */
    hud(M, c) {
      const h = M?.hud(c); T.box.hidden = !h || !!M.S.over; if (T.box.hidden) return; T.t.hidden = h.t === null || h.t === undefined; if (!T.t.hidden) { const s = Math.ceil(h.t); txt(T.t, s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : s); } txt(T.say, h.say); T.left.hidden = h.left === undefined; if (h.left !== undefined) txt(T.left, `${h.left} ${h.unit || 'left'}`); T.box.classList.toggle('hot', !!h.hot); T.box.classList.toggle('me', !!h.me);
      const b = h.bar; T.bar.parentElement.hidden = !b; if (b) { T.bar.style.transform = `scaleX(${Math.max(0, Math.min(1, b.k)).toFixed(3)})`; if (barOf !== b.text + b.c) { barOf = b.text + b.c; T.bar.style.background = b.c; txt(T.bar.nextElementSibling, b.text); } }
    },
    did,
    /** The mode part of the results. */
    results(M, me, name) {
      const S = M.S, o = S.over, row = $('#awards'), A = M.awards(), key = JSON.stringify([A, o]); if (row.dataset.k !== key) { row.dataset.k = key; row.hidden = !A.length; row.replaceChildren(...A.map(a => el('div', { className: a.id === me.id ? 'me' : '' }, el('b', { textContent: a.name }), el('span', { textContent: name(a.id) }), el('small', { textContent: a.text })))); }
      if (M.def.series && S.order) { const l = standings(S.table), end = S.round >= S.of, i = l.findIndex(x => x.id === me.id); return { title: end ? l[0].id === me.id ? 'You won the cup' : `${name(l[0].id)} wins the cup` : `Race ${S.round} of ${S.of}`, sub: end ? `You came ${ORD[i]} with ${l[i].pts} points` : `Cup so far: you are ${ORD[i]} with ${l[i].pts} points`, order: l.map(x => x.id), col: id => { const x = l.find(x => x.id === id); return `${x.pts} points (+${[12, 9, 7, 5, 3, 1][x.places.at(-1) - 1] || 0})`; }, more: !end }; }
      if (!o) return null; const won = o.win.includes(me.id); return { title: won ? 'You won' : o.team ? o.why : o.win.length ? `${name(o.win[0])} wins` : 'Nobody made it', sub: `${o.team && !won ? 'Your side lost' : o.why}. ${Math.floor(o.at / 60)}:${String(Math.floor(o.at % 60)).padStart(2, '0')} min`, col: id => did(M, M.get(id)), won };
    },
    clear() { T.box.hidden = true; delete $('#awards').dataset.k; $('#awards').hidden = true; $('#awards').replaceChildren(); },
    /** Card with the three rules, over the opening pictures. */
    tip(d) { const t = $('#tip'); t.className = ''; if (!d) { t.hidden = true; return; } t.replaceChildren(el('h2', { textContent: d.name }), el('ol', {}, ...d.tip.map(x => el('li', { textContent: x }))), el('small', { textContent: document.body.classList.contains('coarse') ? 'Tap to start' : 'Enter to start' })); t.hidden = false; },
  };
}
