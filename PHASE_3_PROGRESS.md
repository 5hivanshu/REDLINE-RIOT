# Phase 3 progress

Branch: `feature/phase-3-multiplayer-mayhem` (from `main` a5e9d01). Not merged, not deployed.

## Done
- 3A start: assist reward shown from the rules (was a fixed "+300" next to a real 150); a friend leaving while wrecked no longer leaves a bot car with 0 health.
- Mode system in `src/modes/`, eight new modes, open-arena maths in `src/fields.js`, arena bots in `src/fieldBots.js`, 31 tests in `test/modes.test.js`.

## Decisions
- One machine (host) decides; state is plain data, sent whole twice a second and as numbered events. Match numbers keep old messages out.
- Arenas answer the same questions as a circuit, so car physics, skills and Riot Mode are shared, not copied.

## Next
Arena scenery, mode menu and lobby, spectator, HUD, results; then Transformations 2.0, audio, mobile, performance, reports.
