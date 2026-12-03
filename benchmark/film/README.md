# Under the Third Streetlight

Two independent animators working with the same model received a [shared brief](brief.md) specifying four six-second shots, story beats, character details, and color cues. The baseline uses SVG with inline JavaScript for animation. The NSL version uses the project's compiler and SVG backend. Both versions use original vector art. A single synthesized soundtrack was added to both after rendering.

## Result

A reviewer who saw the versions without format labels preferred **SVG + JavaScript** for narrative clarity and staging. The review used contact sheets, frame sequences sampled every third of a second, and close-ups of key actions. It did not assess smoothness at the full playback rate.

| Shot | Observation |
| --- | --- |
| Street | The tram in NSL makes the setting more recognizable. SVG more clearly shows the courier pausing before moving deeper into the scene toward the signal. Window brightness across 144 consecutive frames confirms three flashes in each version. |
| Door | In both films, an infected figure passes, the warm beam vanishes, and teal light emerges from the opening door. SVG makes it easier to distinguish the courier covering the flashlight from her reaching for the handle. In NSL, she may appear to turn off the flashlight. |
| Lamp | In NSL, the lamp visibly disappears behind the pillar. SVG shows three infected figures turning their heads together, making their response to the opening door easier to read. The two figures' turn is less distinct in NSL. |
| Ending | NSL frames the courier between a large silhouette and a thin strip of teal light, making the trap clearer. SVG's softer lighting better separates the warm flashlight beam from the cool light in the doorway. |

SVG uses transparency, gradients, and nested transforms. At the time of the comparison, NSL supported solid fills and translated contours. The original NSL version builds the lamp halo from colored rings and the wire from 38 moving circles. The courier's geometry is redrawn for each shot. NSL expressions link the lamp to its wire and the flashlight beam to the courier's hand within shots. The animators made their own choices about composition and movement. The result covers one pair of films.

Both versions imply the courier's motive through her actions. She moves toward the signal, but whether she interprets it as a call for help remains ambiguous.

FFprobe verified all three MP4s. The decoded audio hashes match across them.

The `gpt-6.2-sol` session counters recorded 1,608 reasoning tokens out of 14,665 output tokens for SVG + JavaScript and 2,852 out of 23,175 for NSL. Production took 6 min 28 s and 10 min 33 s respectively, including tools and checks. These figures cover each full version and include revisions after previewing.

## Wire and glow trial

In the [revised shot](nsl/shot-3-lighting.nsl), one `segment` replaces 38 moving circles in the wire. One `glow` and a small core replace seven concentric discs in the lamp. The block shrank from 135 lines and 5,679 bytes to nine lines and 247 bytes. The entire shot shrank from 48,664 to 43,232 bytes, a reduction of 11.2%. The original film is available alongside the revision.

The script checks all 144 frames. The end of the wire, halo, and core match the coordinates of the original lamp housing. The remaining shapes, properties, and draw order match. The script saves a [side-by-side comparison](media/depot-lighting-comparison.gif). The measurement covers the description size of one effect. Measuring model costs would require new independent generation attempts.

```sh
node benchmark/film/lighting-trial.mjs
```

## Reproduce the comparison

Install the dependencies from the repository root. Frame capture uses a Chromium-compatible browser found by `benchmark/pilot/capture.mjs`. Assembly requires FFmpeg and FFprobe on your PATH.

```sh
npm ci
npm ci --prefix benchmark/pilot
node benchmark/film/svg/build.mjs
node benchmark/film/render.mjs
node benchmark/film/finish.mjs
```

The output is in `media/`. `comparison.mp4` shows SVG + JavaScript on the left and NSL on the right. Each version contains 576 frames at 24 fps and runs for 24 seconds. `depot-preview.gif` shows the third shot from the comparison.

To render a single frame, supply the shot number and the time within that shot. For blinded review, `review-boards.mjs` shuffles the order and writes videos A and B alongside contact sheets in a temporary directory. The terminal prints the mapping for the organizer.

```sh
node benchmark/film/render.mjs --method nsl --shot 3 --preview 2.5
node benchmark/film/review-boards.mjs
```
