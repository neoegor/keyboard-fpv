# Keyboard FPV

A browser-based FPV simulator for freestyle flying on a split keyboard. The first goal is to make Acro flight feel good on eight digital keys. Racing and levels can wait.

## Controls

Mode 2, with a directional cluster for each hand:

| Axis | Decrease / left | Increase / right |
| --- | --- | --- |
| Yaw | `S` left | `F` right |
| Throttle | `D` down | `E` up |
| Roll | `J` left | `L` right |
| Pitch | `I` forward | `K` backward |

By default, all axes move linearly at 2 units/s on press, targeting half stick for pitch, roll and yaw and full travel for throttle. Release returns to centre linearly at 2 units/s for rotation and 0.1 units/s for throttle. All accelerations default to zero. Opposing keys cancel each other.

Each axis has a keypress target (fraction of the distance from centre to edge) and independent press and release settings. Instant jumps to target. Linear starts at a set speed with optional constant acceleration, which resets on direction or phase changes. Exponential approaches the target with a configurable time constant. Release targets centre (0.5 for throttle, 0 otherwise) or Hold keeps the last value.

In Acro mode, stick positions command local angular rates. Pitch, roll and yaw default to 470°/s with 45% expo. Holding `L` ramps the roll command to 156°/s in 0.25 s. Release it to ramp back to zero. The drone stays banked; it never auto-levels.

`FlightScene` owns the sticks separately from `World`. All axes start centred. Throttle starts at 0.5 and ranges from 0 to 1. Full throttle travel defaults to half a second.

`M` opens Flight settings directly from flight or the menu. Flight stays paused until Enter resumes it from the menu. Esc closes settings or pauses flight. Settings has three tabs: Sticks for per-axis movement, Rates for maximum rotation rates and cubic expo, and Keys for remapping flight controls. Each tab resets independently. Individual keys can also be reset to their defaults. Remapping or resetting a key swaps occupied bindings. Camera angle, FPV vertical FOV and motor volume are shared. Settings persist locally. Keep physics fixed while comparing keyboard controls.

`C` cycles FPV, chase and a fixed tracking camera. ↑ and ↓ change camera tilt. The external views show a 5-inch freestyle quad. Its prop animation and synthesised motor sounds use four estimated motor speeds derived from collective motor speed and body rates.

## Scenes

`Game` owns persistent menu and flight scenes. The active scene returns a switch request during update; the game applies it before drawing. Enter starts or resumes flight. Esc opens the menu and pauses flight.

## Simulation and rendering

TypeScript, Three.js, vanilla HTML/CSS and Vite. Write the flight physics ourselves.

```text
Keyboard → virtual sticks → flight controller → physics → world state
                                                            ↓
                                                   FPV view and HUD
```

Use SI units and a right-handed frame: +X right, +Y up, -Z forward. `World` holds the drone and ground height. The drone stores position, velocity, orientation (quaternion) and angular velocity.

Update sticks and physics at 120 Hz and render independently. Configure rates in degrees per second and store angular velocity in radians per second. The FPV camera sits 3 cm above the drone centre and tilts upward from local -Z by 25° by default (adjustable from 0° to 60°).

Spawn hovering 2 m above the ground. Collisions stop inward motion and allow sliding or landing. `P` saves a session checkpoint at the current position and heading. `R` resets to a level hover there with centred sticks. `O` clears the checkpoint so the next reset uses the original spawn. Pause to save or clear via buttons.

The simplified Acro controller tracks target rates with a 35 ms time constant. Motor speed follows throttle with a 45 ms time constant. Thrust scales with squared motor speed, up to 4 g along local +Y, so half throttle balances gravity when level. Linear and quadratic air resistance slow the drone, with extra drag along its local up axis.

## Ironworks

Keep the menu, settings and HUD palette independent of the world. The UI uses the split keyboard’s black, white, grey and red. The red, yellow and blue containers define the yard’s three matching paint colours.

A freestyle industrial yard with bold ink outlines, bright painted steel, numbered concrete decks and a layered sky. Follow the central road under the bridge into the loading bays, dive through the towers or weave through the cranes. The pavement follows the camera with world-space markings extending beyond the yard.

Edit the structures in `assets/ironworks/ironworks.blend` and export `ironworks.glb`. The game builds both the rendered map and collision grid from the exported triangles. Container and matching structural paint is controlled by `assets/ironworks/palette.json`. See `assets/ironworks/README.md` for the workflow.
