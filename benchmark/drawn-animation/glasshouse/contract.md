# Authoring and retake contract

## Common times and controls

The frame is 768 × 432, fixes its aspect and duration at 6 seconds, and runs at 24 fps. Prefer a fixed composition for the shot. Use one stable scene coordinate system for all observations. The evaluator passes a full configuration object. Defaults are the following.

```json
{"touch":1.65,"open":3.05,"release":3.45,"lightDelay":0.14,"handleDx":0,"handleDy":0}
```

`touch` is the first firm grip. `open` is when the pull completes. `release` is when the hand lets go. `reveal = open + lightDelay` is the start of the warm light's arrival on the flower. The hand grip point must stay within 2 scene units of the handle grip point from `touch` through `release`, inclusive. The handle must visibly move at least 24 scene units over the pull. Before touching and after releasing, draw the hand disengaged. The light arrives because the shutter has opened, so changes to the timing must carry through to the scene and the keeper's reaction. `handleDx` and `handleDy` relocate the handle's path and the hand must still meet it. Both offsets are world translations in scene units. A change to the offset does not change the path's relative travel.

Constructing a candidate film with impossible settings must throw a specific error whose message contains the indicated code. Use these precedence rules in order, and keep the previous accepted film usable independently of attempted candidates.

- `TIMING` if `touch <= 0`, `open - touch < 0.6`, `release - open < 0.23`, or `release > 4.9`.
- `REACH` if the length of the offset vector exceeds 32 units, the adjustment budget for the keeper's reach in this shot.
- `REVEAL` if `lightDelay < 0` or `open + lightDelay >= release`.

These are the public story rules. An actual reach, timing, coordinate, or visibility issue in a legitimate setting still fails a feasible case. Use the same values to animate artwork, record observations, and reject conflicts. Keep the project deterministic. No network, external media, or external animation libraries in the submission.

## NSL entry point

Export `makeProject(settings)` from `submission/film.mjs`. It returns an NSL 2D project object. The organizer compiles it with `compileProject`. Use event names `touch`, `open`, `release`, `reveal`, and named anchors `keeper.grip` and `lever.handle` on rendered actors. Use NSL for drawing, motion, and rendering. JavaScript may build project data and coordinate descriptions. Runtime pose evaluation reported by `scene.frame` and `scene.inspect` will drive the measurements. Implement the common rejection messages in the factory or with the compiler and translate semantic failures into those messages.

## SVG + JavaScript entry point

Export `createFilm(settings)` from `submission/film.mjs`. It returns `{ svg(t), observe(t), events }`. `svg(t)` returns complete native SVG markup. `events` contains the resolved `touch`, `open`, `release`, `reveal` times. `observe(t)` returns `{ grip: { x, y }, handle: { x, y } }` in scene coordinates, using the same functions and transforms that position the corresponding drawings. Keep the observation truthful and have the handle and fingers visibly align. Implement the common rejection rules independently in JavaScript. No NSL project compiler or animation library in this arm.

## Preview times

Sample 0.25, 0.90, 1.50, 1.65, 2.15, 2.60, 3.05, 3.20, 3.45, 4.10, 4.90, and 5.70 seconds. The image-feedback turn receives a contact sheet and a native single frame. If the author supplies an optional inspection crop, it is still rendered by the shared evaluator. The final comparison does not expose method labels to reviewers.
