# Abilities: what you see and hear

![All ten](screens/p5-skills.jpg)

Pictures: `src/abilityFx.js`, `src/fx.js`, `src/cores.js`. Sounds: `src/abilityAudio.js`, made on the spot, no files. Display: `src/abilityHud.js`. Rules: `src/race.js`, `src/roster.js`.

## From the road to the button

1. **Ability Core**: a turning cage with three cards inside. After it is taken it folds up and comes back with a countdown ring.
2. **Three cards**: name, kind (Attack, Defence, Speed), one line of what it does, a bar for the time left. Keys 1 to 3 or a tap. If nobody picks, one is picked.
3. **Slot**: name, key, and whether it would work now: READY, no target, ACTIVE.
4. **Result**: "Direct hit", "Shield blocked it", "Reaches 2 rivals", "+60 HP".

Choice under Settings: Manual, Assisted (suggests one), Automatic (picks and uses).

| Skill | Seen | Heard at the start | Lasts |
|---|---|---|---|
| Nitro Surge | long flames, wider view | turbine winding up, then a push | 3.1 s |
| Homing Missile | body with fins, smoke trail, mark on the target, blast | lock click, launch hiss | until it hits |
| Shield | blue cells around the car, flash where it was hit | six rising glass notes, one per cell | 8 s |
| Shockwave | yellow ring over the ground, dust | short intake, deep hit | at once |
| Oil Slick | three dark, shining puddles | glugs | puddles 14 s |
| Grapple | cable and hook to the car ahead | shot, ratchet | up to 1.7 s |
| Ghost | see-through striped body | falling chord, air | 5 s |
| Repair | green light and sparks | wrench clicks, rising notes | at once, up to +60 |
| Leap | dust ring, springs | spring down, spring up | 1.6 s |
| EMP | violet arcs, lightning on the cars hit | charge, crackle, power down | engines cut 2.3 s |

Warp, Rail, Titan, Well and Blaze (car abilities) have their own start sounds. Timed ones also have an end sound.

## Cost

Effects share one particle store of fixed size; nothing is created during a race. The shaders are compiled before the start. A separate time per skill was **not** measured.

## Learning

Ability Lab in the garage: description of every skill and a practice run. Five hints, each shown once, during the first races.
