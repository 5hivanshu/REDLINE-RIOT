# Phase 4 progress

Branch `feature/phase-4-career-cinematic-evolution`. Not merged, not deployed.

## Done
1. **Loading, bugs, frame drops.** Race start from the garage 2.75 s -> about 0.25 s (next grid, its cars and shaders are made ready while you look around). First blast of a match no longer freezes the picture. Thumb controls can no longer cover each other. Phones get the finer edge smoothing. Bots that rock to and fro on one spot are rescued. `tools/soak.mjs` plays whole matches of all modes and looks for impossible states.

2. **Saves, XP, mastery, challenges, career rules**, then career, collection and profile screens.
3. **Transformations V3** for 36 cars, showcase films, sound per moving part, garage views, damage and stage preview, comparing, photo mode.
4. **Earned looks on the car.**
5. **Multiplayer that outlives its host**: next player takes over, dropped friends keep their seat for 30 s, a reload finds its way back, quick messages.
6. **Race presentation**: opening with you and your rival, final lap, finish pictures, cups. **Phones**: displays make room for each other, simple controls.
7. **Optional accounts and friends**: code, SQL with row rules, environment template. Off unless configured. Never run against a real project.

8. **Played, inspected, measured, written down.** 183 tests pass. See `docs/PHASE_4_REPORT.md`.

## Now
Finished on this branch. Waiting for the decision to merge.

## Remaining, needs somebody else
- Real phones, friends in different networks, sounds by ear, balance with people.
- Accounts: a Supabase project and running the SQL once (`docs/ONLINE_SETUP.md`).

## Known problems
See "Still open" in `docs/PHASE_4_BUG_AUDIT.md`; numbers in `docs/PHASE_4_PERFORMANCE.md`.

## Decisions
- No new runtime dependency unless a part cannot be done without one.
- Everything a guest does works offline; accounts are an optional layer.
