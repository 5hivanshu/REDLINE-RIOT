# Bug audit, Phase 4

Severity: high = wrong result, crash or lost match, medium = visibly wrong, low = small.

| # | Severity | Problem and how to see it | Cause | Fixed in | Check |
|---|---|---|---|---|---|
| 1 | high | The match ended for everybody when the host left | State lived only with the host | `net.js`, `race.js`, `modes/index.js` | rejoin.test, handover.test; real tabs: 16 s after the host's tab was killed the other one ran the race |
| 2 | high | A friend with a short network failure or a reload was out for good | No kept place | `net.js` holds the seat 30 s | rejoin.test; real tab reloaded mid-race got its car back |
| 3 | high | A slow loader could get the start signal twice or not at all | Sent to everybody, ready or not | `net.js` begin() | net.test, rejoin.test |
| 4 | medium | Quick "Host" then "Leave" left an open room behind | Library loaded later than the click | `net.js` lib() | net.test |
| 5 | high | Race start took up to 2.75 s | Next cars and shaders were built after the click | `main.js`: made ready while the garage is open | 0.24 s from the garage, see [performance](PHASE_4_PERFORMANCE.md) |
| 6 | medium | The first explosion of a match froze the picture | Its shaders were compiled at that moment | Warmed up beforehand | Watched, frame times |
| 7 | medium | Auto graphics left a laptop with regular stutters alone, because the usual picture was fast enough | Only the fastest five sixths counted | `fit.js` | fit.test; before and after in [performance](PHASE_4_PERFORMANCE.md) |
| 8 | medium | Bots rocked to and fro on one spot | "Stuck" was only recognised when standing still | `race.js` | `tools/soak.mjs` |
| 9 | medium | At the largest size, Drift covered the speedometer on phones | Fixed positions | `touch.js` fitHud | Five sizes, left and right hand, two control and two display sizes, simulated: no overlap |
| 10 | medium | Edges looked jagged on phones | No smoothing there | `fx.js`: twofold smoothing on phones that report 8 GB or more | **Not seen on a real phone** |
| 11 | medium | "Connection lost" stayed on the screen in a solo race after giving up the search for a room | Notice not taken away on leaving | `net.js` leave() | rejoin.test: giving up the search |
| 12 | medium | On phones the Collection hid the car and the items behind its categories | Layout made for desktops | `style.css`, `studio.js` | Seen at 740x360 |
| 13 | low | Sparks and embers were round dots | Drawn as points | `fx.js`: streaks as long as they fly | Seen |
| 14 | low | "No more than 1 hard hits" | Fixed text | `career.js` | career.test |
| 15 | low | "false" under the friends list | Empty part printed | `friends.js` | Seen |

## Searched for, not found

`node tools/soak.mjs` plays whole matches of all nine modes with 2 to 6 bots and looks ten times a second for impossible states: invalid numbers, cars starting inside each other, falling through the ground, lying on the roof or standing still for long, skills or Riot Mode while out, endless matches, matches ending twice, energy, health, nitro or Riot time beyond their limits. 174 minutes in the middle of Phase 4 and 27 minutes at the end: nothing found.

Automatic tests cover: laps driven backwards, ties, flips and landing sideways, recovery, modifiers after they end, Riot energy and stacking, abilities after elimination, team hits, friends leaving in the lobby, while loading and in the match, rematches, and nothing carried from one match to the next. Restarts, arena and car changes were counted for leaks, see [performance](PHASE_4_PERFORMANCE.md).

## Still open

| Severity | Problem |
|---|---|
| medium | No steady 60 pictures a second on Intel Iris Xe: 57 to 60 on average, some pictures take 25 to 50 ms. On battery about 32 |
| medium | When a host vanishes without a goodbye, about 16 s pass before the next one takes over. Shorter would throw out players with a short network failure |
| low | Records and levels among friends are reported by each player's own game and can be faked |
| unknown | Real phones, different networks, balance with people |
