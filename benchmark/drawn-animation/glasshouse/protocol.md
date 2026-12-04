# Glasshouse Light evaluation protocol

## Authoring surface and controls

Run the same `gpt-6.2-sol` model at high reasoning in separate clean workspaces. Both get the same [story](brief.md), [behavior contract](contract.md), output dimensions, duration, renderer, and number of authoring stages. Both create all artwork in code. The comparison pairs NSL's available authoring operations with ordinary SVG and JavaScript. It estimates the difference between authoring surfaces on this shot. A third arm using exactly the NSL operations through a JavaScript API would be needed to isolate an effect of language syntax.

1. Draft a rendered, playable original shot from scratch.
2. Provide actual rendered PNGs from that draft in a separate visual retake turn. Give both authors the same retake objectives. Save draft and final sources, prompts, attached image hashes, and completed turn receipts.
3. Assign anonymous labels to the final films. Play both natively at 24 fps and preserve the label key separately. Model reviewers can inspect anonymous sampled sequences and pose strips. A viewer who watches full-speed video can assess cadence and ease; sampled visual review by itself covers framing and visible action.
4. Apply the same ordered editing series from a fresh accepted film. The series includes feasible changes and explicitly contradictory requests. A valid rejection retains the accepted state and matches the public semantic code. Verify geometry and timing at relevant samples and exact endpoints. Save the resulting report even if a condition fails.

## Outcomes

The artistic rubric considers the quality of an original still, clarity of character acting, readability and causality of the grasp and light change, and visual continuity. Compare each revised film to its own draft and compare the anonymous finals. Include evidence from the frame sequence. Keep judgment of art quality separate from a validated grip or a count of changed pixels. A hand-authored demonstration can establish a concrete image target. It is not part of the paired model comparison.

The retake rubric records each correct feasible edit and correct conflict rejection, plus whether the complete series passes. Compare the observed percentage-point difference to the pre-agreed 20-point target for future experiments. A single series per condition is a calibration and cannot establish the expected advantage across scenes. SVG geometry observations use coordinates exposed by the submission and should be interpreted with the corresponding image evidence. Watch for signals where a reported anchor and the visible silhouette diverge.

Token usage sums completed authoring turns and any author recovery calls. Report output and reasoning as recorded, with reasoning included in output. Cached input is a subset of input where reported. Reviewer calls and automation time are not author token counts. A missing usage receipt is recorded as unknown. Report elapsed time and completion status per phase.
