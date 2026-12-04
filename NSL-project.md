# NSL 2D project profile

The project profile describes a whole edited film as one revision. It uses reusable illustrated assets, articulated actors, timed events, prop attachments, and camera cuts. The [original scene language](NSL-0.1-draft.md) and its [exact geometry profile](NSL-exact.md) retain their existing entry points.

```sh
node src/cli.mjs project init source.json project.json
node src/cli.mjs project inspect project.json
node src/cli.mjs project preview project.json draft.png --times 3,9,15,20
node src/cli.mjs project review project.json review --time 3 --crop 120,80,200,160 --layer keeper.hand
node src/cli.mjs project review project.json motion --range 2,3.2 --samples 6 --crop 120,80,200,160 --layer keeper.hand
node src/cli.mjs project exposures project.json --time 3
node src/cli.mjs project pencil project.json pencil.mp4
node src/cli.mjs project apply project.json patch.json
node src/cli.mjs project preview project.json final.mp4
```

`preview` accepts a single `--time` for SVG or PNG, `--times` for a contact sheet, and `--range FROM,TO` for a window of GIF or MP4. Animated exports include the first sample and exclude the end time. The CLI writes state through a temporary file under an exclusive writer lock. Invalid or stale edits leave the accepted file available. If a process is killed while writing, remove its `.lock` file after checking that no writer is active.

## Reviewing and refining a drawing

`project review` renders one accepted revision at a given time to a new directory. It saves the complete color frame, a smaller thumbnail, a grayscale values view, and transparent ink and paint views. An optional `--crop X,Y,WIDTH,HEIGHT` extracts a rectangle in integer output pixels after camera framing. An optional `--layer ACTOR.LAYER` isolates the selected layer in the same framing and limits the ink and paint views to that layer. The isolated layer retains its posed transform and own clipping.

The ink view selects explicit strokes and variable-width brushes. The paint view selects ordinary fills and procedural marks. A colored shape drawn as a fill remains a fill in the paint view, even when it represents a contour or shadow. Use the complete frame to judge how the layers combine, and use the separate views to find which marks to change.

`manifest.json` identifies the project revision, shot, time, sizes, and the selected drawing. The selected layer's `localToPixel` matrix maps its drawing coordinates to screen coordinates. For `[a,b,c,d,e,f]`, a local point `(x,y)` appears at `(a*x + c*y + e, b*x + d*y + f)`. A layer can use a base drawing, a named substitution, or a blend between two authored drawings. Layer reviews also list the active pigment fills and their edge zones when present.

Use `--neighbors BEFORE,AFTER` to add `onion.png`. Leave either entry empty to use a single neighbor. The earlier, later, and current poses are rendered through the current camera. The earlier pose is red and the later pose is cyan, both at reduced opacity. The current pose is drawn above them. Use `--layer` to compare a limb or prop in isolation. Use `--role ROLE` to save `role.png`, a transparent view of layers with that role. A review with both options restricts the role and onion views to their intersection. The manifest's `roles` inventory lists the named actor layers available for inspection.

For a motion retake, use `review --range FROM,TO`. The output contains `clip.mp4` at the project's frame rate and `contact.png` with uniformly distributed samples from that clip's frame grid. The range includes its start and excludes its end. `--samples` accepts 2 to 12 and defaults to 6. A shorter clip uses each available frame once. Use `--crop` for `detail.png` at a fixed screen rectangle and `--layer` for `onion.png` with adjacent frames of the indicated layer. Each onion panel registers its neighbors to the current camera and omits neighbors across cuts. The manifest identifies the revision, range, sample times and frame indices, active shots, and per-sample drawing selection and local-to-pixel transform when a layer was selected. Its video dimensions include the encoder's padding for odd source dimensions. Use `--anchor ACTOR.ANCHOR` to report the largest step between consecutive playback frames in scene units and output pixels. The two measurements use the same frame grid and skip steps across cuts. Attach the relevant sheet or crop to ground a requested retake in rendered poses. Use the clip to check spacing and timing at playback speed.

