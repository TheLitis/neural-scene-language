# First NSL 0.1 pilot

The protocol was locked on December 3, 2026 (Moscow time), using the compiler at commit `c2e4ac2`. Before the first generation, the pilot fixed three new tasks, one edit per task, the pixel checks in `cases.mjs`, and the prompts and source-edit procedure in `generate.mjs`.

## Conditions

Each task and method received one creation attempt and one edit attempt using `gpt-6.2-astra` with `high` reasoning effort. Every request ran in a new temporary Codex CLI session from an empty directory. The model received its method interface and the same brief. At the edit stage, it also received its own source and the shared edit request. The NSL interface included a grammar and semantics reference, which counted toward token use. The series provided no frame previews, tools, or evaluator feedback. An accidental tool call marks the run as a protocol violation.

The methods were NSL 0.1, declarative SVG with SMIL, SVG with GSAP, Canvas 2D with JavaScript, and SVG with D3. The four baselines could reuse geometry through their usual mechanisms, including groups, functions, and loops where supported. All methods could return exact text substitutions or a complete rewritten file for an edit. The measured workload was source authoring. The NSL transaction API was outside the comparison.

## Scoring

Each animation is 320 × 180 and runs for 3 seconds at 20 fps. Seven sampled poses include the final state at t = 3, which is evaluated separately. Pixel checks award one point per requirement, and a passing scene satisfies all requirements. A compilation, playback, or reply application error yields zero points for that variant. The gallery shows actual outputs. Artistic quality was outside the scoring criteria.

The recorded token counts come from the Codex CLI `turn.completed` JSONL event. Input includes client system instructions, the method reference, the prompt, and the source at the edit stage. Cached input is shown separately and included in input tokens. The main total is input plus output tokens. Output and reasoning tokens are also reported separately. Savings percentages use the comparison method as the reference. The data do not establish monetary cost.

Three tasks and one run per condition can reveal individual failures and validate the measurement procedure. The evidence threshold in Section 6 of the specification requires a larger sample and two models.
