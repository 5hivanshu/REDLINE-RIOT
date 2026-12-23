# Phase 5 testing

`npm test` runs everything. New files: `ability`, `abilityAudio`, `lab`, `perf`, `tyreMarks`, `weather`, `trackEvents`, `places`; more cases in `rejoin` and `fit`.

250 tests, all pass, run in groups (23 December 2026).

`npm run build`: works.

## Looked at in the browser

Without a window, real graphics chip: all ten skills, all eight events, all second roads, weather on several maps, Riot Mode in blizzard, rain, dust and storm, both arenas, crates. Phone sizes 667x375, 740x360, 844x390, 915x412 and 1024x768 with simulated touch: no overlap of the controls. **That is no test on a real phone.**

Checked once more in this phase only by automatic tests, not by eye: left-handed layout, largest and smallest controls, room with several people.

`node tools/shoot.mjs steps.json outdir [WxH] [touch]` takes such pictures.

## For a friend

Let somebody play who has not seen the game. Say nothing. Then ask:

- [ ] What did you just collect?
- [ ] What does it do, and which button uses it?
- [ ] Is it running now? How long does the shield last?
- [ ] Whom did you hit? Did it work? If not, why?
- [ ] Why did the car slide? Why did the engine stop?
- [ ] Did you see the warning before the rocks? Where did you have to drive?
- [ ] Did you see the second road?
- [ ] Which skills sound alike?
- [ ] Did anything stutter? On what device?

Nobody has done this yet.