`project pencil` makes a still or playable line test on a warm paper background. It uses the ink pass by default. `--role ROLE` shows the full authored artwork for that role. Use `--time` for a still or `--range FROM,TO` for a segment of a GIF or MP4.

When using a model as the author, attach the actual `frame.png` and `crop.png` alongside the manifest and the relevant layer source. Ask for a single localized change, apply its revisioned patch, and export a second review at the same time and crop. The new images can be attached for the next inspection. A generated path in a tool message is a reference to the file. The host needs to provide its pixels as image input.

Use `insertShape`, `replaceShape`, and `removeShape` for local edits to the shapes in a drawing. Each operation names the asset with `id`, the layer with `layer`, an optional `drawing`, and a zero-based `index`. Omit `drawing` or use `default` to edit the base drawing. `insertShape` inserts before the index, with the current length appending to the end. `replaceShape` and `removeShape` address existing slots. Insert and replace carry a complete `value` shape. Indices refer to the shapes after all earlier operations in the patch.

```json
{
  "revision": 0,
  "ops": [
    {
      "op": "insertShape",
      "id": "keeperArt",
      "layer": "handShadow",
      "index": 0,
      "value": { "type": "path", "d": "M 3 8 Q 7 11 13 9 L 12 11 Q 7 13 3 8 Z", "fill": "#654237", "opacity": 0.4 }
    }
  ]
}
```

All instances of that asset receive the edit. The compiler checks the complete proposed revision before writing it. A morph layer can require corresponding changes to multiple drawings in one patch, and accepted contact and visibility checks still apply to the edited project.

### A local drawing retake

Use an actor's `drawingOverrides` to select an alternate drawing for one layer during a bounded action. An override holds from `start` up to but excluding `end`. Bounds accept event-relative references and resolve again on a cue change. The normal pose and exposure selection resumes at the end of the interval. The current rig, anchors, contacts, and visibility checks still apply. Relevant visibility rules also check override boundaries and a sample inside their overlap with the rule, including intervals shorter than a frame. Intervals for the same actor and layer may touch and must have disjoint interiors.

```json
{
  "revision": 0,
  "ops": [
    { "op": "addDrawing", "id": "keeperArt", "layer": "sleeve", "drawing": "underLoad",
      "value": { "holdOnly": true, "shapes": [
        { "type": "path", "d": "M 0 0 Q 22 -6 44 0 L 44 13 Q 22 17 0 12 Z", "fill": "#416172" }
      ] } },
    { "op": "setDrawingOverride", "id": "keeper", "override": "liftFold",
      "value": { "layer": "sleeve", "drawing": "underLoad", "start": "grip", "end": "release" } }
  ]
}
```

`addDrawing` names the asset and registers an unused drawing identifier. A named drawing with `holdOnly: true` can use its own topology and can appear as a held drawing or override. Blending into or out of such a drawing is rejected. `setDrawingOverride` names the actor and adds or replaces the row by identifier. `removeDrawingOverride` takes the actor as `id` and the row identifier as `override`. `project inspect` lists the resolved intervals. `project review` reports the effective drawing for its sample even when the original layer used a pose or exposure blend.

## Project objects

| Field | Meaning |
| --- | --- |
| `width`, `height`, `fps`, `duration` | Output size, frame rate, and duration in seconds |
| `background` | Optional hex color |
| `assets` | Drawing definitions keyed by identifier |
| `actors` | Ordered instances, from back to front |
| `events` | Named times in seconds |
| `shots` | Cuts, cameras, and optional reorderable groups |
| `attachments` | Optional intervals that align two world anchors |
| `points` | Optional editable named points in world coordinates |
| `contacts` | Optional two-joint constraints for supports and reaches |
| `conditions` | Optional precedence constraints with a minimum gap in seconds |
| `visibility` | Optional screen-space and foreground checks for named action anchors |
| `lighting` | Optional point lights, receiving layers, and shadow outlines |
| `palette` | Optional named solid colors shared by drawings and paint recipes |
| `minShotDuration` | Minimum time between adjacent cuts, default 0.25 seconds |

