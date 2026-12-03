# Edits with derived consequences

The run used `gpt-6.2-astra` with `high` reasoning effort. All 10 sequences were comparable. Each method received one attempt per edit.

## Accuracy

| Method | Complete sequences | Feasible edits | Conflicts | After conflict | Format errors | Scene errors | Service failures |
| --- | --- | --- | --- | --- | --- | --- | --- |
| NSL 0.1 | 10/10 | 35/35 | 5/5 | 5/5 | 0 | 0 | 0 |
| JavaScript on the NSL engine | 10/10 | 35/35 | 5/5 | 5/5 | 0 | 0 | 0 |
| SVG + GSAP | 10/10 | 35/35 | 5/5 | 5/5 | 0 | 0 | 0 |

| Baseline | NSL alone passed | Baseline alone passed | Difference (pp) |
| --- | --- | --- | --- |
| JavaScript on the NSL engine | 0 | 0 | 0 |
| SVG + GSAP | 0 | 0 | 0 |

Scenarios in each family share elements. The results describe performance on this set. The project's 20-percentage-point threshold applies to a confirmatory test.

## Token use

| Method | Input | Cached input | Output | Input + output |
| --- | --- | --- | --- | --- |
| NSL 0.1 | 1,036,998 | 495,232 | 32,002 | 1,069,000 |
| JavaScript on the NSL engine | 1,058,305 | 600,960 | 38,005 | 1,096,310 |
| SVG + GSAP | 1,048,550 | 572,928 | 52,084 | 1,100,634 |

## Scenarios and first responses

