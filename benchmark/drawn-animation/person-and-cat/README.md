# The Shop Awning

GPT-6.2 Sol and GPT-6 Luna each author the same original six-second shot twice. The adult offers a palm to a cat, which approaches and rubs its cheek against the hand. The four authoring turns run concurrently in isolated empty workspaces at high reasoning effort, with no authoring deadline. [Shared brief](brief.md)

The SVG + JavaScript side writes native SVG with a handwritten timeline. The NSL side receives the current runtime, the project reference, and a short guide to its drawing, joint, and contact operations. Both sides can use JavaScript helpers and the same frame preview. Both draw their own assets. SVG rasterization, resolution, duration, and video export match across the four clips. [NSL guide](nsl-guide.md)

[Recorded result](results.md) · [Frozen submissions and token receipts](recorded/runs/)

## Replay

Install the project's locked Node dependencies. Put the signed-in Codex CLI, FFmpeg and ffprobe on the path. Pass a new run directory to the author and a separate output directory to the media renderer.

```sh
node benchmark/episode/paper-whale/study.mjs --output awning-runs --brief benchmark/drawn-animation/person-and-cat/brief.md --nsl-guide benchmark/drawn-animation/person-and-cat/nsl-guide.md --effort high
node benchmark/episode/paper-whale/media.mjs awning-runs awning-media
```

Each run saves the exact prompt, the submitted source and the reported token usage. The media renderer verifies the decoded frame count and creates anonymous clips, contact sheets and a four-way comparison with a separate identity key. One result per model and method can show what happened in this shot. Estimating reliability or a general quality advantage requires more independent shots.

To render the recorded submissions directly, run `node benchmark/episode/paper-whale/media.mjs benchmark/drawn-animation/person-and-cat/recorded/runs awning-replay`.
