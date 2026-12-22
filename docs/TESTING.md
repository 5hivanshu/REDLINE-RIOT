# Testing

## Automatic

`npm test` runs 57 tests: handling, crashes, bots finishing every arena, race rules, recovery, equal handling at 30 to 144 pictures a second, saved settings, loading retries, automatic quality and online play over a pretend connection.
`npm run resets` runs five seeded six-bot races on each arena (about a minute). Same seed, same race.

Most useful regressions:
- Red Canyon seed 15838: fails without the anti-roll assist.
- A lost room member is noticed, ten rooms leave nothing behind, late loaders still join.
- Broken saved data is set aside and the game starts with defaults.

`a laptop at 25 ms` in the quality tests describes wanted behaviour only; the earlier version passes it too.

## Checked by hand in a browser (23 December 2026)

- Real key presses: gas to 129 km/h, brake to 26. The browser tool cannot hold a key, so key-up was held back by a script.
- Pause, resume, restart, back to garage with confirmation; changing a key, a key already in use, reset to defaults.
- Blocked car file: three tries, error screen, retry, way back. Five quick presses of Race now start one race.
- Phone layout at 740x360 and 375x740: no overlapping controls, several fingers at once (simulated), upright notice.
- Online over the real matchmaking service, three windows on one laptop: join, race, one guest gone mid-race (a bot took over), host leaving, rematch with two players, guest gone while loading, eleven rooms in a row.

## Not checked

- Real phones and tablets, touch by hand, notches, phone heat over time.
- Two different networks, slow or lossy lines, more than three players.
- Safari, Firefox, screen readers. Gamepads are not supported.
- Sound by ear.
