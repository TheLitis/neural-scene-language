# The Last Ember

A six-second, single-shot 2D study of a moth lamplighter sheltering an ember and dropping it into a lantern. Two independent GPT‑6.2 Sol runs worked from the [same brief](brief.md) and created their own procedural vector art. One authored an NSL project, and the other wrote the SVG and its timing in JavaScript. Both rendered through Resvg at 1280 × 720 and 24 frames per second.

Each arm had a build turn and a retake turn, both at high reasoning, with a five-minute deadline and a measured ceiling of 12,000 output tokens per turn. The ceiling is checked on the reported usage after the turn. The retake asks for the 3.25-second release to move to 3.875 seconds and requires rejection of a release at 5 seconds. The finished source is rendered at both valid times.

The NSL performance profile ties [named drawings](../../../NSL-project.md#drawn-poses) to the same event model as transforms, attachments, and contact. At a beat the selected contour changes in local coordinates; anchors and parent transforms still define the reference frame for the hand and its prop.

The [performance retake](performance/README.md) revises the moth's weight shift and reaction to the gust. A separate comparison keeps the retake's artwork, keys, and timing fixed while switching from stepped drawings to continuous contour interpolation.

The [staging and lighting study](staging/README.md) uses that retake to test camera and lighting changes independently and together.

The [drawn release study](drawn/README.md) keeps the improved camera and lighting while revising the drawings and acting in the release close-up.

## Authoring record

All four turns reached the time limit. NSL saved a working character and scene before its first interruption and completed the illustration during the retake. The SVG build saved no source. Its second turn recovered a complete standalone film. Codex CLI emitted no final token usage for any of the four turns, so the token ceiling and relative token costs remain unverified. [NSL receipt](nsl/study.json) · [SVG + JavaScript receipt](svg-js/study.json)

The paired media uses the finished versions at 3.25 seconds. The edited NSL clip applies one `setEvent` to that project. The edited SVG + JavaScript clip changes the release parameter. The NSL author also supplied an alternate staging branch in the JavaScript project builder for later cues. It produces 101 different SVG frames at the delayed cue. The published NSL retake uses the event-only edit.

In both films the ember stayed aligned with the grasp anchor across 60 original and 75 retimed frames, and reached the lantern seat half a second after each release. The boot stayed planted within 1.3 × 10⁻¹³ world units in NSL and at the same reported point in SVG + JavaScript. Both rejected the 5-second cue. The NSL geometry check confirmed a different hand drawing at frame 78 before the edit and 93 after it. The rejected patch preserved the accepted revision. All 14 encoded clips passed the format and frame-time checks.

The renderer prepares the baseline SVG by culling roof tile paths wholly outside the roof clip bounds. Resvg 2.6.2 aborts on some of this invisible paint. The authored SVG source and the actual roof clip are preserved. In a Chromium pixel comparison at five sampled times, preparing the SVG changed individual channels by at most one 8-bit level, within the variation observed across repeated rasterizations of the original.

## Blinded frame review

One reviewer saw method-blind boards decoded from the original MP4s. The story was sampled twice per second and the release twelve times per second. The reviewer preferred one film's dusk palette, depth, and weight shift, and the other's larger face and clearer hand-to-ember separation. The overall preference was modest. Changes to the character's outline and body shape remained limited in both films. Playback cadence and audience preference remain open.

## Reproduce the comparison

Install the project's dependencies and put FFmpeg and ffprobe on `PATH`. Run these commands from the repository root.

```sh
node benchmark/episode/last-ember/media.mjs blind last-ember-media 3.875 benchmark/episode/last-ember/nsl/film.mjs benchmark/episode/last-ember/svg-js/film.mjs
node benchmark/episode/last-ember/verify.mjs last-ember-media 3.875 benchmark/episode/last-ember/nsl/film.mjs benchmark/episode/last-ember/svg-js/film.mjs
```

The `blind/` folder contains the full films, synchronized comparisons, and before-and-after clips aligned to the same absolute times. Keep `blind-key.json` out of a viewing session. The audit checks reported anchor locations, the selected NSL hand geometry, the controls around the cue, and the encoded media. Motion quality is judged on the films.

With an authenticated Codex CLI, run `node benchmark/episode/last-ember/study.mjs --output last-ember-new-run` to repeat authoring into a fresh directory.
