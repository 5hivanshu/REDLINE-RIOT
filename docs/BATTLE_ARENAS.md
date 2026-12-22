# Battle arenas

Two open yards you can drive through in any direction and on more than one level. All shapes are built in code; no outside models were added for them.

| | Iron Pit | Neon Grid |
|---|---|---|
| Place | Scrapyard at sunset | Parking decks under the city |
| Middle | Raised yard with a crusher, four ramps up | Bridge between two decks |
| Levels | Ground and 3 m | Ground and 5 m |
| Jumps | Container bridges with a gap | Open deck edges |
| Cover | Container streets, scrap piles, cranes | Pillars, booths, barriers |
| Loose things | Barrels, tyres | Cones, barrels |

![Iron Pit](screens/p3-iron-pit.jpg)
![Neon Grid](screens/p3-neon-grid.jpg)

`src/fields.js` holds the layout as plain numbers. Physics, bots, map and scenery all read that one file, so what you see is what you hit. `src/battle.js` draws it, `src/fieldBots.js` drives in it.

Tests check that a car climbs a ramp, stands on the upper level and jumps off without falling through, and that nobody leaves the arena at any speed.