An asset has `layers`, optional `paints`, and optional `anchors`. A layer has an `id`, a list of `shapes`, and optional `parent` and `transform`. Layer declaration order sets the paint order. Parent links supply transform and opacity inheritance. An anchor such as `{ "layer": "hand", "x": 7, "y": 2 }` gives a named local point. Drawing primitives use SVG geometry for paths, rectangles, ellipses, circles, lines, polylines, and polygons. A shape may reference a linear, radial, or pigment paint with `"fill": "@paintName"`.

An actor has an `id`, an `asset`, an optional root `transform`, and optional named `parts` overrides. Transform fields are `x`, `y`, `rotation` in degrees, `scaleX`, `scaleY`, `pivotX`, `pivotY`, and `opacity`. Root opacity fades the composite actor. A layer's opacity multiplies into its descendants' rendered layers. A `tracks` entry such as `"parts.arm.rotation"` supplies ordered keys `{ "at": 3.5, "value": 20, "ease": "smooth" }`. Omitted easing is linear. `smooth`, `in`, `out`, and `hold` apply to the segment after a key.

Keys, cuts, and attachment endpoints accept a number, an event name, or `{ "event": "reveal", "offset": -0.5 }`. A reference such as `{ "between": ["catch", "release"], "fraction": 0.6 }` keeps an in-between motion beat at the same relative position as an action stretches or contracts. The compiler uses rational comparisons for event offsets, cut order, and minimum gaps. Pose interpolation, transforms, and rendering use floating point.

### Authored spacing

When importing timed drawings or authoring a sequence in JavaScript, `cueSheet` converts pencil-test timestamps into these event references. Declare the original cue times once. For example, `const at = cueSheet({ opening: 0, touch: 3, end: 6 })` makes `at(3)` the event `"touch"` and `at(4.5)` the midpoint of the touch-to-end interval. Import the helper from `src/project-timing.mjs`, declare the named events in the project, and use the returned stamps in tracks, exposures or footfalls. A later `setEvent` patch updates the compiled motion from the serialized project.

Paths, numeric tracks, camera and light keys, and performance beats accept a piecewise `ease` curve such as `[[0,0],[0.2,0],[0.55,0.72],[0.85,0.97],[1,1]]`. Each pair gives a fraction of segment time and a fraction of the change to the next value. The pairs start at `[0,0]` and end at `[1,1]`, with strictly increasing times and nondecreasing progress. Equal adjacent progress values create a hold. The compiler interpolates linearly between pairs and keeps their proportions when an event moves.

Put the curve on the **outgoing** key for paths, numeric tracks, camera, and lighting. On a performance beat it describes the **arrival**, just like the named easing. For a held prop followed by a lift, put another key at the same prop position at the start of the lift and put its spacing curve there. An outgoing named `hold` retains the old value until the next key, which can create a jump if that key has a different position. Use separate position keys to author a reversal or settling motion.

## Procedural paint

A layer can clip its own drawing and generate repeatable texture in local coordinates.

```json
{
  "id": "coat",
  "shapes": [{ "type": "path", "d": "M 0 0 H 50 L 66 72 H -12 Z", "fill": "#547480" }],
  "clip": { "type": "path", "d": "M 0 0 H 50 L 66 72 H -12 Z" },
  "details": [
    { "kind": "grain", "seed": "coat", "count": 300,
      "bounds": { "x": -12, "y": 0, "width": 78, "height": 72 },
      "colors": ["#c2cead", "#172b40"], "size": [0.8, 3.4], "opacity": [0.08, 0.26] }
  ]
}
```

`grain` paints irregularly oriented ellipses, `stipple` paints dots, and `dash` paints strokes. The optional `angle` specifies a degree or degree range. Bounds place mark centers. The layer's own figures and marks share the same optional clip, which follows the layer transform. A seed reproduces the same texture on every frame. Up to 3,000 marks can be requested per recipe and 12,000 per layer.

A `brush` shape describes a pressure-varying stroke along `[x, y, width]` knots. Width is the full stroke width in layer coordinates. A zero width tapers to a point. Open strokes need at least two knots and have rounded ends where the width is positive. Use `"closed": true` and at least three knots for a continuous contour. A stroke can define up to 1,024 knots. `fill` accepts the same solid colors and named paints as paths, and `opacity` controls the stroke as a whole.

