// The Ability Lab: what every skill is, and a practice run against test vehicles where none of it counts. Also the short tips that come up the first time something happens in a race.
import { icon } from './icons.js';
import { COOLDOWN, PICKUPS, SKILLS } from './roster.js';
import { LASTS } from './abilityHud.js';
const $ = s => document.querySelector(s), el = (t, o = {}, ...k) => { const e = Object.assign(document.createElement(t), o); e.append(...k); return e; }, { hypot, min, max } = Math;
/** Who it goes for, how to defend against it, and when it pays. */
export const INFO = {
  surge: ['You', 'Nothing stops it, a slam throws it off line', 'Best on a straight or out of a corner'], missile: ['The rival in front, up to 320 m ahead', 'Shield or Ghost. You hear and see it coming', 'Wait for "Target acquired"'], shield: ['You', 'One hit uses it up, whatever hits', 'Use it when the missile warning sounds'],
  shock: ['Everyone within 26 m', 'Shield, or keep your distance', 'Strongest right beside you'], oil: ['Whoever drives through it, you too', 'Steer around the violet rim, a Shield does not help', 'Drop it in the middle of a narrow corner'], grapple: ['The rival in front, up to 130 m ahead', 'The cable lets go at 7 m', 'Pulls you forward and slows them a little'],
  ghost: ['You', 'Nothing touches you, and you touch nobody', 'Drive straight through traffic or a missile'], repair: ['You', 'None needed', 'Keep it until you have lost health'], leap: ['You', 'You cannot steer in the air', 'Over oil, fire and stopped cars'], emp: ['Every rival up to 190 m ahead', 'Shield or Ghost', 'Best from the back of the pack'],
  warp: ['You', 'None. It cannot be stopped', 'Jumps 32 m, also through traffic'], rail: ['You', 'Rivals can still ram you', 'Turn in without braking'], titan: ['You, and whoever you ram', 'Get out of the way', 'Also shrugs off explosions'], well: ['Rivals close by', 'Ghost, or get away', 'Use it once you are in front'], blaze: ['Whoever drives through the flames', 'Steer around, the fire dies soon', 'Weave to close the road'],
};
export const lasts = k => k === 'emp' ? 'Engines are cut for 2.3 s' : k === 'oil' ? 'Puddles stay 14 s' : LASTS[k] ? `${LASTS[k][1]} s` : 'At once';
const GUIDE = [['Collectible skills', 'Drive through an Ability Core. Three cards appear: pick one, it waits in your slot until you use it. With a full slot a core gives nitro instead.'], ['Signature skill', 'Belongs to your car. It never runs out, it only has to recharge.'], ['Riot Mode', 'Drift, draft, overtake and hit to fill the Riot bar. When it is full, transform: a stronger car for a few seconds.'], ['Attack and trap', 'Red and yellow warn you: Missile, Shockwave, EMP, Oil. Look at the slot first, it says whether there is a target.'], ['Defence', 'Shield takes one hit, Ghost lets everything through. Both beat a missile.'], ['How you pick', 'Manual: you choose. Assisted: the best card is taken for you. Automatic: the game does both. Change it in Settings, Screen.']];

