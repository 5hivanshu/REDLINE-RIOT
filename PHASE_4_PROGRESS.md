# Phase 4 progress

Branch `feature/phase-4-career-cinematic-evolution`. Not merged, not deployed.

## Done
1. **Loading, bugs, frame drops.** Race start from the garage 2.75 s -> about 0.25 s (next grid, its cars and shaders are made ready while you look around). First blast of a match no longer freezes the picture. Thumb controls can no longer cover each other. Phones get the finer edge smoothing. Bots that rock to and fro on one spot are rescued. `tools/soak.mjs` plays whole matches of all modes and looks for impossible states.

## Now
2. Save system, XP, mastery, challenges, career rules.

## Decisions
- No new runtime dependency unless a part cannot be done without one.
- Everything a guest does works offline; accounts are an optional layer.