| Scenario | Shapes | NSL 0.1 | JavaScript on the NSL engine | SVG + GSAP |
| --- | --- | --- | --- | --- |
| Interlocked freight terminal | 45 | [Accepted](runs/terminal_showcase/nsl/1.json) → [Accepted](runs/terminal_showcase/nsl/2.json) → [Conflict](runs/terminal_showcase/nsl/3.json) → [Accepted](runs/terminal_showcase/nsl/4.json) | [Accepted](runs/terminal_showcase/js/1.json) → [Accepted](runs/terminal_showcase/js/2.json) → [Conflict](runs/terminal_showcase/js/3.json) → [Accepted](runs/terminal_showcase/js/4.json) | [Accepted](runs/terminal_showcase/gsap/1.json) → [Accepted](runs/terminal_showcase/gsap/2.json) → [Conflict](runs/terminal_showcase/gsap/3.json) → [Accepted](runs/terminal_showcase/gsap/4.json) |
| Timed freight dispatch 1 | 14 | [Accepted](runs/dispatch_transport_1/nsl/1.json) → [Accepted](runs/dispatch_transport_1/nsl/2.json) → [Accepted](runs/dispatch_transport_1/nsl/3.json) → [Accepted](runs/dispatch_transport_1/nsl/4.json) | [Accepted](runs/dispatch_transport_1/js/1.json) → [Accepted](runs/dispatch_transport_1/js/2.json) → [Accepted](runs/dispatch_transport_1/js/3.json) → [Accepted](runs/dispatch_transport_1/js/4.json) | [Accepted](runs/dispatch_transport_1/gsap/1.json) → [Accepted](runs/dispatch_transport_1/gsap/2.json) → [Accepted](runs/dispatch_transport_1/gsap/3.json) → [Accepted](runs/dispatch_transport_1/gsap/4.json) |
| Timed freight dispatch 2 | 14 | [Accepted](runs/dispatch_transport_2/nsl/1.json) → [Conflict](runs/dispatch_transport_2/nsl/2.json) → [Accepted](runs/dispatch_transport_2/nsl/3.json) → [Accepted](runs/dispatch_transport_2/nsl/4.json) | [Accepted](runs/dispatch_transport_2/js/1.json) → [Conflict](runs/dispatch_transport_2/js/2.json) → [Accepted](runs/dispatch_transport_2/js/3.json) → [Accepted](runs/dispatch_transport_2/js/4.json) | [Accepted](runs/dispatch_transport_2/gsap/1.json) → [Conflict](runs/dispatch_transport_2/gsap/2.json) → [Accepted](runs/dispatch_transport_2/gsap/3.json) → [Accepted](runs/dispatch_transport_2/gsap/4.json) |
| Interlocked bridge and lift 1 | 13 | [Accepted](runs/interlocked_gantry_1/nsl/1.json) → [Conflict](runs/interlocked_gantry_1/nsl/2.json) → [Accepted](runs/interlocked_gantry_1/nsl/3.json) → [Accepted](runs/interlocked_gantry_1/nsl/4.json) | [Accepted](runs/interlocked_gantry_1/js/1.json) → [Conflict](runs/interlocked_gantry_1/js/2.json) → [Accepted](runs/interlocked_gantry_1/js/3.json) → [Accepted](runs/interlocked_gantry_1/js/4.json) | [Accepted](runs/interlocked_gantry_1/gsap/1.json) → [Conflict](runs/interlocked_gantry_1/gsap/2.json) → [Accepted](runs/interlocked_gantry_1/gsap/3.json) → [Accepted](runs/interlocked_gantry_1/gsap/4.json) |
| Interlocked bridge and lift 2 | 13 | [Accepted](runs/interlocked_gantry_2/nsl/1.json) → [Accepted](runs/interlocked_gantry_2/nsl/2.json) → [Accepted](runs/interlocked_gantry_2/nsl/3.json) → [Accepted](runs/interlocked_gantry_2/nsl/4.json) | [Accepted](runs/interlocked_gantry_2/js/1.json) → [Accepted](runs/interlocked_gantry_2/js/2.json) → [Accepted](runs/interlocked_gantry_2/js/3.json) → [Accepted](runs/interlocked_gantry_2/js/4.json) | [Accepted](runs/interlocked_gantry_2/gsap/1.json) → [Accepted](runs/interlocked_gantry_2/gsap/2.json) → [Accepted](runs/interlocked_gantry_2/gsap/3.json) → [Accepted](runs/interlocked_gantry_2/gsap/4.json) |
| Phase decoder 1 | 18 | [Accepted](runs/phase_decoder_1/nsl/1.json) → [Accepted](runs/phase_decoder_1/nsl/2.json) → [Accepted](runs/phase_decoder_1/nsl/3.json) → [Accepted](runs/phase_decoder_1/nsl/4.json) | [Accepted](runs/phase_decoder_1/js/1.json) → [Accepted](runs/phase_decoder_1/js/2.json) → [Accepted](runs/phase_decoder_1/js/3.json) → [Accepted](runs/phase_decoder_1/js/4.json) | [Accepted](runs/phase_decoder_1/gsap/1.json) → [Accepted](runs/phase_decoder_1/gsap/2.json) → [Accepted](runs/phase_decoder_1/gsap/3.json) → [Accepted](runs/phase_decoder_1/gsap/4.json) |
| Phase decoder 2 | 18 | [Accepted](runs/phase_decoder_2/nsl/1.json) → [Conflict](runs/phase_decoder_2/nsl/2.json) → [Accepted](runs/phase_decoder_2/nsl/3.json) → [Accepted](runs/phase_decoder_2/nsl/4.json) | [Accepted](runs/phase_decoder_2/js/1.json) → [Conflict](runs/phase_decoder_2/js/2.json) → [Accepted](runs/phase_decoder_2/js/3.json) → [Accepted](runs/phase_decoder_2/js/4.json) | [Accepted](runs/phase_decoder_2/gsap/1.json) → [Conflict](runs/phase_decoder_2/gsap/2.json) → [Accepted](runs/phase_decoder_2/gsap/3.json) → [Accepted](runs/phase_decoder_2/gsap/4.json) |
| Phase decoder 3 | 18 | [Accepted](runs/phase_decoder_3/nsl/1.json) → [Accepted](runs/phase_decoder_3/nsl/2.json) → [Accepted](runs/phase_decoder_3/nsl/3.json) → [Accepted](runs/phase_decoder_3/nsl/4.json) | [Accepted](runs/phase_decoder_3/js/1.json) → [Accepted](runs/phase_decoder_3/js/2.json) → [Accepted](runs/phase_decoder_3/js/3.json) → [Accepted](runs/phase_decoder_3/js/4.json) | [Accepted](runs/phase_decoder_3/gsap/1.json) → [Accepted](runs/phase_decoder_3/gsap/2.json) → [Accepted](runs/phase_decoder_3/gsap/3.json) → [Accepted](runs/phase_decoder_3/gsap/4.json) |
| Twin transit 1 | 17 | [Accepted](runs/twin_transit_1/nsl/1.json) → [Accepted](runs/twin_transit_1/nsl/2.json) → [Conflict](runs/twin_transit_1/nsl/3.json) → [Accepted](runs/twin_transit_1/nsl/4.json) | [Accepted](runs/twin_transit_1/js/1.json) → [Accepted](runs/twin_transit_1/js/2.json) → [Conflict](runs/twin_transit_1/js/3.json) → [Accepted](runs/twin_transit_1/js/4.json) | [Accepted](runs/twin_transit_1/gsap/1.json) → [Accepted](runs/twin_transit_1/gsap/2.json) → [Conflict](runs/twin_transit_1/gsap/3.json) → [Accepted](runs/twin_transit_1/gsap/4.json) |
| Twin transit 2 | 17 | [Accepted](runs/twin_transit_2/nsl/1.json) → [Accepted](runs/twin_transit_2/nsl/2.json) → [Accepted](runs/twin_transit_2/nsl/3.json) → [Accepted](runs/twin_transit_2/nsl/4.json) | [Accepted](runs/twin_transit_2/js/1.json) → [Accepted](runs/twin_transit_2/js/2.json) → [Accepted](runs/twin_transit_2/js/3.json) → [Accepted](runs/twin_transit_2/js/4.json) | [Accepted](runs/twin_transit_2/gsap/1.json) → [Accepted](runs/twin_transit_2/gsap/2.json) → [Accepted](runs/twin_transit_2/gsap/3.json) → [Accepted](runs/twin_transit_2/gsap/4.json) |

