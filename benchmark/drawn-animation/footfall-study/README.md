# Shorebird footfall authoring probe

The study measured the output tokens needed to author two foot swings for a shared shorebird rig. Both author models used fewer output tokens with the native footfall operation than with plain SVG-transform JavaScript. All six submissions reproduced the specified motion before and after the timing edit. In both runs, JavaScript calling the same native operation consumed the fewest output tokens.

| Model | Method | Output tokens | Reported reasoning tokens | Source bytes | Motion | 3000-token mark |
|---|---|---:|---:|---:|---|---|
| GPT-6 Luna | NSL actor fragment | 260 | 160 | 260 | 56/56 | Pass |
| GPT-6 Luna | JavaScript calling the operation | 246 | 102 | 359 | 56/56 | Pass |
| GPT-6 Luna | Plain SVG-transform JavaScript | 391 | 159 | 589 | 56/56 | Pass |
| GPT-6.2 Sol | NSL actor fragment | 171 | 0 | 483 | 56/56 | Pass |
| GPT-6.2 Sol | JavaScript calling the operation | 148 | 0 | 407 | 56/56 | Pass |
| GPT-6.2 Sol | Plain SVG-transform JavaScript | 394 | 157 | 619 | 56/56 | Pass |

Compared with plain JavaScript, the NSL fragment used 34% fewer output tokens for Luna and 57% fewer for Sol. JavaScript calling the operation used 37% fewer for Luna and 62% fewer for Sol. Token counts are the CLI's recorded `output_tokens`. The receipts also retain input, cached input and reasoning counts. Cached input varied across runs, so these results measure output consumption and source size. The study did not compare billing.

## What was held constant

Every author received the same two-foot geometry, timing, complete swing formula and editing contract. NSL supplies the actor's `footfalls` field directly. The JavaScript API adapter supplies the same field through one call. Both compile with `compileProject` and retime with `patchProject`. The plain JavaScript author computes the equivalent translations and receives the same edited event value. The renderer uses the same camera, art, leg geometry and SVG foot groups across methods.

Each model produced one isolated, high-effort response per method, with zero tool events and no authoring deadline. The 3000-token mark was applied to measured usage after the response. The motion criterion comes from the independently expressed formula in the frozen protocol. Each submission is tested at 14 sample times for each foot with the original event and the retimed event, with a tolerance of one millionth of a scene unit. The samples cover the initial plants, endpoints, midpoint clearances, fractional swing path and final holds. The edit only changes `response` from 2.4 s to 3.1 s, with the same submission used on both versions.

This is a one-scene probe with one response per model and method. The results describe use of one operation with fixed art and a supplied swing profile. The study did not evaluate independent artwork, full-scene direction, or model-authored revisions.

![Shared shorebird rig at six times before and after the cue edit](recorded/preview.png)

At 3.1 s the original right foot is in swing and the retimed right foot is still at its lift point. At 3.8 s the original right foot has reached the second stone and the retimed right foot is at the midpoint of its swing.

## Reproduce

Run the following from the repository root to verify the recorded prompts and source hashes, replay the executable checks, and render the original and retimed states.

```powershell
node benchmark/drawn-animation/footfall-study/evaluate.mjs benchmark/drawn-animation/footfall-study/recorded
node benchmark/drawn-animation/footfall-study/preview.mjs benchmark/drawn-animation/footfall-study/recorded shorebird-preview.png
```

The [frozen protocol](protocol.mjs) contains the task, method contracts, sample rules and acceptance threshold. The [recorded evaluation](recorded/evaluation.json) contains the per-method results. Under [recorded](recorded/) each submission includes its prompt, original reply, extracted source and CLI receipt. To perform six fresh model calls with a locally authenticated Codex CLI, run `node benchmark/drawn-animation/footfall-study/run.mjs NEW_DIRECTORY`.
