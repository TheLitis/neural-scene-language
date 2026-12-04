# The Glasshouse Light results

The original six-second shot compared the complete NSL authoring surface with ordinary SVG and JavaScript. Independent `gpt-6.2-sol` sessions used high reasoning without a runner deadline. The story, edit contract, output format, renderer, and two-stage authoring sequence matched. All four turns completed on their first attempt.

## What changed after image review

Each second turn received three actual PNGs from its frozen draft. The shared renderer produced a 12-frame contact sheet, a native-resolution image at 2.60 s, and a crop selected by the author. All six attachments matched the recorded PNG hashes.

Both drafts used a waist-up composition. Both revisions staged the pull with planted boots, a shift through the legs, and a visible change of expression. In NSL the lowered hip and raised elbow read against the brass handle, the mouth opens during the effort, and the final look toward the flower carries a clearer smile. The SVG revision keeps a continuous sleeve contour and uses a deeper bend through the knees as the pull finishes. The glass, garment, and reflected light remain stylized in both.

The separately authored cold and warm color keys illustrated the intended separation of light and material. They were held out of both author prompts.

## Blind visual review

The playback package contains both finals and a synchronized comparison. All three videos decoded to 144 frames at 24 fps with uniform timestamps. Two independent high-reasoning `gpt-6.2-sol` reviewers received only the anonymous contact sheets and native-size action frames in opposite viewing orders. Both chose A overall before opening the key. A was NSL and B was SVG + JavaScript.

| Reviewer order | Drawing and art direction | Acting and action clarity | Overall |
|---|---|---|---|
| A then B | A, clear preference | B, narrow preference | A, small margin |
| B then A | A, narrow preference | A, clear preference | A, modest margin |

Both reviewers pointed to A’s curved frosted panes, warm light on the flower and bench, and clearer expression change from strain to relief. B’s planted crouch and angled cord gave the lever more resistance in the sampled poses. A’s near-identical closing poses from 4.10 s onward and B’s similar extended-arm silhouettes across the pull limited the visible changes in performance. The sampled frames establish these visible differences. Continuous playback cadence and human audience preference remain unmeasured.

## Retakes

| Check on the frozen final | NSL | SVG + JavaScript |
|---|---:|---:|
| Feasible edits | 3/3 | 3/3 |
| Conflicts rejected with the expected code and retained state | 3/3 | 3/3 |
| Complete series | 6/6 | 6/6 |

Both drafts scored 6/6 as well. The final series moved the touch, opening, and release times, moved the handle by (+18, −12) scene units, and delayed the light. The conflict trials rejected an undersized pull window, an offset beyond the reach budget, and a reveal after release. Both film factories implemented their rejections in the submission code. The resulting difference was 0 percentage points on this series, below the agreed 20-point target.

The verifier checked the grip at 24 fps and at the exact touch, open, and release endpoints. The final NSL contact used runtime-evaluated drawing anchors and nearby isolated paint in the hand and handle layers. The SVG coordinates came from the author’s runtime, with independent raster checks for the visible edits. These checks cover the sampled geometry and the specified edits.

## Authoring cost

| Arm and pass | Elapsed | Input | Cached input | Output | Reasoning within output |
|---|---:|---:|---:|---:|---:|
| NSL draft | 16:39 | 4,255,395 | 4,192,896 | 42,061 | 11,411 |
| NSL image review | 13:38 | 3,076,468 | 3,003,776 | 32,500 | 8,696 |
| **NSL total** | **30:17** | **7,331,863** | **7,196,672** | **74,561** | **20,107** |
| SVG + JS draft | 13:55 | 1,319,232 | 1,280,768 | 37,818 | 7,896 |
| SVG + JS image review | 9:32 | 2,255,888 | 2,210,176 | 23,172 | 5,399 |
| **SVG + JS total** | **23:27** | **3,575,120** | **3,490,944** | **60,990** | **13,295** |

NSL used 51.2% more reasoning tokens and 22.3% more output tokens. Cached input is a subset of input. The counts come from the author receipts and exclude evaluation and media assembly. Elapsed times sum the two author calls for each arm.

This shot showed a modest visual preference and no gain on the specified retake series, with higher authoring cost for NSL. The two-arm experiment compares complete toolchains on one shot and leaves the contribution of language syntax unisolated.

## Replay

The [recorded inputs and receipts](recorded/) hold the exact draft and final source trees, run prompts, and usage. The [automated retake report](recorded/retakes.json) and [playback verification](recorded/media-verification.json) describe the checks on the complete clips. The [label key](recorded/blind-key.json) identifies the original anonymous assignment.

```sh
node benchmark/drawn-animation/glasshouse/media.mjs --runs benchmark/drawn-animation/glasshouse/recorded/runs --output glasshouse-replay
node benchmark/drawn-animation/glasshouse/verify.mjs --study benchmark/drawn-animation/glasshouse/recorded --output glasshouse-replay/retakes.json
```

The renderer assigns anonymous labels again when building a replay. The recorded submission trees can be checked against their receipts before rendering.
