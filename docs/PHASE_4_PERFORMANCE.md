# Performance, Phase 4

One laptop, Intel Iris Xe, 1440x900 window at twofold density, picture quality Auto, six cars, the game's own bot driving, 15 to 18 s a run. The Phase 3 numbers come from its own report: **1280x720 window**, so the comparison is only rough. Every value is one run unless it says otherwise; runs differ by a few pictures a second.

## Plugged in

| | Phase 3 | Phase 4, before the change to Auto | Phase 4, now |
|---|---|---|---|
| Azure Coast, average | 55.9 | 57.1 | 57.3 |
| ... median, 95 %, 99 % (ms) | , 25.0, 25.2 | 16.7, 25.1, 50.0 | 16.7, 25.0, 41.7 |
| ... slowest 1 % | 22.8 | 19.2 | 19.0 |
| ... over 50 ms | 2 | 7 | 5 |
| Iron Pit, average | 55.6 | 55.8 | 58.4 |
| ... median, 95 %, 99 % (ms) | , 33.4, 50.0 | 16.7, 25.1, 33.4 | 16.7, 25.0, 33.3 |
| ... slowest 1 % | 19.1 | 20.9 | 22.6 |
| ... over 50 ms | 6 | 2 | 3 |
| Neon Grid, average | 63.1 | 56.3 | 59.8 |
| ... median, 95 %, 99 % (ms) | , 24.9, 41.6 | 16.7, 33.2, 50.1 | 16.7, 25.0, 25.1 |
| ... slowest 1 % | 20.9 | 16.8 | 29.9 |
| ... over 50 ms | 1 | 9 | 1 |
| Drawn at | up to 1436x808 | 1224x765 to 1283x802 | 1224x765 |

**The goals of a steady 60, and never under 30, were not reached.** The average is about where Phase 3 was, with more on the screen (new machines, looks, streaks). The coast still has a few pictures over 50 ms.

## On battery (8 %, the laptop saves power)

| | Average | Slowest 1 % | 95 % | Over 50 ms |
|---|---|---|---|---|
| Azure Coast | 33.7 | 8.7 | 33.6 ms | 9 |
| Neon Grid | 31.2 | 11.4 | 50.0 ms | 13 |

## What costs the time

| Part of a picture | Processor |
|---|---|
| Physics, bots and rules | 0.6 ms |
| Handing the picture to the graphics chip | 3.7 ms |

Stutters come in groups in which the processor waits up to 45 ms for the graphics chip. The chip works at its limit, so anything extra tips it over. Single effects cost little: shock wave +4 ms, warp +2, electric pulse +3, all others 0 to 1 ms on top of 24. That is why Auto now also counts stutters and lowers sharpness earlier.

Median draw calls 419 to 452, triangles 1.4 to 1.5 million.

## Loading

| | Phase 3 | Phase 4 |
|---|---|---|
| Race start, arena already on display | 2,753 ms | 241 and 450 ms |
| Race start directly after changing the arena | not measured | 0.9 to 2.3 s, new arena and cars still being prepared |
| Garage ready, development server | not measured | 2.9 s |
| Garage ready, finished build, from the same laptop | 2.8 s | 3.1 s, new browser storage |
| Loaded until a few seconds after the garage | not listed | 9.9 MB in 66 files, none missing |
| JavaScript and CSS, compressed | not listed separately | 542 kB without the physics engine |

## Memory

| Test | Shapes | Textures | Memory |
|---|---|---|---|
| 10 restarts | 303 to 302 (after the 5th) | 83 | 240 MB, steady |
| 10 arena changes | 247 to 250 | 83 to 85 | 211 to 241 MB, no trend |
| 50 car changes | 250, 363, 373 | 85 to 90 | 234, 265, 282 MB |

Changing cars fills a store of built cars that levels off. Long sessions of hours were not measured.

## Not measured

Real phones, other graphics chips, time on the graphics chip itself, download over the internet, the exact battery drain.

Repeat: `npm run bench`, with the window in front.
