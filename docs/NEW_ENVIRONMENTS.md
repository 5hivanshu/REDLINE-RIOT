# Three new maps

![New maps](screens/p5-new-maps.jpg)

| | Shinra District | Cloudspine Pass | Solar Wasteland |
|---|---|---|---|
| Idea | rainy city at night with an elevated section | mountain pass in autumn above the clouds | desert with wind farm and refinery |
| Landmark | Halo tower | pagoda on its rock | mirror tower |
| Moves | elevated trains, lanterns, signs | sea of cloud, waterfalls, leaves | turbines, flare |
| Weather | clear, rain, heavy rain, storm | clear, fog, rain, storm | clear, wind, dust |
| Event | tram | mudslide | falling turbine |
| Second road | Arcade Alley | Forest Cut | Salt Cut |

Each has its own course, heights, zones, pads, pickups, small map and card picture. Buildings, trees and the start area use parts that older maps also use.

Checked with bots: laps, all race modes for 90 s in bad weather (`test/places.test.js`), jumps, events, second road. Battle modes stay in the two arenas.

The five older race maps and both arenas also got landmarks and movement (`src/places.js`): lighthouse, village, boats; rock arch, mine train; cable car, chalets, northern lights; ship, crane, drones; gulls, helicopter.
