# The Hearth Bell

An original 5.5-second drawn study. A keeper braces both feet and lifts a weighted kiln shutter. Warm light reveals a flower on the sill, followed by two independent inserts on the keeper and flower. The scene uses authored drawings, pressure strokes, procedural pigment, a two-joint grasp, and local lighting masks on the cheek, sleeve, fingers, pottery, and stone.

## Replay

Use the locked Node dependencies and put FFmpeg and ffprobe on the path. Pass a new directory.

```sh
node benchmark/drawn-animation/hearth-bell/render.mjs hearth-bell-output
```

The renderer writes cold and warm color keys, a storyboard, a 24 fps clip for motion review, and full-speed before and after clips. The left side of `comparison.mp4` is the original plan. The right side includes all four accepted edits. `sleeve-before-after.png` isolates the drawing edit at the same time and camera. `light-before-after.png` compares the original whole-layer light and localized response at the same pose. The motion review uses the public `project review --range` command, with the layer and crop selected around the action. Its manifest identifies the revision, time and drawing in each panel.

## Dependent retakes

Each request begins from the last accepted revision. The renderer writes the exact sequence and sample evidence to `retakes.json`.

| Accepted edit | Conflicting request |
|---|---|
| Insert a different sleeve drawing only while the arm is under load | A second override overlaps that layer and time |
| Shift the start and end of the handle path by (+8, +3) scene units | The end of the handle path exceeds the arm's reach |
| Delay grip, lift and release, moving the sleeve exposure with the cues | Release follows the lift too closely |
| Swap the two allowed inserts by moving their event times | The cuts leave too little time for an insert |

The checks cover the sampled grip, two supports, visibility, changed pixels, unchanged drawings outside the localized interval, event propagation and final shot order. A conflict must keep the previous state and frame intact. This is a technical study of an NSL-authored scene. A controlled comparison across tools and human judgments at full speed require independent submissions and ballots.

The recorded run accepted all four feasible edits and rejected all four conflicts. The sleeve rewrite affected 20 frame samples, with identical scene SVG at the remaining 112. The final grip and foot errors stayed below `1e-12` scene units at the tested times. Both the grip and the closing expression retained full aperture ink at their visibility samples. [Retake record](recorded-retakes.json) · [Decoded video checks](recorded-media.json)
