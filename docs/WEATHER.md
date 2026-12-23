# Weather and time of day

![Weather](screens/p5-weather.jpg)

`src/weather.js` (plain numbers), `src/skyFx.js` (rain, snow, sand, thunder), `world.climate()` (light, water, haze).

| Weather | Grip | Also |
|---|---|---|
| Clear, Windy, Overcast | 1 | wind pushes |
| Light rain | 0.95 | wet road |
| Heavy rain | 0.89 | |
| Thunderstorm | 0.87 | lightning |
| Fog | 0.98 | short sight |
| Snowfall | 0.92 | |
| Blizzard | 0.86 | wind |
| Dust storm | 0.93 | drag, wind |

Grip counts for braking and cornering, and for bots just as for players.

Choose "map" (as the map is), "random" (something that suits the map and comes on during the race) or a fixed one; the same for the hour, or "flow" to let time pass. Weather that suits each map is in `SKIES`.

**Online:** weather comes from the map, the choice, a number shared by the match, and the race clock. Nothing about rain drops is sent. The host sends its clock every 4 s; only differences above half a second are corrected.

**Lower graphics** halve the drops, never the grip. `test/places.test.js` checks that the race code loads nothing that knows about picture settings.

Lap records are kept separately for each kind of weather.
