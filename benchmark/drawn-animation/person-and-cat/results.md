# The Shop Awning results

All four author turns started in the same second and returned source and token usage. Each lane had one author turn at high reasoning effort. [Exact prompts and receipts](recorded/runs/)

| Model | Method | Elapsed | Input outside the cache | Output tokens | Reasoning tokens |
| --- | --- | ---: | ---: | ---: | ---: |
| GPT-6.2 Sol | SVG + JavaScript | 13:00 | 33,376 | 34,956 | 6,702 |
| GPT-6.2 Sol | NSL | 21:15 | 79,752 | 53,614 | 12,853 |
| GPT-6 Luna | SVG + JavaScript | 5:42 | 55,303 | 15,061 | 4,912 |
| GPT-6 Luna | NSL | 8:53 | 71,147 | 25,440 | 10,508 |

Reasoning tokens are included in output tokens. Input outside the cache is reported input minus cached input. The NSL run used 53% more output tokens for Sol and 69% more for Luna. Reasoning use rose by 92% for Sol and 114% for Luna. Elapsed time includes each author's tool calls and preview rendering.

## Use of the NSL runtime

Sol authored 42 contours with `rigPath`. Its eight two-joint contacts cover the adult's two feet and two wrists and the cat's four paws. It also attached the drawn hand to the reaching wrist and specified ten visibility checks. Luna used a wrist-to-cheek contact and two visibility checks. Its contours use ordinary drawing primitives. These counts describe the submitted projects. The hand-to-cheek performance is assessed in the rendered clips.

## Blind visual review

One GPT-6.2 Sol reviewer inspected the anonymous decoded clips through contact sheets and closely sampled frame sequences, with the key held separately until the assessment. The ranking was B, C, D, A. Every film and the comparison decoded to 144 frames across six seconds at 24 fps. [Identity key](recorded/blind-key.json) · [Decode verification](recorded/verification.json)

- **Sol on NSL (B).** The adult lowers into a readable crouch and the cat advances through coordinated paw lifts. Near 4 seconds the cat closes an eye and tilts into the palm. The fingers travel up the cheek and back before the hand withdraws, so the rub and the response read as separate actions. The tail starts high and some forepaw bends are sharp.
- **Sol on SVG + JavaScript (C).** The softly lit shop, wet pavement, and grounded crouch are convincing. The cat's rising tail expresses a clearer change from wariness to comfort. The palm cups the cheek during the touch. The visible finger movement reads like a small scratch or held contact.
- **Luna on SVG + JavaScript (D).** The cat's short approach pulses with intervening pauses read as steps. The adult mostly stays upright and reaches with a long forearm. The touch becomes a prolonged hold, with a small movement in the tail.
- **Luna on NSL (A).** The warm shop window and silhouettes establish the scene. The cat translates toward the person with limited paw changes, and its body points away during part of the approach. The adult lowers mostly upright. The arm obscures the cat's face during part of the interaction, which makes the stroke hard to read.

For Sol, the NSL clip made the central interaction easier to read, with a larger token and elapsed-time cost. For Luna, the SVG clip made the approach easier to read and the two clips had weaker staging around contact. The comparison contains one shot and one attempt per lane.
