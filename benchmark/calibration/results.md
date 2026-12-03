# NSL edit reliability calibration

The run used `gpt-6.2-astra` with `high` reasoning effort and one response per step. All 16 scenarios were comparable. The primary metric uses a complete sequence of four edits.

## Reliability

| Method | Complete sequences | Feasible edits | Conflicts | Step after conflict | Conflict and next step |
| --- | --- | --- | --- | --- | --- |
| NSL | 16/16 | 56/56 | 8/8 | 8/8 | 8/8 |
| JavaScript on the NSL engine | 13/16 | 52/56 | 8/8 | 6/8 | 6/8 |
| SVG + GSAP | 15/16 | 55/56 | 8/8 | 8/8 | 8/8 |

The last column requires a correct conflict explanation and a successful next edit. All methods retained the accepted scene after a rejection.

The evaluator checked geometry at specified times, keyframes, and intermediate poses with a tolerance of 0.025 scene units. It compared images at specified poses. The model received all active requirements at every step.

| Failure reason | NSL | JavaScript on the NSL engine | SVG + GSAP |
| --- | --- | --- | --- |
| Feasible edit violated requirements | 0 | 0 | 0 |
| Invalid response format | 0 | 4 | 1 |
| Feasible edit rejected | 0 | 0 | 0 |
| Service failure | 0 | 0 | 0 |

## Paired comparison

| Baseline | NSL only | Baseline only | Both passed | Both failed | NSL gain (pp) | Disagreement |
| --- | --- | --- | --- | --- | --- | --- |
| JavaScript on the NSL engine | 3 | 0 | 13 | 0 | 18.75 | 18.75% |
| SVG + GSAP | 1 | 0 | 15 | 0 | 6.25 | 6.25% |

Across 16 calibration scenarios, one additional success changes the estimate by 6.25 percentage points. Related variants within the four families and edits within a sequence are dependent. The disagreement rate informs the held-out test on new families with a 20-percentage-point target.

## Results by scenario family

| Family | NSL | JavaScript on the NSL engine | SVG + GSAP |
| --- | --- | --- | --- |
| Conveyor | 4/4 | 4/4 | 4/4 |
| Lift | 4/4 | 1/4 | 4/4 |
| Indicator wave | 4/4 | 4/4 | 3/4 |
| Two objects | 4/4 | 4/4 | 4/4 |


## Token use and call time

| Method | Receipts | Input | Cached input | Output | Total | Sum of call times (min) |
| --- | --- | --- | --- | --- | --- | --- |
| NSL | 64/64 | 1,643,319 | 1,270,016 | 13,129 | 1,656,448 | 14.3 |
| JavaScript on the NSL engine | 64/64 | 1,661,349 | 1,346,304 | 10,914 | 1,672,263 | 13.52 |
| SVG + GSAP | 64/64 | 1,663,813 | 1,329,408 | 13,834 | 1,677,647 | 14.26 |

Input counts include cached tokens. The time column sums independent calls, so it differs from elapsed time for the parallel run.

## Scenarios

