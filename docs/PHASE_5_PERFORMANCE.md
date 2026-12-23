# Phase 5 performance

Intel Iris Xe, Windows 11, window 1280x720, picture on Auto, six bots, development build. "1 % low" is the average of the slowest hundredth, in frames per second.

## Before and after

| Map | Before: fps / 1 % low | After: fps / 1 % low | How |
|---|---|---|---|
| Azure Coast | 58.7 / 20.8 | 60.5 / 31.9 and 59.8 / 25.5 before the new content, 59.6 / 20.7 with it | app browser |
| Iron Pit | 58.4 / 21.5 | 59.7 / 37.3 | after: browser without window |
| Neon Grid | 59.8 / 29.9 (Phase 4) | 60.0 / 58.7 | after: browser without window |
| Shinra District | new | 59.4 / 28.6 and 59.0 / 20.0 | app browser |
| Cloudspine Pass | new | 59.6 / 33.3 and 59.1 / 27.3 | app browser |

**The price:** Auto now settles at 1088x612 instead of 1322x744 on this chip, sharpened. The new content costs about 5 % (Coast, same method: 44 before the road work, 42 after).

**Not reached:** a 1 % low of 40 in races.

## Slower runs, not left out

- One Cloudspine run held 30 fps: the chip needed 21 ms for a picture that took 12 ms in the runs after it. Probably heat or power saving. Auto then keeps an even 30.
- Browser without window while another copy of the game was open: 33 to 44 fps, old and new version alike.
- Last runs: Coast 34.9 to 36.7, Solar Wasteland 35.8 to 38.5, Shinra 36.8, Cloudspine 30. The laptop was on battery when checked shortly afterwards, so these are probably battery values. Solar Wasteland has no valid measurement on mains power.

## Memory

16 map changes over all eight maps: 188 to 196 shapes, 78 to 79 textures, 96 to 106 MB. Shader programs level off (308, 334, 335).

## Limits

Tyre marks 3600 strips (phones 1400), loose things 112, one particle store of fixed size.

F8 during a race shows chip, computer and physics time and the reason for each slow frame. No real phone was measured.
