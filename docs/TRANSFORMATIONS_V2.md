# Transformations 2.0

All 36 cars. Every one has its own panels, machinery, signature part, opening order, energy colour and time. The table is written from `src/riotProfiles.js`, where the values can be changed.

![Front, part 1](screens/p3-transform-front-1.jpg)
![Front, part 2](screens/p3-transform-front-2.jpg)
![Front, part 3](screens/p3-transform-front-3.jpg)
![Back, part 1](screens/p3-transform-back-1.jpg)
![Back, part 2](screens/p3-transform-back-2.jpg)
![Back, part 3](screens/p3-transform-back-3.jpg)

## Matrix

"Machinery" says where the parts sit on the car. "Total" is the whole transformation, from first spark to released.

| Car | Archetype | Name | Opening | Machinery | Signature part | Energy | Total |
|---|---|---|---|---|---|---|---|
| Andromeda | Gravity | Galactic Collapse | butterfly panels, round the car | nose: fangs, side: vanes, wing: halo, tail: thrust1 | orrery | #a06bff | 1.65 s |
| Caldera | Inferno | Pyroclasm | clamshell panels, middle first | nose: fangs, side: vents, top: stacks, wing: split, tail: thrust2 | magma | #ff4a12 | 1.52 s |
| Borealis | Phantom | Polar Veil | sliding panels, sides first | side: vanes, top: fin, wing: blade, tail: thrust1 | curtain | #a8ffe6 | 1.39 s |
| Quicksilver | Overdrive | Mercury Burn | sliding panels, rear first | nose: needle, side: skis, top: fin, tail: thrust4 | aerospike | #ffb060 | 1.26 s |
| Phantom.exe | Phantom | Zero Day | butterfly panels, all at once | nose: fangs, side: vanes, wing: blade | stealth | #b9d4ff | 1.32 s |
| Neon Ronin | Overdrive | Iaido Rush | sliding panels, all at once | nose: fangs, side: blades, wing: split, tail: thrust2 | katana | #ff5f4a | 1.26 s |
| Glacier | Juggernaut | Avalanche | clamshell panels, front first | nose: plow, side: armor, top: rack | icebreaker | #ff5a4a | 1.78 s |
| Hanami | Phantom | Falling Petals | butterfly panels, middle first | side: vanes, wing: dual | petals | #ffc4dc | 1.39 s |
| Midas Black | Juggernaut | Gold Standard | clamshell panels, middle first | nose: plow, side: armor, wing: split, tail: thrust2 | crownplate | #ff7a2f | 1.71 s |
| Koi Empress | Gravity | Undertow | butterfly panels, sides first | side: vanes, top: fin, wing: halo | koifins | #7f9bff | 1.58 s |
| Event Horizon | Gravity | Point of No Return | clamshell panels, middle first | side: vents, wing: halo, tail: thrust2 | accretion | #8a5cff | 1.78 s |
| Tempest | Tempest | Perfect Storm | clamshell panels, round the car | side: coils, top: mast, wing: dual | stormcage | #5fbcff | 1.58 s |
| Cathedral | Tempest | Judgement Bell | butterfly panels, rear first | nose: fangs, side: coils, wing: halo | spires | #9fd0ff | 1.65 s |
| Sandstorm | Juggernaut | Dust Devil | clamshell panels, front first | nose: plow, side: armor, top: stacks, tail: thrust2 | sandblaster | #ff6a2a | 1.71 s |
| Vento GT | Overdrive | Redline Zero | clamshell panels, rear first | side: vents, wing: dual, tail: thrust2 | ramair | #ff7a2a | 1.32 s |
| Kestrel R | Overdrive | Mach Break | sliding panels, sides first | nose: needle, side: blades, wing: split, tail: thrust4 | falcon | #ff9a3a | 1.19 s |
| Razor 80 | Phantom | Neon Cut | butterfly panels, front first | nose: fangs, side: blades, wing: blade, tail: thrust1 | popups | #c9b4ff | 1.32 s |
| Axiom One | Gravity | Axiom Shift | sliding panels, all at once | side: skis, wing: dual, tail: thrust1 | levitators | #9ab0ff | 1.52 s |
| Nocturne 24 | Overdrive | Midnight Lap | sliding panels, front first | nose: needle, side: vents, top: fin, wing: dual, tail: thrust2 | nightlights | #ff8a4a | 1.39 s |
| Dune Fox | Juggernaut | Pack Leader | clamshell panels, sides first | nose: plow, side: armor, top: rack, wing: dual | bullbar | #ff4f2f | 1.65 s |
| Saltflat 37 | Overdrive | Land Speed Record | sliding panels, rear first | nose: needle, side: skis, tail: thrust1 | rocketcore | #ff6420 | 1.45 s |
| Boxline M | Inferno | Touge Fire | clamshell panels, front first | nose: fangs, side: vents, top: stacks, wing: dual | velocity | #ff6a1a | 1.45 s |
| Volt S | Tempest | Grid Failure | sliding panels, middle first | side: coils, top: mast, wing: split | battery | #6fe0ff | 1.45 s |
| Anything | Chaos | Absolutely Anything | body stays whole, all at once | side: armor, tail: thrust2 | boombox | #ffc23a | 1.45 s |
| Sigma GT | Juggernaut | Gigachad Protocol | clamshell panels, sides first | nose: plow, side: armor, wing: split, tail: thrust2 | flex | #ff3b2f | 1.71 s |
| Sneaker Shark | Juggernaut | Feeding Frenzy | petal panels, front first | tail: thrust2 | jaws | #ff4a55 | 1.52 s |
| Porcelain Throne | Gravity | The Big Flush | body stays whole, middle first | nose: plow, tail: thrust1 | flush | #7fb0ff | 1.65 s |
| Banana | Chaos | Banana Split | petal panels, round the car | side: skis, tail: thrust1 | peel | #ffd84a | 1.39 s |
| Croc Airlines | Overdrive | Cleared for Take-off | petal panels, sides first | own part only | airliner | #ff8f3a | 1.71 s |
| Capybara | Gravity | Inner Peace | petal panels, middle first | side: skis | spa | #b08aff | 1.78 s |
| Cappuccino | Inferno | Boiling Point | body stays whole, rear first | tail: thrust1 | espresso | #ff7a30 | 1.52 s |
| Mega Duck | Chaos | QUACKEN | petal panels, sides first | tail: thrust2 | duckwings | #ffb82a | 1.45 s |
| Cat Loaf | Phantom | Zoomies | petal panels, front first | own part only | catpaws | #e0ccff | 1.26 s |
| Glizzy | Inferno | Grill Master | petal panels, rear first | tail: thrust2 | grill | #ff5226 | 1.52 s |
| Moai | Juggernaut | Stone Age | body stays whole, front first | nose: plow, side: armor | stonefists | #ff5d38 | 1.78 s |
| Toaster | Tempest | Short Circuit | petal panels, middle first | side: coils | toast | #8fd4ff | 1.45 s |

