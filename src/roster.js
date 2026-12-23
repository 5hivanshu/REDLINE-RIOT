// Every car, skill and signature ability as plain data. Stats 0-100; race.js turns them into forces.
export const CATS = ['Signature', 'Supercars', 'Track & rally', 'Street', 'Brainrot'];

export const SKILLS = {
  surge: { n: 'Nitro Surge', d: 'Huge burst of speed', c: '#ff7a1a', g: 'Speed', v: 'BOOST' }, missile: { n: 'Homing Missile', d: 'Hunts the car ahead', c: '#ff3b30', g: 'Attack', v: 'FIRE' },
  shield: { n: 'Shield', d: 'Blocks hits for 8 s', c: '#3fa9ff', g: 'Defence', v: 'ACTIVATE' }, shock: { n: 'Shockwave', d: 'Throws nearby cars away', c: '#ffd23f', g: 'Attack', v: 'RELEASE' },
  oil: { n: 'Oil Slick', d: 'Three slippery puddles behind you', c: '#9a86c9', g: 'Trap', v: 'DROP BEHIND' }, grapple: { n: 'Grapple', d: 'Yank yourself to the car ahead', c: '#5fe08a', g: 'Speed', v: 'PULL FORWARD' },
  ghost: { n: 'Ghost', d: 'Drive through everyone for 5 s', c: '#cfe6ff', g: 'Defence', v: 'PHASE OUT' }, repair: { n: 'Repair', d: 'Fixes all damage', c: '#4ade80', g: 'Repair', v: 'RESTORE HEALTH' },
  leap: { n: 'Leap', d: 'Jump over trouble', c: '#ffb86b', g: 'Speed', v: 'JUMP' }, emp: { n: 'EMP', d: 'Cuts the engines of everyone ahead', c: '#38d6ff', g: 'Attack', v: 'CUT ENGINES' },
  // Signature-only powers
  warp: { n: 'Warp', d: 'Teleport down the road', c: '#b98cff', g: 'Speed', v: 'WARP' }, rail: { n: 'Rail Grip', d: 'Corners as if on rails', c: '#e8ecf5', g: 'Speed', v: 'GRIP' },
  titan: { n: 'Titan', d: 'Triple weight. Nothing moves you', c: '#ff5a2b', g: 'Attack', v: 'GROW' }, well: { n: 'Gravity Well', d: 'Drags nearby rivals backwards', c: '#8a5cff', g: 'Attack', v: 'PULL BACK' },
  blaze: { n: 'Blaze Trail', d: 'Leaves burning road behind you', c: '#ff4d1f', g: 'Trap', v: 'BURN' },
};
export const PICKUPS = ['surge', 'missile', 'shield', 'shock', 'oil', 'grapple', 'ghost', 'repair', 'leap', 'emp'];

