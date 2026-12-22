# Phase 3 report

The game is now a party: eight new modes, two battle arenas, deeper transformations for all 36 cars, a proper lobby, a phone layout you can move, and a better replay. Everything from Phases 1 and 2 is still there.

## State of each part

| Part | State |
|---|---|
| Bug audit and fixes | Completed and verified; two small visual points open |
| Eight modes, bots in them | Completed and verified with bots |
| Iron Pit, Neon Grid | Completed and verified |
| 36 transformations, camera choice | Completed and verified by eye and in the lab |
| Sound per archetype, damaged engines | Implemented but requires a person to listen |
| Mode window, lobby, results, watching | Completed and verified |
| Online play | Implemented but requires additional verification on different networks; three tabs on one laptop worked |
| Phone layout | Implemented but requires additional hardware verification |
| Replay with angles and saving | Completed and verified on this laptop |
| Performance | Partially completed: download 21 % smaller, half the draw calls; steady 60 not reached everywhere |
| Host migration | Deferred, reason in [multiplayer](MULTIPLAYER.md) |

## Known limits

- Auto averages 56 to 63 pictures a second on this laptop, plugged in. Single slow pictures remain.
- Starting a race measured slower than in Phase 2 (2.8 s against 1.6 s, one measurement each).
- When the host leaves, the match ends for everybody.
- Balance was tuned with bots only.

## Details

[Bugs](PHASE_3_BUG_AUDIT.md), [performance](PHASE_3_PERFORMANCE.md), [testing](PHASE_3_TESTING.md), [transformations](TRANSFORMATIONS_V2.md), [modes](GAME_MODES.md), [arenas](BATTLE_ARENAS.md), [multiplayer](MULTIPLAYER.md), [controls](CONTROLS.md).

![Lobby](screens/p3-lobby.jpg)
![Results on a phone size](screens/p3-phone-results.jpg)
![Replay on a phone size](screens/p3-phone-replay.jpg)

## Start on Windows

Node.js 20 or newer, then in the project folder: `npm install`, `npm run dev`, open http://localhost:5173.
