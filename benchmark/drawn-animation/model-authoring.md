# Model authoring evidence

This audit follows what an author can be shown, which tools it calls, and which drawing and animation operations survive in its final project. Tool records and rendered results provide observable behavior. Conclusions about model selection are bounded by the brief, project profile and runner used in each trial.

## The Paper Whale

In both rounds GPT‑6 Luna and GPT‑6.2 Sol received an empty workspace, a brief for an original six-second shot, and a JavaScript `makeProject()` contract for NSL. The NSL runtime and reference hashes matched across all four NSL workspaces. This tests the structured 2D project profile. Both profiles export SVG for final rasterization. [Brief and study](../episode/paper-whale/README.md) · [Author and preview contracts](../episode/paper-whale/study.mjs)

The counts below come from evaluating the frozen `makeProject()` functions. Base shapes count `layer.shapes`. Alternative drawings and generated detail marks are additional. Standard preview counts come from successful contact-sheet writes in the local CLI records.

| Round | Model | Actors | Base layers | Base shapes | Track channels | Alternative drawings | Standard sheets |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Eight-minute cutoff | Luna | 3 | 10 | 52 | 7 | 0 | 2 |
| Eight-minute cutoff | Sol | 15 | 30 | 207 | 28 | 15 | 5 |
| No cutoff | Luna | 4 | 8 | 73 | 9 | 2 | 2 |
| No cutoff | Sol | 12 | 35 | 352 | 29 | 29 | 3 |

- **Luna took the direct drawing path.** The first result used independent numeric tracks for the whale and forearm. The rerun adopted named events, an eased flight path, and two expression substitutions. The ribbon stayed in the whale drawing, and the hand and ribbon were timed independently. Luna also rendered a seven-frame study around the catch and checked all 144 film frames in the rerun. [Initial source](../episode/paper-whale/recorded/gpt-6-luna/nsl/submission/film.mjs) · [Rerun source](../episode/paper-whale/recorded/no-deadline/gpt-6-luna/nsl/submission/film.mjs)
- **Sol used more of the project operations.** It authored morphs, placed clipped material marks, changed camera framing, solved a two-joint reach and attached the ribbon. The rerun added a bracing arm, an additional visibility rule and four timing conditions. The uncapped run generated two custom crop/contact sheets and checked the gap between the ribbon and grip anchors. It recorded zero gap from frame 78 onward at the sampled frames. Ahead of the catch, frames 76 and 77 had gaps of 21.84 and 10.92 px. Two reviewers found that sequence easier to read in the NSL stills and described a more expressive full-body lunge in Sol's plain SVG + JS. [Sol project and attachments](../episode/paper-whale/recorded/no-deadline/gpt-6.2-sol/nsl/submission/film.mjs) · [Review](../episode/paper-whale/README.md#blind-review-of-the-rerun)
- **Both models chose familiar contour primitives.** All four NSL submissions used zero native `brush` shapes. Sol's uncapped line helpers wrap paths with a constant width for each individual stroke. It used clipped grain along with those shapes and painted light into the drawings with tints and gradients. The capped Sol version also used the NSL point-light mechanism. This distinction matters when comparing native drawing capability with how the authors chose to use it. [Sol line and grain helpers](../episode/paper-whale/recorded/no-deadline/gpt-6.2-sol/nsl/submission/drawing.mjs) · [Runtime paint and brush](../../NSL-project.md#procedural-paint)

All eight tool records show completed preview generation and code edits. Some runs also show custom sheet construction and pixel or geometry checks. No recorded image-view event confirms that the image was returned to the author visually. The standard preview tool writes a six-panel PNG and prints a text receipt. A generated file, a visual observation delivered to the model, and a substantive revision based on that observation need distinct evidence. [Preview implementation](../episode/paper-whale/study.mjs#L26)

## Still-drawing probe

Each model made a 384 × 256 still of an apprentice's hand holding a cream ceramic cup above a wooden table. Two authors received the ordinary reference. Two received the same reference plus a runnable coastal-boulder still demonstrating the native pressure brush, clipped marks, and separate shade and cast-shadow shapes. Each model saw both conditions in independent turns with medium reasoning and no authoring deadline. The brief, runtime, renderer and success criteria matched. [Exact prompt, example, frozen projects and counts](probe/)

| Model | Reference | Pressure brushes | Layers with clipping and marks | Output tokens | Reasoning tokens |
| --- | --- | ---: | ---: | ---: | ---: |
| GPT‑6 Luna | Ordinary | 0 | 0 | 5,197 | 802 |
| GPT‑6 Luna | With example | 0 | 0 | 3,910 | 735 |
| GPT‑6.2 Sol | Ordinary | 0 | 6 | 7,142 | 1,048 |
| GPT‑6.2 Sol | With example | 12 | 5 | 6,893 | 810 |

All turns completed and all submitted PNGs matched independent rerenders byte for byte. Both guided authors received the full worked example in the recorded response to reading the reference. All four authors drew shadow shapes explicitly. Sol already used clipped material marks with the ordinary reference. With the example it used tapering and variable width on the rim and glaze marks, fingers, sleeve and cuff. Both Luna results used paths, ellipses and rectangles. The smallest source still had composed light and shadow shapes under the standard schema.

In the Sol pair the brush choice differed, while the baseline gave a clearer sense of the cup held above the tabletop. The guided Luna grip was harder to read than its baseline. The example coincided with a distinct tool choice for Sol. Each cell has one sample, the subjects and compositions were redrawn independently, and visual inspection is descriptive. These observations leave open the effect of this example on overall quality, time and repeatability.

## Explicit visual input check

Two fresh read-only turns received the same PNG from the Sol baseline as an explicit CLI image attachment, accompanied by a question about visible geometry and a request for a local art note. Both identified the handle on the left, the forearm entering from the right, and the shadow extending to the right of the cup. Both flagged the grip where the fingers overlap the cup. Sol proposed a thin contact shadow under the fingertips. Both turns completed with zero local tool actions. This establishes that an explicit image can reach both models and elicit image-specific feedback on this still. Whether either author can turn its note into a successful targeted patch is a separate measurement. [Prompt and responses](probe/visual-input.json)

## What to measure in the model interface

| Question | Observable signal | Controlled change |
| --- | --- | --- |
| Can the author find the right operation? | A tool result contains the relevant example, followed by a valid use in the compiled project. | Provide a short runnable example while holding runtime, model and brief fixed. |
| Can the author tell whether the result works? | A recorded preview returns actual image input. The author identifies a visible defect and targets the correct layer or crop. | Return full image, crops or isolated passes with the same author tools and brief. |
| Is the operation cheap enough to choose? | Measure failures before a valid render, tool calls, time, final input/output and reasoning, and acceptance on a blinded target. | Compare the explicit operation to a low-level way of creating the same visual edit. |
| Does use lead to a visible improvement? | Blinded reviewers can point to stronger silhouette, tones, controlled edges, or a more readable contact, separately from primitive counts. | Compare the same original still brief with identical render settings and multiple independent attempts. |
| Does the result stay editable? | A specific edit recomputes the named constraints, keeps the artwork in its intended layers, and either renders coherently or reports the conflict. | Give the same grip, light or cue edit to accepted artwork and evaluate both geometric invariants and the new pixels. |

Fix discoverability when examples change the choice of operation. Fix the feedback path when authors can render but cannot reliably observe their result. Extend the renderer when authors can articulate and inspect a desired effect that the current operations cannot achieve efficiently. A viewer can prefer a well-designed simple frame, so greater feature use alone is evidence of adoption.
