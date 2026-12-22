# Transformations

All 36 vehicles change shape in Riot Mode. Panels are cut from the car's own body (`src/shell.js`), so paint, stickers and size stay as customised. The machinery that comes out is built in `src/transformation.js`, and every vehicle has one part no other has. Opening takes 0.8 to 1.3 seconds; it closes the same way when Riot Mode ends.

![Front](screens/p2-transform-front-1.jpg)
![Front, more cars](screens/p2-transform-front-2.jpg)
![Back](screens/p2-transform-back.jpg)

## Coverage

| Vehicle | Archetype | Riot Mode | Panels | Shared machinery | Only this car | Seconds |
|---|---|---|---|---|---|---|
| Andromeda | Gravity | Galactic Collapse | swing up and out | halo, thrust1, fangs, vanes | orrery | 1.15 |
| Caldera | Inferno | Pyroclasm | hinge back | split, thrust2, fangs, vents, stacks | magma | 1.05 |
| Borealis | Phantom | Polar Veil | slide apart | blade, thrust1, vanes, fin | curtain | 0.95 |
| Quicksilver | Overdrive | Mercury Burn | slide apart | thrust4, needle, skis, fin | aerospike | 0.85 |
| Phantom.exe | Phantom | Zero Day | swing up and out | blade, fangs, vanes | stealth | 0.9 |
| Neon Ronin | Overdrive | Iaido Rush | slide apart | split, thrust2, fangs, blades | katana | 0.85 |
| Glacier | Juggernaut | Avalanche | hinge back | plow, armor, rack | icebreaker | 1.25 |
| Hanami | Phantom | Falling Petals | swing up and out | dual, vanes | petals | 0.95 |
| Midas Black | Juggernaut | Gold Standard | hinge back | split, thrust2, plow, armor | crownplate | 1.2 |
| Koi Empress | Gravity | Undertow | swing up and out | halo, vanes, fin | koifins | 1.1 |
| Event Horizon | Gravity | Point of No Return | hinge back | halo, thrust2, vents | accretion | 1.25 |
| Tempest | Tempest | Perfect Storm | hinge back | dual, coils, mast | stormcage | 1.1 |
| Cathedral | Tempest | Judgement Bell | swing up and out | halo, fangs, coils | spires | 1.15 |
| Sandstorm | Juggernaut | Dust Devil | hinge back | thrust2, plow, armor, stacks | sandblaster | 1.2 |
| Vento GT | Overdrive | Redline Zero | hinge back | dual, thrust2, vents | ramair | 0.9 |
| Kestrel R | Overdrive | Mach Break | slide apart | split, thrust4, needle, blades | falcon | 0.8 |
| Razor 80 | Phantom | Neon Cut | swing up and out | blade, thrust1, fangs, blades | popups | 0.9 |
| Axiom One | Gravity | Axiom Shift | slide apart | dual, thrust1, skis | levitators | 1.05 |
| Nocturne 24 | Overdrive | Midnight Lap | slide apart | dual, thrust2, needle, vents, fin | nightlights | 0.95 |
| Dune Fox | Juggernaut | Pack Leader | hinge back | dual, plow, armor, rack | bullbar | 1.15 |
| Saltflat 37 | Overdrive | Land Speed Record | slide apart | thrust1, needle, skis | rocketcore | 1 |
| Boxline M | Inferno | Touge Fire | hinge back | dual, fangs, vents, stacks | velocity | 1 |
| Volt S | Tempest | Grid Failure | slide apart | split, coils, mast | battery | 1 |
| Anything | Chaos | Absolutely Anything | fixed body | thrust2, armor | boombox | 1 |
| Sigma GT | Juggernaut | Gigachad Protocol | hinge back | split, thrust2, plow, armor | flex | 1.2 |
| Sneaker Shark | Juggernaut | Feeding Frenzy | fold out | thrust2 | jaws | 1.05 |
| Porcelain Throne | Gravity | The Big Flush | fixed body | thrust1, plow | flush | 1.15 |
| Banana | Chaos | Banana Split | fold out | thrust1, skis | peel | 0.95 |
| Croc Airlines | Overdrive | Cleared for Take-off | fold out | none | airliner | 1.2 |
| Capybara | Gravity | Inner Peace | fold out | skis | spa | 1.25 |
| Cappuccino | Inferno | Boiling Point | fixed body | thrust1 | espresso | 1.05 |
| Mega Duck | Chaos | QUACKEN | fold out | thrust2 | duckwings | 1 |
| Cat Loaf | Phantom | Zoomies | fold out | none | catpaws | 0.85 |
| Glizzy | Inferno | Grill Master | fold out | thrust2 | grill | 1.05 |
| Moai | Juggernaut | Stone Age | fixed body | plow, armor | stonefists | 1.3 |
| Toaster | Tempest | Short Circuit | fold out | coils | toast | 1 |

Seen in the lab: all 36 from the front, about a third from the back. Anything, Porcelain Throne, Cappuccino and Moai keep a closed body, because cutting them left gaps; that last change was tested automatically and not looked at again.

## The preview page (development only)

Run `npm run dev` and open http://localhost:5173/tools/lab.html. Pick a car, open and close it, step through the damage stages, wreck and repair it. The page is not part of the finished build.

## Adding a car

Add a line to `PROFILES` in `src/riotProfiles.js` and one part to `OWN` in `src/transformation.js`. `test/transform.test.js` fails if a car has no profile, no part of its own, or parts that float or grow in number.
