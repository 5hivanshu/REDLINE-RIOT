# Redline Riot

Arcade racing in the browser: built with Vite, three.js (picture), Rapier (physics) and PeerJS (online play).
Eight circuits, two battle arenas, nine modes, 36 customisable cars that transform, six drivers with their own skills, up to six racers with friends or bots, and a career with five chapters.

![Garage](docs/screens/p4-garage.jpg)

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

## Weather, events, second roads

The mode window also sets weather, time of day and track events. Each circuit has a second road and an event that is announced before it blocks half the road. More: [weather](docs/WEATHER.md), [events](docs/ENVIRONMENT_EVENTS.md), [second roads](docs/DYNAMIC_ROUTES.md), [new maps](docs/NEW_ENVIRONMENTS.md), [skills](docs/ABILITY_VISUALS.md), [roads](docs/ROAD_MATERIALS.md). The Ability Lab in the garage explains every skill and lets you try it.

## Career, levels and looks

Career opens thirty events and five rivals. Every match gives XP for the player and for the car; levels, mastery, achievements and challenges bring 113 looks, none of which makes a car faster. All cars, modes and arenas are open from the start.
Progress is kept in the browser, without an account; Profile, Save makes a file of it. More: [career](docs/CAREER.md), [progression](docs/PROGRESSION.md), [saves](docs/SAVE_SYSTEM.md).

## Graphics

Settings, Graphics: Auto, Potato, Low, Medium, High, Ultra, plus a limit on pictures per second.
Auto starts from what the device can probably do and adjusts during the race. High and Ultra need a real graphics card.
Measured speeds are in [docs/PHASE_5_PERFORMANCE.md](docs/PHASE_5_PERFORMANCE.md).

## Tests and measuring

```
npm test
npm run resets
npm run bench
node tools/soak.mjs 1 7
```

`resets` runs seeded bot races on every arena and lists why cars were put back on the road. `bench` opens the game and measures it in your browser. `soak` plays matches of every mode and looks for impossible states.
Details: [docs/PHASE_5_TESTING.md](docs/PHASE_5_TESTING.md).

Transformation lab, only with `npm run dev`: http://localhost:5173/tools/lab.html.

## Playing together

One player presses "1v1 room" or "Group room", chooses how many people fit in (2 to 6) and shares the room code or link. The game itself runs on the host's computer; when the host leaves, the next player takes over.
To try it alone, open the game in two browser windows and join the room from the second. More: [docs/MULTIPLAYER_V3.md](docs/MULTIPLAYER_V3.md).

Accounts and a friends list are optional and off until you set them up: [docs/ONLINE_SETUP.md](docs/ONLINE_SETUP.md).

## Reports

[Phase 5 report](docs/PHASE_5_REPORT.md), [Phase 4 report](docs/PHASE_4_REPORT.md), [transformations V3](docs/TRANSFORMATIONS_V3.md), [camera](docs/CINEMATIC_DIRECTOR.md), [bug audit](docs/PHASE_4_BUG_AUDIT.md), [Phase 3 report](docs/PHASE_3_REPORT.md), [controls](docs/CONTROLS.md), [arenas](docs/BATTLE_ARENAS.md), [all 36 transformations](docs/TRANSFORMATIONS_V2.md), [Phase 2 report](docs/PHASE_2_REPORT.md), [Riot Mode](docs/RIOT_MODE.md), [transformations](docs/TRANSFORMATIONS.md), [Phase 1 report](docs/PHASE_1_REPORT.md), [progress](PHASE_1_PROGRESS.md)
