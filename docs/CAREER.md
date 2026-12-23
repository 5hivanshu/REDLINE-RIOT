# Career: The Redline Circuit

Five chapters, 30 events, five rivals. Everything is in `src/career.js` as plain data. The first goal completes an event; the other two are worth a star each. Beating the rival at the end of a chapter opens the next.

![Career](screens/p4-career.jpg)

## 1. The Rookie

Learn the car. Then learn the others. Rival: **Mira Sandoval, "Metronome"** (Precision, drives Nocturne 24).

| Event | Name | Mode | Where | Goals | XP |
|---|---|---|---|---|---|
| 1-1 | Paperwork | Classic Race | coast | Finish the race; Finish in the top 3; Never get wrecked | 120 |
| 1-2 | Sideways Lesson | Classic Race | canyon | Finish in the top 3; Drift for 12 seconds; Bank a 1,500 point skill chain | 120 |
| 1-3 | No Paint Swapping | Classic Race | frost | At most 2 hard hits; Finish in the top 2; Overtake 3 rivals | 120 |
| 1-4 | Speed Trap | Classic Race | harbor | Reach 230 km/h; Win; Finish within 1:40 | 120 |
| 1-5 | Cut Below | Elimination | coast | Last for 45 seconds; Win; Never get wrecked | 120 |
| 1-6 | Metronome | Classic Race | coast | Finish ahead of the rival; Win; At most 1 hard hit | 300 |

## 2. Street War

Some people do not overtake. They go through. Rival: **Bruno Kask, "The Anvil"** (Heavy combat, drives Midas Black).

| Event | Name | Mode | Where | Goals | XP |
|---|---|---|---|---|---|
| 2-1 | Contact Sport | Classic Race | canyon | Take down a rival; Finish in the top 2; Deal 120 damage | 120 |
| 2-2 | Hot Hands | Hot Potato | pit | Hand the bomb over 2 times; Win; Last for 40 seconds | 120 |
| 2-3 | Delivery to the Ring | Last Engine Standing | pit | Finish in the top 3; Win; Take down 2 rivals | 120 |
| 2-4 | Fragile Cargo | Classic Race | bay | Never drop below 40 health; Finish in the top 2; Take nobody down | 150 |
| 2-5 | Hold the Line | Juggernaut | pit | Win; At least 2 team mates still driving at the end; Deal 90 damage | 160 |
| 2-6 | The Anvil | Last Engine Standing | pit | Finish ahead of the rival; Win; Take down 2 rivals | 350 |

## 3. Awakening

What is folded up in there? Rival: **Ines Okonjo, "Gambit"** (Strategist, drives Volt S).

| Event | Name | Mode | Where | Goals | XP |
|---|---|---|---|---|---|
| 3-1 | What Does This Button Do | Classic Race | harbor | Use Riot Mode; Win; Take someone down in Riot Mode | 120 |
| 3-2 | Velocity Trial | Classic Race | coast | Reach 290 km/h; Win; Use Riot Mode 2 times | 120 |
| 3-3 | Now You See Me | Classic Race | bay | Finish in the top 2; Take nobody down; At most 1 hard hit | 120 |
| 3-4 | Thunderstorm Warning | Last Engine Standing | neon | Use Riot Mode; Win; Take down 2 rivals | 120 |
| 3-5 | Getaway Driver | Cops vs Runners | neon | Get away; Last for 60 seconds; Never get wrecked | 170 |
| 3-6 | Gambit | Classic Race | frost | Finish ahead of the rival; Win; Never drop below 30 health | 400 |

## 4. Mayhem

The rules are more of a mood. Rival: **Pip Wobble, "Wobble"** (Chaos, drives Mega Duck).

| Event | Name | Mode | Where | Goals | XP |
|---|---|---|---|---|---|
| 4-1 | Flu Season | Infection | neon | Stay clean until the end; Never get wrecked; Last for 60 seconds | 120 |
| 4-2 | Spin the Wheel | Chaos Roulette | canyon | Finish in the top 2; Win; Overtake 4 rivals | 120 |
| 4-3 | Bigger Than You Remember | Juggernaut | pit | Win; Take down 5 rivals; Never drop below 25 health | 180 |
| 4-4 | Long Arm | Cops vs Runners | pit | Win; Catch 2 runners yourself; Never get wrecked | 120 |
| 4-5 | Absolutely No Physics Degree Required | Last Engine Standing | pit | Take down 2 rivals; Win; Take someone down in Riot Mode | 180 |
| 4-6 | Wobble | Elimination | canyon | Finish ahead of the rival; Win; Use Riot Mode 2 times | 450 |

## 5. The Final Redline

One name left on the board. Rival: **Sable Renn, "Redline Zero"** (Adaptive champion, drives Event Horizon).

| Event | Name | Mode | Where | Goals | XP |
|---|---|---|---|---|---|
| 5-1 | Invitation Only | Classic Race | coast | Win; Finish within 1:25; Never get wrecked | 120 |
| 5-2 | The Weight of Gold | Last Engine Standing | pit | Win; Take down 3 rivals; Never drop below 25 health | 200 |
| 5-3 | Out of Fuel, Out of Excuses | Classic Race | frost | Win without Riot Mode; At most 1 hard hit; Overtake 5 rivals | 200 |
| 5-4 | Last Light | Last Engine Standing | neon | Win; Take down 3 rivals; Take someone down in Riot Mode | 200 |
| 5-5 | The Circuit Cup | Grand Prix | canyon | Finish the cup ahead of the rival; Win the cup; Never get wrecked | 350 |
| 5-6 | The Final Redline | Classic Race | harbor | Finish ahead of the rival; Win; Take someone down in Riot Mode | 800 |

## Rules

- Any of the 36 cars may enter, except in five events made for one archetype. If yours does not fit, the organisers lend one.
- Rivals use the same cars and physics as you. They differ in how they think (`src/bots.js`): Metronome brakes cleanly and avoids contact, The Anvil seeks it, Gambit waits for chances, Wobble is reckless, Redline Zero changes with what works against you. No hidden speed.
- Events can be repeated. The event reward is paid once per goal; the normal match XP every time.
- Career is played alone. Everything else stays open from the first minute.

## Not known

The difficulty was tuned with bots and by the developer, not by players. The career was not played by hand from 1-1 to 5-6; events were started, judged and finished by tests and samples.
