# Derived Events in NSL

An event can depend on the first time a linear track reaches a given value. When a patch is applied, NSL recomputes the dependency graph before accepting the edit.

```text
nsl 0.1
scene 120 60 duration 12 fps 24 bg #eeeeee
circle probe y=20 r=2 fill=#662211
rect gate x=19 y=0 w=3 h=60 fill=#113366
rect lamp y=40 w=6 h=3 fill=#00aa55
track probe.x = 2:0 -> 6:40 -> 8:40 -> 10:0
event hit = crossing(probe.x, gate.x + 1)
track lamp.x = hit:0 -> hit + 1:20
```

The lamp starts moving at 4 seconds. The edit `set gate.x = 29` delays the start to 5 seconds. The edit `set gate.x = 49` produces `E_EVENT` and preserves the last accepted state.

## Syntax and Semantics

- `crossing(id.prop, level)` occupies the entire right-hand side of an event. The first argument names a property with its own `track`. The second is a constant numeric expression, which may reference other derived events and static object properties.
- Crossings count in either direction. A crossing between keys is found by linear interpolation. NSL uses the earliest crossing, including the first time of an interval that stays at the requested level. If the track holds that value from the start of the scene, the result is zero even when its first key occurs later.
- Using a derived crossing in a key of its own track creates a cycle and produces `E_CYCLE`. To plan a stop, define the arrival time from distance and speed. Use `crossing` for subsequent events that depend on the resulting motion.
- `min(a,b)` and `max(a,b)` each take two numeric expressions. For the intersection of two intervals, use `max(aStart,bStart)` as the start and `min(aEnd,bEnd)` as the end. Disjoint intervals produce an end earlier than the start.

The JavaScript interface to the same engine uses a string expression, as in `event("hit", "crossing(probe.x, gate.x + 1)")`. It follows the same evaluation rules as NSL.

## Shutter Reveal

```nsl
attach hand to handle
event seen = reveal(shutter, viewer, cue)
track response.x = seen:0 -> seen + 0.4:1
```

`reveal` occupies the whole event expression. The viewer and cue are named shape origins that stay fixed on opposite sides of the rectangular shutter's x-coordinate. The shutter has constant x and height and a nonincreasing direct track on y. The shutter starts by blocking the ray on the sight plane `x = shutter.x`. The event is the first time its lower edge reaches or rises past the ray at that plane. An edit that leaves the ray blocked produces `E_EVENT` and preserves the accepted revision. The exact profile computes the crossing as a rational time.

This visibility model uses a single plane and one static ray per observer. The [depot study](benchmark/film/research/protocol.md) specifies its geometric assumptions, verification, and the separate authoring comparison.
