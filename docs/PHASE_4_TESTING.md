# Testing, Phase 4

## Automatic

`npm test`: **183 tests, all pass** (131 in Phase 3). `npm run build` works. New files:

| Area | File | What is checked |
|---|---|---|
| Saves, XP, mastery, challenges | progress | Old, broken, foreign and newer saves; two tabs; joining twice changes nothing; no XP for standing about; one match counts once |
| Career | career | All 30 events can be judged and reached, stars pay once |
| Looks | wear | Every earned part has a shape that fits on the car; none is without effect |
| Transformations | transform, showcase, stage | Links start inside the body, times, seven films |
| Online | net, rejoin, handover | New host after leaving, tab killed, network lost, reload; two hosts never stay; seat kept 30 s and only for its owner; all mode states survive the change; message limits |
| Network quality | rejoin | Change of host at 30, 80, 150 and 250 ms there and back, the last with bursts. **A simulated line, not a real one** |
| Accounts | online | Against a pretend server: sign-in, renewal, conflicts between two devices, no mixing of two accounts, secret keys refused |
| Opening and finish | ceremony | Order of shots, cameras above ground |

## In the browser, on this laptop

| Check | Result |
|---|---|
| Garage, career, collection, profile, friends, opening, results with cup | Seen at 1440x900, no console errors |
| Real rooms, two and three tabs | Host's tab killed: the other took over after 16 s (26 s before the waits were shortened), race and bots went on. Guest reloaded mid-race: own car back. Host reloaded in Hot Potato: other tab host, old host back as guest. Quick messages arrived |
| Phone sizes 667x375, 740x360, 844x390, 915x412, 1024x768 | No overlaps, left and right hand, normal and largest sizes. **Simulated window, not a phone** |
| Finished build | Opens as a new player, race starts, no errors, no missing files |
| Seven showcase films | Seen, one per archetype |
| Bots, all modes | 27 minutes at the end, 174 before: no impossible state |

## Not tested

- Real phones, iPhone Safari, tablets, gamepads
- Friends in different places or networks
- The accounts SQL on a real or local database: no database on this computer
- Google sign-in with Google
- Sounds judged by ear
- The career played through by a person; balance with people
- Pictures saved from photo mode, looked at closely; the film with reduced motion

## Repeat it

```
npm test
npm run build
node tools/soak.mjs 1 7
npm run bench
```
