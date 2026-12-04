# Moonseed three-arm comparison

The study tests direction and edits on an illustrated short. All three arms receive the [same commission](brief.md) and the original Moonseed art, including the seeded brush textures and character rig. The original film's poses, camera moves, and staging remain held out.

| Arm | Authoring surface | Motion system |
| --- | --- | --- |
| NSL | Declarative project | Shared project runtime |
| SVG + JavaScript | JavaScript computes poses and renders the shared SVG artwork | Author-written kinematics, timing, easing and camera |
| JavaScript with NSL operations | Imperative director API | Shared project runtime, including performance poses, secondary channels and camera focus |

The recorded arms used GPT‑6.2 Astra with high reasoning and a 240-second deadline per turn. The common budget allows a draft, one revision after rendered feedback, and one turn on each of three sealed edit requests. Completed authoring responses must fit in 12,000 output tokens per turn and edits in 4,000. The receipt includes reasoning in output and includes cached tokens in input. The output ceilings are measured after the response. Authors can use the attached reference or feedback sheet in the prompt. New model runs use GPT‑6.2 Sol, a separate output directory and `timeoutMs: null`, so each turn can finish before the output ceiling is checked.

The oracle samples final poses and frame composition on the same timeline for every method. It checks the shift in the actual seed trajectory, held grasp, timing of color and flower growth, and how the bloom is framed. Its conflict asks for the bloom at 15.40 s while holding the final 1.65 s inside the 16-second film. After a rejection the last accepted source feeds the following edit.

The original films are shuffled behind A/B/C labels after the source freeze. Reviewers see the same 16 timestamps from the encoded originals. Full-motion playback is also available for independent human viewing.

## Recorded costs and edits

| Arm | Authoring reasoning | Edit reasoning | Total reasoning | Output tokens | Input + output | Edit checks |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| NSL | 3,264 | 508 | 3,772 | 14,730 | 170,252 | 2/3 |
| SVG + JavaScript | 2,314 | 423 | 2,737 | 11,315 | 159,116 | 3/3 |
| JavaScript with NSL operations | 1,514 | 338 | 1,852 | 9,602 | 157,806 | 3/3 |

All fifteen model turns reported token usage. All three final submissions passed the nine initial checks. The JavaScript API draft initially used `transform.opacity` as a track channel. Its revision corrected the channel and passed.

All methods delayed the bloom and rejected the incompatible 15.40-second bloom with the 1.65-second hold. Both JavaScript versions also retimed the gust while preserving the catch. The NSL author treated its own 0.78-second minimum between gust and shelter as a conflict. The requested interval was 0.76 seconds. An independent diagnosis on a copy confirms that updating the event and relaxing the author-added minimum to 0.76 seconds passes all nine checks. The submission retained its last accepted source, and the diagnostic retry received no benchmark credit.

[Frozen source and turn receipts](recorded/) · [Numeric summary](recorded/summary.json)

## Blind visual pilot

Each method ranked first for one of three reviewers. All leads were slight. NSL received the highest composition scores and kept the planted seed position and full flower readable. The ordinary SVG + JavaScript film had the most expressive eye poses in the reviewer scores. One reviewer preferred the shared-operation JavaScript film for its staging of the gust. All three reviews inferred the seed's release from adjacent frames. This experiment measures direction on a shared illustration kit. A comparison of graphics authoring requires independent artwork and a review of the complete motion. [Recorded observations](recorded/quality.json)

## Reproduce

```sh
node benchmark/episode/moonseed/comparison/verify.mjs
node benchmark/episode/moonseed/comparison/run.mjs moonseed-study --author-only
node benchmark/episode/moonseed/comparison/run.mjs moonseed-study --edits-only
node benchmark/episode/moonseed/comparison/render-study.mjs moonseed-study
node benchmark/episode/moonseed/comparison/render-study.mjs moonseed-study --edit-board
node benchmark/episode/moonseed/comparison/summary.mjs moonseed-study
```

Model runs use authenticated Codex CLI access. Video export requires FFmpeg.
