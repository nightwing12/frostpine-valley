# Frostpine Valley

A small, peaceful winter playground in the browser. Open `index.html` directly (no server needed) in Edge, Chrome, Firefox or Safari 16.4+, on a computer, tablet or phone. `watch.html` plays a repeating live tour of every feature with a measured frame rate; click **Take over** to play.

## Things to do

- **Tubing hills.** Meadow Hill is open from the start. Ride it five times to open Pine Ridge, then ride that five times to open Thunder Peak: longer, faster, with banked turns and jumps. Rides are remembered on the device.
- **Snow angels.** The explorer takes off the backpack, lies back, sweeps and gets up. The shape is pressed by the actual limbs and stays behind.
- **Snowballs and snowmen.** Scoop a snowball and throw it, or roll it. Past 26 cm across it is too heavy to throw. Stack three, then add a carrot, coal, stick arms and a top hat from the backpack. Build one on a tubing hill and ride through it: it breaks apart and the pieces stay where they land.
- **A forest trail** starts by the sign in the meadow and leads on foot to the other two hills. You can visit a locked hill, but not ride it yet. On foot there are no loading screens; only the menu uses them.
- **Enormous footprints** cross the forest trail. Follow them and see who is at home. He is much shyer than he looks, gives wonderful hugs, and pulls faces for photos. After the first hug he is brave enough to go out, and may turn up anywhere in the valley.
- **A secret.** Something is hidden in the forest. The moose knows where.
- **Animals.** Deer, elk, moose, foxes, squirrels, rabbits and a snowshoe hare wander, graze, listen and keep their distance. Cardinals, chickadees, blue jays and snow buntings flit about, a flock passes over now and then, and a snowy owl keeps watch.
- **Photos.** Look closer to raise the camera, then take a picture. The album ticks off each kind of animal and keeps the photos in the browser on this device; nothing is uploaded.
- **A cosy cabin.** Walk in through the door. Make hot chocolate at the stove in four steps and drink it, sit by the fire or at the table, put a log on, or lie down for a rest.
- **Scout, a young husky,** sits by the cabin fire. Call him and he follows: bounding through deep snow, fetching snowballs, riding in your lap on the tube and posing for selfies. Tap him and the buttons turn into tricks: sit, lie down, roll over, shake a paw, spin, beg, speak, and a cookie for being good.
- **Skating.** On the pond the play buttons become spin, jump and glide, and the blades leave lines in the ice until fresh snow covers them.
- **A snow fort** goes up by the red flag in four rows. Stand inside to play the snowball game: 45 seconds, five targets, and your best score is kept.
- **Day, sunset and night, and four kinds of weather.** Carry a lantern under the northern lights; falling snow fills your tracks.
- **Clothes** for both children in many colours, and **fifteen hidden ornaments** that unlock more. Paw prints lead to two of them.
- **Install it** from the menu to play full screen and offline.
- Skate on the pond, wade through drifts and climb out of the snow pocket between the pond and the hill.

| Action | Keyboard and mouse | Xbox | PlayStation | Touch |
|---|---|---|---|---|
| Move | WASD | Left stick | Left stick | Left thumb |
| Look | Drag | Right stick | Right stick | Right thumb |
| Run | Shift | RT | R2 | Push thumb further |
| Choose a hill | 1, 2, 3 | Y | Triangle | Places menu |
| Forest trail, cabin | 4, 5 or walk | Walk | Walk | Places menu or walk |
| Ride, build, use | Space or E | A | Cross | Tap the prompt |
| Steer the tube | A and D | Left stick | Left stick | Drag |
| Snow angel | G | LB | L1 | Button |
| Scoop or throw a snowball | Q | RB | R1 | Button |
| Roll snow or let go | C | D-pad down | D-pad down | Button |
| Look closer (camera) | F (hold) or P | LT | L2 | Button |
| Take a photo | Space while looking closer | A | Cross | Shutter |
| Photo album | V | – | – | Button |
| Climb out of the snow | Hold Space | Hold A | Hold Cross | Hold the prompt |
| Girl or boy | Buttons | X | Square | Places menu |
| Return | R | B | Circle | – |
| Selfie (Q changes pose, Space takes it) | T | D-pad up | D-pad up | Selfie button |
| Call Scout | H | – | – | Places menu |
| Spin, jump, glide on the ice | G, Q, C | LB, RB, D-pad down | L1, R1, D-pad down | Buttons |
| Time of day, weather | N, B | – | – | Places menu |
| Sound on or off | M | – | – | Places menu |

