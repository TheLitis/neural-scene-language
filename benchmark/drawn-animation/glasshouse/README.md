# The Glasshouse Light

One original story, authored from scratch by the same model on NSL and on ordinary SVG + JavaScript. The experiment adds a visual retake turn with actual image attachments to the earlier one-turn comparisons. It also checks a common ordered series of feasible and conflicting requests. [Brief](brief.md) · [Machine contract](contract.md) · [Evaluation protocol](protocol.md)

[Results and replay from the recorded films](results.md)

## Replay and reproduce

Install the project's locked dependencies. To make new model calls, sign in to the Codex CLI with access to `gpt-6.2-sol`. The runner launches independent workspaces and does not impose an authoring deadline. Put FFmpeg and ffprobe on `PATH` for the anonymous playback package.

```sh
node benchmark/drawn-animation/glasshouse/reference.mjs glasshouse-keys
node benchmark/drawn-animation/glasshouse/author.mjs --output glasshouse-run
node benchmark/drawn-animation/glasshouse/media.mjs --runs glasshouse-run/runs --output glasshouse-run
node benchmark/drawn-animation/glasshouse/verify.mjs --study glasshouse-run --output glasshouse-run/retakes.json
```

The original cold and warm color keys are a separately authored illustration of the visual target. Neither author receives them. The playback package includes both clips, a synchronized comparison, and sampled frames. The identities are recorded in a separate key. The verifier exits with a failure if an arm fails a baseline check or retake, and still writes the report when requested.