## What happens, in order

| Stage | Share of the time | What you see and hear |
|---|---|---|
| Spark | 0 to 8 % | Lights stutter, first crackle |
| Pressure | 8 to 22 % | Body squats, seams glow |
| Opening | 22 to 58 % | Panels move, arches, rams and rails push the machinery out |
| Lock | 58 to 77 % | Wheels move out, stance settles, parts click in |
| Release | 77 to 100 % | Energy bursts, engine changes voice |

![Sequence](screens/p3-transform-sequence.jpg)

## Archetypes

| Archetype | Theme | Stance | Voice |
|---|---|---|---|
| Overdrive | Velocity Ascension | low, wide rear | rising turbine |
| Juggernaut | Iron Colossus | raised, very wide wheels | three heavy hydraulic hits |
| Phantom | Spectral Shift | lowest, narrow | glassy falling notes |
| Tempest | Thunder Core | slightly raised | arcs over a growing hum |
| Inferno | Hellforge | low nose | roaring intake, crackle |
| Gravity | Event Horizon | floating high | falling bass |
| Chaos | Anomaly | nose up, uneven | jumping tones |

The voice also shifts with the car, so two cars of one archetype do not sound identical.

## Camera

Settings offer Competitive (the camera hardly moves), Cinematic (a short swing, only when the road is easy) and Reduced Motion (no swing, no shake).

## Custom cars and damage

- The machinery is built from the car's own size, paint and materials, so custom paint, width and height carry over.
- Damage stays visible in Riot Mode. A destroyed car hides the machinery at once.
- Checked in the lab for all 36 cars: after Riot Mode runs out, and after being destroyed in the middle of a transformation, every visible part is back in place. Seven cars have parts that always move, such as Andromeda's planets; those were checked apart.

## See it yourself

`npm run dev`, then http://localhost:5173/tools/lab.html: pick a car, a stage, damage, speed. The page is not part of the built game.
