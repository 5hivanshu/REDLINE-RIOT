# Performance, Phase 2

Laptop with Intel Iris Xe graphics, 1280x720 window, **on battery** (16 to 23 %) with other programs open. Both versions ran in turns in the same browser. Numbers are therefore lower than in [Phase 1](PERFORMANCE.md) and only the comparison counts.

"Frame" is the time to draw one picture until the graphics chip has finished, from the faster fifth of 50 pictures. `cost()` in `tools/bench.js` measures it.

## Normal racing, Medium

| Arena | Phase 1 | Phase 2 | Change |
|---|---|---|---|
| Neon Harbor, run 1 | 35.8 ms | 35.6 ms | -1 % |
| Neon Harbor, run 2 | 42.0 ms | 40.8 ms | -3 % |
| Azure Coast, run 1 | 38.6 ms | 37.3 ms | -3 % |
| Azure Coast, run 2 | 37.1 ms | 36.8 ms | -1 % |

The differences are smaller than the noise: normal racing costs the same as before. The goal was less than 10 % more.

## Heavy combat, Azure Coast, Medium

| Scene | Frame | Draw calls |
|---|---|---|
| Normal | 36.9 and 40.3 ms | 389 to 403 |
| Six cars in Riot Mode | 42.6 and 45.0 ms | 550 to 589 |
| Six in Riot Mode and three wrecks | 36.5 ms | 477 |

Before rivals' added parts stopped casting their own shadows, six in Riot Mode took 48.4 ms.

## All quality levels, Azure Coast

| Level | Normal | Six in Riot Mode |
|---|---|---|
| Potato | 18.8 ms | 20.7 ms |
| Low | 19.6 ms | 21.6 ms |
| Medium | 37 to 40 ms | 43 to 45 ms |
| High | 62.5 ms | 60.8 ms |
| Ultra | 89 ms | not measured |
| Auto | 40.5 pictures a second, median 25 ms | not measured |

**60 pictures a second in Auto was not reached on battery.** Phase 1 reached 50 to 54 on this laptop plugged in; that was not repeated for Phase 2.

## What was found and changed

- Reading depth in the final picture step is cheaper, and glow is made at a quarter of the size up to Medium.
- Auto now counts 57 pictures a second as smooth instead of 54.
- Shadows cost about 2.4 ms. Hiding the 14 heaviest pieces of scenery saves only 1.5 ms. Potato is hardly faster than Low. No single part is to blame: at this point the chip itself is the limit.
- Quality levels change the picture only. Rules, damage and timing are the same on all of them.

## Memory

Ten restarts: 372, 364, 364 geometries, 74 textures and 1974 scene objects throughout. Six replays in a row: 399 to 402 geometries, 79 textures, 2015 objects. Script memory grew from 181 to 267 MB over the ten restarts before the browser cleaned up; a long session was not measured.