[Protocol and reproduction](protocol.md) · [Run parameters](runs/metadata.json)

## Findings

All three methods reached the accuracy ceiling. The evaluator found zero geometry, coordination, or response-structure errors. The model received scene rules and active requirements at every step. The tie at 100% leaves no headroom for a 20-percentage-point advantage on this set.

The next comparison should test more complex dependencies. A suitable scenario has several interconnected parts, constraints that hold over time intervals, and edits that change one part and propagate their consequences. The model should recover existing requirements from the accepted project. Each method should have equal access to that information.

## Freight terminal with 45 shapes

The three columns show the initial scene and the final accepted programs. Moving the checkpoint changes where two trains stop, when a third starts, the panel readings, and signal delays.

| Method | Complete sequence | Output tokens across four steps |
| --- | --- | --- |
| NSL 0.1 | Yes | 5,294 |
| JavaScript on the NSL engine | Yes | 5,051 |
| SVG + GSAP | Yes | 5,141 |

![Side-by-side freight terminal implementations](media/terminal_showcase.gif)

[MP4 animation](media/terminal_showcase.mp4) · [Final baseline NSL receipt](runs/terminal_showcase/nsl/4.json)

## Derived event verification

In a separate hand-authored terminal implementation, `crossing` computes when trains pass the gates. Verification covered the original source, three feasible edits, and atomic rejection when a train was too wide. Each state was checked at 481 poses. The model comparison above used the original NSL 0.1.

[Hand-authored source](../../examples/freight-terminal.nsl) · [Verification](media/native-terminal.json) · [Final animation](media/native-terminal.mp4)
