# Phase 3 progress

Branch: `feature/phase-3-multiplayer-mayhem` (from `main` a5e9d01). Not merged, not deployed.

**All stages are built.** 131 of 131 tests pass and the build works. State of each part: [docs/PHASE_3_REPORT.md](docs/PHASE_3_REPORT.md).

## Open
- Real phones, friends on different networks, listening to the sounds.
- Race start time (slower than Phase 2 in one measurement) and a steady 60 pictures a second.
- Jagged thin edges on phones.

## Decisions
- One machine (host) decides; state is plain data, sent whole twice a second and as numbered events. Match numbers keep old messages out.
- Arenas answer the same questions as a circuit, so car physics, skills and Riot Mode are shared, not copied.
- The match ends when the host leaves.
- Physics is its own file, so the page has less to read and a failed download is tried again.

## Next
A person decides about merging into `main`, which also puts it live.
