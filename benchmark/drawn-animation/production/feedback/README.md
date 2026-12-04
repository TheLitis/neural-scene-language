# Finger shape feedback control

GPT‑6 Luna and GPT‑6.2 Sol each authored two independent localized edits to the same frozen cup drawing at high reasoning effort. One turn per model received the full frame and crop as PNG input. All four turns received exactly the same [prompt and selected paths](prompt.txt), patch grammar and drawing task. The authors could modify up to four paths in the hand layer. The scope was the three fingers pressing against the cup.

| Model | Input | Reasoning tokens | Output tokens | Changed pixels in the frame | Outside the crop |
| --- | --- | ---: | ---: | ---: | ---: |
| GPT‑6 Luna | Geometry | 897 | 1,336 | 585 | 0 |
| GPT‑6 Luna | Geometry and image | 693 | 1,115 | 523 | 0 |
| GPT‑6.2 Sol | Geometry | 951 | 1,567 | 400 | 0 |
| GPT‑6.2 Sol | Geometry and image | 600 | 1,304 | 430 | 0 |

All four patches compiled as revision 1. They replaced the same four slots, changing the contact edges of three fingers and the contour accents. This study makes the image input visible in the receipts and confirms strictly local pixel changes. The apparent changes are subtle at the original scale, and a single attempt in each condition leaves the effect on artistic quality and run-to-run token costs uncertain. [Audit and image digests](results.json)

Use the [original cup project](../../probe/recorded/gpt-6.2-sol/baseline/still.mjs) to initialize a fresh state at revision 0 for each patch. Apply the corresponding patch in this directory, then review time 0 with crop `145,90,112,86` and layer `held.hand`.
