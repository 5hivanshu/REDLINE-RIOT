# Combat balance

Every number is in `src/riotProfiles.js`.

| Archetype | Engine | Top speed | Grip | Damage taken | Ram | Steering | Timed actions (second) |
|---|---|---|---|---|---|---|---|
| Overdrive | ×1.15 | ×1.08 | ×0.93 | ×1 | ×1.05 | ×1 | boost 1.1, boost 4.6 |
| Juggernaut | ×1.1 | ×1.05 | ×1 | ×0.55 | ×1.45 | ×0.72 | brace 1.4 |
| Phantom | ×1.12 | ×1.05 | ×1.06 | ×1.15 | ×1 | ×1.15 | phase 1, phase 3.6, phase 6.2 |
| Tempest | ×1.12 | ×1.05 | ×1 | ×1 | ×1.05 | ×1 | pulse 1.9, pulse 4.3, pulse 6.7 |
| Inferno | ×1.13 | ×1.06 | ×1 | ×1.05 | ×1.1 | ×1 | fire 1, fire 4.6 |
| Gravity | ×1.1 | ×1.05 | ×1.14 | ×0.9 | ×1.05 | ×1 | push 2.2, push 5.8 |
| Chaos | ×1.12 | ×1.05 | ×1 | ×1 | ×1.15 | ×1 | push 1.6, puddle 3.8, boost 5.8 |

Together with nitro and driver skills the engine stops at ×1.7, power at ×2.3 and top speed at ×1.12. Area attacks are announced by a ring 0.4 to 0.9 seconds before. A car that was just reset cannot be hurt for 1.8 seconds.

Points: takedown 500, revenge 250, double 400, triple 700, assist 150, stopping a car in Riot Mode 300.

## Damage

| Health | Stage | On the car |
|---|---|---|
| over 75 | 0 | dents where it was hit |
| 75 | 1 | panels hang and shake; one that was hit very hard comes off |
| 50 | 2 | panels come off sooner; smoke below 40 |
| 25 | 3 | almost any hit takes a panel, warning on screen, black smoke below 18 |
| 0 | wreck | panels and wheels fly, repaired on return |

![Damage](screens/p2-damage-stages.jpg)

At most 40 loose pieces exist at once. They are pictures only and never push a car.

## Checked with

`node tools/riots.mjs` runs seeded six-bot races on all arenas and reports impossible states: none were found. Whether it feels fair against people has not been tested.
