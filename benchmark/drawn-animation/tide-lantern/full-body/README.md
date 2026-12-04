# The Tide Lantern in full figure

The keeper's head, ribcage, pelvis, and legs stay in one frame beside both feet. This version retains the face and harbor of the earlier shot. It redraws the neck, shoulders, forearms, hands, torso, trousers, and boots. The shorter working coat reveals the hip, thigh, and knee. A lower stone stand supports the scaled lantern during the grasp.

The spine inclines independently above the pelvis and carries both shoulders. The arms have the same upper-arm and forearm lengths. Each sleeve follows its own shoulder, elbow, and wrist. The free arm swings back as the keeper leans and returns as she rises. The reaching hand rotates at the wrist and follows the lantern ring at its palm. The front sole stays planted while the rear boot pivots on its toe under load. The clothing contours share points across the joints through `rigPath`, with sharp accents for the seams and softer transitions across the sleeves and knees.

## Replay

With the project's locked Node dependencies, FFmpeg and ffprobe available, specify a fresh output directory.

```sh
node benchmark/drawn-animation/tide-lantern/full-body/render.mjs tide-lantern-full-body
```

`full-body.mp4` is the complete 5.25-second action at 24 fps. `figure-study.png` shows the stance, deepest load, mid-lift, and raised poses as isolated drawings over their corresponding joint construction. The purple chain traces the free arm and the green chain traces the reaching arm.

`study.json` measures arm lengths, elbow direction, hand drawings, and contacts before and after a lantern move and cue retime. Each version is checked at 133 times. A separate check samples both versions at 127 times using untextured silhouette masks and verifies that the sleeve and coat leave the free palm readable. The pelvis drops 41 scene units, and the rear heel rises 23.8 units while the toe stays planted. Support, ankle connection, and grip errors stay below `1.5e-13` scene units. The compiler rejects both an unreachable lamp position and an impossible stance. These checks cover one view and one action. Evaluation across views or in locomotion remains open.

[Geometry and retake checks](recorded-study.json) · [Decoded video checks](recorded-media.json)
