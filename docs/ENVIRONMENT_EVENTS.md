# Track events and things that break

![Events](screens/p5-events.jpg) Recording: [rockslide](clips/p5-rockslide.webp)

`src/trackEvents.js` (plan and collision), `src/eventFx.js` (picture).

| Map | Event | Leaves behind |
|---|---|---|
| Azure Coast | Coastal Storm | water; **shuts** the second road |
| Red Canyon | Rockslide | rocks |
| Frost Peak | Avalanche | snow and ice blocks |
| Neon Harbor | Container Shift | two containers |
| San Francisco | Bridge Event | steel beams |
| Shinra District | Tram off the Rails | a tram |
| Cloudspine Pass | Mudslide | mud and rocks |
| Solar Wasteland | Tower Down | a turbine blade |

Rules, each with a test: first event after 30 s at the earliest; 5.5 s of warning (boards, rumble, text, voice "Keep left"); 1.3 s of falling; one half of the road always stays free; never two at once; not near jumps or tunnels; collision goes when the thing goes. Off under the mode options, and always off in the Ability Lab and career events.

The plan is the same on every machine, so a returning player only needs the race clock.

## Things that break

Cones, barrels and tyres fly away. **Wooden crates burst** above 29 km/h: collision off at once, splinters from the shared particle store. At most 112 loose things per map, all whole again in the next race. They weigh too little to decide a race, so each machine works them out for itself.

**Not done:** breaking fences, signs and plastic barriers. Battle arenas have no events.
