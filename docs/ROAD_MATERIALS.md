# Roads

`src/world.js` (material), `src/roadWear.js` (wear map), `src/tyreMarks.js` (marks).

- **Wear map**, drawn once per map: darker driving lines, patches, cracks, sealed joints, oil spots, faded lines, manholes in towns. It repeats after 64 m, broken up by noise over long distances.
- **Water** collects in low spots and ruts first, then covers everything as rain gets stronger. It reflects the surroundings.
- **Night**: small reflecting studs along the lines.
- **Second road**: a loose surface of its own on every map.

## Tyre marks

For all cars. One ring of strips with a fixed size (3600, on phones 1400); the oldest go first. Marks need a slide, locked brakes or soft ground. None in the air.

| Ground | Mark | Stays | Sound |
|---|---|---|---|
| Tar | black rubber | 46 s | roll; hiss when wet |
| Metal | thin scuffs | 26 s | bright ring |
| Sand | ruts | 40 s | dull rush |
| Snow | ruts | 50 s | soft crunch |
| Gravel | furrows | 34 s | stones |
| Ice | white scratches | 30 s | high scrape |
| Water | dark line | 4 s | splash |

Dust, snow or mist rises to match, also when a car transforms.

**Not done:** separate stones or metal sparks for each ground.
