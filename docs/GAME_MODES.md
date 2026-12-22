# Game modes

Pick one with the mode button in the garage. Arrow keys, Tab, Enter and Escape work there too. All modes play alone with bots or with friends.

| Mode | Where | Cars | Length | How to win |
|---|---|---|---|---|
| Classic Race | circuits | 1 to 6 | 3 laps | First over the line |
| Hot Potato | arenas | 2 to 6 | 1 to 2 min | Hit a rival to hand over the bomb. Whoever holds it at zero is out |
| Last Engine Standing | arenas | 2 to 6 | 2 to 3 min | One life, damage stays, the safe ring shrinks |
| Infection | arenas | 3 to 6 | up to 75 s | Stay untouched until time runs out, or infect everybody |
| Juggernaut | arenas | 2 to 6 | up to 3 min | One strong car against hunters with three lives each |
| Elimination | circuits | 2 to 6 | about 2 min | Every 20 seconds the last car goes out |
| Chaos Roulette | circuits | 1 to 6 | about 3 min | A race with a new rule every 20 seconds, 14 rules, announced 3 s ahead |
| Grand Prix | circuits | 1 to 6 | 3 or 5 races | 12, 9, 7, 5, 3 and 1 points |
| Cops vs Runners | arenas | 3 to 6 | up to 2 min | Cops box runners in; the exit opens after 40 s; half of the runners free wins |

The host can also set length, bots, bot level, pickups, Riot Mode, friendly fire and a random arena. The window shows only what the mode uses.

## Balance, bots only

| Mode | Result |
|---|---|
| Infection | Survivors won 4 of 12 (before tuning 0 of 16) |
| Juggernaut | Hunters won 5, the Juggernaut 7 of 12 (before: lost 14 of 16) |
| Cops vs Runners | Cops won 10 of 16 |

Bots are not people: with real players these shares will move. The numbers to change are at the top of each file.

## In the code

`src/modes/` has one file per mode. `index.js` holds the list and the shared base (time, events, results), `modifiers.js` the rules of Chaos Roulette. One machine, the host, decides everything. A new mode is one new file and one line in `index.js`.

![Mode window](screens/p3-mode-window.jpg)
![Hot Potato](screens/p3-hot-potato.jpg)
![Last Engine Standing](screens/p3-last-engine.jpg)
![Infection](screens/p3-infection.jpg)
![Juggernaut](screens/p3-juggernaut.jpg)
![Elimination](screens/p3-elimination.jpg)
![Chaos Roulette](screens/p3-chaos-roulette.jpg)
![Grand Prix](screens/p3-grand-prix.jpg)
![Cops vs Runners](screens/p3-cops-and-runners.jpg)
