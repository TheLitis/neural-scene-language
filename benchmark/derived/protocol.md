# Edits with derived consequences

In the first calibration, differences in outcomes came from missing closing brackets in the response envelope. This experiment uses the same structured output schema in Codex CLI for NSL, JavaScript on the NSL engine, and SVG + GSAP. For a feasible edit, the model returns the complete source. For a conflict, it identifies the incompatible requirements and explains the cause.

Ten new scenarios each receive four consecutive edits from GPT-6.2 Astra with high reasoning effort. All methods begin with the same scene geometry. The model receives its last accepted source, the new request, and the scene rules. The evaluator retains the sample times and reference poses. Each call provides one scored attempt. A rejected edit leaves the previous accepted source in effect.

The evaluator checks shape identifiers, geometry, and dependencies at sampled poses. A separate comparison uses Chromium pixels. Conflict checks match the incompatible requirement identifiers. The substance of conflict explanations is reviewed after the run. Each edit sequence provides one outcome for the primary metric. A passing sequence requires correct first responses on all four steps.

This is a descriptive comparison. Ten scenarios can validate the test procedure, reveal substantive failures, and guide NSL development. The proposed 20-percentage-point advantage needs independent scenarios that distinguish all methods. Timing and token counts come from Codex CLI receipts. Input includes service context, method instructions, and accepted source. Output embeds a complete file in JSON, which limits comparisons with the earlier line-replacement run.

## Run the experiment

Install dependencies from the repository root with `npm ci` and `npm ci --prefix benchmark/pilot`. Frame capture uses local Chromium. Model calls require authenticated Codex CLI. Pass an empty directory through `--out` for a new run.

The baseline compiler, scenarios, and reply schema were committed as `052cd76` before the model run. Use that snapshot in a separate working directory to repeat the original comparison. To verify the hand-authored implementation with derived events, run `node benchmark/derived/validate-tool.mjs --export` from the current tree.

```sh
node benchmark/derived/run.mjs --check-fixtures
node benchmark/derived/run.mjs --jobs 10
node benchmark/derived/report.mjs
node benchmark/derived/gallery.mjs
```
