// Riot Mode in numbers: energy, timing, points, the seven ways a car can fight, and which car does what. Everything to tune is here.
import { CARS } from './roster.js';

export const RIOT = {
  max: 100, time: 8, rest: 3, guard: 1.8, // seconds: active, no charging afterwards, protected after a reset
  drift: 2, speed: 1, fast: .6, // a second; "fast" is a share of the car's own top speed
  miss: 5, pass: 7, slam: 10, skill: 5, down: 20, air: 5, revenge: 8, chain: 1 / 700, chainMax: 8, // one-off gains; chain is per skill point banked
  again: { miss: 7, pass: 12, slam: 5, skill: 4, air: 5, chain: 8 }, // seconds before the same thing (against the same rival) counts again
  hurt: 1.12, // damage dealt while active, before the archetype
  capAcc: 1.7, capPow: 2.3, capTop: 1.12, // whatever adds up, it stops here
  blame: 4, assist: 8, grudge: 25, streak: 10, // seconds a hit counts for a takedown, for an assist, for revenge, and between two takedowns of a streak
};
export const POINTS = { down: 500, revenge: 250, double: 400, triple: 700, assist: 150, shutdown: 300 };
export const STAGES = ['Normal', 'Heated', 'Unstable', 'Critical', 'Riot ready'];
export const stageOf = e => e >= 100 ? 4 : e >= 75 ? 3 : e >= 50 ? 2 : e >= 25 ? 1 : 0;
export const damageStage = hp => hp <= 0 ? 4 : hp <= 25 ? 3 : hp <= 50 ? 2 : hp <= 75 ? 1 : 0;

/** acc, pow, top, grip multiply the car's own; armor multiplies damage taken, ram damage dealt by contact, steer how fast the wheel turns, mass the weight; curve = grip share kept in tight corners.
    beats: what happens at which second of Riot Mode, announced `warn` seconds before. */
