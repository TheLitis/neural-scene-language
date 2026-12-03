# Depot Reveal Study

## Stage 1. Exact scene witness

A courier holds the handle of a rising shutter. Three observers turn toward the courier when their sight lines clear the shutter. A wide shot and a closer shot sample the same scene state on one timeline. The test edits the door's speed and checks whether contact and reaction timing follow the edit.

```nsl
attach hand to handle
event seen1 = reveal(shutter, eye1, cue)
```

Run the cases below in order. Check contact in world coordinates, which remain common to both camera compositions.

| Case | Expected result |
| --- | --- |
| Opening speed 70 | Hand and handle share a center throughout the motion. Each reaction begins at its observer's exact reveal event. |
| Patch speed to 35 | Contact and final lift are preserved. Each reveal takes twice as long from the opening start. Each reaction's offset from its reveal is preserved. |
| Patch lift to less than $B(t_0)-q$ for every observer | The edit is rejected because the shutter fails to clear a required sight line. The last accepted revision and its event times remain available. |

### Geometric model

Coordinates increase to the right and down. The door is painted as a rectangle and represented for sight tests by an opaque span on the vertical line $x=s$. An observer's eye $E=(x_e,y_e)$ and the courier's cue $C=(x_c,y_c)$ are static and on strictly opposite sides of this line. Their sight segment intersects it once, at height

$$
q = y_e + (y_c-y_e)\frac{s-x_e}{x_c-x_e}.
$$

Let $B(t)$ be the shutter's lower edge. The door starts with its upper edge at or above $q$ and $B(t)>q$. As the shutter rises, its upper edge stays above the intersection, so the sight line first clears at the earliest $t$ with $B(t)\le q$. A ray grazing the lower edge counts as clear. During a constant-speed lift starting at $t_0$, the lower edge is $B(t)=B(t_0)-v(t-t_0)$, so

$$
t_{\mathrm{reveal}}=t_0+\frac{B(t_0)-q}{v}.
$$

The event exists if the final edge satisfies $B_{\mathrm{end}}\le q$. All inputs and divisions are rational in the exact profile. More generally, a piecewise-affine nonincreasing lower edge reaches the threshold at an exact key or by linear interpolation on the first segment that brackets it.

Attachment gives the hand the handle's center at each time by definition. The camera only changes the projection of that common state. The certificate is for one stationary sight segment per observer and a single shutter plane. Rendered visibility also depends on the painted door thickness, other geometry, camera framing, and pixel sampling. Perceived clarity is assessed through viewing.

### Evidence from Stage 1

The [source scene](depot-reveal.nsl) uses `set timing.x = 35` to halve the opening speed. Its three reactions remain ordered 1, 3, 2. Times below are seconds from the start of the clip. Each reaction track starts at the corresponding reveal time.

| Observer | Original | Half speed |
| --- | ---: | ---: |
| 1 | 2075/1204 (1.723) | 1473/602 (2.447) |
| 3 | 51031/26040 (1.960) | 38011/13020 (2.919) |
| 2 | 18427/8645 (2.132) | 28209/8645 (3.263) |

The verifier derives the expected times from the sight geometry and constant-speed motion. It checks the shutter edge and each reaction just before, at, and just after the predicted reveal. It checks contact and rollback at every output frame time and at the final pose, totaling 193 times per revision. `set timing.y = 10` fails with `E_EVENT` because the shutter never clears the first sight line. Revision 1 remains accepted with the same event times and frame geometry.

```sh
node benchmark/film/research/verify.mjs
node benchmark/film/research/verify.mjs --export  # Requires FFmpeg
```

[Watch the original and half-speed cuts side by side](../media/depot-reveal-retime.gif). These results describe one authored scene. Stage 2 evaluates model authoring and perceptual quality.

## Stage 1b. Matched plain JavaScript control

We gave an [independent timing controller](plain-svg.mjs) the same 228 vector shapes and four affine pose controls. The [artwork extractor](matched-artwork.mjs) prepares that drawing data once from the original rig. The JavaScript controller then calculates motion, ray intersections, reaction times, and edit validation using ordinary numeric JavaScript. At playback it uses the prepared drawing data. Both controllers feed the same SVG emitter and camera cuts.

The [comparison](compare-control.mjs) applies seven successive edits to both versions. Both accepted four edits and rejected three conflicts, preserving their last accepted revisions and accepting valid edits after rejection. All four event times agreed within the declared tolerance. For the original and each step, the script checked 193 poses, including the final pose. Across 1,544 pairs, the largest coordinate difference was approximately $1.14\times10^{-13}$ canvas units. The acceptance tolerance was $10^{-8}$ canvas units.

The pixel check rasterized all 192 output frames of the original and each of the four accepted edits at 480 × 270. All 960 frame pairs matched byte for byte, covering 124,416,000 compared pixel positions.

```sh
node benchmark/film/research/matched-artwork.mjs
node benchmark/film/research/compare-control.mjs --pixels
```

The matched rig fixes drawing, blocking, and camera. This phase measures reproduction and revision behavior on that rig. Artistic direction, rig authoring, and model tokens fall under the separate held-out comparison.

## Stage 2. Matched authoring and editing comparison

This stage has yet to run. Use new held-out scenes and compare NSL with two controls, plain SVG plus JavaScript and JavaScript calling the same semantic kernel as NSL. Keep assets, visual and animation capabilities, briefs, model version, reasoning budget, retry limits, and preview access matched. Use the same edits, including feasible changes and explicit conflicts. Check declared geometry, event timing, diagnostic accuracy, and atomic rollback with an independent validator. Randomize the display order and conceal the method labels for the visual review.

Before running, freeze the scene set, sample size, model configuration, acceptance rubric, and analysis. Include edit chains that change event order and affect more than one previously established relationship. Follow a rejected edit with a feasible one. In the authoring briefs, leave staging, composition, and camera timing open to each method, while giving all methods the same rig and rendering capabilities. Report paired results against each baseline. The comparison with the shared kernel helps estimate the contribution of the notation under matched semantic operations.

| Outcome | Decision threshold |
| --- | --- |
| Visual preference | Proposed share of at least 65%, counting a tie as half a preference for each method, with a scene-clustered 95% confidence interval whose lower bound exceeds 50%. |
| Reasoning cost | Proposed reduction of at least 25% in reasoning tokens per accepted clip. Sum tokens across all attempts, including revisions and failures, then divide by the number of accepted clips. A method with zero accepted clips cannot meet this criterion. Record full provider token counts separately. |
| Edit reliability | Previously agreed gain of at least 20 percentage points in the share of fully correct edit sequences, including conflict handling and the state used for the next edit. |
