# Style-Independent Animation Authoring Trial

## Claim and current evidence

The system should let a model produce animation that viewers clearly prefer across substantially different visual styles, while preserving precise, reliable edits. The depot direction experiment uses one world, event-driven cuts, and a separate art adapter. It exercises the interface between staging and appearance. The authoring and editing trial below has yet to run.

## Direction experiment

The [shot plan](shots.json) names story events, focus anchors, preferred framing widths, and margins. The planner resolves cuts from the exact timeline. It computes the focus envelope at interval endpoints and at the transitive keys of all focused coordinates. In the exact profile the coordinates are affine between these keys, so their extrema occur on the inspected boundaries. A fixed-aspect viewport grows as needed to contain that envelope and the declared margins. The guarantee covers the named anchor points. Silhouette coverage, readability, and artistic qualities remain viewing criteria.

The same pose and viewport feed the ordinary vector renderer and an illustrated screenprint look. This applies a different visual treatment to shared artwork and choreography. The half-speed edit moves all three event-driven cuts while preserving focus margins. The verifier checks 193 poses per revision, including the endpoint, and rejects an impossible margin before export.

| Cut | Original time | Half-speed time |
| --- | ---: | ---: |
| First observer turns | 1.723 s | 2.447 s |
| Group reveal | 2.332 s | 3.463 s |
| Aftermath hold | 3.500 s | 5.300 s |

[Same frame in two looks](../../media/directed-print-look.png) · [Retimed cuts in the screenprint look](../../media/directed-print-retime.mp4)

```sh
node benchmark/film/research/direction/demo.mjs
node benchmark/film/research/direction/demo.mjs --frames depot-print-frames --stills depot-print-stills
node benchmark/film/research/cinematic3d/assemble.mjs depot-print-frames depot-print-comparison.mp4
```

## Briefs and controls

Use the following seed briefs to develop the tasks and independent validators. Freeze fresh variants from different scene families for the held-out set. Each brief specifies a visual style, an audience, a duration, and observable story beats. Authors choose the composition, staging, camera, and timing within those constraints.

| Style | Seed brief | Hidden revision |
| --- | --- | --- |
| Drawn narrative | A paper kite snags over a night market. Establish the line of tension, then reveal a child about to free it. | Delay the release and change the order of two reactions while preserving the child's grip and the line attachment. |
| Graphic motion design | An animated transit map explains a disruption and an alternate route through two transfers. | Change the transfer order and retime the corresponding highlights and labels. Keep the final destination and reading time locked. |
| Volumetric narrative | A workshop cart approaches a partially open bay and exposes a warning beacon to a worker. | Retime the cart and move an obstruction while preserving the cart's clearance and the causal order of beacon and reaction. |

For each brief, follow a feasible revision with a conflicting request and then a feasible correction from the last accepted state. Specify what counts as an impossible request before authoring begins. Send revision requests only after the initial artifact is sealed.

Compare NSL with a native procedural workflow suited to each style, such as SVG + JavaScript for graphic motion and scripted Blender for volumetric scenes. Match the authoring model, visual assets, rigs, rendering options, preview access, tool time, and retry budget across structured workflows. Give the procedural control its normal functions, libraries, and loops. Add JavaScript over the same semantic kernel to estimate the contribution of the notation. Freeze versions and select controls on development briefs.

Run a separate perceptual comparison with a strong current video generation workflow. Give it the same story and style brief, the same references in the form it accepts, and a predeclared production budget. Record conditioning and editing affordances. Report actual time and cost separately for this comparison, including the cost of generating and revising clips. Reasoning-token claims apply to matched authoring-model runs.

## Measurement and decision

Give viewers synchronized clips with comparable resolution and playback, using a common soundtrack or silent playback. Randomize left and right order and conceal method labels. Ask which version they prefer for the brief, with ties allowed, and whether the difference is slight or clear. Collect secondary ratings for composition, motion, clarity of the beats, and visible defects. Keep the initial and revised clips in the analysis. Record completion rates and include failed deliveries in the primary outcome as losses against a completed delivery. Record pairs with two failures separately.

Before revealing method labels, independently check contact, clearance, event order and timing, timing-appropriate reactions and readable holds. Match the applicable checks on output frames and inspect declared geometry or event traces where available. Score an edit chain as fully correct only if both feasible revisions pass, the conflict is identified, and the last accepted state remains available after rejection. Track authoring time, model reasoning and total tokens, rendering, retries, and operator work. Include failed attempts in the cost numerator and report accepted artifacts as the denominator.

Freeze the held-out set, independent scene count, attempts, audience allocation, metric definitions, and comparisons before the run. Use a development pilot to choose the sample size. Pair outcomes by brief against each baseline. Report each style stratum and scene-clustered 95% confidence intervals, resampling independent briefs. When several briefs share a scene family, resample that family as one cluster. Multiple reviewers, frames, or takes on one brief contribute information within that brief.

| Outcome | Proposed decision rule |
| --- | --- |
| Visual preference | Initial threshold of 65% paired preference, counting ties as half a preference for each method, with the lower 95% bound above 50%. |
| Large viewer-visible lead | Proposed higher bar of 75% paired preference and at least 60% of delivered paired judgments rating NSL clearly better, with no style stratum favoring the baseline. Require these outcomes against both the strongest structured control and the video generation control. |
| Authoring cost | At least 25% fewer reasoning tokens per accepted clip than the matched authoring control. Zero accepted clips cannot clear the threshold. |
| Edit reliability | The agreed gain of at least 20 percentage points in fully correct edit chains. |

The research claim requires simultaneous visual, authoring, and revision evidence. Judge the proposed superiority against the frozen criteria, with conclusions limited to the tested workflows and style strata.
