# Moonseed

A 16-second programmatic 2D short. In a storm-bent greenhouse, a mechanical gardener saves a luminous seed and plants it in a cracked pot. The short uses a cold-to-warm color script and five shots covering the discovery, gust, shelter, planting, and bloom.

The film was directed from one creative brief by a GPT‑6.2 Sol agent. The author built the artwork and motion, rendered a draft, and revised it with the same project toolchain. The renderer uses local vector artwork from the submission. All scene timing and camera framing are authored as project data. See the [renderable film](film.mjs) and its [illustration source](art.mjs).

## What this exercises

- Four seeded brush recipes request 6,100 marks. Clip paths keep the texture on the drawn surface. These paint marks supplement the scene's 1,736 SVG shapes.
- Fifteen reusable poses cover 23 character beats. Independently delayed antenna and shell motion carry through the action. The animator can set a held pose, an anticipatory motion, or a settling overshoot.
- An attachment moves the seed with the gardener between shelter and planting. The audit checks both anchors over the hold interval.
- A single `setEvent` moves the bloom and the shift to warm light by 0.48 seconds and keeps the original camera cuts. The audit checks that the two layers stay synchronized and that moving the event too close to the shot boundary is rejected.

The reusable features are specified in the [NSL project profile](../../../NSL-project.md). The same toolchain can compile artwork and movement for other characters and scenes. Readability and film quality remain subjects for shot review.

## Export

```sh
node benchmark/episode/moonseed/render.mjs moonseed-media
```

The output includes the silent 1280 × 720 MP4, storyboard, reveal still, and JSON audit. Pass `--stills-only` for preview images or `--audit-only` for the structural and timing audit. MP4 export requires FFmpeg.

The [three-arm comparison](comparison/README.md) gives the artwork to independent NSL, SVG + JavaScript, and shared-operation JavaScript authors and tests their staging, costs, and edits.
