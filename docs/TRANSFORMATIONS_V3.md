# Transformations V3

Version 2 put machinery on every car. Version 3 changes the outline: each archetype builds its own kind of machine out of the car, on telescopic links that start inside the body, and each car has its own version of it. The table is written from `src/riotProfiles.js`; the machines are built in `src/signature.js`.

![Front, part 1](screens/p4-transform-front-1.jpg)
![Front, part 2](screens/p4-transform-front-2.jpg)
![One car per archetype from the side: closed, 35 %, 70 %, open](screens/p4-transform-stages-side.jpg)
![From behind](screens/p4-transform-back.jpg)

## All 36 cars

"Total" is the time in a race, from the first spark to released.

| Car | Archetype | Name | What the outline becomes | Opening | Energy | Total |
|---|---|---|---|---|---|---|
| Andromeda | Gravity | Galactic Collapse | Twin gyroscopes swing out over the rear wheels | butterfly panels, round the car | #a06bff | 1.65 s |
| Caldera | Inferno | Pyroclasm | A blown eight climbs out behind the cabin, pipes swept back | clamshell, middle first | #ff4a12 | 1.52 s |
| Borealis | Phantom | Polar Veil | Five ribs with rising crests trace a sail over the roof | sliding panels, sides first | #a8ffe6 | 1.39 s |
| Quicksilver | Overdrive | Mercury Burn | Two long needles lie down beside the tail | sliding panels, rear first | #ffb060 | 1.26 s |
| Phantom.exe | Phantom | Zero Day | Three broad bands and swept blades fold the light away | butterfly panels, all at once | #b9d4ff | 1.32 s |
| Neon Ronin | Overdrive | Iaido Rush | Four stacked barrels, two over two | sliding panels, all at once | #ff5f4a | 1.26 s |
| Glacier | Juggernaut | Avalanche | Jaws of ice teeth close into an icebreaker bow | clamshell, front first | #ff5a4a | 1.78 s |
| Hanami | Phantom | Falling Petals | Four slim ribs open like a paper lantern | butterfly panels, middle first | #ffc4dc | 1.39 s |
| Midas Black | Juggernaut | Gold Standard | A gilded portcullis locks shut over the nose | clamshell, middle first | #ff7a2f | 1.71 s |
| Koi Empress | Gravity | Undertow | Brass gyroscopes turn low behind the wheels like fins | butterfly panels, sides first | #7f9bff | 1.58 s |
| Event Horizon | Gravity | Point of No Return | Two great wheels line up around a black core | clamshell, middle first | #8a5cff | 1.78 s |
| Tempest | Tempest | Perfect Storm | Four forks lean in on a caged core | clamshell, round the car | #5fbcff | 1.58 s |
| Cathedral | Tempest | Judgement Bell | Bells on tall masts ring round the core | butterfly panels, rear first | #9fd0ff | 1.65 s |
| Sandstorm | Juggernaut | Dust Devil | Two tusked shields meet in a desert ram | clamshell, front first | #ff6a2a | 1.71 s |
| Vento GT | Overdrive | Redline Zero | Twin nacelles ride out over the haunches | clamshell, rear first | #ff7a2a | 1.32 s |
| Kestrel R | Overdrive | Mach Break | Finned engines sit wide like a hawk stooping | sliding panels, sides first | #ff9a3a | 1.19 s |
| Razor 80 | Phantom | Neon Cut | Two hard frames carry knife wings | butterfly panels, front first | #c9b4ff | 1.32 s |
| Axiom One | Gravity | Axiom Shift | Fast slim gyroscopes stand on the front wings | sliding panels, all at once | #9ab0ff | 1.52 s |
| Nocturne 24 | Overdrive | Midnight Lap | Flat ducted fans stretch the tail into a long tail racer | sliding panels, front first | #ff8a4a | 1.39 s |
| Dune Fox | Juggernaut | Pack Leader | A toothed scoop snaps together in front | clamshell, sides first | #ff4f2f | 1.65 s |
| Saltflat 37 | Overdrive | Land Speed Record | Four boosters turn the streamliner into a rocket sled | sliding panels, rear first | #ff6420 | 1.45 s |
| Boxline M | Inferno | Touge Fire | Six open trumpets stand through the bonnet over side pipes | clamshell, front first | #ff6a1a | 1.45 s |
| Volt S | Tempest | Grid Failure | Four charge bars plug the car into itself | sliding panels, middle first | #6fe0ff | 1.45 s |
| Anything | Chaos | Absolutely Anything | A crane with a wrecking ball, for reasons | body stays whole, all at once | #ffc23a | 1.45 s |
| Sigma GT | Juggernaut | Gigachad Protocol | A broad chin of plated armour squares the face | clamshell, sides first | #ff3b2f | 1.71 s |
| Sneaker Shark | Juggernaut | Feeding Frenzy | Steel gill plates shut into a second jaw | petals, front first | #ff4a55 | 1.52 s |
| Porcelain Throne | Gravity | The Big Flush | White gyroscopes balance the seat | body stays whole, middle first | #7fb0ff | 1.65 s |
| Banana | Chaos | Banana Split | A peel rotor and two clown horns | petals, round the car | #ffd84a | 1.39 s |
| Croc Airlines | Overdrive | Cleared for Take-off | Afterburners lift out beside the tailplane | petals, sides first | #ff8f3a | 1.71 s |
| Capybara | Gravity | Inner Peace | Slow wooden wheels turn, nobody hurries | petals, middle first | #b08aff | 1.78 s |
| Cappuccino | Inferno | Boiling Point | A brass boiler rises between steam stacks | body stays whole, rear first | #ff7a30 | 1.52 s |
| Mega Duck | Chaos | QUACKEN | A wind-up key, clockwork and a crown | petals, sides first | #ffb82a | 1.45 s |
| Cat Loaf | Phantom | Zoomies | Six thin ribs arch like a cat with a plan | petals, front first | #e0ccff | 1.26 s |
| Glizzy | Inferno | Grill Master | A coal engine glows under four grill pipes | petals, rear first | #ff5226 | 1.52 s |
| Moai | Juggernaut | Stone Age | Carved stone blocks assemble into a temple gate | body stays whole, front first | #ff5d38 | 1.78 s |
| Toaster | Tempest | Short Circuit | Two big coils arc across the slots | petals, middle first | #8fd4ff | 1.45 s |