export const ARCH = {
  overdrive: { n: 'Overdrive', c: '#ff7a2a', d: 'Fastest in a straight line, nervous in corners', acc: 1.15, top: 1.08, grip: .93, armor: 1, ram: 1.05, steer: 1, mass: 1, beats: [{ at: 1.1, do: 'boost', t: 1.1 }, { at: 4.6, do: 'boost', t: 1.1 }] },
  juggernaut: { n: 'Juggernaut', c: '#ff3b2f', d: 'Shrugs off hits and rams hard, turns slowly', acc: 1.1, top: 1.05, grip: 1, armor: .55, ram: 1.45, steer: .72, mass: 1.4, beats: [{ at: 1.4, warn: .5, do: 'brace', r: 9, p: 5, dmg: 4 }] },
  phantom: { n: 'Phantom', c: '#b9d4ff', d: 'Slips through contact in three short windows, fragile between them', acc: 1.12, top: 1.05, grip: 1.06, armor: 1.15, ram: 1, steer: 1.15, mass: 1, beats: [{ at: 1, warn: .4, do: 'phase', t: .9 }, { at: 3.6, warn: .4, do: 'phase', t: .9 }, { at: 6.2, warn: .4, do: 'phase', t: .9 }] },
  tempest: { n: 'Tempest', c: '#6fc4ff', d: 'Three electric pulses cut engines close by for a moment', acc: 1.12, top: 1.05, grip: 1, armor: 1, ram: 1.05, steer: 1, mass: 1, beats: [1.9, 4.3, 6.7].map(at => ({ at, warn: .8, do: 'pulse', r: 16, t: .8 })) },
  inferno: { n: 'Inferno', c: '#ff5a1a', d: 'Leaves a burning line behind, no help against attacks', acc: 1.13, top: 1.06, grip: 1, armor: 1.05, ram: 1.1, steer: 1, mass: 1, beats: [{ at: 1, warn: .5, do: 'fire', t: 2.2 }, { at: 4.6, warn: .5, do: 'fire', t: 2.2 }] },
  gravity: { n: 'Gravity', c: '#9a7bff', d: 'Planted on the road, pushes rivals away twice', acc: 1.1, top: 1.05, grip: 1.14, armor: .9, ram: 1.05, steer: 1, mass: 1.1, beats: [2.2, 5.8].map(at => ({ at, warn: .9, do: 'push', r: 18, p: 8, dmg: 5 })) },
  chaos: { n: 'Chaos', c: '#ffc23a', d: 'Always the same three tricks: bang, puddle, leap forward', acc: 1.12, top: 1.05, grip: 1, armor: 1, ram: 1.15, steer: 1, mass: 1, beats: [{ at: 1.6, warn: .8, do: 'push', r: 13, p: 6, dmg: 6 }, { at: 3.8, warn: .5, do: 'puddle' }, { at: 5.8, warn: .5, do: 'boost', t: 1.4 }] },
};
const A = Object.keys(ARCH);
/* What every car turns into. lid = how its panels open, wing / tail / nose / side / top = machinery that comes out, all built in transformation.js; own = the part only this car has; t = seconds until it is locked. */
const P = (car, arch, ult, lid, wing, tail, nose, side, top, own, t) => [car, { arch, ult, lid, wing, tail, nose, side, top, own, t }];
export const PROFILES = Object.fromEntries([
  P('Andromeda', 'gravity', 'Galactic Collapse', 'butterfly', 'halo', 'thrust1', 'fangs', 'vanes', 'none', 'orrery', 1.15),
  P('Caldera', 'inferno', 'Pyroclasm', 'clam', 'split', 'thrust2', 'fangs', 'vents', 'stacks', 'magma', 1.05),
  P('Borealis', 'phantom', 'Polar Veil', 'slide', 'blade', 'thrust1', 'none', 'vanes', 'fin', 'curtain', .95),
  P('Quicksilver', 'overdrive', 'Mercury Burn', 'slide', 'none', 'thrust4', 'needle', 'skis', 'fin', 'aerospike', .85),
  P('Phantom.exe', 'phantom', 'Zero Day', 'butterfly', 'blade', 'none', 'fangs', 'vanes', 'none', 'stealth', .9),
  P('Neon Ronin', 'overdrive', 'Iaido Rush', 'slide', 'split', 'thrust2', 'fangs', 'blades', 'none', 'katana', .85),
  P('Glacier', 'juggernaut', 'Avalanche', 'clam', 'none', 'none', 'plow', 'armor', 'rack', 'icebreaker', 1.25),
  P('Hanami', 'phantom', 'Falling Petals', 'butterfly', 'dual', 'none', 'none', 'vanes', 'none', 'petals', .95),
  P('Midas Black', 'juggernaut', 'Gold Standard', 'clam', 'split', 'thrust2', 'plow', 'armor', 'none', 'crownplate', 1.2),
  P('Koi Empress', 'gravity', 'Undertow', 'butterfly', 'halo', 'none', 'none', 'vanes', 'fin', 'koifins', 1.1),
  P('Event Horizon', 'gravity', 'Point of No Return', 'clam', 'halo', 'thrust2', 'none', 'vents', 'none', 'accretion', 1.25),
  P('Tempest', 'tempest', 'Perfect Storm', 'clam', 'dual', 'none', 'none', 'coils', 'mast', 'stormcage', 1.1),
  P('Cathedral', 'tempest', 'Judgement Bell', 'butterfly', 'halo', 'none', 'fangs', 'coils', 'none', 'spires', 1.15),
  P('Sandstorm', 'juggernaut', 'Dust Devil', 'clam', 'none', 'thrust2', 'plow', 'armor', 'stacks', 'sandblaster', 1.2),
  P('Vento GT', 'overdrive', 'Redline Zero', 'clam', 'dual', 'thrust2', 'none', 'vents', 'none', 'ramair', .9),
  P('Kestrel R', 'overdrive', 'Mach Break', 'slide', 'split', 'thrust4', 'needle', 'blades', 'none', 'falcon', .8),
  P('Razor 80', 'phantom', 'Neon Cut', 'butterfly', 'blade', 'thrust1', 'fangs', 'blades', 'none', 'popups', .9),
  P('Axiom One', 'gravity', 'Axiom Shift', 'slide', 'dual', 'thrust1', 'none', 'skis', 'none', 'levitators', 1.05),
  P('Nocturne 24', 'overdrive', 'Midnight Lap', 'slide', 'dual', 'thrust2', 'needle', 'vents', 'fin', 'nightlights', .95),
  P('Dune Fox', 'juggernaut', 'Pack Leader', 'clam', 'dual', 'none', 'plow', 'armor', 'rack', 'bullbar', 1.15),
  P('Saltflat 37', 'overdrive', 'Land Speed Record', 'slide', 'none', 'thrust1', 'needle', 'skis', 'none', 'rocketcore', 1.0),
  P('Boxline M', 'inferno', 'Touge Fire', 'clam', 'dual', 'none', 'fangs', 'vents', 'stacks', 'velocity', 1.0),
  P('Volt S', 'tempest', 'Grid Failure', 'slide', 'split', 'none', 'none', 'coils', 'mast', 'battery', 1.0),
  P('Anything', 'chaos', 'Absolutely Anything', 'none', 'none', 'thrust2', 'none', 'armor', 'none', 'boombox', 1.0),
  P('Sigma GT', 'juggernaut', 'Gigachad Protocol', 'clam', 'split', 'thrust2', 'plow', 'armor', 'none', 'flex', 1.2),
  P('Sneaker Shark', 'juggernaut', 'Feeding Frenzy', 'petal', 'none', 'thrust2', 'none', 'none', 'none', 'jaws', 1.05),
  P('Porcelain Throne', 'gravity', 'The Big Flush', 'none', 'none', 'thrust1', 'plow', 'none', 'none', 'flush', 1.15),
  P('Banana', 'chaos', 'Banana Split', 'petal', 'none', 'thrust1', 'none', 'skis', 'none', 'peel', .95),
  P('Croc Airlines', 'overdrive', 'Cleared for Take-off', 'petal', 'none', 'none', 'none', 'none', 'none', 'airliner', 1.2),
  P('Capybara', 'gravity', 'Inner Peace', 'petal', 'none', 'none', 'none', 'skis', 'none', 'spa', 1.25),
  P('Cappuccino', 'inferno', 'Boiling Point', 'none', 'none', 'thrust1', 'none', 'none', 'none', 'espresso', 1.05),
  P('Mega Duck', 'chaos', 'QUACKEN', 'petal', 'none', 'thrust2', 'none', 'none', 'none', 'duckwings', 1.0),
  P('Cat Loaf', 'phantom', 'Zoomies', 'petal', 'none', 'none', 'none', 'none', 'none', 'catpaws', .85),
  P('Glizzy', 'inferno', 'Grill Master', 'petal', 'none', 'thrust2', 'none', 'none', 'none', 'grill', 1.05),
  P('Moai', 'juggernaut', 'Stone Age', 'none', 'none', 'none', 'plow', 'armor', 'none', 'stonefists', 1.25),
  P('Toaster', 'tempest', 'Short Circuit', 'petal', 'none', 'none', 'none', 'coils', 'none', 'toast', 1.0),
]);
/* The order the car opens in (frame.js), and the colour of its own energy: a shade within its archetype's family. */
for (const [car, seq, hue] of [
  ['Andromeda', 'spiral', '#a06bff'], ['Caldera', 'heart', '#ff4a12'], ['Borealis', 'flanks', '#a8ffe6'], ['Quicksilver', 'tail', '#ffb060'], ['Phantom.exe', 'snap', '#b9d4ff'], ['Neon Ronin', 'snap', '#ff5f4a'], ['Glacier', 'nose', '#ff5a4a'], ['Hanami', 'heart', '#ffc4dc'], ['Midas Black', 'heart', '#ff7a2f'], ['Koi Empress', 'flanks', '#7f9bff'], ['Event Horizon', 'heart', '#8a5cff'], ['Tempest', 'spiral', '#5fbcff'],
  ['Cathedral', 'tail', '#9fd0ff'], ['Sandstorm', 'nose', '#ff6a2a'], ['Vento GT', 'tail', '#ff7a2a'], ['Kestrel R', 'flanks', '#ff9a3a'], ['Razor 80', 'nose', '#c9b4ff'], ['Axiom One', 'snap', '#9ab0ff'], ['Nocturne 24', 'nose', '#ff8a4a'], ['Dune Fox', 'flanks', '#ff4f2f'], ['Saltflat 37', 'tail', '#ff6420'], ['Boxline M', 'nose', '#ff6a1a'], ['Volt S', 'heart', '#6fe0ff'], ['Anything', 'snap', '#ffc23a'],
  ['Sigma GT', 'flanks', '#ff3b2f'], ['Sneaker Shark', 'nose', '#ff4a55'], ['Porcelain Throne', 'heart', '#7fb0ff'], ['Banana', 'spiral', '#ffd84a'], ['Croc Airlines', 'flanks', '#ff8f3a'], ['Capybara', 'heart', '#b08aff'], ['Cappuccino', 'tail', '#ff7a30'], ['Mega Duck', 'flanks', '#ffb82a'], ['Cat Loaf', 'nose', '#e0ccff'], ['Glizzy', 'tail', '#ff5226'], ['Moai', 'nose', '#ff5d38'], ['Toaster', 'heart', '#8fd4ff'],
]) Object.assign(PROFILES[car], { seq, hue });
/* The signature: what the outline of each car turns into (signature.js builds it from these numbers), in one line for the player, and the smaller sets it replaces. */
export const SIGNS = { overdrive: 'Velocity Ascension', juggernaut: 'Iron Colossus', phantom: 'Spectral Shift', tempest: 'Thunder Core', inferno: 'Hellforge', gravity: 'Event Horizon', chaos: 'Anomaly' };
for (const [car, line, sig, off = {}] of [
  ['Vento GT', 'Twin nacelles ride out over the haunches', { r: .17, l: 1.25, fins: 1 }, { tail: 'thrust1' }],
  ['Quicksilver', 'Two long needles lie down beside the tail', { r: .13, l: 1.75, x: .33, y: -.12, z: -.6, fins: 3 }, { side: 'none' }],
  ['Neon Ronin', 'Four stacked barrels, two over two', { r: .13, l: 1.1, stack: 1, roll: -.2 }, { tail: 'none', wing: 'none' }],
  ['Kestrel R', 'Finned engines sit wide like a hawk stooping', { r: .15, l: 1.15, x: .47, y: .08, fins: 2, roll: .35 }, { tail: 'thrust1', side: 'none' }],
  ['Nocturne 24', 'Flat ducted fans stretch the tail into a long tail racer', { r: .22, l: 1.35, flat: .55, y: 0, z: -.55 }, { tail: 'thrust1' }],
  ['Saltflat 37', 'Four boosters turn the streamliner into a rocket sled', { r: .15, l: 1.45, x: .3, y: -.05, z: -.45, stack: 1, fins: 1 }, { side: 'none' }],
  ['Croc Airlines', 'Afterburners lift out beside the tailplane', { r: .2, l: 1.3, x: .3, y: .25, z: .1, up: .08, fins: 1 }],
  ['Glacier', 'Jaws of ice teeth close into an icebreaker bow', { h: .6, teeth: 5, ice: 1, sweep: .42, y: .24, z: .12 }, { nose: 'none' }],
  ['Midas Black', 'A gilded portcullis locks shut over the nose', { h: .46, bars: 1, gold: 1, sweep: .2 }, { nose: 'none' }],
  ['Sandstorm', 'Two tusked shields meet in a desert ram', { h: .62, tusk: 1, sweep: .34, y: .24, z: .12 }, { nose: 'none' }],
  ['Dune Fox', 'A toothed scoop snaps together in front', { h: .5, teeth: 4, sweep: .5, w: .02, y: .24, z: .14 }, { nose: 'none' }],
  ['Sigma GT', 'A broad chin of plated armour squares the face', { h: .56, crest: 1, sweep: .12, w: .16 }, { nose: 'none' }],
  ['Sneaker Shark', 'Steel gill plates shut into a second jaw', { h: .4, teeth: 6, sweep: .55, y: -.08 }],
  ['Moai', 'Carved stone blocks assemble into a temple gate', { h: .7, stone: 1, crest: 1, sweep: .1 }, { nose: 'none' }],
  ['Borealis', 'Five ribs with rising crests trace a sail over the roof', { n: 5, from: .75, to: -1.35, crest: .3 }, { side: 'none' }],
  ['Phantom.exe', 'Three broad bands and swept blades fold the light away', { n: 3, from: .5, to: -1.2, w: .2, lift: .06, blades: .55, dihedral: .15 }],
  ['Hanami', 'Four slim ribs open like a paper lantern', { n: 4, from: .6, to: -1.1, w: .07, lift: .11 }],
  ['Razor 80', 'Two hard frames carry knife wings', { n: 2, from: .2, to: -1.0, w: .16, blades: .75, dihedral: .55 }, { side: 'none' }],
  ['Cat Loaf', 'Six thin ribs arch like a cat with a plan', { n: 6, from: 1.1, to: -1.3, w: .06, lift: .09, crest: .14 }],
  ['Tempest', 'Four forks lean in on a caged core', { head: 'fork', four: 1, h: .4 }, { wing: 'none' }],
  ['Cathedral', 'Bells on tall masts ring round the core', { head: 'bell', h: .6, high: .85 }],
  ['Volt S', 'Four charge bars plug the car into itself', { head: 'bar', four: 1, h: .22, high: .5 }, { top: 'none' }],
  ['Toaster', 'Two big coils arc across the slots', { head: 'coil', h: .5, high: .9 }],
  ['Caldera', 'A blown eight climbs out behind the cabin, pipes swept back', { at: 'deck', cyl: 4, top: 'blower', pipes: 4, step: .3, lean: 1, out: .6 }, { top: 'none', wing: 'none' }],
  ['Boxline M', 'Six open trumpets stand through the bonnet over side pipes', { at: 'hood', cyl: 3, top: 'stacks', pipes: 3, len: .42, lean: .9, out: 1.1, pz: -.35 }, { top: 'none' }],
  ['Cappuccino', 'A brass boiler rises between steam stacks', { at: 'deck', cyl: 2, top: 'boiler', ex: 'stack', pipes: 2, len: .5 }],
  ['Glizzy', 'A coal engine glows under four grill pipes', { at: 'deck', cyl: 3, top: 'coals', ex: 'stack', pipes: 4, len: .42, step: .35 }],
  ['Andromeda', 'Twin gyroscopes swing out over the rear wheels', { R: .32, cant: .35, speed: 1.4 }, { wing: 'none' }],
  ['Koi Empress', 'Brass gyroscopes turn low behind the wheels like fins', { R: .27, brass: 1, y: .7, x: .4, face: .5, speed: 1 }, { wing: 'blade' }],
  ['Event Horizon', 'Two great wheels line up around a black core', { at: 'over', R: .5, hole: 1, teeth: 16, gap: .62, speed: 1.1 }, { wing: 'none' }],
  ['Axiom One', 'Fast slim gyroscopes stand on the front wings', { at: 'front', R: .28, x: .36, speed: 3, teeth: 8 }],
  ['Porcelain Throne', 'White gyroscopes balance the seat', { at: 'front', R: .3, x: .26, z: .25, core: '#f2efe6', speed: 2 }],
  ['Capybara', 'Slow wooden wheels turn, nobody hurries', { at: 'over', R: .36, brass: 1, core: '#7a5230', gap: .5, z: .5, y: 1.3, speed: .5 }],
  ['Anything', 'A crane with a wrecking ball, for reasons', { odd: 'crane' }],
  ['Banana', 'A peel rotor and two clown horns', { odd: 'whirl' }],
  ['Mega Duck', 'A wind-up key, clockwork and a crown', { odd: 'windup' }],
]) Object.assign(PROFILES[car], { line, sig }, off);
/** Seconds of the whole transformation: spark, pressure, opening, lock (prof.t + .12), release. All between 1.2 and 1.8. */
export const LOCK = .77, stageTime = p => (p.t + .12) / LOCK;
/** Where a transformation of `all` seconds is after `since`: its stage, and k = how far the machine has opened (1 = locked). */
export const stageAt = (since, all) => { const q = since / all; return { step: q < .08 ? 'spark' : q < .22 ? 'press' : q < .58 ? 'open' : q < LOCK ? 'lock' : q < 1 ? 'free' : 'on', k: Math.max(q > .14 ? .001 : 0, Math.min(1, (q - .14) / (LOCK - .14))) }; };
export const profileOf = body => PROFILES[CARS[body]?.name] || PROFILES['Vento GT'];
export const archOf = body => ARCH[profileOf(body).arch];
export const ARCHES = A;
