# First NSL pilot results

Three new animations, five methods, 15 creation attempts, and 15 edits. All 30 independent calls used GPT-6.2 Astra with high reasoning effort. Each creation and edit had one attempt. [Protocol](protocol.md) · [Tasks and pixel checks](cases.mjs) · [Dependency versions](package-lock.json)

The protocol and evaluators were committed as `49b1ab2` before generation. The original run used Codex CLI 0.171.0-alpha.13.2 and Chrome 158.0.8127.91. The model was specified by its service identifier. The receipts do not provide a separate weights version.

## Totals across the three scenes

| Method | Creation score | Edit score | Complete pairs | Input | Output | Total | Total per passing variant |
| --- | --- | --- | --- | --- | --- | --- | --- |
| NSL | 18/18 | 18/18 | 3/3 | 151,269 | 1,106 | 152,375 | 25,396 |
| SVG/SMIL | 18/18 | 18/18 | 3/3 | 149,728 | 1,311 | 151,039 | 25,173 |
| SVG + GSAP | 18/18 | 18/18 | 3/3 | 149,948 | 1,461 | 151,409 | 25,235 |
| Canvas 2D | 18/18 | 18/18 | 3/3 | 149,490 | 991 | 150,481 | 25,080 |
| D3 + SVG | 18/18 | 18/18 | 3/3 | 149,704 | 1,129 | 150,833 | 25,139 |

A complete pair scores 6/6 before and after the edit. The last column divides all tokens used by the method, including failed attempts, by the number of fully passing variants out of six.

## Tokens by stage

| Method | Creation input | Creation output | Edit input | Edit output | Cached input | Reasoning tokens from CLI |
| --- | --- | --- | --- | --- | --- | --- |
| NSL | 75,090 | 697 | 76,179 | 409 | 92,544 | 0 |
| SVG/SMIL | 74,211 | 953 | 75,517 | 358 | 101,376 | 34 |
| SVG + GSAP | 74,259 | 1,146 | 75,689 | 315 | 101,376 | 103 |
| Canvas 2D | 74,202 | 697 | 75,288 | 294 | 96,256 | 0 |
| D3 + SVG | 74,232 | 851 | 75,472 | 278 | 101,376 | 0 |

Counts come from `turn.completed` events. Input includes cached tokens and CLI service context. The total counts input and output once each. Output also includes the replacement instructions for an edit, even when only a few characters change. The figures report token use.

## Findings

All 30 variants passed the sampled poses. Canvas 2D used the fewest total tokens on this set. Every NSL call included a language reference. Codex service context accounted for most input. A separate preliminary call with the same configuration, asking the model to reply READY, consumed 24,398 input tokens. The tables exclude that call.

The wave edit used 306 output tokens in NSL and 59 in D3. The submitted NSL source uses separate height tracks for six indicators. D3 calculates the motion from each indicator's index. Rerouting the airplane in NSL changed coordinates in two tracks and used 40 output tokens. [NSL wave edit](runs/wave/nsl/edited.reply.txt) · [D3 wave edit](runs/wave/d3/edited.reply.txt) · [NSL airplane edit](runs/plane/nsl/edited.reply.txt)

## Post-run comparison of every frame

Against NSL, 22 of 24 video pairs matched byte for byte. The check compared all 60 decoded RGB frames in each pair. This additional comparison measures differences between implementations separately from the correctness score.

- Paper airplane creation, Canvas 2D. Across all frames, 8,100 of 3,456,000 pixels differ. The largest channel difference is 19/255.
- Paper airplane edit, Canvas 2D. Across all frames, 8,100 of 3,456,000 pixels differ. The largest channel difference is 19/255.

[Pixel comparison results](pixel-differences.json)

## Cargo lift

Make a flat 320 by 180 animation, 3 seconds at 20 fps. Coordinates are pixels from the top left, y grows downward. All fills are opaque. Use only the specified shapes and colors, with no strokes or text. All moves are linear between the given poses. Draw a cargo lift on background #F3EEE3. Behind the cabin draw two stationary rails #435569 at (94,16) and (218,16), each 8 wide by 148 tall. The cabin is a solid #CD532F rectangle 94 wide by 40 tall. Its top-left x stays 113; its top-left y is 116 at 0s, 32 at 1.5s, then 116 at 3s. Inside it a #A3DADA window is 46 by 16, top-left offset (10,8) from the cabin. A #F3C54C signal is a radius-5 circle, center offset (78,16) from the cabin. Both fittings travel with it.

