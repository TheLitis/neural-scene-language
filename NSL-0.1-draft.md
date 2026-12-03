# Neural Scene Language (NSL) 0.1

Working draft, December 3, 2026. The first implementation covers controllable 2D vector scenes. Sections 1–5 specify the proposed language contract. Section 6 describes an experiment for evaluating it.

## 1. Authoring Model

A model writes a short text file. Within a scene, the author can set a coordinate directly, link it to another object, or define how it changes over time. The same file yields a still at a chosen time or a sequence of animation frames. Playback is deterministic given the file, the profile version, and the time. It runs offline and requires only the scene and renderer.

The unit of editing is a named property. A wheel's radius, for example, is stored once. The height of its axle above the support and the position of a mark on its rim both derive from that radius. Authors can also draw arbitrary silhouettes with curves and place them at fractional coordinates. These primitives are sufficient to author a scene from scratch.

## 2. Complete Example

A wheel with a white mark rolls to the right along a table. At two seconds, a post hides it completely. At four seconds, the rightmost point of the wheel reaches the table's edge. Geometry is expressed in canvas units.

```nsl
nsl 0.1
scene 600 260 duration 4 fps 30 bg #F5F1E8
rect table x=40 y=200 w=520 h=12 fill=#745642
circle wheel r=20 fill=#CA482D
circle mark r=2 fill=#FFFFFF
rect post x=255 y=70 w=90 h=130 fill=#33495C

event middle = 2
event finish = 4
track wheel.x = 0:table.left+wheel.r -> finish:table.right-wheel.r
place wheel on table
let angle = (wheel.x-table.left-wheel.r)/wheel.r
bind mark.x = wheel.x+0.75*wheel.r*sin(angle)
bind mark.y = wheel.y-0.75*wheel.r*cos(angle)
require covered(wheel,post) at middle
```

Doubling the radius takes one edit.

```nsl
set wheel.r = 40
```

At the start, the center moves from (60, 180) to (80, 160). At the midpoint, its x-coordinate is still 300. The 90-unit post covers the 80-unit diameter. At the end, the center is at (520, 160) and the rightmost point is at x = 560. A requested radius of 60 produces a diameter of 120, which exceeds the post's width. The engine reports the violated coverage constraint.

## 3. Profile Syntax

Source files use UTF-8 with one statement per line. The parser skips blank lines and text from `//` to the end of the line. Names are case-sensitive and match `[A-Za-z_][A-Za-z0-9_]*`. Objects, events, and named expressions share a namespace within the file. Keywords and built-in function names are reserved. The first two statements are required. The rest can use forward references.

| Syntax | Meaning |
|---|---|
| `nsl 0.1` | Language version. An unsupported version produces an error. |
| `scene W H duration D fps F bg COLOR` | The canvas dimensions and frame rate are positive integers. The duration in seconds is nonnegative. Use D = 0 for a single image. |
| `circle id r=… [x=…] [y=…] fill=…` | Center (x, y) and radius r > 0. |
| `rect id w=… h=… [x=…] [y=…] fill=…` | Top-left corner (x, y) with positive width and height. |
| `path id d="…" [x=…] [y=…] fill=…` | Custom closed contour in local coordinates, translated by (x, y). |
| `segment id x2=… y2=… w=… [x=…] [y=…] fill=…` | Round-capped segment from (x, y) to (x2, y2) with width w > 0 in canvas units. |
| `glow id r=… [x=…] [y=…] fill=…` | Radial glow centered at (x, y) with radius r > 0 and color `fill`. |
| `let name = expr` | Named numeric expression evaluated at the requested time. |
| `event name = expr` | Named time in seconds within the scene. The expression can reference other constant events and expressions. |
| `bind id.prop = expr` | Assigns the evaluated expression to the property whenever the scene is evaluated. |
| `attach child to parent` | Gives the child the parent's x and y coordinates throughout the scene. The child's x and y must have no other explicit source. |
| `place a on b` | Aligns the bottom of shape a with the top of rectangle b by controlling a's y-coordinate. |
| `track id.prop = time:value -> time:value …` | Two or more keys. Key times and values are constant expressions that are recomputed after an edit. |
| `require covered(a,b) at time` | Checks coverage at the given time, including the end of the scene. |
| `set id.prop = literal` | Edits an existing scene. The edit is passed separately from the source file. |

