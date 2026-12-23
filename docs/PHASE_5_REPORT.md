# Phase 5 report

Branch `feature/phase-5-living-worlds`. Merged into `main` on 23 December 2026. No new dependency.

## A. Summary

Skills can be told apart by eye and ear and say what they did. Roads are worn, get wet and keep tyre marks. There is weather, time of day, three new maps, a second road and an event on each race map. The fault behind the failing host test is fixed. **Not reached:** 40 fps in the slowest 1 % of frames in races.

## B. State of each part

| Part | State |
|---|---|
| 5A Bugs, host fault | Completed and verified |
| 5B Frame pacing, F8 | **Partially completed**: averages 59 to 60, 1 % low misses the goal |
| 5C, 5D Cores, cards, slot | Completed and verified |
| 5E Skills | Completed and verified by eye; sounds require hardware verification (ears) |
| 5F Ability Lab, hints | Completed and verified |
| 5G, 5H Road, tyre marks | Completed and verified; no separate stones or sparks for each ground |
| 5I, 5J Older maps, movement | **Partially completed**: landmarks and movement on all, not every item on the wish list |
| 5K Weather, hours | Completed and verified |
| 5L Breaking things, events | Events completed; breaking things **partially**: crates only |
| 5M Second roads | Completed; bots hardly use two of them |
| 5N Three maps | Completed and verified with bots |
| 5O Multiplayer | Completed in tests; different networks require hardware verification. Accounts require external configuration |
| 5P Phones | Requires hardware verification; only simulated |
| 5Q Sound, transformations in weather | Runs without errors; requires ears |
| 5R Tests | Completed |
| Blocked | nothing |
| Deferred | breaking fences and signs, events in battle arenas |

## C to K

- C, D. Bugs and the host fault: [audit](PHASE_5_BUG_AUDIT.md), [multiplayer](MULTIPLAYER_V3.md)
- E. [Performance](PHASE_5_PERFORMANCE.md)
- F. [Skills](ABILITY_VISUALS.md)
- G. [Roads](ROAD_MATERIALS.md)
- H. [Weather](WEATHER.md), [events](ENVIRONMENT_EVENTS.md), [second roads](DYNAMIC_ROUTES.md)
- I. [New maps](NEW_ENVIRONMENTS.md)
- J. [Multiplayer](MULTIPLAYER_V3.md)
- K. Phones: five sizes simulated, [testing](PHASE_5_TESTING.md)

## L, M. Tests and build

250 tests, all pass, run in groups (23 December 2026). Build works.

## N. Pictures and recordings

`docs/screens/p5-*.jpg`, `docs/clips/p5-rockslide.webp`, `docs/clips/p5-storm-riot.webp`. No recording of a change of host, a phone or a before-and-after of the road.

## O. Open

See the end of the [audit](PHASE_5_BUG_AUDIT.md).

## P. Commits

See [progress](PHASE_5_PROGRESS.md).

## Q. Try it on Windows

```
git fetch
git checkout feature/phase-5-living-worlds
npm install
npm run dev
```

Open http://localhost:5173, choose a map, and set weather, time and track events in the mode window. For two players open a second browser window. The Ability Lab is in the garage.