```json
{
  "type": "brush",
  "points": [[0, 0, 0], [12, -6, 2.5], [28, 1, 4], [41, 12, 0.6]],
  "fill": "#292633"
}
```

The renderer expands the stroke into a filled outline, so it travels with the layer and works with its mask, lighting, and visibility. Held drawings may use any authored brush strokes. A morph requires corresponding knots and matching `closed`, `fill`, and `opacity` settings across drawings. It interpolates the knots and widths before expanding the outline.

### Articulated contours

A `rigPath` is one painted path whose control points follow named layers in the same asset. Use it for sleeves, trouser legs, a waist, or other contours that span joints. Each command is an array containing an uppercase SVG operation followed by its points. A point `["layer", x, y]` uses coordinates local to that layer. A point with `a`, `b`, and `mix` blends the two posed points, with the weight from zero to one. The renderer evaluates the points after attachment and contact solving, then maps the path back into the drawing layer so its normal paint, clip, and lighting retain their meaning.

```json
{
  "type": "rigPath",
  "commands": [
    ["M", ["upperArm", -7, -13]],
    ["C", ["upperArm", 24, -16], {"a":["upperArm",58,-11],"b":["forearm",3,-11],"mix":0.5}, ["forearm", 48, -8]],
    ["L", ["forearm", 51, 8]],
    ["Q", ["upperArm", 37, 17], ["upperArm", -7, 11]],
    ["Z"]
  ],
  "fill": "@wool"
}
```

Paths begin with `M` and use `M`, `L`, `Q`, `C`, and `Z`. The shape can use the usual path styles and can appear in held drawings. Use regular clip geometry for explicit masks. Use separate held drawings when changing a rig path's authored topology. The deformation already follows the solved rig between poses.

### Pigment fills

An asset can use `type: "pigment"` in its named paints. This bakes a raster surface with broad tonal variation, directional marks, and fine paper grain. Shapes use it with `fill: "@coatWool"` and retain their vector outlines, holes, and strokes. The bounded surface follows the layer. The same seed and parameters reproduce the surface through movement, morphing and cue edits.

```json
{
  "coatWool": {
    "type": "pigment",
    "colors": ["#263940", "$coatMid", "#78918a"],
    "bounds": { "x": -24, "y": -36, "width": 128, "height": 92 },
    "seed": "heavy-wool",
    "angle": 27,
    "scale": 1.4,
    "variation": 0.8,
    "grain": 0.16,
    "streak": 0.65
  }
}
```

Specify 2 to 8 hex colors in tonal order. The middle of the palette is the resting tone. `bounds` is the painted rectangle in drawing-layer coordinates. Give it enough room for the full outline and any morphs. Areas outside that rectangle are transparent. `scale` controls the size of the color pools from 0.25 to 4, `variation` sets their contrast from 0 to 2, and `angle` directs the streaks clockwise from the positive x-axis. `grain` and `streak` are independent strengths from 0 to 1. The bake limits its texel dimensions and area and embeds the named surface in SVG. Very large extents trade raster detail for coverage. Use separate painted shapes for deliberate highlights and shadows inside those materials.

### Palette roles and edges

Use `$slot` in shape colors, gradient stops, and brush or procedural mark colors to refer to the project `palette`. A palette contains named solid hex colors. Gradients keep using `@paintName` when referenced from shapes. The patch `{ "op": "setPaletteColor", "id": "coatMid", "value": "#b6654b" }` updates that existing palette slot across all assets and drawings in the accepted revision.

A layer can declare a `role` identifier such as `shadow`, `contact`, or `effects`. Roles label authored artwork for inspection and pencil tests. Several layers can share a role. `edgeSoftness` specifies Gaussian softness in world units after the drawing clip and before layer opacity. Zero gives a crisp edge. Use it on the layers whose edge treatment should soften, so an adjacent hard contour or a contact accent stays independently controllable.

