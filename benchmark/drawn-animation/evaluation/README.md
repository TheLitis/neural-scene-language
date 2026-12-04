# Full-speed blind animation review

The pilot contains 14 frozen, silent clips from six scenes. Each viewer package presents the original decoded frames at 24 fps and gives both the scenes and clips an assigned order. Six packages form one complete balanced block for these scene and arm counts. Assign one folder per viewer and keep each viewer in their own folder. Recruit viewers who have not seen the source mappings or earlier versions of these clips.

The viewer opens `index.html`. The two- and three-clip comparisons use generic labels and a short common story cue, so the scores measure clarity with that cue. Viewers watch at 1× and rate story and action clarity, acting and weight, motion and timing, staging and composition, and drawing and lighting. Each scene also collects a preference, tie, or inability to choose. The viewer can replay a clip after its first viewing.

The player records the union of normal-speed intervals played in the foreground tab and requires at least 95% coverage and an `ended` event before moving on. Seeking forward does not increase coverage for the skipped range. Viewers can attest to a complete 1× viewing if tracking or playback controls are unavailable. The exported JSON distinguishes those routes. Playback evidence cannot establish attention or prevent manual file edits.

## Prepare packages from frozen video exports

Use Node.js, FFmpeg and ffprobe. The example uses PowerShell and expects an existing media directory containing the six legacy exports and their private keys in the layout specified in [pilot.json](pilot.json). Use the existing scene media runners to regenerate those exports from frozen sources if needed.

```powershell
$assets = '<directory containing the six frozen media exports>'
$pilot = '<new output directory>'
node benchmark/drawn-animation/evaluation/build.mjs --assets $assets --output $pilot --viewers 6
node benchmark/drawn-animation/evaluation/audit.mjs $pilot
```

Distribute only the individual `viewers/viewer-NN` folder, including its `clips` subdirectory. Keep `organizer/key.json` private until judging is closed. The build re-muxes the clips with generic file names, drops source metadata and H.264 supplemental user data, and checks the decoded frame timestamps, pixel checksums and color properties against the inputs. The audit checks the exact player, manifest, file set and media hashes for all assigned folders. Familiar viewers may recognize a film from its content.

## Tally downloaded ballots

Place returned ballot files in their own directory. Keep only the final file per viewer.

```powershell
$key = Join-Path $pilot 'organizer/key.json'
$ballots = Join-Path $pilot 'organizer/ballots'
$report = '<new report file for this tally>'
node benchmark/drawn-animation/evaluation/aggregate.mjs --key $key --ballots $ballots --output $report
```

The local tally rejects incomplete, wrong-batch, or duplicate submissions. It reports preference counts, rating distributions, paired criterion comparisons and results for the subset with recorded 1× playback. Ties and inability to choose remain separate. The organizer report includes viewer comments on each scene. A zero-ballot report contains empty counts. Missing ballots can break balance. Treat each scene as a separate descriptive result and account for repeated votes from the same person.

## Authoring controls and edit replay

Four comparisons use independently authored art with GPT‑6.2 Sol within each scene. Their deadlines, reasoning settings and revision designs differ across scenes. Glasshouse and Paper Whale have no enforced common token budget, Paper Passage includes runtime development during one session, and all Last Ember turns timed out without recorded usage. These films compare the authoring workflows as used.

Night Lock and Moonseed both use shared art and three authoring surfaces. Declarative NSL and imperative JavaScript director calls compile into the same project operations. Ordinary SVG + JavaScript computes the poses, kinematics and camera using the shared drawings and low-level projection utilities. This supports a comparison of the two shared-operation interfaces, whose representation and instructions also differ.

The historical runs used GPT‑6.2 Astra/high. The settings matched across the three arms on each scene. Each had one draft, one revision with rendered feedback when available, and three sealed edit turns. Each turn had a 240-second process deadline. Output limits were 12,000 tokens per draft or revision and 4,000 per edit, including reasoning, measured after completion. These limits are acceptance ceilings. The recorded model identities describe past runs. The current [model defaults](../../model-defaults.mjs) apply to fresh runs.

```powershell
node benchmark/drawn-animation/evaluation/controlled.mjs
node benchmark/episode/night-lock/comparison/verify.mjs
node benchmark/episode/moonseed/comparison/verify.mjs
```

The controlled audit checks 30 usage receipts against the archive protocols, replays all accepted edit source replacements in their original order, checks current independent geometry oracles and compares initial, intermediate and final hashes. The Night Lock relocation replay also checks the camera at every output frame. The archive has six recorded model refusals of conflicts and one refusal of a feasible Moonseed request. These are author responses. The canonical replays in the scene verifiers establish how the common runtime handles the underlying operations. The two scenes have single submissions per interface. Costs and successes vary by scene.

Use a new private run directory for each scene to collect more controlled samples. First seal the plan while all code and materials are in their intended state. The plan records the current model and effort, `timeoutMs: null`, the shared post-turn output ceilings, source hashes, shared asset hashes, and ordered requests for both scenes. Each author turn runs to completion without a study deadline. The receipt audit checks fresh outputs and the saved prompts against the planned settings and source. The review player can reuse the resulting media with a private recipe declaring the new model and controls.

```powershell
$plan = '<new plan file>'
$night = '<new Night Lock output directory>'
$moon = '<new Moonseed output directory>'
node benchmark/drawn-animation/evaluation/controlled.mjs --write-plan --output $plan
node benchmark/episode/night-lock/comparison/run.mjs $night
node benchmark/episode/moonseed/comparison/run.mjs $moon
node benchmark/drawn-animation/evaluation/controlled.mjs --plan $plan --night-lock $night --moonseed $moon
```

For a hard server-side budget, use an authoring runner whose provider enforces the same output maximum, including reasoning, for each matched turn. Predeclare how to score a cutoff, missing turn receipt or failed render. Freeze the model/version, art, runtime and reference, input and feedback rules, edit order, and all available tools. Repeat on several unseen briefs and independent samples. Keep post-turn acceptance and serving-side budgets distinct when reporting results.
