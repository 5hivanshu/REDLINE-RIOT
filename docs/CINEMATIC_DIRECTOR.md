# Camera direction

| Moment | What happens | Where |
|---|---|---|
| Before the race | Place, then you, then the one to beat (in the career your rival), then the grid. 6 s, Enter skips | `src/ceremony.js` |
| Riot Mode while driving | The camera may swing beside the car for the transformation | `src/director.js` |
| Final lap | A call and a sound, the camera stays | `src/main.js` |
| Finish | Seen from ahead of the line, then round the car; results after 4.2 s, a cup for the first three | `src/ceremony.js` |
| Garage | Six second showcase film, views of front, side, rear, wheel and engine | `src/showcase.js`, `src/studio.js` |

![Opening](screens/p4-intro.jpg)
![Results](screens/p4-results.jpg)

## Driving comes first

The swing in Riot Mode is decided at the moment of pressing. It is smaller or left out in a corner, before the broken bridge, near a wall, next to other cars, in the air, off the road, in a slide, just after a hit, and when it happened less than 25 s ago. If one of these begins during the swing, the camera goes back at once. Steering never changes.

## Settings

| Choice | Effect |
|---|---|
| Cinematic | Swing when the road is easy |
| Competitive | Stays behind the car |
| Reduced motion | No swing, no shaking, no flashes, no cuts. Follows the device's setting unless chosen here |

## Photo mode

From the garage and the pause menu: turn, height, distance, zoom, tilt, focus, light and six looks. Pictures are saved on the device; nothing is uploaded.
