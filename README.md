# Redline Riot

Arcade racing in the browser: built with Vite, three.js (picture), Rapier (physics) and PeerJS (online play).
Five arenas, customisable cars, six drivers with their own skills, up to six racers with friends or bots.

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
Details: [docs/TESTING.md](docs/TESTING.md).

## Playing together

One player presses "Host a race for friends" and shares the room code or link. The game itself runs on the host's computer, so the race ends when the host leaves.
To try it alone, open the game in two browser windows and join the room from the second.

## Reports

[Phase 2 report](docs/PHASE_2_REPORT.md), [Riot Mode](docs/RIOT_MODE.md), [transformations](docs/TRANSFORMATIONS.md), [Phase 1 report](docs/PHASE_1_REPORT.md), [progress](PHASE_1_PROGRESS.md)