// sp top speed, ac acceleration, gr grip, ma mass/toughness; drive = share of power at the rear wheels
const c = (cat, name, base, [sp, ac, gr, ma], ab, abn, o = {}) => ({ cat, name, base, sp, ac, gr, ma, ab, abn, drive: 1, tw: {}, ...o });
const look = (finish, paint, accent, kit, glow, rim = '#15171a') => ({ finish, paint, accent, kit, glow, rim });
export const CARS = [
  c(0, 'Andromeda', 'concept', [88, 78, 74, 50], 'warp', 'Wormhole', { look: look(6, '#2a1260', '#c79bff', 4, '#7a4dff', '#c9b8ff'), line: 'A spiral galaxy under clear coat' }),
  c(0, 'Caldera', 'hyper', [92, 80, 66, 62], 'blaze', 'Eruption', { look: look(7, '#170b08', '#ff5a1a', 1, '#ff4a10', '#2a1a14'), line: 'Cooling lava, still glowing in the cracks' }),
  c(0, 'Borealis', 'endurance', [84, 74, 92, 40], 'ghost', 'Northern Light', { tw: { rail: 3 }, look: look(8, '#06161f', '#5dffc0', 2, '#38ffb0', '#0d2630'), line: 'Aurora curtains that drift with speed' }),
  c(0, 'Quicksilver', 'streamliner', [96, 66, 62, 55], 'surge', 'Mercury Rush', { tw: { tank: .35 }, look: look(9, '#dfe5ee', '#8ea2c0', 0, '#a8c8ff', '#c8ced8'), line: 'Liquid metal that never sits still' }),
  c(0, 'Phantom.exe', 'wedge', [82, 82, 78, 38], 'emp', 'Blackout', { tw: { ghost: 1.5 }, look: look(10, '#0b2a3a', '#4de8ff', 3, '#30d8ff', '#0a1c26'), line: 'A hologram that learned to corner' }),
  c(0, 'Neon Ronin', 'endurance', [86, 84, 80, 46], 'rail', 'Blade Line', { tw: { tank: .3 }, look: look(11, '#0a0b10', '#ff2f6d', 3, '#ff2f6d', '#1a1c22'), line: 'Live circuits, one cut at a time' }),
  c(0, 'Glacier', 'rally', [72, 80, 94, 72], 'shield', 'Permafrost', { tw: { rail: 3 }, look: look(12, '#9fd8f5', '#ffffff', 5, '#a0e4ff', '#e6f6ff'), line: 'Carved from one block of blue ice' }),
  c(0, 'Hanami', 'e30', [74, 78, 86, 44], 'leap', 'Petal Step', { tw: { ghost: 1.5 }, look: look(13, '#f7d9e0', '#d9486e', 2, '#ff9dbb', '#f3f0ea'), line: 'Cherry blossom over pearl' }),
  c(0, 'Midas Black', 'concept', [90, 76, 82, 52], 'titan', 'Golden Weight', { look: look(14, '#0c0c0e', '#e8b04a', 1, '#ffb84a', '#d9a441'), line: 'Forged carbon with real gold veins' }),
  c(0, 'Koi Empress', 'concept', [82, 76, 88, 48], 'grapple', 'Dragon Tail', { look: look(15, '#f4f1ea', '#e8461f', 0, '#ff7a4a', '#c8b48a'), line: 'Porcelain, ink and swimming scales' }),
  c(0, 'Event Horizon', 'hyper', [94, 72, 64, 78], 'well', 'Singularity', { look: look(16, '#000000', '#ffb15a', 4, '#ff9a3a', '#050505'), line: 'Light bends around it' }),
  c(0, 'Tempest', 'sedan', [80, 94, 76, 66], 'shock', 'Thunderclap', { look: look(17, '#1a2433', '#9fd0ff', 1, '#6fb6ff', '#20262f'), line: 'A thunderstorm trapped in the paint' }),
  c(0, 'Cathedral', 'wedge', [84, 80, 84, 42], 'repair', 'Benediction', { tw: { shield: 3 }, look: look(18, '#1b4fa8', '#ffc84a', 2, '#ffd98a', '#d9b45a'), line: 'Stained glass, lit from inside' }),
  c(0, 'Sandstorm', 'rally', [76, 82, 90, 80], 'oil', 'Quicksand', { tw: { rail: 2.5 }, look: look(19, '#c98a4b', '#3a2417', 5, '#ffb060', '#2b2018'), line: 'Damascus steel folded with dunes' }),
  c(1, 'Vento GT', 'hyper', [86, 80, 84, 50], 'surge', 'Redline', { tw: { rail: 2.5 }, look: look(0, '#b3121d', '#101114', 0, '#ff3b30', '#c3c9d1'), line: 'Mid-engine and beautifully balanced' }),
  c(1, 'Kestrel R', 'hyper', [95, 84, 70, 58], 'surge', 'Afterburn', { tw: { tank: .25 }, look: look(1, '#23272c', '#ff5a1a', 1, '#ff6a2a', '#b0793a'), line: 'Fastest thing here in a straight line' }),
  c(1, 'Razor 80', 'wedge', [84, 78, 80, 42], 'leap', 'Pop-up', { tw: { shield: 3 }, look: look(0, '#e9a800', '#141414', 1, '#ffd23f', '#d5d9de'), line: 'An eighties poster, sharpened' }),
  c(1, 'Axiom One', 'concept', [83, 88, 86, 48], 'shield', 'Aegis', { tw: { boost: 1 }, look: look(0, '#0b4a9c', '#cfd8e2', 0, '#4aa8ff', '#c9a25a'), line: 'Tomorrow\'s grand tourer' }),
  c(2, 'Nocturne 24', 'endurance', [88, 74, 97, 38], 'rail', 'Downforce', { look: look(0, '#f1efe8', '#0e3a8a', 0, '#5a9bff', '#c9a25a'), line: 'Built to corner for a whole day' }),
  c(2, 'Dune Fox', 'rally', [73, 84, 95, 70], 'leap', 'Hill Jump', { tw: { rail: 3 }, look: look(0, '#1d4fa0', '#f2c400', 0, '#ffd23f', '#e8e8e8'), drive: .5, line: 'Four driven wheels, loves dirt' }),
  c(2, 'Saltflat 37', 'streamliner', [98, 58, 56, 56], 'surge', 'Flat Out', { look: look(2, '#c9ced6', '#7a1a1a', 0, '#ffd9b0', '#8a8f98'), line: 'Slow to wake, impossible to catch' }),
  c(3, 'Boxline M', 'e30', [73, 80, 88, 46], 'rail', 'Touge Line', { tw: { shield: 2.5 }, look: look(0, '#e8e8e4', '#c4161c', 1, '#ffffff', '#c9a25a'), line: 'Light, square, sideways' }),
  c(3, 'Volt S', 'sedan', [79, 96, 78, 68], 'emp', 'Overload', { tw: { tank: .35 }, look: look(0, '#0e4a45', '#d9a860', 0, '#7ad0ff', '#c8a064'), drive: .5, line: 'Silent, heavy, brutally quick' }),
  ...[['Anything', 'shock', 'Vine Boom', { tank: .25 }], ['Sigma GT', 'titan', 'Sigma Mode', { tank: .25 }], ['Sneaker Shark', 'grapple', 'Chomp', { shield: 2.5 }], ['Porcelain Throne', 'oil', 'Overflow'], ['Banana', 'oil', 'Peel Out', { boost: .8 }], ['Croc Airlines', 'leap', 'Take-off', { tank: .3 }], ['Capybara', 'shield', 'Unbothered'], ['Cappuccino', 'surge', 'Double Shot', { shield: 2 }], ['Mega Duck', 'shock', 'QUACK', { boost: .8 }], ['Cat Loaf', 'ghost', 'Nine Lives', { hp: 25 }], ['Glizzy', 'surge', 'Extra Mustard', { hp: 20 }], ['Moai', 'titan', 'Stone Face', { shield: 2.5 }], ['Toaster', 'blaze', 'Burnt Toast', { tank: .25 }]]
    .map(([name, ab, abn, tw = {}], i) => c(4, name, i, [80 + (i * 7) % 13, 74 + (i * 5) % 15, 74 + (i * 11) % 17, 45 + (i * 13) % 40], ab, abn, { tw, look: look(i === 12 ? 2 : 0, ['#ff7a1a', '#ff4d1f', '#1f8bff', '#f4efe6', '#ffd21c', '#4f8f3a', '#a5713f', '#f4efe6', '#ffd21c', '#e8a04c', '#c8452b', '#8d8a86', '#d5dbe4'][i], '#ffb01f', 0, '#ff3d8b'), line: 'Yes, it is street legal' })),
];
// Seconds between uses. Tuned with tools/balance.mjs so that every ability is worth about the same in a race.
export const COOLDOWN = { surge: 20, shield: 20, ghost: 20, rail: 22, titan: 20, blaze: 23, well: 20, repair: 20, leap: 20, grapple: 20, shock: 24, emp: 18, oil: 18, warp: 34, missile: 20 };
const TWIST = { boost: 'a kick of speed', shield: 'a short shield', ghost: 'a moment as a ghost', rail: 'extra grip', tank: 'some nitro', hp: 'a small repair' };
/** What a car's own ability does, twist included. */
export const abilityText = c => { const t = Object.keys(c.tw).map(k => TWIST[k]); return SKILLS[c.ab].d + (t.length ? `, plus ${t.join(' and ')}` : ''); };

/** Drivers and their skills. perk values are read by race.js; how each one looks is in drivers.js, in the same order. */
export const DRIVERS = [
  { n: 'No driver', d: 'Tinted glass, no perk', perk: {} },
  { n: 'Modi Ji', d: 'Drift king: slides easier and earns more nitro', perk: { drift: 1.25 } },
  { n: 'Shah Ji', d: 'Iron wall: his car takes far less damage', perk: { tough: .72 } },
  { n: 'Bapu', d: 'Ahimsa: rivals\' slams and missiles lose half their force', perk: { calm: .5 } },
  { n: 'Bhaijaan', d: 'Full speed: higher top speed', perk: { top: 1.03 } },
  { n: 'Trump', d: 'Big launch: more pull off the line', perk: { acc: 1.04 } },
  { n: 'Putin', d: 'Ice cold: loses less grip on ice, water and sand', perk: { cold: .3 } },
];
