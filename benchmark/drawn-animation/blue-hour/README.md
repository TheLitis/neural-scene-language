# Blue Hour

A keeper crouches on a limestone terrace above the bay and offers her hand to a tortoiseshell cat. The cat pauses, leans into the touch and follows the fingers up its cheek. The six-second silent scene uses original procedural artwork and two fixed camera setups at 960 × 540 and 24 fps.

![Standing, lowering, touching and stroking poses, with the environment removed](recorded/poses.png)

## What changed in the tool

The cat has 22 authored foot swings across four legs. Each swing specifies a lift, a landing, a destination and a height. The compiler holds the pad still through support and drives the leg toward the moving target during swing. Its shoulders, hips, tail, gaze, blink and facial drawings are separately authored. The keeper has standing and crouching drawings with controlled limb contours, a hand silhouette that opens, and facial substitutions.

The authoring helper `cueSheet` turns positions on the original drawing timeline into project event references. Changing the approach and touch events retimes limbs, facial substitutions, paw plants and the camera cut in the serialized project. For a spatial retake, the scene author supplies a new hand position to the two character builders.

## Retake and measurements

| Measurement | Original | Retake |
| --- | ---: | ---: |
| Approach ends | 2.80 s | 3.10 s |
| First touch | 3.65 s | 4.15 s |
| Point of first touch | (510, 309) | (527, 318) |
| Sample times | 355 | 356 |
| Planted pad observations | 1,086 | 1,068 |
| Maximum planted pad displacement | 0 | 0 |
| Fingertip distance to the interior cheek mark at the stroke | 0.0063 or less | 0.0063 or less |

Distances are in scene units. The audit samples at 48 Hz and at lift, apex, landing and first-contact times. It tracks painted pad and sole anchors and verifies the four solved limb endpoints against the guides. Geometry alone allowed an early version of the contact to read as a touch to the nose. A closer shot exposed the problem. The final pass revised the cheek and fingers and placed the hand in front of the cat. These tests establish contact for this direction and retake. They do not measure audience preference.

## Production and cost

Two GPT-6.2 Sol authors at high reasoning effort developed and revised the characters. Their recorded sessions used 28,431 output tokens for the cat and 36,248 for the keeper, including 5,554 and 6,479 reasoning tokens respectively. The 64,679 output tokens cover character work only. Environment, direction, integration, engine development and evaluation are additional work. This was an iterative production exercise with art feedback. The previous [one-turn authoring study](../person-and-cat/results.md) used a different process and setting. The separate [shorebird experiment](../footfall-study/README.md) isolates the token cost of one operation on fixed art.

For visual reference, the official *Whisper of the Heart* still gallery is useful for judging silhouette, character scale in an environment and where the viewer's attention falls. Disney's description of hand-drawn production distinguishes rough acting poses and final cleaned-up drawings. The shot and all geometry here are original. [Studio Ghibli gallery](https://www.ghibli.jp/works/mimi/) · [Walt Disney Animation Studios](https://disneyanimation.com/process/hand-drawn-animation/)

## Blind retrospective

A separate GPT-6.2 Sol reviewer received anonymized copies of two six-second exports, with no source or identity key. A was Sol's plain SVG + JavaScript *Shop Awning* film and B was *Blue Hour*. The reviewer inspected chronological frame sheets sampled at 4 Hz, enlarged crops at half-second intervals and adjacent frames around the cut. This was a model judgment from sampled footage. The setting, framing and production budgets differ between films.

| Criterion | Preference | Observation |
| --- | --- | --- |
| Drawing and anatomy | A | The earlier cat's torso and paws and the adult's forearm form more coherent silhouettes. The new cat has a large head, rounded chest and thin bent lower legs. |
| Character acting | B, narrowly | The eyelids and head respond to the touch, the hand withdraws, and the tail settles. The closer framing contributes to readability. |
| Environment and composition | A | The bright window in the blue street draws the eye to the encounter. The waterfront separates the characters less clearly. |
| Overall | A | The reviewer preferred the earlier film's figures and composition. |

SHA-256 of the reviewed MP4s: A `fd3bdb41facfa0a2e43e53024be72d7197b1766d10f1d27b562a9028b2a182f8`, B `d3e0bd6d1e78d7cf7370545a3270e320e5f2877ec8e4c4f7de2ebaedd893c5d6`.

## Replay

With the project's locked dependencies, FFmpeg and ffprobe installed, run the following from the repository root.

```sh
node benchmark/drawn-animation/blue-hour/render.mjs blue-hour-output original review
node benchmark/drawn-animation/blue-hour/render.mjs blue-hour-output retake review
node benchmark/drawn-animation/blue-hour/render.mjs blue-hour-output original film
node benchmark/drawn-animation/blue-hour/render.mjs blue-hour-output retake film
```

The review renders a pose sheet, a key frame and geometry checks. Film export verifies all 144 decoded frame timestamps and saves a still from the encode. [Original checks](recorded/original-checks.json) · [Retake checks](recorded/retake-checks.json)
