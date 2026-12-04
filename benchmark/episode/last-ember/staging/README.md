# Last Ember staging and lighting study

This six-second study uses the [performance retake](../performance/README.md) as its baseline. All four cuts preserve the character poses, contour changes, ember path, and opening, release, and landing cues. The camera factor adds a push after the brace and holds the closer composition through the release. The lighting factor replaces painted spill and highlights with anchor-linked sources, receiving layers, and a shadow projected from a posed outline. The existing emissive flame and glass remain part of the drawing.

| Condition | Camera | Lighting |
| --- | --- | --- |
| Baseline | Original wide shot | Authored highlights and spill |
| Camera only | Push and hold | Authored highlights and spill |
| Light only | Original wide shot | Anchor-linked spill and shadow |
| Combined | Push and hold | Anchor-linked spill and shadow |

The combined version also gets one `setEvent` moving release from 3.25 to 3.875 seconds. The cue edit retains the camera path, contact, and landing. A release at 5 seconds is rejected on the accepted revision. The audit compares actor geometry and camera across 145 frame times, checks actual painted hand, ember, and lantern bounds around both releases, and measures local contrast from rasterized frames. The bounds check verifies that these shapes fit the frame. Viewer judgments of motion, occlusion, and story clarity need playback.

## Results

Two independent GPT‑6.2 Sol reviewers saw anonymized frames decoded from the original MP4s, in opposite presentation orders. They placed both camera-push cuts above both wide cuts for readability. One slightly preferred the camera alone for a clearer accent at ignition. The other slightly preferred camera and light together for the warm response on the hand and sleeve. The light-only and baseline cuts also swapped places between reviewers. These frame reviews sample the story at 2 fps and the release at 8 fps. They leave playback cadence and human audience preference open.

At 3.50 s with the closer camera, the local luma difference between the hand and its surroundings rose from 14.29 to 45.48 on an 8-bit scale with the new lighting. The ember's difference fell from 47.37 to 40.24. At 4.25 s the lantern's difference rose from 1.98 to 41.93. These local measurements record a trade-off in emphasis around the release.

The release moved from frame 78 to 93. The first sampled roof light and its cast shadow moved from frame 91 to 106. Grasp and landing errors were zero and boot drift was below 1.3 × 10⁻¹³ world units for both versions. The smallest sampled margin for the hand, ember, or lantern was 58.1 output pixels. All six video files passed the frame count and decode checks.

## Reproduce

Run from the repository root with Node.js dependencies installed and FFmpeg and ffprobe on `PATH`.

```sh
node benchmark/episode/last-ember/staging/preview.mjs last-ember-staging
```

The study produces four randomized A–D MP4s and a synchronized four-up comparison. The A–D key, audit, and combined before-and-after retime are stored separately. Keep the others out of a blind viewing session. The files are six seconds at 24 frames per second. Judge each original take at its normal speed.
