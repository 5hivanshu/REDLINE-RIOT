# Phase 4 report

Branch `feature/phase-4-career-cinematic-evolution`. Merged into `main` and live since 23 December 2026. No new runtime dependency.

## Summary

The game now has a reason to come back: a career with five rivals, levels, mastery for every car and 113 looks to earn, none of which makes a car faster. Every car turns into its own machine, with a showcase film in the garage. A match survives its host. Races start at once. **Not reached: a steady 60 pictures a second on Intel Iris Xe.** Not checked: real phones and different networks.

![Garage](screens/p4-garage.jpg)

## State of each part

| Part | State |
|---|---|
| 4A Bugs | Completed and verified, open points in the [audit](PHASE_4_BUG_AUDIT.md) |
| 4B Performance | **Partially completed.** Race start and freezes better; averages 57 to 60, stutters remain. [Numbers](PHASE_4_PERFORMANCE.md) |
| 4C Transformations V3 | Completed and verified for 36 cars. [Table and pictures](TRANSFORMATIONS_V3.md) |
| Camera, archetype moments, showcase | Completed and verified. [Camera](CINEMATIC_DIRECTOR.md) |
| Sound for moving parts | Runs without errors; **needs somebody's ears** |
| Garage, views, compare, photo mode | Completed and verified; saved pictures not examined closely |
| 4F Saves | Completed and verified. [Saves](SAVE_SYSTEM.md) |
| 4F Accounts, 4N friends | **Requires external configuration.** Code and rules written, tested with a pretend server, SQL never run. [Setup](ONLINE_SETUP.md) |
| XP, mastery, looks, challenges, achievements, profile | Completed and verified by tests; pace not tried with players. [Progression](PROGRESSION.md) |
| Career and rivals | Completed; every event tested by its rules, not played through by a person. [Career](CAREER.md) |
| Leaderboards | Own records: completed. Among friends: requires external configuration. World ranking: deferred, because it could be faked without a game server |
| 4P Multiplayer | Implemented and verified on one laptop; **needs different networks**. [Multiplayer](MULTIPLAYER_V2.md) |
| 4Q Phones | Implemented, seen in simulated sizes; **needs real phones** |
| 4R Opening, final lap, finish | Completed and verified |
| 4S Photo mode | Completed, see above |

## Tests

183 of 183 pass, the build works, the finished build opens and races without errors. [Details and what was not tested](PHASE_4_TESTING.md).

## Try it on Windows

```
git fetch
git switch feature/phase-4-career-cinematic-evolution
npm install
npm run dev
```

Open http://localhost:5173, then:

1. Garage: **Showcase**, then Damage, Compare and Photo.
2. **Career**, 1-1 Paperwork. After the race look at the reward.
3. **Collection**: click a look, "Use it".
4. A race with Riot Mode: drift and hit rivals until the meter is full, then G.
5. Two windows side by side: host a race in one, join in the other, start, close the host's window. After up to about 16 s the other one goes on.
6. Settings: reduced motion, simple controls on a phone.

The live game is unchanged until this branch is merged.
