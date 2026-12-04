# The Paper Whale

Four independent writers implement [the same six-second story](brief.md) with original programmatic art. GPT‑6 Luna and GPT‑6.2 Sol each produce an NSL project and a conventional SVG + JavaScript implementation. This design pairs the two authoring formats within each model and the two models within each format.

Each writer receives one turn at medium reasoning, an empty submission directory, and the same contact-sheet utility. The authoring surface is the sole prompt difference within a model. Each NSL writer gets a copy of the NSL project runtime and reference, while each SVG writer can use ordinary JavaScript helpers and raw SVG. All four outputs use the same size, frame rate, duration, and rasterizer.

Token counts come from the Codex CLI turn receipts. Output includes reasoning where reported. Input includes cached input, which the receipts record separately. Timeouts without a completed usage record have unknown token costs.

## Initial run with an eight-minute deadline

| Model | Format | Wall time | Input | Cached input | Output | Reasoning |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| GPT‑6 Luna | NSL | 190.3 s | 696,450 | 628,480 | 8,556 | 2,761 |
| GPT‑6 Luna | SVG + JavaScript | 183.7 s | 393,298 | 335,616 | 8,406 | 1,051 |
| GPT‑6.2 Sol | NSL | 480 s deadline | Unobserved | Unobserved | Unobserved | Unobserved |
| GPT‑6.2 Sol | SVG + JavaScript | 480 s deadline | Unobserved | Unobserved | Unobserved | Unobserved |

Both Luna turns completed normally. Both Sol turns saved source and produced draft contact sheets before the deadline. The deadline interrupted their authoring turns before the CLI emitted usage summaries. The comparison renders the four frozen submissions. [Sources and receipts](recorded/)

## Blind review

Two independent GPT‑6.2 Sol reviewer sessions inspected the anonymous contact sheets in opposite orders. Both ranked B and C ahead of A and D for art and composition, with B first or effectively tied with C. Both ranked the readability of the character's actions C, B, A, D. The review covers 12 stills per clip. Assessing motion cadence and easing requires viewing the animation.

Keep the key closed for a blind viewing. After viewing, expand it to match the review to the authoring runs.

<details>
<summary>Reveal the A–D key and interpretation</summary>

| Film | Model | Format |
| --- | --- | --- |
| A | GPT‑6 Luna | SVG + JavaScript |
| B | GPT‑6.2 Sol | NSL |
| C | GPT‑6.2 Sol | SVG + JavaScript |
| D | GPT‑6 Luna | NSL |

Sol's NSL scene uses a warm desk lamp and a cool window view to separate the character from the background. Sol's SVG scene makes the surprise, weight shift, reach, and ribbon catch easier to read. Luna's SVG scene shows the ribbon connecting to the hand, while its NSL scene briefly puts the whale over the character's face and leaves the catch ambiguous. Across the two models, the visual ranking varies by format and criterion on this story.

</details>

## Reproduce

From the repository root, install the Node.js dependencies and use an authenticated Codex CLI with access to both configured models. Put FFmpeg and ffprobe on `PATH` for the comparison.

```sh
node benchmark/episode/paper-whale/study.mjs --output paper-whale-runs
node benchmark/episode/paper-whale/media.mjs paper-whale-runs paper-whale-media
```

The study waits for the four authoring turns to finish. The media runner writes the anonymous A–D clips and synchronized comparison under `blind/`. Method and model identities are kept in the separate key.

Use `benchmark/episode/paper-whale/recorded` as the runs directory to reproduce the frozen comparison without making new model calls.
