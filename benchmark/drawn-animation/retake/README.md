# Visual retake on a cup drawing

Both models received the same two PNG attachments from `project review`, the [same instruction](prompt.txt), and the source of the relevant artwork. The task was to clarify the fingertip contact on the ceramic by editing only the `held.gripShadow` drawing. The models could return a patch without accessing the project files. Their independent Codex CLI turns used high reasoning effort and ran to completion without an authoring deadline.

| Model | Wall time | Output tokens | Reasoning tokens | Changed pixels in the frame | Changed pixels outside the crop |
| --- | ---: | ---: | ---: | ---: | ---: |
| GPT‑6 Luna | 33.3 s | 1,378 | 1,101 | 123 | 0 |
| GPT‑6.2 Sol | 36.4 s | 1,465 | 988 | 314 | 0 |

Luna added three short strokes. Sol replaced the original broad contact tone and inserted a second filled path beside the fingers. Both patches changed only the target shape list and advanced the project from revision 0 to 1. The repeated baseline renders matched, and a second application of the old patch was rejected with the accepted revision preserved. Pixel counts are for the complete 384 × 256 render. They measure the extent of the change. The visible result in both cases is a local adjustment around the hand, with no change to the overall illustration style. [Patches and measurements](results.json)

Each model then received the native original crop and its own revised crop as explicit images in a fresh read-only high-reasoning turn. Both described the difference as too subtle to characterize confidently, and both still saw the fingers blend in part of the grip. The trial verifies observation, a constrained edit, and visual reinspection. It establishes a local pixel change and leaves the artistic benefit of the tiny correction uncertain. [Reinspection responses and receipts](reinspection.json)

## Replay

From the repository root with dependencies installed, create the baseline state using the original drawing from the still probe. Use new paths for the state files and review directories.

```sh
node --input-type=module -e "import { makeProject } from './benchmark/drawn-animation/probe/recorded/gpt-6.2-sol/baseline/still.mjs'; console.log(JSON.stringify(makeProject()))" > cup-source.json
node src/cli.mjs project init cup-source.json cup-original.json
node src/cli.mjs project review cup-original.json cup-before --time 0 --crop 145,90,112,86 --layer held.gripShadow
node src/cli.mjs project init cup-source.json cup-luna.json
node src/cli.mjs project apply cup-luna.json benchmark/drawn-animation/retake/gpt-6-luna-patch.json
node src/cli.mjs project review cup-luna.json cup-after-luna --time 0 --crop 145,90,112,86 --layer held.gripShadow
node src/cli.mjs project init cup-source.json cup-sol.json
node src/cli.mjs project apply cup-sol.json benchmark/drawn-animation/retake/gpt-6.2-sol-patch.json
node src/cli.mjs project review cup-sol.json cup-after-sol --time 0 --crop 145,90,112,86 --layer held.gripShadow
```
