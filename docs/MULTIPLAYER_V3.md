# Multiplayer in Phase 5

Builds on [V2](MULTIPLAYER_V2.md).

## The failing test

"The host reloads the page" failed now and then. A new host looks for the old one through the room's door and could reach **its own** door, which it had just opened. It then took its own knock for another player and gave itself a second seat. Now a host closes a connection that carries its own key. Test: `test/rejoin.test.js`, in lobby, loading, race and results.

## What is shared, and how

| Thing | How |
|---|---|
| Weather, hour, events, second road | worked out by everybody from map, choice and match number |
| Clock | host sends it every 4 s; differences above 0.5 s are corrected |
| Return or new host | snapshot with the race clock, so weather and events come back by themselves |
| Skills, hits | numbered messages; doubled ones are ignored |
| Crates, cones | each machine for itself |
| Picture settings | cannot reach the race, tested |

## Accounts

The SQL in `supabase/migrations` was **read again, not run**: row rules on all seven tables, each player writes only own rows, friendships only through checked functions. New maps fit the existing rules for records. Needs a Supabase project: [setup](ONLINE_SETUP.md). World rankings stay off.

## Not tested

Two real computers in different networks with this version. Players with an older version should reload before joining: the maps differ.
