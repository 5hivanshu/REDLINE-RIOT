# Phase 1 report

Branch `feature/phase-1-stability-performance`. Not merged, not deployed. All cars, drivers, arenas and abilities are kept.

## What changed

- **Cars no longer roll over by themselves.** See the reset table.
- **Loading** has time limits, three tries, honest stage names, and an error screen with retry and a way back.
- **Settings**: six picture profiles that switch live, fps limit, separate volumes, camera and key settings.
- **Pause menu** with restart and back to garage, both asking first.
- **Memory** stays level after restarts, car changes and arena changes.
- **Online play** reports what it is doing, gives up after 15 seconds instead of hanging, shows ping, and hands a lost player's car to a bot.
- **Phones**: pause button, and menus that fit a short screen.

## Reset analysis

Five seeded races on each arena, two laps, six bots.

| Arena | Before | Reasons before | After | Reasons after |
|---|---|---|---|---|
| Red Canyon | 40 | 37 rolled over, 3 wrecked | 3 | 3 wrecked |
| Azure Coast | 16 | 15 rolled over, 1 wrecked | 1 | 1 wrecked |
| Neon Harbor | 13 | 8 rolled over, 5 wrecked | 3 | 3 wrecked |
| Frost Peak | 13 | 9 rolled over, 4 wrecked | 1 | 1 wrecked |
| San Francisco | 4 | 3 rolled over, 1 wrecked | 1 | 1 wrecked |
| **All** | **86** | 72 rolled over, 14 wrecked | **9** | 9 wrecked |

Cause: cars landed from a jump sideways at over 50 m/s with full counter-steer, and tyre grip tipped them over.
Fix: beyond about 6 degrees of roll the tyre force works against the tipping. Recovery now picks a clear spot, never ahead of where the car was.
Handling is unchanged: 0 to 100 km/h in 2.90 s, 100 to 0 in 16 m. All bots finished, none backwards.

## Limits

- The frame rate did not improve; see [PERFORMANCE.md](PERFORMANCE.md). Medium on the Iris Xe laptop runs at about 41 fps, Auto at 50 to 54.
- High and Ultra are not playable on that laptop.
- Bots got better recovery and stability only. Overtaking, defending and braking logic were not reworked.
- When a guest vanishes without a goodbye, it takes up to about 10 seconds in a race to notice, 20 in the lobby. If it happens during loading, the others wait up to 30 seconds.
- When the host leaves, the race ends for everyone.
- Phones that pick High or Ultra reload the page once.
- Compressed graphics textures (KTX2) were left out: pixels are the limit, not texture memory.
- Not tested: see [TESTING.md](TESTING.md).

## Pictures

![Garage](screens/garage.jpg)
![Lobby](screens/lobby.jpg)
![Results](screens/results.jpg)
![Phone race](screens/phone-race.jpg)
![Phone pause](screens/phone-pause.jpg)
![Phone key settings](screens/phone-controls.jpg)
