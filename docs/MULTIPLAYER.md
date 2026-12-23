# Multiplayer (Phase 3)

**Since Phase 4 the room survives its host, see [version 2](MULTIPLAYER_V2.md).** The parts below about the host leaving are out of date.

Friends connect directly to each other (WebRTC, through PeerJS). There is no game server: the game runs in the host's browser.

## For players

1. "1v1 room" (two people, no bots) or "Group room" opens a room with a code and an invite link. In the room the host chooses how many people fit in, 2 to 6; there are no bots unless the host adds some under "Change", and never more cars than that number. Only people with either can join.
2. The lobby shows everybody's name, car, connection and whether they are ready.
3. The host picks mode, arena, rules and bots. Guests can vote for a mode or a rematch.
4. After a match everybody stays in the same room.

## What happens when

| Situation | Result |
|---|---|
| A friend leaves in the middle | A bot takes over the car |
| Somebody joins during a match | "They're mid-race. Try again when it ends." |
| Somebody loads slowly | The others start; they drop in at the current moment |
| The host leaves | The match ends for all: "The host left, so the room closed." |
| Another game version | Refused with a message |

## How it stays the same everywhere

- The host alone decides bombs, infections, captures, eliminations and points.
- State goes out whole twice a second, and as numbered events in between. Old, doubled and foreign messages are ignored.
- Every match has a number. Messages of an earlier match reach nobody.
- Values from other players are checked before use.

## Limits

- **No host migration.** The match state lives only in the host's browser, and guests are connected to the host, not to each other. Moving it would need a new connection between all guests in the middle of a match.
- A host can cheat, because the host decides.
- Some strict company or mobile networks block direct connections. Then the game goes through its own relay by itself (`api/relay.js`, runs with the site on Vercel, region in `vercel.json`).
- The game asks PeerJS's free public service to introduce players. If that is down, rooms cannot open.

## Tested

Three browser tabs on one laptop, with real room codes: Grand Prix with two bots, the same results and points on all three, the next race together, leaving mid-race, a refused join and the host leaving. Two tabs: Infection, Hot Potato and voting. **Not tested:** different networks, real distance, more than three people.

To try it alone: open the game in two windows, not two tabs of one window, because browsers slow down hidden tabs.

![Lobby](screens/p3-lobby.jpg)
