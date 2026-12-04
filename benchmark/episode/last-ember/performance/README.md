# Last Ember performance study

The moth pulls the ember into its chest, takes a gust on the planted boot, gathers its weight, and reaches toward the lantern. The fingers open at the release cue. The wings fall and fold while the empty hand recoils, then the moth straightens as the lantern catches.

`makePerformance({ morph: false })` and `makePerformance({ morph: true })` use the same poses, named drawings, timings, contact, and lighting. The wing membranes, scarf, coat, ruff, face, and antennae change shape across six drawn stances. The painted markings and grain clips follow those contours. The grasp and open hand switch at the cue in both cuts.

Run from the repository root after installing the Node dependencies.

```sh
node benchmark/episode/last-ember/performance/preview.mjs OUTPUT_DIRECTORY --video
```

Omit `--video` to render the PNG sheets and verification report without FFmpeg.

| Output | Comparison |
| --- | --- |
| `drawing-comparison.mp4`, `drawing-comparison.png` | Same authored acting at the same timestamps. Stepped drawings on the left and morphing on the right. |
| `retime.mp4`, `retime.png` | Same timeline clock with the release at 3.250 s on the left and 3.875 s on the right. A single `setEvent` moves the cue by 15 frames at 24 fps. |
| `acting.mp4`, `acting.png` | The original NSL performance on the left and revised acting on the right. This comparison includes changes to art, poses, and timing. |
| `rooftop.png` | Full 1280 × 720 composition at the revised release. |
| `verification.json` | Frame-sampled errors for the planted boot and ember grasp, the landing error, and hand-to-ember separation during the drop. |
