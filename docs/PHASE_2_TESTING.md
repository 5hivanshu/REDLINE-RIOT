# Testing, Phase 2

## Automatic: 92 tests, all pass

`npm test`. New in Phase 2: rules and online play of Riot Mode (21), transformations (4), panels (2), damage (3), replay (3), bridge reset and bots (2). None of the earlier tests was removed or weakened.

## Checked in a browser

- A whole flow with no errors in the console: garage, race, meter, activation, end of Riot Mode, takedown, results, highlight, skip, race again.
- One car of each archetype, together on all five arenas.
- Phone size 740x330 and 390x664 (simulated): Riot button by touch event, list of hits, results, highlight, upright notice.
- Two windows over the real matchmaking service: Riot Mode seen on both sides with the same time left; one player gone mid-race, a bot took over at once.
- Speed and memory: [PHASE_2_PERFORMANCE.md](PHASE_2_PERFORMANCE.md).

Takedowns online are covered by the automatic two-machine test only.

## iPhone and Safari

Changed: the picture is measured from the page itself, since Safari reports old sizes after turning; heights follow Safari's moving bars; the notch is kept clear; styles for iOS 15 to 16.1; pinch zoom and keyboard shift are handled; sound returns after a call; the game can be added to the home screen, which is the only way to full screen on an iPhone.

**Not tried on a real iPhone or in real Safari.** None was available.

## Not checked

Real phones, sound by ear, gamepads, more than two players in Phase 2, two different networks, a race of six people.