Square brackets mark optional fields. Shape fields can appear in any order. The defaults for x and y are zero. Numeric fields accept signed integer and decimal literals, with a period as the decimal separator. Color literals use sRGB `#RRGGBB`. Circles, rectangles, paths, and segments use solid paint. The canvas clips geometry beyond its bounds.

Expressions support numbers, declared names, `id.prop` references, parentheses, unary minus, the binary operators `+ - * /`, and the one-argument functions `sin` and `cos` in radians. Operators follow standard arithmetic precedence. Binary operators at the same precedence associate left to right. Division by zero and nonfinite results produce errors. A constant expression is independent of every track, including through transitive references. Events and key times require constant expressions.

A path accepts the absolute commands `M x y`, `L x y`, `C x1 y1 x2 y2 x y`, and `Z`. Use space-separated numeric literals and write each command explicitly. Each subpath starts with `M`, contains at least one segment, and closes with `Z`. The fill uses the nonzero winding rule. For example, `path sail d="M 0 0 L 0 60 C 20 55 38 40 45 30 Z" x=110 y=25 fill=#31547C` defines a custom sail contour.

`place` expands to an equivalent binding. It uses `bind a.y = b.top-a.r` for a circle and `bind a.y = b.top-a.h` for a rectangle. The author sets x independently, which lets an object move past the edge of the support. The compiler includes the expanded binding when checking for multiple sources and dependency cycles.

