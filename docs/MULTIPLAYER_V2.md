# Multiplayer, version 2

Players connect directly to each other (WebRTC through PeerJS); one player's browser runs the match. New: **that player can go, and the match goes on.** Everything in [version 1](MULTIPLAYER.md) that is not mentioned here still holds.

## What happens when

| Situation | Result |
|---|---|
| The host leaves | The next in line, the one longest in the room, takes over. Nobody loads again |
| The host's tab dies or its network fails | The same, after the others have tried to reach it. Measured with two tabs: 16 s |
| A guest loses the network or reloads | A bot drives. For 30 s the seat is kept, and the player comes back into the same car |
| The old host comes back | As a guest, in its own car |
| Two players both think they are host | The one who is alone gives way |
| Somebody loads slowly | The others start; the late one joins at the current moment |
| Back after more than 30 s | The place is gone |
| Newcomers with the old code | The new host takes over the code as soon as the old one has let go of it |

## How

- Every guest gets the full state twice a second. The new host continues from it and from its own running simulation (`race.js` snapshot, restore, release; `modes/index.js` hand).
- Each player has a secret; the others only know its fingerprint. Without the secret nobody gets the seat. It keeps honest rooms in order and is not strong cryptography.
- The room counts how often it changed hands. Older hosts lose against newer ones.
- Quick messages: six ready-made lines, at most four in ten seconds per player, can be switched off in the settings. There is no free text.

## Limits

- The host decides and could cheat.
- Networks that block direct play: after 4 s the game goes through its own relay (`api/relay.js`, `server/pair.js`, `src/relay.js`). Vercel hangs up every 300 s; both dial again and unconfirmed messages are repeated, which can be felt for about a second. If the two reach different machines there, they dial again. The free plan has a monthly limit. `?relay` in the address skips direct play, for testing. `VITE_RELAY_URL` can add a TURN service instead.
- PeerJS's free public service introduces the players. If it is down, no new rooms and no return after a failure.
- Hidden tabs are slowed down by browsers. To try it alone, use two windows side by side.

## Tested

Simulated lines with 30, 80, 150 and 250 ms, the last with bursts; real rooms with two and three tabs on **one laptop**. **Not tested: different networks, real distance, phones, more than three people.**
