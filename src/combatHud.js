// Riot meter, ready button, combat feed and the fight part of the results.
import { icon } from './icons.js';
import { RIOT, STAGES } from './riotProfiles.js';
import { titleOf } from './riot.js';
const $ = s => document.querySelector(s), el = (t, o = {}, ...k) => { const e = Object.assign(document.createElement(t), o); e.append(...k); return e; }, txt = (e, v) => { v = String(v); if (e.textContent !== v) e.textContent = v; };
export function createCombatHud() {
  const bar = $('.bar.riot'), u = bar.children[0], label = bar.children[1], b = $('#riot'), feed = $('#feed'); b.querySelector('i').innerHTML = icon('riot');
  return {
    key(k) { b.querySelector('kbd').textContent = k; },
    start(c) { feed.replaceChildren(); bar.style.setProperty('--c', c.arch.c); b.style.setProperty('--c', c.arch.c); txt(b.querySelector('span'), c.prof.ult); },
    draw(c, ready) {
      const on = c.riot > 0, cd = c.riotCd > 0 && !on, k = on ? c.riot / RIOT.time : cd ? 1 - c.riotCd / RIOT.rest : c.energy / RIOT.max; u.style.transform = `scaleX(${Math.max(0, Math.min(1, k)).toFixed(3)})`; bar.dataset.s = on ? 'on' : cd ? 'cd' : c.stage; b.classList.toggle('on', ready || on); b.classList.toggle('live', on); b.classList.toggle('call', ready);
      txt(label, on ? `Riot ${Math.ceil(c.riot)} s` : cd ? 'Cooling' : c.stage ? STAGES[c.stage] : 'Riot'); b.querySelector('u').style.transform = u.style.transform; $('#hud').classList.toggle('crit', c.hp < 25 && !c.out && !c.finish);
    },
    /** One line in the feed. weight: with four lines up, the least important goes first. */
    say(parts, kind = '', weight = 1) { const e = el('p', { className: kind }, ...parts.map(p => typeof p === 'string' ? p : el('b', { textContent: p.n }))); e.w = weight; feed.append(e); while (feed.children.length > 4) [...feed.children].reduce((a, x) => x.w < a.w ? x : a).remove(); setTimeout(() => e.remove(), 4200); },
    results(c, race, chain, clip) {
      const s = c.stat, n = v => Math.round(v), t = v => v ? `${Math.floor(v / 60)}:${(v % 60).toFixed(2).padStart(5, '0')}` : 'None', rows = [...(race.track.open ? [] : [['Best lap', t(s.best)]]), ['Top speed', `${n(s.top * 3.6)} km/h`], ['Damage dealt', n(s.dealt)], ['Takedowns', s.downs], ['Assists', s.assists], ['Revenge', s.revenge], ['Riot Modes', s.riots], ...(race.track.open ? [] : [['Best skill chain', n(Math.max(chain, s.chain)).toLocaleString('en-US')]])]; race.rank().forEach((o, i) => o.place = i + 1);
      const d = $('#fight'), title = titleOf(c, race.cars), key = JSON.stringify([rows, title, clip?.name]); if (d.dataset.k === key) return; d.dataset.k = key; d.replaceChildren(...(title ? [el('h3', { textContent: title })] : []), el('dl', {}, ...rows.map(([a, v]) => el('div', {}, el('dt', { textContent: a }), el('dd', { textContent: v }))))); const p = $('#clip'); p.hidden = !clip; if (clip) p.textContent = `Moment of the Match: ${clip.name}`;
    },
    clear() { feed.replaceChildren(); $('#hud').classList.remove('crit'); delete $('#fight').dataset.k; },
  };
}