**Edit.** Increase the cabin height to 52, holding its bottom edge at the same original start, turnaround and finish heights (156,72,156). Arrive at the top at 1s, wait there until 2s, then descend to finish at 3s. Both fittings keep their offsets from the new top-left. Keep the rest.

![Cargo lift before and after the edit, with all five methods side by side](media/lift.gif)

| Method | Stage | Score | Input | Output | Total | Failed checks |
|---|---|---:|---:|---:|---:|---|
| NSL | [Creation](runs/lift/nsl/base.score.json) | 6/6 | 25,029 | 174 | 25,203 | — |
| NSL | [Edit](runs/lift/nsl/edited.score.json) | 6/6 | 25,341 | 63 | 25,404 | — |
| SVG/SMIL | [Creation](runs/lift/svg/base.score.json) | 6/6 | 24,736 | 233 | 24,969 | — |
| SVG/SMIL | [Edit](runs/lift/svg/edited.score.json) | 6/6 | 25,106 | 105 | 25,211 | — |
| SVG + GSAP | [Creation](runs/lift/gsap/base.score.json) | 6/6 | 24,752 | 362 | 25,114 | — |
| SVG + GSAP | [Edit](runs/lift/gsap/edited.score.json) | 6/6 | 25,251 | 150 | 25,401 | — |
| Canvas 2D | [Creation](runs/lift/canvas/base.score.json) | 6/6 | 24,733 | 197 | 24,930 | — |
| Canvas 2D | [Edit](runs/lift/canvas/edited.score.json) | 6/6 | 25,067 | 66 | 25,133 | — |
| D3 + SVG | [Creation](runs/lift/d3/base.score.json) | 6/6 | 24,743 | 275 | 25,018 | — |
| D3 + SVG | [Edit](runs/lift/d3/edited.score.json) | 6/6 | 25,155 | 70 | 25,225 | — |

## Indicator wave

Make a flat 320 by 180 animation, 3 seconds at 20 fps. Coordinates are pixels from the top left, y grows downward. All fills are opaque. Use only the specified shapes and colors, with no strokes or text. All moves are linear between the given poses. Background #172A38. Draw one horizontal baseline #598099 at (26,145), width 268, height 4. Six vertical rectangles sit on it, their bottom edges always at y=145. Number them 0 through 5 from left to right. Bar i has left x=40+42*i, width 24. Even indices are #F29754, odd indices #75CFBE. Rest height is 20. Each bar starts rising at time i*0.25 seconds, reaches height 92 after 0.5s, and returns to height 20 in the next 0.5s. It stays at rest before and after that one pulse.

**Edit.** Send the wave from right to left instead, so bar i starts at (5-i)*0.25 seconds. Set peak height to 112 for even indices and 72 for odd indices. Preserve the rise and fall durations, baseline, spacing, colors and rest height.

![Indicator wave before and after the edit, with all five methods side by side](media/wave.gif)

| Method | Stage | Score | Input | Output | Total | Failed checks |
|---|---|---:|---:|---:|---:|---|
| NSL | [Creation](runs/wave/nsl/base.score.json) | 6/6 | 25,012 | 318 | 25,330 | — |
| NSL | [Edit](runs/wave/nsl/edited.score.json) | 6/6 | 25,453 | 306 | 25,759 | — |
| SVG/SMIL | [Creation](runs/wave/svg/base.score.json) | 6/6 | 24,719 | 477 | 25,196 | — |
| SVG/SMIL | [Edit](runs/wave/svg/edited.score.json) | 6/6 | 25,282 | 174 | 25,456 | — |
| SVG + GSAP | [Creation](runs/wave/gsap/base.score.json) | 6/6 | 24,735 | 402 | 25,137 | — |
| SVG + GSAP | [Edit](runs/wave/gsap/edited.score.json) | 6/6 | 25,154 | 73 | 25,227 | — |
| Canvas 2D | [Creation](runs/wave/canvas/base.score.json) | 6/6 | 24,716 | 175 | 24,891 | — |
| Canvas 2D | [Edit](runs/wave/canvas/edited.score.json) | 6/6 | 25,013 | 79 | 25,092 | — |
| D3 + SVG | [Creation](runs/wave/d3/base.score.json) | 6/6 | 24,726 | 232 | 24,958 | — |
| D3 + SVG | [Edit](runs/wave/d3/edited.score.json) | 6/6 | 25,080 | 59 | 25,139 | — |

