# Testing, Phase 3

## Automatic

`npm test`: **131 of 131 pass**. New files: `modes`, `stage` and `setup`; additions to `net`, `replay` and `settings`. `npm run build` works.

| Area | What the new tests check |
|---|---|
| Modes | Rules and endings of all eight new modes, ties, team hits, nothing left behind by a rule change |
| Arenas | Ramps, upper levels, jumping off, nobody leaves |
| Rewards | The points shown are the points given |
| Online | Rules, ready, votes; old, doubled and foreign messages; friends leaving in lobby, while loading, in the match |
| Transformations | 1.2 to 1.8 s for all 36, the same at 30, 60 and 120 pictures a second, closed hulls |
| Settings | Old, broken and extreme values, movable controls stay on the screen |

## Played in the browser, on this laptop

| Check | Result |
|---|---|
| All eight new modes from start to result with bots | No errors. Hot Potato 91 s, Last Engine 97 s, Infection 41 s, Juggernaut 125 s, Elimination 105 s, Cops 43 s, Chaos Roulette to the finish, Grand Prix as an online cup |
| Three tabs in one room, Grand Prix | Same results and points on all; next race, leaving, refused join and host leaving as described in [multiplayer](MULTIPLAYER.md) |
| Two tabs, Infection and Hot Potato | Worked |
| All 36 cars through Riot Mode, its end and destruction in the lab | Every part returns |
| Mode window by keyboard | Enter, arrows, Tab and Escape work |
| Phone sizes 667x375, 740x360, 844x390, 915x412 and 1024x768 | No controls on top of each other; three fingers at once work; **simulated, not real phones** |
| Replay | Plays, angles, skip; saved video 6.5 s |
| Built game | Opens without errors |

## Not tested

- Real phones, iPhone Safari, tablets, gamepads
- Friends on different networks, more than three people at once
- Sound judged by a person's ear: it runs without errors, that is all that is known
- Balance with real players
- Weak laptops, battery with Phase 3

## Repeat it

```
npm test
npm run build
npm run bench
npm run resets
```

Transformation lab: `npm run dev`, then http://localhost:5173/tools/lab.html.