A layer can also declare up to eight `edgeZones` to soften selected portions of its paint and contour. Each has an `id`, a layer-local `mask` with clip geometry, a positive blur `radius`, and an optional `feather` for the boundary of the zone. Radius and feather use world units. The renderer applies the zones in declaration order, after the drawing clip and whole-layer softness and before lighting and layer opacity. For example, soften the shaded jaw with `{ "id": "jaw", "mask": { "type": "ellipse", "cx": 12, "cy": 21, "rx": 15, "ry": 9 }, "radius": 2.2, "feather": 4 }` while retaining a sharp nose or eyelid outside it. Visibility samples include the resulting softened paint.

Use `detailTransform` on a layer or a drawing to move its procedural marks in layer-local coordinates. It takes the geometry transform fields, including position, scale, rotation, and pivot. A named drawing inherits omitted values from the layer. The marks move within the current clip. When compatible drawings morph, their detail transforms interpolate along with the drawn contours, while the seed keeps individual marks consistent.

## Scene lighting

An event can light the layers around a moving prop. A source's `position` is a named project point or a posed `actor.anchor`. Its radius is measured in world units. Intensity and receiver strength are between zero and one and default to one. Intensity keys accept ordinary event references and easing. They clamp to the first and last key values outside the keyed span.

```json
{
  "lighting": {
    "sources": [{
      "id": "lamp", "position": "lantern.flame", "color": "#ffd197", "radius": 280,
      "keys": [{ "at": 0, "value": 0, "ease": "hold" }, { "at": "ignition", "value": 0.8 }]
    }],
    "receivers": [
      { "actor": "keeper", "layer": "face", "strength": 0.5, "normal": [1, 0] },
      { "actor": "roof", "layer": "tiles", "blockers": ["rim"] }
    ],
    "blockers": [{
      "id": "rim", "actor": "lantern", "layer": "base",
      "outline": [[-10, 0], [10, 0], [14, 8], [-14, 8]]
    }]
  }
}
```

The renderer applies a color falloff inside the paint and clip of the receiving layer, including the current drawing in a morph. The color pass preserves paint alpha and layer order. A receiver can give a local `normal` to reduce illumination as it turns away from the source. It can select `lights` and `blockers` by ID. Omitted lists select all entries, while `[]` selects none. Each blocker has a strictly convex outline in the local coordinates of its layer. Its hard shadow follows the posed outline. A layer does not block itself, and an outline containing the source casts no shadow for that source.

Use a receiver's ordered `zones` array to give separate painted areas their own response to the same light. A zone has an `id` and a layer-local `mask` using the clip geometry syntax. The mask follows the complete posed layer hierarchy and is intersected with the current drawing's alpha. A zone can specify `strength` in `[0,1]`, `normal`, `lights`, a solid `tint` in `#rrggbb`, and `softness` as a Gaussian blur parameter in layer units. The raster feather can vary with orientation under nonuniform scaling. `origin` moves the point used to evaluate a directional normal. Strength multiplies the receiver strength. The receiver supplies defaults for normal and lights and applies its blockers to all zones. Tint replaces each selected light's color within that zone. Overlapping zones composite in declaration order. A receiver with no `zones` continues to light its entire painted layer.

```json
{
  "actor": "keeper", "layer": "face", "strength": 0.8,
  "zones": [
    { "id": "cheekbone", "mask": { "type": "ellipse", "cx": 12, "cy": -8, "rx": 17, "ry": 9 },
      "origin": [10, -6], "normal": [1, 0], "lights": ["lamp"], "softness": 2, "tint": "#ffc98d" }
  ]
}
```

## Character performance

An actor can declare reusable sparse poses, event-relative beats, and secondary movement.

```json
{
  "performance": {
    "poses": {
      "idle": { "parts.head.rotation": 0, "parts.antenna.rotation": -4 },
      "notice": { "parts.head.rotation": -13, "parts.antenna.rotation": 18 }
    },
    "beats": [{ "at": 0, "pose": "idle" }, { "at": "reveal", "pose": "notice", "ease": "overshoot" }],
    "delays": { "parts.antenna.rotation": 0.08 },
    "secondary": [{ "channel": "parts.antenna.rotation", "amplitude": 8, "period": 0.42,
      "start": "reveal", "end": { "event": "reveal", "offset": 0.95 }, "fadeOut": 0.95 }]
  }
}
```