`attach` binds the child's coordinate origin to the parent's origin. Geometry, drawing order, and other properties are independent. Events can also use the restricted [shutter reveal model](NSL-derived-events.md#shutter-reveal) to start actions at a sight-line crossing.

## 4. Evaluation and Conflicts

1. **Space.** The origin is at the top left. The x-axis points right and the y-axis points down. One unit equals one pixel at the declared export size. Export scaling is uniform. Circles and rectangles expose the computed bounds `left`, `right`, `top`, and `bottom`. For a circle, `left = x − r`. For a rectangle, `bottom = y + h`. Paths support x and y translations in this profile.
2. **Time.** Key times increase strictly within [0, D]. Values interpolate linearly between keys and hold the nearest key value before the first and after the last key. The engine can evaluate any time t ∈ [0, D] directly. Animation export samples t = k/F for integers k ≥ 0 and k/F < D. A four-second scene at 30 frames per second yields 120 frames. The final pose at t = 4 can be requested separately. D = 0 exports one frame.
3. **Dependencies.** A numeric property can have one explicit source, either a declaration literal, a binding, or a track. A default applies if an explicit source is absent. A binding or track can supply a required geometry field. Colors and path commands are literals. Multiple sources, unknown references, and dependency cycles produce errors. Cycle detection includes computed bounds. Expressions evaluate in topological order.
4. **Drawing.** Each shape is drawn over earlier shapes in declaration order. Coordinates retain their fractional part until rasterization. At a given t, the ordered shapes, geometries, and colors form the reference representation for exchanging frames between engines. Bit-identical PNG output also requires identical antialiasing and color conversion.
5. **Coverage.** `covered(a,b)` checks whether an opaque rectangle b covers a supported shape a. The rectangle must be drawn after a, and its bounds must contain all four bounds of a. Contact at an edge is allowed. The check uses scene coordinates before canvas clipping. The `at` form checks a single time. The [interval form](NSL-components-and-intervals.md) checks an entire span.
6. **Validation.** The compiler checks syntax, types, references, sources, and key order. It then evaluates the initial and final poses and every time specified in a `require` statement. Requests for other frames also check property ranges. An error at an intermediate time stops export and reports t. Checks at a finite set of poses guarantee the conditions at those poses.
7. **Edits.** A `set` batch applies atomically to the supplied scene revision. It can replace a literal, including a default value. Attempting to edit a computed property reports its source. A batch that writes a property twice or targets a stale revision is rejected. After recomputation and validation, a successful batch publishes a new revision. A rejected batch leaves the last accepted scene available. Conflict diagnostics report the proposed values.

A diagnostic includes the error code, the source line or edit command, the relevant names, and the time when available. A `require` violation also reports the observed and expected values. For example, `set wheel.r = 60` can produce `E_REQUIRE at 2s: wheel.x bounds [240,360] exceed post.x bounds [255,345]`. Reference checks compare scene coordinates with an absolute tolerance of 0.000001 units.

The geometry fields of `segment` and `glow` accept literals, bindings, and tracks. A glow has the bounds of a disk of the same radius. Its opacity uses linear interpolation between the (normalized distance from center, opacity) pairs `(0, 0.95)`, `(0.22, 0.46)`, `(0.56, 0.12)`, `(0.79, 0.025)`, and `(1, 0)`. `covered` can check whether a rectangle drawn later covers the glow. Operations that require computed bounds produce `E_TYPE` for a segment.

## 5. Reference Cases

| Input | Expected result |
|---|---|
| Original scene at t = 0 | The wheel's center is (60, 180). |
| Original scene at t = 2 | The center is (300, 180). The horizontal bounds [280, 320] lie inside [255, 345], so the post covers the wheel. |
| Radius 40 at t = 4 | The right edge is 560 and the bottom edge is 200. Both match the original values at that time. |
| Set radius to 60 after accepting 40 | `E_REQUIRE` at t = 2. Querying the current scene still returns radius 40. |
| Replace `place wheel on table` with `bind wheel.y = wheel.bottom` | Dependency cycle through the computed bound. |
| Apply `set wheel.x = 12` | Error writing to a property controlled by a track. |
| Set `circle dot x=10.25 y=7.5 r=2 fill=#123456` in a separate static scene | The frame representation preserves the fractional center (10.25, 7.5). |

The 0.1 core covers filled contours, analytic dependencies, and motion. The initial extension candidates included text, transformed groups, reusable components, audio, 3D, and physics. Track the need for extensions against tasks the core cannot express. Repeated details, for example, require multiple declarations in the core. A graphics library with a loop may produce shorter descriptions for such illustrations.

## 6. Proposed Evaluation Criteria

**Hypothesis.** Given the same access to geometry, feedback, and compute, a flagship model using NSL consumes fewer tokens for a correct result and preserves more requirements across a sequence of edits. This section proposes an evaluation protocol and decision thresholds.

**Baselines.** For still images, use SVG with groups, definitions, and reuse enabled. For motion, use SVG with JavaScript or GSAP, rendering and revising from feedback. MotionGraphicsBench provides a reproducible version of that workflow. Include Manim for mathematical animation. To isolate the effect of the language, give Python access to the same operations, dependencies, diagnostics, and engine as NSL. Before testing, pin versions and select the strongest reproducible method available for each category on a separate development set. Reserve the held-out test set for evaluation. [MotionGraphicsBench and its runner](https://huggingface.co/datasets/figma-ai/motion-graphics-bench) · [Manim Community](https://www.manim.community/)

**Tasks.** Evaluate illustration from a brief, animation authoring, and sequences of edits separately. Include precise coordinates, custom geometry, repeated details, synchronization, occlusion, and conflicts. Mix tasks suited to different methods. Fix the full task set and record the share each method can express before testing. Count unsupported tasks as failures in the overall results. Provide semantically equivalent starting scenes and a common visual reference. For public SVG tasks, report conversion cost and import losses separately. The reference cases in Section 5 exercise the implementation and stay outside the held-out test set.

**Protocol.** Test at least two current flagship models from different families. Record the exact model version, reasoning settings, date, token budget, number of attempts, and access to frame previews. Compare methods within each model on identical tasks. Give each method equal access to feedback and revision. Keep validators private and independent of the NSL compiler. Save every attempt. Verify visual coordination on the resulting frames, and randomize which result is presented first in blind composition judging. Spatial and temporal predicates from MoVer inform the motion checks. [MoVer](https://mover-dsl.github.io/)

**Initial decision thresholds.** Agree on the targets before examining results. On the held-out set, for each of the two models, NSL should use at least 25% fewer total tokens per successful task and produce at least 10 percentage points more fully correct edit sequences than the strongest applicable baseline for each metric. Total token counts include instructions, reference material, prompts, responses, reported reasoning, and failed attempts. Use provider reports to count each token once. Cost per success is undefined if every attempt fails. Also report first-attempt success, latency, call and render costs, violated conditions, and results by task category.

**Visual quality and interpretation.** The proposed tolerance is five percentage points below an even preference share in blind pairwise judging, with ties counting as half a vote for each method. Report paired 95% confidence intervals by resampling tasks. Any claim of advantage must clear the relevant confidence bound, including a lower bound of at least 45% for visual preference. Use a small pilot to estimate variance and choose the held-out sample size. If NSL and the equivalent Python library both outperform other baselines, their head-to-head comparison estimates the contribution of the NSL syntax. Conclusions apply to the profiles, task types, and model versions tested.
