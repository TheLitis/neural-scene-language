# Last Ember drawn release study

This close-up compares the [combined staging and lighting cut](../staging/README.md) with a new portrayal of the same gesture. Both use the same camera, lighting setup, release cue, and ember path. The drawings for the face, shoulder, sleeve, elbow, and hand are authored for individual moments of the action. Pressure-varying strokes and painted color shapes are part of the drawing layers. The performance selects these drawings at event-relative times.

The retime applies one `setEvent` moving release from 3.25 to 3.875 seconds. The accompanying audit checks the drawing selected at the release, the grasp and planted foot, landing, camera agreement, and rejection of an impossible cue. Visible drawing regions are checked on representative rendered frames. The test compares two NSL implementations of the same shot.

## Results

The audit observed 37 distinct new outlines across the selected drawing layers. The camera matched over 145 sampled times, and the original and new drop trajectories matched exactly. A quarter second after release, the distance from the hand anchor to the ember increased from 23.351 to 70.912 world units. The new hand motion separates the fingers and the ember while the face tracks the drop.

The edit moved the release from frame 78 to 93 and the landing from frame 90 to 105. The new hand opening, the release-linked face drawings, and the ignition followed the edit in the same project. Both 66-frame MP4s decoded at 24 fps. This study measures one retake and the properties listed in its audit. Artistic preference remains a viewing judgment.

## Reproduce

Run from the repository root with Node.js dependencies installed and FFmpeg and ffprobe on `PATH`.

```sh
node benchmark/episode/last-ember/drawn/preview.mjs last-ember-drawn
```

| Output | Shows |
| --- | --- |
| `release-art.mp4` | Previous artwork on the left and new drawings on the right, synchronized at 24 fps. |
| `release-retime.mp4` | The new drawing performance before and after the cue edit. |
| `release-frames.png` | A strip of the same key moments in both drawing versions. |
| `verification.json` | Scene constraints, drawing and visibility checks, and encoded file properties. |
