# Night Lock three-arm comparison

The same model directs three versions of [the shared commission](brief.md) using the existing Night Lock artwork. Each sees the same model-generated environment, two articulated characters, lantern, and pier equipment. The harness injects the same original vector assets and uses the same SVG rasterization and video settings. The previous Night Lock direction is held out.

| Arm | Authoring interface | Motion and constraints |
| --- | --- | --- |
| NSL | Declarative project source in JSON | NSL project operations |
| SVG + JavaScript | JavaScript computing ordered SVG asset poses | Author-written kinematics, camera, and timing |
| JavaScript with shared operations | Imperative JavaScript director calls | Same NSL project operations as the first arm |

The JavaScript director and NSL data pass through the same contact, timing, and visibility engine. The third arm controls for the contribution of the operations. Ordinary SVG + JavaScript receives the same artwork, raw transforms, and exact world-anchor projection, and can implement motion independently.

## Budgets and measurement

The recorded turns used `gpt-6.2-astra` with high reasoning and a 240-second process deadline. Each method receives one draft, one authorized revision, and one turn for each of three sealed edit requests. The common output acceptance ceiling is 12,000 model output tokens per authoring turn and 4,000 per edit turn. Token ceilings are checked against the completed receipts and include reasoning. The author sees a shared art reference at draft time and its rendered draft when available. Model turns run separately in empty read-only work directories and tools are disallowed. New model runs use `gpt-6.2-sol`, a separate output directory and `timeoutMs: null`, so each turn can finish before the output ceiling is checked.

The independent oracle samples world-anchor contacts and actual composited visibility. It scores the original and revised versions against the same staging. Edit proposals use exact source replacements so each method can express a small local edit. A conflicting proposal cannot replace the accepted source. A valid edit must match the new independent target. The runner records whether a conflict was rejected by the model or the runtime. Costs include completed drafts, revisions, and edit turns, regardless of acceptance. Input includes prompt, method reference, model context, and any attached image. Cache hits are included in input and can be reported separately.

The blind package randomly assigns A, B and C after sources are frozen. The key stays outside the review directory. Reviewers receive the same 16 time-aligned samples from each encoded film. Live playback is provided separately. The study has one authored episode per method, so the recorded quality and reliability measure this pilot.

## Recorded result

| Arm | Reasoning in authoring | Reasoning in edits | All reasoning | All output | Input + output | Edit checks |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| NSL | 2,897 | 181 | 3,078 | 12,533 | 163,964 | 3/3 |
| SVG + JavaScript | 3,435 | 399 | 3,834 | 10,002 | 147,191 | 3/3 |
| JavaScript with shared operations | 4,407 | 302 | 4,709 | 11,496 | 157,645 | 3/3 |

All fifteen turns supplied usage receipts, and all methods produced valid drafts and revisions. Each method accepted the location and time edits, met the independent contact and visibility checks, and retained its source after the incompatible edit. All three conflict refusals came from the authoring model. The observed contact error stayed below `1e-12` world units for all three accepted chains.

NSL used 19.7% fewer reasoning tokens than ordinary SVG + JavaScript and 34.6% fewer than JavaScript with the shared operations. Its reasoning savings during edits were 54.6% and 40.1%, respectively. Its full input-plus-output count was 11.4% higher than ordinary SVG + JavaScript and 4.0% higher than JavaScript with shared operations.

Ordinary SVG + JavaScript ranked first for two of three blind reviewers. JavaScript with shared operations ranked first for one. NSL ranked third with all three. Every reviewer described the lead between the top two as slight. The ordinary SVG + JavaScript closing wide shot made the lantern's placement and separation of the workers easier to read. The JavaScript version with shared operations gave the keeper a more distinct reaching and lowering pose. The NSL version's close-up established the grasp, while its closing gesture was less distinct. These are frame-based judgments about this episode.

[Frozen source and turn receipts](recorded/) · [Numeric summary](recorded/summary.json) · [Blind review observations](recorded/quality.json)

## Reproduce

```sh
node benchmark/episode/night-lock/comparison/verify.mjs
node benchmark/episode/night-lock/comparison/run.mjs night-lock-study --author-only
node benchmark/episode/night-lock/comparison/run.mjs night-lock-study --edits-only
node benchmark/episode/night-lock/comparison/render-study.mjs night-lock-study
node benchmark/episode/night-lock/comparison/render-study.mjs night-lock-study --edit-board
node benchmark/episode/night-lock/comparison/summary.mjs night-lock-study
```

The model runs require authenticated Codex CLI access. Video export requires FFmpeg.

Render the recorded sources without additional model calls:

```sh
node benchmark/episode/night-lock/comparison/render-study.mjs benchmark/episode/night-lock/comparison/recorded
```