## Archetypes

| Archetype | Signature | Cars |
|---|---|---|
| Overdrive | Velocity Ascension | Quicksilver, Neon Ronin, Vento GT, Kestrel R, Nocturne 24, Saltflat 37, Croc Airlines |
| Juggernaut | Iron Colossus | Glacier, Midas Black, Sandstorm, Dune Fox, Sigma GT, Sneaker Shark, Moai |
| Phantom | Spectral Shift | Borealis, Phantom.exe, Hanami, Razor 80, Cat Loaf |
| Tempest | Thunder Core | Tempest, Cathedral, Volt S, Toaster |
| Inferno | Hellforge | Caldera, Boxline M, Cappuccino, Glizzy |
| Gravity | Event Horizon | Andromeda, Koi Empress, Event Horizon, Axiom One, Porcelain Throne, Capybara |
| Chaos | Anomaly | Anything, Banana, Mega Duck |

## Showcase film

"Showcase" in the garage plays six seconds in seven shots: silence, awakening, structure, core, lock, release, hero shot. It is the same machine as in the race, only told more slowly. Click or press a key to skip. With reduced motion it is one quiet camera without cuts.

Overdrive, Juggernaut, Phantom, Tempest:
![Film, part 1](screens/p4-transform-film-1.jpg)
Inferno, Gravity, Chaos:
![Film, part 2](screens/p4-transform-film-2.jpg)

## Checked

- Pictures of all 36 cars, open, from the front; seven stages of the film for one car of every archetype. Looked at by the developer of this change, not by players.
- Tests: links start inside the body, times between 1.2 and 1.8 s, the same at 30, 60 and 120 pictures a second, everything back in place afterwards.
- The parts are shapes made by code. They are detailed for a browser game, not film models.

Lab: `npm run dev`, then http://localhost:5173/tools/lab.html.
