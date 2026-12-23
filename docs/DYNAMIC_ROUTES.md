# Second roads

![Routes](screens/p5-routes.jpg)

| Map | Name | Part of the lap | Side |
|---|---|---|---|
| Azure Coast | Cliff Track | .510 to .618 | right |
| Red Canyon | Old Mine Cut | .680 to .797 | right |
| Frost Peak | Ski Run | .170 to .267 | left |
| Neon Harbor | Dock Cut | .800 to .907 | left |
| San Francisco | Service Lane | .320 to .409 | left |
| Shinra District | Arcade Alley | .710 to .788 | left |
| Cloudspine Pass | Forest Cut | .680 to .775 | left |
| Solar Wasteland | Salt Cut | .600 to .681 | left |

The barrier swings out by 9.2 m and an island keeps both roads apart. The second road shares the lap's own metres, so laps, places, recovery and checkpoints need no special case. It has less grip (0.88) and a petrol can, and at equal speed it is a little faster on every map (test in `test/trackEvents.test.js`).

It is shut by a gate until the first event opens it; on Azure Coast the storm shuts it. Without events it is open. The small map shows it in amber.

**Bots:** easy, medium and hard take it with a chance of 12, 28 and 42 %. In 14 seeded races per map, 0 of 84 bots used it in San Francisco and 1 of 84 in Neon Harbor: they turn back when the gap comes too fast. On the other maps 10 to 26 of 84 did.
