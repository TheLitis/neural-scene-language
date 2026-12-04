# The Tide Lantern in full figure

The keeper's head, ribcage, pelvis, and legs stay in one frame beside both feet. This version retains the face and harbor of the earlier shot. It redraws the neck, shoulders, forearms, hands, torso, trousers, and boots. The shorter working coat reveals the hip, thigh, and knee. A lower stone stand supports the scaled lantern during the grasp.

The keeper starts over a compact stance, looks down before reaching, and hinges at the hips to take the weight. The lead knee softens while the rear heel rolls up from the toe. She straightens and brings the lifted lantern close to her before it lights. The free elbow folds as she leans, then releases on a separate beat. The reaching hand relaxes at her side and opens on the way to the ring. Both sleeves blend into the coat across the ribcage and follow the shoulder, elbow, and wrist through `rigPath`.

## Replay

With the project's locked Node dependencies, FFmpeg and ffprobe available, specify a fresh output directory.

```sh
node benchmark/drawn-animation/tide-lantern/full-body/render.mjs tide-lantern-full-body
```

`full-body.mp4` is the complete 5.25-second action at 24 fps. `figure-study.png` shows the stance, deepest load, mid-lift, and raised poses as isolated drawings over their corresponding joint construction. The purple chain traces the free arm and the green chain traces the reaching arm.

`study.json` measures arm lengths, elbow direction, hand drawings, and contacts before and after a lantern move and cue retime. Each version is checked at 134 times. A separate check samples both versions at 127 times using untextured silhouette masks and verifies that the sleeve and coat leave the free palm readable. The pelvis drops 22 scene units, and the rear heel rises 17.4 units while the toe stays planted. The compiler rejects both an unreachable lamp position and an impossible stance. These checks cover one view and one action. Evaluation across views or in locomotion remains open.

[Geometry and retake checks](recorded-study.json) · [Decoded video checks](recorded-media.json)