/** g = { start(k), keys(action), touch, click(), picking } */
export function createLab(g) {
  const box = $('#lab'), bar = $('#labbar'); let k = 'missile', on = null, t = 0, wait = 0, shot = 0, picked = null;
  const chip = q => { const b = el('button', { type: 'button', className: q === k ? 'on' : '', onclick: () => { g.click(); k = q; draw(); box.querySelector('.on')?.focus(); } }, el('i', { innerHTML: icon(q) }), SKILLS[q].n); b.style.setProperty('--c', SKILLS[q].c); b.setAttribute('aria-pressed', q === k); return b; };
  function draw() {
    const s = SKILLS[k], sig = !PICKUPS.includes(k), [who, stop, when] = INFO[k], row = (a, b) => el('div', {}, el('dt', { textContent: a }), el('dd', { textContent: b })), view = el('div', { className: 'see' }, el('div', { className: 'orb' }, el('i', { innerHTML: icon(k) })), el('div', {}, el('small', { textContent: `${s.g} · ${sig ? 'Signature only' : 'From a core'}` }), el('h3', { textContent: s.n }), el('p', { textContent: s.d + '.' }))); view.style.setProperty('--c', s.c);
    box.querySelector('.body').replaceChildren(el('div', { className: 'chips' }, ...PICKUPS.map(chip)), el('div', { className: 'chips sig' }, el('small', { textContent: 'Only as a car\'s own skill' }), ...Object.keys(SKILLS).filter(q => !PICKUPS.includes(q)).map(chip)), view,
      el('dl', {}, row('Goes for', who), row('Lasts', lasts(k)), row('Defence', stop), row('Tip', when), row('Key', g.touch ? sig ? 'The second round button' : 'The first round button' : `${sig ? g.keys('ability') : g.keys('use')}${sig ? `, then ${COOLDOWN[k]} s to recharge` : ''}`)),
      el('button', { type: 'button', className: 'big', textContent: `Try ${s.n}`, onclick: () => { g.click(); box.close(); g.start(k); } }), el('p', { className: 'hint', textContent: 'A practice run with five test vehicles. No coins, no experience, no records.' }), ...GUIDE.map(([a, b]) => el('details', {}, el('summary', { textContent: a }), el('p', { textContent: b }))));
  }
  const sel = el('select', { ariaLabel: 'Skill to practise', onchange: () => { picked = sel.value; sel.blur(); } }, ...Object.entries(SKILLS).map(([q, s]) => el('option', { value: q, textContent: s.n }))), line = el('span'); bar.replaceChildren(el('b', { textContent: 'Ability Lab' }), sel, line);
  return {
    open(q) { if (q) k = q; draw(); box.showModal(); }, get on() { return on; },
    /** The race that has just been built is a practice run with this skill. */
    begin(race, q) { on = k = picked = q; t = wait = shot = 0; sel.value = q; bar.hidden = false; race.laps = 999; },
    end() { on = null; bar.hidden = true; },
    /** Keeps the skill coming, the test vehicles near, and gives a defensive skill something to defend against. */
    tick(race, me, dt) {
      if (!on || !race.live) return; t += dt; const test = race.cars.filter(c => c !== me), calm = me.out > 0 || me.air > .1; for (const c of test) { c.item = c.offer = null; c.cool = 9; c.riot = 0; if (c.hp < 60) race.heal(c, 100); } me.offer = null; if (picked !== on) { on = k = picked; me.item = null; wait = 0; }
      if (!me.item && (wait -= dt) <= 0) { me.item = on; if (on === 'repair') me.hp = min(me.hp, 45); wait = 2.2; } else if (me.item) wait = 2.2; if (me.hp < 25 && on !== 'repair') race.heal(me, 100);
      const T = race.track; test.forEach((c, i) => { const far = T.open ? hypot(c.x - me.x, c.z - me.z) > 90 : c.prog - me.prog > 75 + i * 14 || c.prog - me.prog < (i ? -20 : -95); if (!far || c.out > 0 || calm || t < 1) return; if (T.open) return; const gap = i ? 18 + i * 13 : -55, q = T.at(me.s + gap, i % 2 ? 2.6 : -2.6), v = max(10, hypot(me.vx, me.vz) * .85); race.put(c, q, q.h, v); c.prog = me.prog + gap; });
      const need = on === 'shield' || on === 'ghost'; if (need && !calm && (shot += dt) > 7) { shot = 0; const c = test[0]; if (!race.track.open && c && !(c.out > 0)) { const q = T.at(me.s - 60, 0); race.put(c, q, q.h, max(14, hypot(me.vx, me.vz))); c.prog = me.prog - 60; race.cast(c, 'missile'); } }
      const say = need ? 'A missile comes every 7 s. Defend yourself.' : on === 'repair' ? 'You start damaged. Repair yourself.' : me.item ? 'Your skill is ready.' : 'The next one is on its way.'; if (line.textContent !== say) line.textContent = say;
    },
  };
}

/** Each tip is shown once, the first time it would help. */
const TIPS = { core: ['Ability Core ahead', 'Drive through it to get a skill', 'orb'], cards: ['Pick one of three', '', 'orb'], use: ['Skill in your slot', '', 'orb'], aim: ['See the marks on that car?', 'That is who your skill will hit', 'missile'], riot: ['Riot bar is full', '', 'riot'] };
/** g = { seen: ids shown before, save(ids), say(title, text, icon), busy(), keys(action), touch, manual() } */
export function createHints(g) {
  let seen = new Set(g.seen), rest = 0; const text = k => TIPS[k][1] || (g.touch ? { cards: 'Tap a card', use: 'Tap the first round button to use it', riot: 'Tap the star to transform' } : { cards: 'Press 1, 2 or 3', use: `Press ${g.keys('use')} to use it`, riot: `Press ${g.keys('riot')} to transform` })[k];
  const show = k => { seen.add(k); rest = 6; g.save([...seen]); g.say(TIPS[k][0], text(k), TIPS[k][2]); };
  return {
    tick(race, me, dt) {
      if (seen.size >= Object.keys(TIPS).length || !race.live || me.out || me.finish || (rest -= dt) > 0 || g.busy()) return; const T = race.track, wants = k => !seen.has(k), manual = g.manual();
      if (me.offer) { if (wants('cards') && manual) show('cards'); } else if (me.item) { if (wants('use') && manual) show('use'); else if (wants('aim') && (me.item === 'missile' || me.item === 'grapple') && race.aim(me, me.item)) show('aim'); }
      else if (wants('riot') && race.rules.riot && race.riot.ready(me)) show('riot'); else if (wants('core') && race.orbs.some(b => !(b.off > 0) && (T.open ? hypot(b.x - me.x, b.z - me.z) < 45 : T.wrap(b.s - me.s) > 25 && T.wrap(b.s - me.s) < 90))) show('core');
    },
    reset() { seen = new Set(); rest = 0; g.save([]); }, get left() { return Object.keys(TIPS).length - seen.size; },
  };
}
