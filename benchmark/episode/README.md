# Paper Passage

Two independent coding agents made a 24-second illustrated episode from [the same brief](brief.md). Both used the same model and reasoning setting, drew their own assets in code, rendered a draft, and made one visual revision. The two films share a subject, resolution, frame rate, duration, and rasterizer. The cameras, artwork, pacing, and motion programs were authored independently.

- **NSL.** [Episode and direction](nsl/film.mjs) and [illustrated assets](nsl/art.mjs). Draft review led to better headroom on the carry, new foot supports for both kneels, and a tighter keeper insert.
- **SVG + JavaScript.** [Episode source](baseline/film.mjs) and [preview notes](baseline/preview-notes.md). Draft review led to clearer reaction silhouettes, more visible current foam, and stronger contrast between spillway and basin.

The renderer and time-reference implementation were still being developed during the NSL run. This run measures the current authoring workflow on one film. It uses no matched art library, enforced token budget, external audience sample, GSAP control, or generative video control.

## Blind visual pilot

Two blinded model reviewers saw the same 16 chronological frames extracted from each original encoded clip, with presentation order reversed. Both read the story. One slightly preferred NSL for its establishing geography, expressive water, and boat close-up. The other clearly preferred SVG + JavaScript for its compositions, grounded poses, bridge transition, and wider resolution of the story. Both noted that the exact grasp fell between review samples.

| Reviewer | Preference | Margin |
| --- | --- | --- |
| 1 | SVG + JavaScript | Clear |
| 2 | NSL | Slight |

This pilot measures reactions to sampled frames. It leaves motion quality and viewer preference from full playback open.

## Authored edit chain

The audit applies the same event changes to both submissions. NSL uses the live project CLI. The comparison uses the SVG film's supplied retiming function.

| Edit | NSL | SVG + JavaScript |
| --- | --- | --- |
| Move the gull's alert to 12.4 s | Reversed the two reaction shots | Reversed the two reaction shots |
| Move release to 14 s | Rejected and preserved accepted revision and preview | Rejected and preserved accepted event state and rendering |
| Move catch to 16.2 s, carrying forward the first change | Accepted and kept hand-to-boat contact through release | Rejected because its program requires at least 2.85 s from catch to release |

The contact audit compares the anchors from the actual pose used to draw each frame. Its largest discrepancy on the final accepted schedules was 2.3 × 10⁻¹³ world units in NSL and 0.045 screen pixels in SVG + JavaScript. The spatial units differ because each submission uses its own camera model. Both passed the audit's local subpixel tolerance.

The first NSL retake revealed a separate editorial failure. The camera switched away 0.02 s after the delayed gull cue, too early to see the wings open. The [post-study patch](retake.mjs) adds explicit protected cue windows and moves the following intercept cut to 13.26 s with an authorized shot edit. This gives the gull 0.86 s after its cue, allowing the wing raise to read in the sampled retake. The guarded version rejects the identical event-only change if the following cut is left too early. These corrections were made after the original films were submitted for blind review.

## Authoring tokens

Both directors used `gpt-6.2-sol` with `ultra` reasoning. These are final cumulative session counters. The NSL session includes technical troubleshooting and a post-submission retake check. Shared implementation, final packaging, and review sessions are outside the counts.

| Tokens | NSL | SVG + JavaScript |
| --- | ---: | ---: |
| Reasoning output | 4,551 | 3,276 |
| All output, including reasoning | 38,099 | 32,038 |
| Input, excluding cache hits | 53,982 | 38,260 |
| Input served from cache | 3,568,128 | 1,417,216 |

The NSL director's full session used 39% more reasoning tokens. A match with a fixed authoring budget would be needed to isolate a language effect on token use.

## Reproduce

```sh
node benchmark/episode/verify.mjs edits.json
node benchmark/episode/nsl/film.mjs paper-passage.json
node src/cli.mjs project init paper-passage.json paper-passage.state.json
node src/cli.mjs project preview paper-passage.state.json draft.png --times 1,5,9,11,15,17,19,23
node benchmark/episode/preview-pair.mjs paper-passage-media
```

The media runner requires FFmpeg. It produces the original, automatically retimed, and corrected clips along with randomized A/B labels. The [machine-readable audit](edits.json) records cut times, guard outcomes, and contact measurements.

## Contact editing demonstration

The [three-second comparison](contacts-demo.mjs) uses the frozen NSL episode's rig, camera, and authored keyframes. Its common project data adds a boot support, a hand reach, and visibility rules around the cuff and paper boat. A single `setPoint` patch moves the catch from `(1428, 425)` to `(1399, 443)` in scene coordinates. The same solver adjusts both arm joints, and the prop's authored attachment follows the hand.

```sh
node benchmark/episode/contacts-demo.mjs paper-passage-contacts
```

The script writes a labeled MP4, a still at contact, and a JSON audit. Pass `--audit-only` to validate the before/after pair without FFmpeg. The audit measures support point drift over the planted interval, hand-to-boat separation until release, and protected visibility at each sampled frame and interval boundary.
