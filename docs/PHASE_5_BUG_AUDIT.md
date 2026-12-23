# Phase 5 bug audit

| # | Severity | Problem | Cause | Fix | Check |
|---|---|---|---|---|---|
| 1 | high | A new host sometimes got a second seat | It reached its own newly opened door | `net.js` refuses its own key | rejoin.test, all phases |
| 2 | high | Uneven frames although the average was fine | Picture size was chosen by whole frame time, not by the graphics chip | chip timer, reserve, even rate: `perf.js`, `fit.js` | fit.test, perf.test, measured |
| 3 | medium | Heavy rain braked as short as dry | Brakes ignored grip | `race.js` | weather.test |
| 4 | medium | Bots drove into the island of the second road, always at the same spot | Turned in too late and too fast | `bots.js`: earlier line, 37 m/s limit, turn back in time | 14 seeded races per map: 12 cars stuck before, 4 after |
| 5 | medium | An event could have stopped the race with an error when it began | `kick` did not exist there | `main.js` | seen on all eight maps |
| 6 | medium | After a hidden tab, weather and events could run behind the room | Every machine kept its own clock | host clock | trackEvents.test |
| 7 | medium | Dust had no colour on the three new maps | Looked up by map name | by base map | seen |
| 8 | medium | Festival arches and loose things stood in the mouth of the second road | Placed before it existed | `festival.js`, `track.js` | seen |
| 9 | low | On phones up to 760 px wide the hint covered the lap | Too wide | `style.css` | 667x375 and 740x360, simulated |

Looked at without finding a fault: repeated rewards, carrying things from match to match, memory over 16 map changes, 16 minutes of `tools/soak.mjs` in all nine modes (without events).

## Still open

| Severity | Problem |
|---|---|
| medium | The slowest 1 % of frames in races are at 20 to 33 per second, goal was 40 |
| medium | About 16 s pass when a host vanishes without a goodbye |
| low | One seeded test (Red Canyon, sideways landing) failed twice when its whole file ran, and passed alone. 100 seeded races showed no roll-over, only cars stuck at the island (no. 4), so that is the likely cause. It has passed in every full run since that fix |
| low | Bots hardly use the second road in San Francisco and Neon Harbor |
| low | Big Riot text can cover skill cards in small windows |
| unknown | Real phones, different networks, sound by ear |
