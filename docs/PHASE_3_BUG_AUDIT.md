# Bug audit, Phase 3

Severity: high = wrong result or crash, medium = visibly wrong, low = small.

| # | Severity | Problem and how to see it | Cause | Fixed in | Check |
|---|---|---|---|---|---|
| 1 | high | Assist showed +300 but gave 150 | Fixed text beside the real rule | `riotProfiles.js` POINTS is the only source | modes.test: the reward on screen is the reward in the rules |
| 2 | high | A friend leaving while wrecked left a bot with no health | Takeover kept the old health | race takeover | modes.test: a friend leaving while wrecked |
| 3 | high | Two cars out in the same moment could leave no winner in Last Engine Standing | Both counted as last | `modes/lastEngine.js` | modes.test: somebody always wins |
| 4 | high | Messages of an old match could reach the next one | No match number | `net.js` | net.test: messages of an earlier match reach nobody |
| 5 | high | Errors in the sound while watching others | Engine voice missing after changing car | `audio.js` | All modes played without errors |
| 6 | high | Infected cars won 16 of 16 bot rounds | Infection spread too fast | `modes/infection.js` | Survivors now win 4 of 12 |
| 7 | medium | The Juggernaut lost 14 of 16 | Too little armour | `modes/juggernaut.js` | Now won 7 of 12 |
| 8 | medium | Infection ranking wrong | Sorted by the wrong value | `modes/infection.js` | modes.test |
| 9 | medium | Cars wrecked themselves on arena walls | Wall damage made for race speed | race wall damage in arenas | Mode runs |
| 10 | medium | Cat Loaf and Capybara were see-through from behind | Hull without end caps | `cars.js` | stage.test: car hulls are closed at both ends |
| 11 | medium | Propellers, duck and cat tail in the wrong place | Moving parts were merged with still ones | car builder | Lab pictures |
| 12 | medium | "Move the controls" hidden under the pause window | Pause stayed open | `touch.js`, `menus.js` | Phone sizes in the browser |
| 13 | medium | Awards hidden behind the result buttons on phones | Buttons lay on top | `style.css` | Phone sizes in the browser |
| 14 | medium | Mode line over the pause button on small phones | Fixed positions | `style.css` | Measured at five sizes |
| 15 | medium | Big words covered the road while driving | One size for all calls | `main.js`, `style.css` | Seen in Juggernaut |
| 16 | low | "Being caught" stayed after the capture | Bar not cleared | `modes/copsAndRunners.js` | Code only |
| 17 | low | Name and status stuck together in the lobby | Missing layout rule | `style.css` | Seen |
| 18 | low | Mode name cut off in narrow windows | Mode line over the corner | `style.css` | Seen at 900x640 |
| 19 | low | Speedometer and skills overlapped in narrow windows | Fixed size | `style.css` | Seen at 900x640, measured at 780x600 |
| 20 | low | Lap number missing in Grand Prix on phones | Hidden with the arena rows | `style.css` | Seen |

## Looked at, nothing to fix

- **All 36 cars** through Riot Mode, its end, being destroyed in the middle and coming back: every part returns, no invalid numbers.
- **Physics rules** by automatic tests: broken bridge, landing sideways, laps driven backwards, ties at the finish, recovery without free metres, same handling at 30 to 144 pictures a second, archetypes leaving nothing behind.
- **Leaks**: see [performance](PHASE_3_PERFORMANCE.md).

## Still open

| Severity | Problem |
|---|---|
| low | Thin edges look jagged on phones, because smoothing is off there to save speed |
| low | At the largest control size, Drift touches the speedometer on low screens. The player can move it |
| known limit | The room closes when the host leaves, see [multiplayer](MULTIPLAYER.md) |