The optional beat easing describes the transition **into** that pose. It defaults to `smooth` and also accepts `anticipate` and `overshoot`. Each channel interpolates between the beats that name it. Before its first beat it uses the authored transform or conventional track, so the first pose should match that baseline for a seamless start. A delay moves only that channel's pose beats in seconds. Secondary motion adds a sinusoidal offset atop the resolved pose or track. Its `phase` is measured in cycles, and optional `fadeIn` and `fadeOut` are seconds. Contact constraints then solve the posed limbs against their targets.

### Drawn poses

Give a layer named `drawings` to change its silhouette at a pose beat. Each drawing supplies its own shapes in the layer's local coordinates. For example, a layer can use a closed hand as its base and provide an open hand as a named drawing.

```json
{
  "id": "hand",
  "parent": "forearm",
  "shapes": [{ "type": "ellipse", "cx": 8, "cy": 0, "rx": 8, "ry": 6, "fill": "#ad693e" }],
  "drawings": {
    "open": { "shapes": [{ "type": "path", "d": "M 0 -4 Q 10 -3 19 -10 L 22 -6 Q 14 2 7 6 L 0 4 Z", "fill": "#ad693e" }] }
  }
}
```

In the actor's `performance`, a pose can combine drawing names and transforms.

```json
{
  "poses": {
    "closed": { "parts.hand.drawing": "default", "parts.forearm.rotation": -7 },
    "release": { "parts.hand.drawing": "open", "parts.forearm.rotation": 3 }
  },
  "beats": [{ "at": 0, "pose": "closed" }, { "at": "release", "pose": "release" }]
}
```

The selected drawing takes effect at its beat, stays until the next beat that selects a drawing for that layer, and follows any channel delay. The layer shows its base drawing before the first selection and whenever the selection is `default`. Supply another named drawing at an intermediate beat to control the intermediate silhouette. Easing applies to the numeric channels, while drawing selections change instantly. The compiler rejects unknown names and delayed drawing beats outside the episode.

Layers retain their transform hierarchy, anchors, paint order, and asset paints through a drawing change. A drawing inherits the layer's `clip` and `details` by default. Override either for a different silhouette, or use `clip: null` and `details: []` to clear them. Visibility checks sample the selected drawing. Drawing selections belong to performance poses. Ordinary tracks and secondary offsets operate on numeric transforms.

### Morphing drawings

Set `"drawingInterpolation": "morph"` on a layer to interpolate contours between its drawing keys. The destination beat's easing controls the blend, with weights bounded to `[0, 1]`. Use `hold` easing for a deliberate cut on a morph layer. A layer displays its base drawing until its first drawing key. Layers default to `"drawingInterpolation": "hold"`.

```json
{
  "id": "scarf",
  "parent": "body",
  "drawingInterpolation": "morph",
  "shapes": [{ "type": "path", "d": "M 0 0 Q -19 7 -33 17 L -36 10 Z", "fill": "#ad693e" }],
  "drawings": {
    "gust": { "shapes": [{ "type": "path", "d": "M 0 0 Q -27 -14 -52 -5 L -54 -14 Z", "fill": "#ad693e" }] }
  }
}
```

Each named drawing must match the base drawing's shape count, order, primitive types, and authored paint properties. Include the same geometry fields in each drawing, even when an optional field equals its SVG default. Paths use corresponding SVG commands with the same case and arc flags, and polygons and polylines use matching point counts. Draw corresponding landmarks in the same order so features travel along the intended arcs. If the base drawing has a clip, named drawings can supply matching clip geometry. Detail marks retain their local positions and are clipped by the interpolated shape when a clip is present.

Key `parts.scarf.drawing` from `default` to `gust` to animate the example. Shape coordinates blend in layer space. The rig still determines the layer transform and its contact anchors. This keeps the geometry under the same camera, attachment, and visibility rules when a cue is edited. Use a held drawing layer for changes that need a different shape layout, such as a hand opening to reveal separate fingers.

### Drawing exposures

Use `exposures` on an actor to schedule individual drawings independently of rig keys. The keys of the object are layer IDs. Times may be seconds, event names, or event-relative expressions accepted elsewhere in the project.

