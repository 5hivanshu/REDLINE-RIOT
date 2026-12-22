# Phase 2 report

Riot Mode is the new heart of the game: drive and fight to fill a meter, press G, and the car opens up into a machine with its own way of fighting. Cars now lose real parts, takedowns and revenge count, and the best moment can be watched after the race. Normal racing costs the graphics chip no more than before.

| Part | Built | Seen in the browser | On real devices |
|---|---|---|---|
| Meter, activation, seven archetypes | yes | yes | this laptop |
| 36 transformations | yes | all from the front | this laptop |
| Damage and loose parts | yes | yes | this laptop |
| Takedowns, assists, revenge | yes | takedown yes, others by test | this laptop |
| Highlight | yes | yes | this laptop |
| Sounds and music layers | yes | runs, not judged by ear | no |
| Phone layout | yes | simulated | no |
| iPhone Safari | yes | simulated size only | no |
| Online | yes | two windows | one laptop |

![Clip](screens/p2-clip-frames.jpg)
![Highlight](screens/p2-highlight-frames.jpg)
![Results](screens/p2-results.jpg)
![Phone](screens/p2-phone-riot.jpg)
![Phone results](screens/p2-phone-results.jpg)

More: [Riot Mode](RIOT_MODE.md), [all 36 transformations](TRANSFORMATIONS.md), [balance](COMBAT_BALANCE.md), [performance](PHASE_2_PERFORMANCE.md), [testing](PHASE_2_TESTING.md).

## Known limits

- 60 pictures a second in Auto is not reached on this laptop on battery.
- On phones thin edges on cars look jagged, because edge smoothing is off there to save speed.
- Not tried on a real iPhone, not judged by ear, not played by six people.

## Start on Windows

Node.js 20 or newer, then in the project folder: `npm install`, `npm run dev`, open http://localhost:5173. Preview page for transformations: http://localhost:5173/tools/lab.html.