Phones and tablets are detected and get touch controls plus `game.lite.js`, a lighter build. Add `?mobile` or `?desktop` to override.

## Building

`npm ci`, then `npm run build` after editing any `.js` source. `npm test` runs the checks in installed Microsoft Edge; `node check.cjs hills play` runs selected parts. Long simulations skip GPU draws, so also watch the tour. Set `BROWSER_PATH` to test in another Chromium browser.

On computers the scene is drawn in linear light and developed by `film.js`, so materials must not convert colours themselves. Phones (`LITE`) skip those passes: each surface applies the same film curve as it is drawn, so custom shaders need `#include <tonemapping_fragment>` and `#include <colorspace_fragment>`. When the frame rate drops, contact shading goes first, then sun shafts, then resolution.

| Source | Purpose |
|---|---|
| `main.js` | Scene, camera, input, tour |
| `look.js` | The sun, haze, sky and clouds, rock, distant firs and pond ice |
| `film.js` | HDR picture: contact shading, glow, sun shafts, focus, film curve, edge smoothing |
| `weather.js`, `audio.js` | Chimney smoke, breath and lamplight; every sound and animal voice, made live without files |
| `debris.js` | A snowman breaking up |
| `drifts.js` | Where the deep snow lies in every area, and the pockets a child sinks into |
| `selfie.js` | Selfies: poses, and turning the child to face the camera |
| `person.js` | How skin, eyes, hair, fur and clothes are drawn; blinking, glancing and smiling |
| `explorer.js`, `acts.js` | Rigged child: gait, foot contact, braids, whole-body actions, hands |
| `snowfield.js` | Snow that can be pressed and piled up |
| `runs.js`, `play.js` | Hills and riding; angels, snowballs, snowmen |
| `links.js`, `door.js` | Paths that join the areas without a loading screen; the cabin's front door |
| `moves.js` | Climbing out of snow, getting on and off the tube, opening the door |
| `yeti.js`, `lair.js` | The yeti: how he moves, feels and poses; his cave |
| `nav.js`, `tracks.js` | Finding a way round things; footprints that stay and show from afar |
| `stone.js` | Weathered rock with strata, cracks and settled snow |
| `woods.js`, `cabin.js` | The forest and its trails; the cabin and hot chocolate |
| `wildlife.js`, `bunny.js`, `fauna.js`, `fur.js` | Animals, rabbits, where each lives, their coats |
| `birds.js`, `photo.js` | Birds and the owl, feather by feather; camera and album |
| `child.js`, `tailor.js` | Older procedural child, kept as a fallback (`?classic`) |

The characters are generated by scripts using Blender 5.2 or newer as a Python module in `.blender` (not in Git; `pip install bpy` with a matching Python also works):

    .blender/Scripts/python.exe character/cloth.py torso      (also: sleeve, leg)
    .blender/Scripts/python.exe character/build.py            → character/child.blend, assets/child.glb
    .blender/Scripts/python.exe character/bunny.py            → character/bunny.blend, assets/bunny.glb
    sh character/animals.sh                                   → deer, elk, moose, fox and squirrel (character/deer.py)
    .blender/Scripts/python.exe character/shrink.py           → compressed models used by the game
    node textures.cjs                                         → download-sized textures

`character/preview.html` is a turntable viewer, built by `node character/make-preview.cjs`.

## Credits

- CC0 textures: [Poly Haven Snow 02](https://polyhaven.com/a/snow_02), [Weathered Brown Planks](https://polyhaven.com/a/weathered_brown_planks), [ambientCG Ice 003](https://ambientcg.com/view?id=Ice003).
- The children's head and hand shapes start from the [MakeHuman](https://github.com/makehumancommunity/makehuman) base mesh and targets, released as CC0 (see `character/makehuman/LICENSE.ASSETS.md`). Clothing, hair, rig, movement, animals, birds, cabin and scenery are original.
- Three.js, licence in `THREE-LICENSE.txt`.