```json
{
  "exposures": {
    "hand": [
      { "at": 0, "drawing": "default" },
      { "at": "reach", "drawing": "stretch" },
      { "at": { "between": ["reach", "catch"], "fraction": 0.6 }, "drawing": "breakdown" },
      { "at": "catch", "drawing": "closed", "interpolation": "morph", "ease": "out" }
    ]
  }
}
```

An exposure defaults to a hold. A morph on the destination key blends from its predecessor, with `linear`, `smooth`, `in`, or `out` easing. The first key holds its drawing. The base drawing holds before the first key. Held neighbors may use different geometry. A morph segment checks correspondence only for the drawings that it blends. A layer scheduled by exposures uses those keys for drawing selection. Numeric performance channels can still animate its transform.

`project exposures` returns the resolved key times and intervals. `--time SEC` also reports the evaluated drawing or blend at that time. Intervals use their start time and exclude the following key time. The final drawing is available at the project endpoint. Cue edits compile the exposure schedule, pose, contact and visibility checks as one revision.

## Editing an event

```json
{
  "revision": 0,
  "ops": [
    { "op": "setEvent", "id": "gullAlert", "value": 12.4 }
  ]
}
```

`setAsset` writes an asset definition. `setActor` and `setShot` replace definitions in their existing list slots. All operations in a patch share one revision check and one compile. A successful patch increments the revision once.

A shot's `camera` specifies top-left `x`, `y`, and visible world `width`. Output aspect ratio determines its height. An optional `moveTo` changes the camera smoothly over the shot. Within each contiguous run of the same `group`, the compiler sorts cuts by resolved start time. A group that moves past a neighbouring cut, or leaves any shot too short, makes the patch invalid. A shot can also declare `"cues": [{ "event": "gullAlert", "before": 0.35, "after": 0.5 }]` to protect its viewing window. The compiler rejects edits that shorten either margin. A patch can explicitly move the neighbouring locked cut to make room.

A shot may use `cameraKeys` for a push, hold, or change of framing within the shot. Each key sets `at` and any `camera` fields to override that shot's camera defaults. The first key must resolve to the cut's start and the last must remain within the shot. As with ordinary tracks, `ease` applies to the segment after the key. After the last key the camera holds its last framing or keeps following its last focus. Use one of `cameraKeys` and `moveTo` per shot.

An optional `focus` names a project point or posed `actor.anchor`. With a focus, `screenX` and `screenY` locate it in the composition as fractions from the left and top, defaulting to 0.5. The camera treats `x` and `y` as additional world offsets. A camera move can blend between different foci, change zoom, or switch an endpoint to absolute coordinates with `focus: null`.

An actor can use a `path` with `{ "at": 0, "x": 25, "y": 40 }` keys or `{ "at": "catch", "to": "courier.hand", "anchor": "grip" }` keys. A destination key resolves a named project point or evaluates an `actor.anchor` at its own time and aligns the optional local anchor to it. An attachment `{ "actor": "boat", "anchor": "grip", "to": "courier.hand", "start": "catch", "end": "release" }` maintains this alignment at each time in its interval. Matching path keys supply the approach and release positions. With continuous source and target tracks these joins are position-continuous. Actor dependencies must be acyclic.

## Supports and reaches

```json
{
  "points": {
    "footing": { "x": 40, "y": 65 },
    "pickup": { "x": 82, "y": 41 }
  },
  "contacts": [
    { "id": "brace", "actor": "worker", "anchor": "sole", "chain": ["thigh", "shin"], "to": "footing",
      "start": 1.2, "end": 2.4, "approach": 0.2, "release": 0.2 },
    { "id": "reach", "actor": "worker", "anchor": "hand", "chain": ["upperArm", "forearm"], "to": "pickup",
      "start": "catch", "approach": 0.25, "release": 0.3 }
  ]
}
```

A contact rotates two existing joint layers so the source anchor reaches a named point or an `actor.anchor` on another actor. The second joint must be a direct child of the first and the anchor must belong to its subtree. The first joint needs equal nonzero absolute scales. Parent transforms can include reflection and nonuniform scaling. The solver preserves the links' local geometry and the authored root motion. Independent limbs can stay engaged at the same time.

