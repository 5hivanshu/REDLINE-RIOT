# Performance

Machine: Windows 11 laptop, Intel Iris Xe (hardware drawing confirmed: ANGLE, Direct3D 11), 120 Hz screen.
Window 1280x720, development server, inside the Claude app's browser. Other programs were running, so two runs of the same version differ by about 5 fps.
Before = commit `3715c76`. After = this branch. Phones were only imitated by window size on this laptop; no real phone was measured.

## Before and after, Auto profile

| Arena | | fps | median ms | p95 ms | p99 ms | 1% low fps | frames over 50 ms |
|---|---|---|---|---|---|---|---|
| Azure Coast | before | 56.9 | 16.7 | 25.1 | 41.7 | 20.0 | 3 |
| Azure Coast | after, run 1 | 50.2 | 16.7 | 33.4 | 50.0 | 17.2 | 5 |
| Azure Coast | after, run 2 | 54.3 | 16.7 | 25.1 | 41.6 | 18.7 | 2 |
| San Francisco | before | 56.0 | 16.7 | 25.1 | 25.2 | 28.5 | 0 |
| San Francisco | after | 52.8 | 16.7 | 25.2 | 41.8 | 18.8 | 2 |

**Phase 1 did not raise the frame rate.** These runs are 2 to 7 fps lower than before. That is close to the run-to-run difference, so it is neither proven slower nor faster.
At the same picture size (1490x838, Azure Coast) both versions gave 37 to 42 fps.
What Phase 1 adds is choice: a weak laptop can now pick a lighter profile.

## Profiles, Azure Coast, after

| Profile | Picture | fps | 1% low fps | draw calls | triangles |
|---|---|---|---|---|---|
| Potato | 843x474 | 112.0 | 59.5 | 282 | 490 k |
| Low | 1115x627 | 80.8 | 44.6 | 309 | 487 k |
| Medium | 1490x838 | 41.0 | 15.7 | 456 | 1.41 M |
| High | 2149x1209 | 14.4 | 5.0 | 522 | 2.11 M |
| Ultra | 2560x1440 | 10.0 | 3.5 | 610 | 2.94 M |

High and Ultra are not playable on this laptop. The 30 fps limit drew exactly 30.0 pictures a second and the race clock kept its speed.

## Where the time goes

One Medium frame, San Francisco: about 24 ms in total, 5 ms of it on the processor (physics 0.4, drawing commands 3). The rest is the graphics chip, and it follows the number of pixels.
Switching off one item at a time (corner shading, bloom, shadows, scenery) saved 1 to 4 ms each. No single item is the culprit.

## Loading

| | Before | After |
|---|---|---|
| Time to garage | 2.8 to 3.4 s | 2.8 to 4.1 s |
| Main script, compressed | 2,011 kB | 1,993 kB |
| Online play script | inside the main script | separate, 31 kB, loaded when needed |

Race Now until the arena shows: 0.3 to 1.9 s after.

## Memory

| Check | Shapes on the graphics card | Textures |
|---|---|---|
| 15 restarts | 215 to 209 | 74, steady |
| 75 car changes | 252 to 242 | 79, steady |
| 20 arena changes | 155 after every round of five | 75, steady |

Leaks fixed: car shadow and glow planes, underbody trays, driver suit textures held by the shadow pass, and the barrel and tyre copies each arena left behind.

## Repeat it

`npm run bench` measures every arena and prints JSON. Add `&fixed` to the address to switch the automatic adjustment off when comparing two versions.
