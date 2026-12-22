# Redline Riot

Arcade racing in the browser: built with Vite, three.js (picture), Rapier (physics) and PeerJS (online play).
Five circuits, two battle arenas, nine modes, 36 customisable cars that transform, six drivers with their own skills, up to six racers with friends or bots.

![Garage](docs/screens/garage.jpg)

## Start

Needs Node.js 20 or newer (checked with 24).

```
npm install
npm run dev
```

Open http://localhost:5173. For the finished version: `npm run build`, then `npm run preview`.

## Keys

W/S or arrows: gas and brake. A/D: steer. Space: drift. Shift: nitro. E: skill. Q: car ability. F: slam. G: Riot Mode when the meter is full. Esc: pause.
All of them can be changed under Settings, Controls. Phones get a steering wheel and pedals; hold the phone sideways. On an iPhone, Share and then Add to Home Screen gives full screen.

## Modes

The mode button in the garage opens all nine: Classic Race, Hot Potato, Last Engine Standing, Infection, Juggernaut, Elimination, Chaos Roulette, Grand Prix, Cops vs Runners. Each one plays alone with bots or with friends. Rules: [docs/GAME_MODES.md](docs/GAME_MODES.md).

## Graphics

Settings, Graphics: Auto, Potato, Low, Medium, High, Ultra, plus a limit on pictures per second.
Auto starts from what the device can probably do and adjusts during the race. High and Ultra need a real graphics card.
Measured speeds are in [docs/PERFORMANCE.md](docs/PERFORMANCE.md).

## Tests and measuring

```
npm test
npm run resets
npm run bench
```

`resets` runs seeded bot races on every arena and lists why cars were put back on the road. `bench` opens the game and measures it in your browser.
Details: [docs/PHASE_3_TESTING.md](docs/PHASE_3_TESTING.md).

Transformation lab, only with `npm run dev`: http://localhost:5173/tools/lab.html.

## Playing together

One player presses "Host a race for friends" and shares the room code or link. The game itself runs on the host's computer, so the race ends when the host leaves.
To try it alone, open the game in two browser windows and join the room from the second. More: [docs/MULTIPLAYER.md](docs/MULTIPLAYER.md).

## Reports

[Phase 3 report](docs/PHASE_3_REPORT.md), [controls](docs/CONTROLS.md), [arenas](docs/BATTLE_ARENAS.md), [all 36 transformations](docs/TRANSFORMATIONS_V2.md), [Phase 2 report](docs/PHASE_2_REPORT.md), [Riot Mode](docs/RIOT_MODE.md), [transformations](docs/TRANSFORMATIONS.md), [Phase 1 report](docs/PHASE_1_REPORT.md), [progress](PHASE_1_PROGRESS.md)