## Paper airplane

Make a flat 320 by 180 animation, 3 seconds at 20 fps. Coordinates are pixels from the top left, y grows downward. All fills are opaque. Use only the specified shapes and colors, with no strokes or text. All moves are linear between the given poses. A paper airplane crosses a cloud against the #C8E6EA sky. In local coordinates the red #BA4B32 body is a closed polygon (-18,-8),(20,0),(-18,10),(-9,0). On top draw the orange #EB9250 wing triangle (-9,0),(20,0),(-18,10). Translate both shapes together without rotation. The local origin visits (44,124) at 0s, (160,64) at 1.5s, and (276,104) at 3s. In front of the airplane draw a stationary #FFFAE9 cloud, the union of a rectangle at (120,56) of size 80 by 24 and two circles with centers (144,55) and (169,50) and radii 18 and 23 respectively.

**Edit.** Reroute the plane below the cloud. Keep its start, finish, local artwork and draw order. Replace its single middle waypoint with two waypoints: (124,112) at 1s and (196,112) at 2s. Interpolate each leg linearly. Keep the cloud fixed.

![Paper airplane before and after the edit, with all five methods side by side](media/plane.gif)

| Method | Stage | Score | Input | Output | Total | Failed checks |
|---|---|---:|---:|---:|---:|---|
| NSL | [Creation](runs/plane/nsl/base.score.json) | 6/6 | 25,049 | 205 | 25,254 | — |
| NSL | [Edit](runs/plane/nsl/edited.score.json) | 6/6 | 25,385 | 40 | 25,425 | — |
| SVG/SMIL | [Creation](runs/plane/svg/base.score.json) | 6/6 | 24,756 | 243 | 24,999 | — |
| SVG/SMIL | [Edit](runs/plane/svg/edited.score.json) | 6/6 | 25,129 | 79 | 25,208 | — |
| SVG + GSAP | [Creation](runs/plane/gsap/base.score.json) | 6/6 | 24,772 | 382 | 25,154 | — |
| SVG + GSAP | [Edit](runs/plane/gsap/edited.score.json) | 6/6 | 25,284 | 92 | 25,376 | — |
| Canvas 2D | [Creation](runs/plane/canvas/base.score.json) | 6/6 | 24,753 | 325 | 25,078 | — |
| Canvas 2D | [Edit](runs/plane/canvas/edited.score.json) | 6/6 | 25,208 | 149 | 25,357 | — |
| D3 + SVG | [Creation](runs/plane/d3/base.score.json) | 6/6 | 24,763 | 344 | 25,107 | — |
| D3 + SVG | [Edit](runs/plane/d3/edited.score.json) | 6/6 | 25,237 | 149 | 25,386 | — |

## Limitations

The score checks whether color regions meet geometry and timing requirements at seven sampled poses. Checks within a scene are dependent. Moving a shape can change both its own mask and the background mask. A match at the seven poses leaves intermediate poses unchecked. Each GIF shows all 60 rendered frames. The check separately evaluates the endpoint at t = 3 s.

The set contains three flat scenes with specified coordinates and linear motion. A single generation per condition and one model limit the result to these runs. SVG + GSAP represents a reproducible MotionGraphicsBench approach. D3 represents data-driven graphics, and Canvas represents direct frame drawing. Choosing the best method for animation in general, evaluating aesthetics, and comparing against Python on the same engine are outside this pilot's scope. [MotionGraphicsBench](https://huggingface.co/datasets/figma-ai/motion-graphics-bench) · [D3](https://d3js.org/)

## Reproduce the results

From the repository root, install dependencies with `npm ci` and `npm ci --prefix benchmark/pilot`. The scripts use local installations of Chrome or Edge, FFmpeg, and FFprobe. Rescoring and rebuilding the gallery use saved replies and require no model calls.

```sh
node benchmark/pilot/capture.mjs
node benchmark/pilot/gallery.mjs
node benchmark/pilot/compare-pixels.mjs
node benchmark/pilot/summarize.mjs
```

For an independent sample, run `node benchmark/pilot/generate.mjs` in a separate checkout with an empty `runs` directory and Codex CLI access. New requests use GPT‑6.2 Sol. The generator skips conditions with a matching receipt. The `*.usage.json` files contain token counts and request hashes, and the `*.reply.txt` files preserve edit responses. Successful sources are available in `base.txt` and `edited.txt`.
