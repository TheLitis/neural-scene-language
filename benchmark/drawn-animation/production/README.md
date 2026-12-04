# The Lantern Seed

An original close-up built as an editable NSL project. The composition is available in graphic, pencil-and-wash, and painted-light treatments. The production study uses the same scene layout for the stills and follows the painted version through authored drawings, a release, and a retake. The wash ink is also exported as a pencil test.

## Replay

From the repository root with the locked dependencies installed and FFmpeg and ffprobe on `PATH`, provide a new destination directory.

```sh
node benchmark/drawn-animation/production/render.mjs lantern-seed-output
```

`styles.png` contains the three still treatments. `storyboard.png` shows the principal beats. The review directories include full frames, crops, values, isolated layer and role views, and a registered onion-skin view. `pencil.mp4` is the line test. `painted.mp4`, `retimed.mp4` and `before-after.mp4` contain the full-speed shot and its revision. `exposures-before.json` and `exposures-after.json` show how the authored drawings move with the cue. `verification.json` records the measured grip and framing checks, impossible-edit rejection, and decoded frame counts.

The retake moves the grip point and the release time without frame edits. The renderer evaluates the drawings, contact and visibility in both project revisions. The verification also attempts a target beyond the arm's reach and checks that rejection preserves the accepted state byte for byte.

## Recorded result

The release moved from 2.58 s to 2.96 s and the ignition followed it by the same 0.38 s. The grip target moved from `(472,189)` to `(485,180)`. At the sampled frames and the exact contact endpoints, the seed stayed at its grip anchor. Maximum hand-to-target error was below `1e-12` scene units. The seed grip retained at least 99.1% visible ink under the declared visibility checks. FFprobe decoded 126 frames at 24 fps in each exported video. [Verification record](recorded-verification.json)

The painted treatment groups warm skin and brass against the cool window. The wash treatment uses a lighter value range and dry marks along the sleeve. The graphic treatment uses crisp, flatter silhouettes. Draft review led to a continuous elbow contour, a connection under the lantern lip, and a complete exit of the sleeve. The storyboard includes samples during the drop and first illumination. The study validates the workflow on one original shot, with the visual assessment limited to the created clip and its frame studies.

## Image feedback control

The [feedback probe](feedback/README.md) revisits the cup illustration from the [previous retake](../retake/README.md) with a change to the finger geometry. Both models receive the same patch contract and drawing data. One independent turn per model also receives the rendered frame and crop. This tests the effect of image access on a small edit under the same runtime and reasoning setting.
