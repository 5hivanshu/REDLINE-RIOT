# Performance, Phase 3

Laptop with Intel Iris Xe graphics, **plugged in**, window 1280x720. Phase 2 and Phase 3 ran in the same browser, tab in front. Measured before the last balance and layout changes, which do not touch drawing.

## Same quality level (Medium), Azure Coast

Median time per picture, two or three runs each. Lower is better.

| Scene | Phase 2 | Phase 3 | Draw calls 2 | Draw calls 3 |
|---|---|---|---|---|
| Normal | 24.6, 24.6 ms | 24.9, 24.3 ms | 319 to 385 | 132 to 186 |
| Six cars in Riot Mode | 27.2, 24.9 ms | 26.0, 28.1 ms | 467 to 607 | 367 to 443 |
| Explosions | 25.1, 25.4 ms | 27.9, 25.1 ms | 398 to 502 | 309 to 487 |
| Neon Harbor | 25.1, 25.0, 24.8 ms | 25.3, 25.2, 27.5 ms | | |

Fewer draw calls and less processor work (5.2 to 6.3 ms down to 3.1 to 5.8 ms), but **the time per picture did not improve**: this graphics chip is limited by pixels, not by calls. Riot Mode with six cars and explosions are the same or up to 3 ms slower, within the noise between runs.

## Auto

| | Phase 2 coast | Phase 3 coast | Phase 3 Iron Pit | Phase 3 Neon Grid |
|---|---|---|---|---|
| Average pictures a second | 60.3 | 55.9 | 55.6 | 63.1 |
| 95 % faster than | 25.1 ms | 25.0 ms | 33.4 ms | 24.9 ms |
| 99 % faster than | 33.4 ms | 25.2 ms | 50.0 ms | 41.6 ms |
| Slowest 1 %, pictures a second | 20.8 | 22.8 | 19.1 | 20.9 |
| Pictures over 50 ms | 2 | 2 | 6 | 1 |
| Resolution Auto chose | 1261x709 | 1436x808 | | |

On the coast Phase 3 averages less than Phase 2, at a higher resolution and with fewer slow pictures. **The goal of a steady 60 is close, but not reached everywhere.**

## Loading

| | Phase 2 | Phase 3 |
|---|---|---|
| JavaScript to read | 5.59 MB | 1.48 MB |
| Download, compressed | 2,071 kB | about 1,628 kB (21 % less) |
| Physics engine | text inside the JavaScript | own file, tried again if the network fails |
| Race start on the coast | 1,585 ms | 2,753 ms, one measurement each |

The garage of the built game was ready after 2.8 s from the same laptop, not over the internet. **Race start looks slower than before.** Likely more shapes are prepared up front; the cause was not measured.

## Memory

| Test | Result |
|---|---|
| 10 restarts | 102 shapes and 44 textures, unchanged |
| 10 arena changes | shapes 175 to 178, textures 75 to 79 |
| 50 car changes | shapes 178 to 276 |
| 30 mode matches | shapes 310 to 387, growing ever slower; memory steady at 216 to 257 MB |

The growth is probably the store of cars already built; this was not proved.

## Not measured

Phones, battery with Phase 3 (Phase 2 on battery: 40 pictures a second in Auto), low-end laptops, separate graphics cards.

Repeat with `npm run bench`.