The target is held from `start` through `end`. Omitting `end` makes the hold instantaneous. Optional `approach` and `release` times blend between the authored and contact poses. Optional `bend` selects either world-space bend direction with `1` or `-1`. The default follows the authored bend. A contact locates its named point. A planted sole's angle, surface collision, and weight distribution remain authored.

A grasp combines a hand contact with the prop's existing attachment to that hand. Changing only the target point recomputes the hand pose, prop approach, and attached prop placement.

When two actors share a moving prop, its path can lead and both hands can solve contacts against the prop's distinct anchors. A named point on that path then controls the handoff location. The same point edit moves the prop and both constrained reaches.

```json
{
  "revision": 0,
  "ops": [{ "op": "setPoint", "id": "pickup", "value": { "x": 71, "y": 47 } }]
}
```

The compiler checks reachability on the output frame lattice and at contact and transition endpoints. An unreachable sample or overlapping use of the same joint subtree rejects the patch. At rendering time the solver evaluates the requested time directly. The compile-time coverage is limited to the sampled times.

### Footfalls

An actor's `footfalls` object schedules a series of plants and swings for each named layer. Each guide starts at `start` and holds that point until the first `lift`. Each step moves to `to` by `land` and holds the destination until the next lift or the end of the project. An empty `steps` array holds `start` throughout. Times accept the same seconds, event names, and event-relative references as tracks. After resolving them, each landing must follow its lift and each subsequent lift must be at or after the previous landing.

Footfalls control the layer's `x` and `y` translation in its parent's coordinates. The compiler interpolates smoothly between plant positions and reduces `y` during the swing. A finite, positive `height` gives the amount of lift above the interpolated position at the middle of the swing. Position and velocity join the holds continuously. Footfalls can be sampled between output frames. A footfall layer reserves its `x` and `y` channels. Ordinary tracks and performance can animate its other transform channels.

Put the target layer on a separate stationary actor with an identity root transform and give it an anchor at the origin. A contact on the moving character can follow the same target during both support and swing. This keeps the target fixed in world coordinates during support as the character's root moves.

```json
{
  "assets": {
    "footGuide": {
      "layers": [{ "id": "target", "shapes": [] }],
      "anchors": { "pawTarget": { "layer": "target", "x": 0, "y": 0 } }
    }
  },
  "actors": [
    {
      "id": "guide", "asset": "footGuide",
      "footfalls": {
        "target": {
          "start": { "x": 40, "y": 65 },
          "steps": [
            { "lift": "step", "land": { "event": "step", "offset": 0.3 },
              "to": { "x": 52, "y": 65 }, "height": 4 }
          ]
        }
      }
    }
  ],
  "contacts": [
    { "id": "paw", "actor": "cat", "anchor": "paw", "chain": ["upperLeg", "lowerLeg"],
      "to": "guide.pawTarget", "start": 0, "end": "finish", "bend": 1 }
  ]
}
```

## Action visibility

```json
{
  "visibility": [
    { "id": "showGrip", "target": "worker.wrist", "start": "catch", "end": { "event": "catch", "offset": 0.4 },
      "margin": 12, "radius": 4, "minInk": 0.75, "occluders": ["prop", "counter.front"], "maxCoverage": 0.25 }
  ]
}
```

The compiler projects the target anchor and an optional pixel-radius aperture through the actual camera. `margin` is the minimum distance in output pixels from the aperture to a frame edge. `minOpacity` checks the effective target layer opacity and defaults to 0.05. If supplied, `occluders` names actor instances or `actor.layer` items. Only their paint that comes after the target contributes to foreground coverage, as rasterized from the same SVG geometry. `maxCoverage` limits average foreground alpha and defaults to 0.25. Optional `minInk` checks the average target ink that remains visible through those occluders.

Checks sample output frame times and both interval endpoints. An omitted `end` checks one instant. Inspect reports the measured minima and maxima. A failing sample identifies the rule and time and preserves the accepted project. The rule measures declared regions and foreground layers. The readability of the full action remains a visual judgment.
