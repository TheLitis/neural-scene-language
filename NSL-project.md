# NSL 2D project profile

The project profile describes a whole edited film as one revision. It uses reusable illustrated assets, articulated actors, timed events, prop attachments, and camera cuts. The [original scene language](NSL-0.1-draft.md) and its [exact geometry profile](NSL-exact.md) retain their existing entry points.

```sh
node src/cli.mjs project init source.json project.json
node src/cli.mjs project inspect project.json
node src/cli.mjs project preview project.json draft.png --times 3,9,15,20
node src/cli.mjs project apply project.json patch.json
node src/cli.mjs project preview project.json final.mp4
```

`preview` accepts a single `--time` for SVG or PNG, `--times` for a contact sheet, and `--range FROM,TO` for a window of GIF or MP4. Animated exports include the first sample and exclude the end time. The CLI writes state through a temporary file under an exclusive writer lock. Invalid or stale edits leave the accepted file available. If a process is killed while writing, remove its `.lock` file after checking that no writer is active.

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
| `conditions` | Optional precedence constraints with a minimum gap in seconds |
| `minShotDuration` | Minimum time between adjacent cuts, default 0.25 seconds |

An asset has `layers`, optional `paints`, and optional `anchors`. A layer has an `id`, a list of `shapes`, and optional `parent` and `transform`. Layer declaration order sets the paint order. Parent links supply transform and opacity inheritance. An anchor such as `{ "layer": "hand", "x": 7, "y": 2 }` gives a named local point. Drawing primitives use SVG geometry for paths, rectangles, ellipses, circles, lines, polylines, and polygons. A shape may reference a linear or radial paint with `"fill": "@paintName"`.

An actor has an `id`, an `asset`, an optional root `transform`, and optional named `parts` overrides. Transform fields are `x`, `y`, `rotation` in degrees, `scaleX`, `scaleY`, `pivotX`, `pivotY`, and `opacity`. Root opacity fades the composite actor. A layer's opacity multiplies into its descendants' rendered layers. A `tracks` entry such as `"parts.arm.rotation"` supplies ordered keys `{ "at": 3.5, "value": 20, "ease": "smooth" }`. Omitted easing is linear. `smooth`, `in`, `out`, and `hold` apply to the segment after a key.

Keys, cuts, and attachment endpoints accept a number, an event name, or `{ "event": "reveal", "offset": -0.5 }`. A reference such as `{ "between": ["catch", "release"], "fraction": 0.6 }` keeps an in-between motion beat at the same relative position as an action stretches or contracts. The compiler uses rational comparisons for event offsets, cut order, and minimum gaps. Pose interpolation, transforms, and rendering use floating point.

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

An actor can use a `path` with `{ "at": 0, "x": 25, "y": 40 }` keys or `{ "at": "catch", "to": "courier.hand", "anchor": "grip" }` keys. A destination key evaluates the named world anchor at its own time and aligns the optional local anchor to it. An attachment `{ "actor": "boat", "anchor": "grip", "to": "courier.hand", "start": "catch", "end": "release" }` maintains this alignment at each time in its interval. Matching path keys supply the approach and release positions. With continuous source and target tracks these joins are position-continuous. Actor dependencies must be acyclic. Visibility, rotation, articulation, occlusion, and artistic consistency remain authored.