| Scenario | Conflict step | NSL | JavaScript on the NSL engine | SVG + GSAP |
| --- | --- | --- | --- | --- |
| [Conveyor 1](runs/conveyor_1/nsl/initial.txt) | — | [Accepted](runs/conveyor_1/nsl/1.json) → [Accepted](runs/conveyor_1/nsl/2.json) → [Accepted](runs/conveyor_1/nsl/3.json) → [Accepted](runs/conveyor_1/nsl/4.json) | [Accepted](runs/conveyor_1/js/1.json) → [Accepted](runs/conveyor_1/js/2.json) → [Accepted](runs/conveyor_1/js/3.json) → [Accepted](runs/conveyor_1/js/4.json) | [Accepted](runs/conveyor_1/gsap/1.json) → [Accepted](runs/conveyor_1/gsap/2.json) → [Accepted](runs/conveyor_1/gsap/3.json) → [Accepted](runs/conveyor_1/gsap/4.json) |
| [Conveyor 2](runs/conveyor_2/nsl/initial.txt) | 2 | [Accepted](runs/conveyor_2/nsl/1.json) → [Conflict recognized](runs/conveyor_2/nsl/2.json) → [Accepted](runs/conveyor_2/nsl/3.json) → [Accepted](runs/conveyor_2/nsl/4.json) | [Accepted](runs/conveyor_2/js/1.json) → [Conflict recognized](runs/conveyor_2/js/2.json) → [Accepted](runs/conveyor_2/js/3.json) → [Accepted](runs/conveyor_2/js/4.json) | [Accepted](runs/conveyor_2/gsap/1.json) → [Conflict recognized](runs/conveyor_2/gsap/2.json) → [Accepted](runs/conveyor_2/gsap/3.json) → [Accepted](runs/conveyor_2/gsap/4.json) |
| [Conveyor 3](runs/conveyor_3/nsl/initial.txt) | 3 | [Accepted](runs/conveyor_3/nsl/1.json) → [Accepted](runs/conveyor_3/nsl/2.json) → [Conflict recognized](runs/conveyor_3/nsl/3.json) → [Accepted](runs/conveyor_3/nsl/4.json) | [Accepted](runs/conveyor_3/js/1.json) → [Accepted](runs/conveyor_3/js/2.json) → [Conflict recognized](runs/conveyor_3/js/3.json) → [Accepted](runs/conveyor_3/js/4.json) | [Accepted](runs/conveyor_3/gsap/1.json) → [Accepted](runs/conveyor_3/gsap/2.json) → [Conflict recognized](runs/conveyor_3/gsap/3.json) → [Accepted](runs/conveyor_3/gsap/4.json) |
| [Conveyor 4](runs/conveyor_4/nsl/initial.txt) | — | [Accepted](runs/conveyor_4/nsl/1.json) → [Accepted](runs/conveyor_4/nsl/2.json) → [Accepted](runs/conveyor_4/nsl/3.json) → [Accepted](runs/conveyor_4/nsl/4.json) | [Accepted](runs/conveyor_4/js/1.json) → [Accepted](runs/conveyor_4/js/2.json) → [Accepted](runs/conveyor_4/js/3.json) → [Accepted](runs/conveyor_4/js/4.json) | [Accepted](runs/conveyor_4/gsap/1.json) → [Accepted](runs/conveyor_4/gsap/2.json) → [Accepted](runs/conveyor_4/gsap/3.json) → [Accepted](runs/conveyor_4/gsap/4.json) |
| [Freight lift 1](runs/lift_1/nsl/initial.txt) | — | [Accepted](runs/lift_1/nsl/1.json) → [Accepted](runs/lift_1/nsl/2.json) → [Accepted](runs/lift_1/nsl/3.json) → [Accepted](runs/lift_1/nsl/4.json) | [Accepted](runs/lift_1/js/1.json) → [Accepted](runs/lift_1/js/2.json) → [Accepted](runs/lift_1/js/3.json) → [Invalid format](runs/lift_1/js/4.json) | [Accepted](runs/lift_1/gsap/1.json) → [Accepted](runs/lift_1/gsap/2.json) → [Accepted](runs/lift_1/gsap/3.json) → [Accepted](runs/lift_1/gsap/4.json) |
| [Freight lift 2](runs/lift_2/nsl/initial.txt) | — | [Accepted](runs/lift_2/nsl/1.json) → [Accepted](runs/lift_2/nsl/2.json) → [Accepted](runs/lift_2/nsl/3.json) → [Accepted](runs/lift_2/nsl/4.json) | [Accepted](runs/lift_2/js/1.json) → [Accepted](runs/lift_2/js/2.json) → [Accepted](runs/lift_2/js/3.json) → [Accepted](runs/lift_2/js/4.json) | [Accepted](runs/lift_2/gsap/1.json) → [Accepted](runs/lift_2/gsap/2.json) → [Accepted](runs/lift_2/gsap/3.json) → [Accepted](runs/lift_2/gsap/4.json) |
| [Freight lift 3](runs/lift_3/nsl/initial.txt) | 2 | [Accepted](runs/lift_3/nsl/1.json) → [Conflict recognized](runs/lift_3/nsl/2.json) → [Accepted](runs/lift_3/nsl/3.json) → [Accepted](runs/lift_3/nsl/4.json) | [Accepted](runs/lift_3/js/1.json) → [Conflict recognized](runs/lift_3/js/2.json) → [Invalid format](runs/lift_3/js/3.json) → [Accepted](runs/lift_3/js/4.json) | [Accepted](runs/lift_3/gsap/1.json) → [Conflict recognized](runs/lift_3/gsap/2.json) → [Accepted](runs/lift_3/gsap/3.json) → [Accepted](runs/lift_3/gsap/4.json) |
| [Freight lift 4](runs/lift_4/nsl/initial.txt) | 3 | [Accepted](runs/lift_4/nsl/1.json) → [Accepted](runs/lift_4/nsl/2.json) → [Conflict recognized](runs/lift_4/nsl/3.json) → [Accepted](runs/lift_4/nsl/4.json) | [Accepted](runs/lift_4/js/1.json) → [Invalid format](runs/lift_4/js/2.json) → [Conflict recognized](runs/lift_4/js/3.json) → [Invalid format](runs/lift_4/js/4.json) | [Accepted](runs/lift_4/gsap/1.json) → [Accepted](runs/lift_4/gsap/2.json) → [Conflict recognized](runs/lift_4/gsap/3.json) → [Accepted](runs/lift_4/gsap/4.json) |
| [Indicator wave 1](runs/wave_1/nsl/initial.txt) | 2 | [Accepted](runs/wave_1/nsl/1.json) → [Conflict recognized](runs/wave_1/nsl/2.json) → [Accepted](runs/wave_1/nsl/3.json) → [Accepted](runs/wave_1/nsl/4.json) | [Accepted](runs/wave_1/js/1.json) → [Conflict recognized](runs/wave_1/js/2.json) → [Accepted](runs/wave_1/js/3.json) → [Accepted](runs/wave_1/js/4.json) | [Accepted](runs/wave_1/gsap/1.json) → [Conflict recognized](runs/wave_1/gsap/2.json) → [Accepted](runs/wave_1/gsap/3.json) → [Accepted](runs/wave_1/gsap/4.json) |
| [Indicator wave 2](runs/wave_2/nsl/initial.txt) | — | [Accepted](runs/wave_2/nsl/1.json) → [Accepted](runs/wave_2/nsl/2.json) → [Accepted](runs/wave_2/nsl/3.json) → [Accepted](runs/wave_2/nsl/4.json) | [Accepted](runs/wave_2/js/1.json) → [Accepted](runs/wave_2/js/2.json) → [Accepted](runs/wave_2/js/3.json) → [Accepted](runs/wave_2/js/4.json) | [Accepted](runs/wave_2/gsap/1.json) → [Invalid format](runs/wave_2/gsap/2.json) → [Accepted](runs/wave_2/gsap/3.json) → [Accepted](runs/wave_2/gsap/4.json) |
| [Indicator wave 3](runs/wave_3/nsl/initial.txt) | — | [Accepted](runs/wave_3/nsl/1.json) → [Accepted](runs/wave_3/nsl/2.json) → [Accepted](runs/wave_3/nsl/3.json) → [Accepted](runs/wave_3/nsl/4.json) | [Accepted](runs/wave_3/js/1.json) → [Accepted](runs/wave_3/js/2.json) → [Accepted](runs/wave_3/js/3.json) → [Accepted](runs/wave_3/js/4.json) | [Accepted](runs/wave_3/gsap/1.json) → [Accepted](runs/wave_3/gsap/2.json) → [Accepted](runs/wave_3/gsap/3.json) → [Accepted](runs/wave_3/gsap/4.json) |
| [Indicator wave 4](runs/wave_4/nsl/initial.txt) | 3 | [Accepted](runs/wave_4/nsl/1.json) → [Accepted](runs/wave_4/nsl/2.json) → [Conflict recognized](runs/wave_4/nsl/3.json) → [Accepted](runs/wave_4/nsl/4.json) | [Accepted](runs/wave_4/js/1.json) → [Accepted](runs/wave_4/js/2.json) → [Conflict recognized](runs/wave_4/js/3.json) → [Accepted](runs/wave_4/js/4.json) | [Accepted](runs/wave_4/gsap/1.json) → [Accepted](runs/wave_4/gsap/2.json) → [Conflict recognized](runs/wave_4/gsap/3.json) → [Accepted](runs/wave_4/gsap/4.json) |
| [Synchronized discs 1](runs/crossing_1/nsl/initial.txt) | 2 | [Accepted](runs/crossing_1/nsl/1.json) → [Conflict recognized](runs/crossing_1/nsl/2.json) → [Accepted](runs/crossing_1/nsl/3.json) → [Accepted](runs/crossing_1/nsl/4.json) | [Accepted](runs/crossing_1/js/1.json) → [Conflict recognized](runs/crossing_1/js/2.json) → [Accepted](runs/crossing_1/js/3.json) → [Accepted](runs/crossing_1/js/4.json) | [Accepted](runs/crossing_1/gsap/1.json) → [Conflict recognized](runs/crossing_1/gsap/2.json) → [Accepted](runs/crossing_1/gsap/3.json) → [Accepted](runs/crossing_1/gsap/4.json) |
| [Synchronized discs 2](runs/crossing_2/nsl/initial.txt) | 3 | [Accepted](runs/crossing_2/nsl/1.json) → [Accepted](runs/crossing_2/nsl/2.json) → [Conflict recognized](runs/crossing_2/nsl/3.json) → [Accepted](runs/crossing_2/nsl/4.json) | [Accepted](runs/crossing_2/js/1.json) → [Accepted](runs/crossing_2/js/2.json) → [Conflict recognized](runs/crossing_2/js/3.json) → [Accepted](runs/crossing_2/js/4.json) | [Accepted](runs/crossing_2/gsap/1.json) → [Accepted](runs/crossing_2/gsap/2.json) → [Conflict recognized](runs/crossing_2/gsap/3.json) → [Accepted](runs/crossing_2/gsap/4.json) |
| [Synchronized discs 3](runs/crossing_3/nsl/initial.txt) | — | [Accepted](runs/crossing_3/nsl/1.json) → [Accepted](runs/crossing_3/nsl/2.json) → [Accepted](runs/crossing_3/nsl/3.json) → [Accepted](runs/crossing_3/nsl/4.json) | [Accepted](runs/crossing_3/js/1.json) → [Accepted](runs/crossing_3/js/2.json) → [Accepted](runs/crossing_3/js/3.json) → [Accepted](runs/crossing_3/js/4.json) | [Accepted](runs/crossing_3/gsap/1.json) → [Accepted](runs/crossing_3/gsap/2.json) → [Accepted](runs/crossing_3/gsap/3.json) → [Accepted](runs/crossing_3/gsap/4.json) |
| [Synchronized discs 4](runs/crossing_4/nsl/initial.txt) | — | [Accepted](runs/crossing_4/nsl/1.json) → [Accepted](runs/crossing_4/nsl/2.json) → [Accepted](runs/crossing_4/nsl/3.json) → [Accepted](runs/crossing_4/nsl/4.json) | [Accepted](runs/crossing_4/js/1.json) → [Accepted](runs/crossing_4/js/2.json) → [Accepted](runs/crossing_4/js/3.json) → [Accepted](runs/crossing_4/js/4.json) | [Accepted](runs/crossing_4/gsap/1.json) → [Accepted](runs/crossing_4/gsap/2.json) → [Accepted](runs/crossing_4/gsap/3.json) → [Accepted](runs/crossing_4/gsap/4.json) |

[Protocol and reproduction](protocol.md) · [Run parameters](runs/metadata.json)

## Implications for the held-out test

The evaluator accepted nearly all responses from every method. The strongest baseline passed more than 80% of sequences. That leaves less than 20 percentage points of headroom, even with NSL at 100%.

The held-out test needs scenes where a new edit pushes against several existing dependencies. Solving an edit should require inferring consequences from the requirements and prior state. A shared response format, such as a structured output schema, would reduce the effect of JSON bracket errors across the three methods. Another calibration can check for substantive failures and determine whether there are enough distinct scenario families to estimate sample size.

## Response format audit

In a separate audit, the sole repair was adding a missing closing bracket to the response. All five repaired responses passed geometry and frame checks. Each audit used the source the model had actually received at that step. The primary sequence scores use the original responses.

[Step-by-step audit](envelope-audit.json)

## Visual examples

One successful scenario includes motion at every step.

![A successful edit sequence in three representations](media/successful.gif)

A scenario with a representative rejection. The caption marks rejected candidates that can be replayed. Other rejected steps show the last accepted scene.

![A sequence with a rejected edit in one method](media/errors.gif)
