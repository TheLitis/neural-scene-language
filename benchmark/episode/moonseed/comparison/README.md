# Moonseed three-arm comparison

The study tests direction and edits on an illustrated short. All three arms receive the [same commission](brief.md) and the original Moonseed art, including the seeded brush textures and character rig. The original film's poses, camera moves, and staging remain held out.

| Arm | Authoring surface | Motion system |
| --- | --- | --- |
| NSL | Declarative project | Shared project runtime |
| SVG + JavaScript | JavaScript computes poses and renders the shared SVG artwork | Author-written kinematics, timing, easing and camera |
| JavaScript with NSL operations | Imperative director API | Shared project runtime, including performance poses, secondary channels and camera focus |

Each arm uses GPT‑6.2 Astra with high reasoning. The common budget allows a draft, one revision after rendered feedback, and one turn on each of three sealed edit requests. Each turn has a 240-second deadline. Completed authoring responses must fit in 12,000 output tokens per turn and edits in 4,000. The receipt includes reasoning in output and includes cached tokens in input. The output ceilings are measured after the response. Authors can use the attached reference or feedback sheet in the prompt.

The oracle samples final poses and frame composition on the same timeline for every method. It checks the shift in the actual seed trajectory, held grasp, timing of color and flower growth, and how the bloom is framed. Its conflict asks for the bloom at 15.40 s while holding the final 1.65 s inside the 16-second film. After a rejection the last accepted source feeds the following edit.

The original films are shuffled behind A/B/C labels after the source freeze. Reviewers see the same 16 timestamps from the encoded originals. Full-motion playback is also available for independent human viewing.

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
