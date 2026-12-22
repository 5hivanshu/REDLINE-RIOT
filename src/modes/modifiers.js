// The rule changes of Chaos Roulette. m = what it does to every car (or a function of the car), not = never together with these, tick = runs on every machine for its own cars.
const { sin, cos, min, max } = Math, own = (M, f) => { for (const c of M.race.cars) if (c.local && !c.out && !c.finish) f(c); };
export const MODIFIERS = [
  { id: 'moon', name: 'Moon gravity', line: 'Jumps go on for ever', m: { grav: .38 } },
  { id: 'flood', name: 'Nitro flood', line: 'The nitro tank never runs dry', tick: (M, dt) => own(M, c => { c.tank = min(1, c.tank + dt * .5); }) },
  { id: 'polish', name: 'Polished road', line: 'Less grip for everyone', m: { grip: .8 }, not: ['glue'] },
  { id: 'glue', name: 'Super tyres', line: 'Corner like on rails', m: { grip: 1.32 }, not: ['polish'] },
  { id: 'bumper', name: 'Bumper cars', line: 'Crashes push, they do not hurt', m: { armor: 0 }, shove: 1, not: ['glass', 'bounty'] },
  { id: 'glass', name: 'Glass cars', line: 'Double damage. Careful!', m: { armor: 1.9 }, not: ['bumper', 'giant'] },
  { id: 'giant', name: 'Big and heavy', line: 'Everybody gets large', m: { size: 1.28, mass: 1.5, armor: .7 }, not: ['tiny', 'glass'] },
  { id: 'tiny', name: 'Pocket cars', line: 'Small, light and quick off the line', m: { size: .72, mass: .75, acc: 1.3 }, not: ['giant'] },
  { id: 'fever', name: 'Riot fever', line: 'Riot energy fills by itself', riot: true, tick: (M, dt) => own(M, c => M.race.riot.gain(c, dt * 7)) },
  { id: 'spam', name: 'Skill storm', line: 'Skills recharge three times faster', m: { cool: .33 }, start: M => own(M, c => { c.cool *= .33; }) },
  { id: 'tow', name: 'Huge slipstream', line: 'Follow somebody and fly past', m: { draft: 1.7 } },
  { id: 'bounty', name: 'Bounty', line: 'The leader is slower and worth a lot', m: (M, c) => M.lead === c.id ? { top: .95, armor: 1.25 } : null, bounty: true, not: ['bumper'] },
  { id: 'pinball', name: 'Turbo pads', line: 'Boost pads throw you twice as far', tick: M => own(M, c => { if (c.boost > 1.05 && !c.padded) { c.padded = true; c.boost = 2.4; } else if (c.boost <= .1) c.padded = false; }) },
  { id: 'gifts', name: 'Orb rain', line: 'Orbs and petrol come back at once', tick: M => { for (const l of [M.race.orbs, M.race.cans]) for (const b of l) b.off = min(b.off, 1.2); } },
];
export const modifier = id => MODIFIERS.find(m => m.id === id);
/** May these two run one after the other or together? The same one never comes twice in a row. */
export const fits = (a, b) => !b || a.id !== b.id && !a.not?.includes(b.id) && !b.not?.includes(a.id);
