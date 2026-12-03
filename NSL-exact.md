# NSL 0.1 Exact Profile

The exact profile stores decimal literals as rational numbers. It uses arbitrary-precision integers to check coordinates, key times, `crossing` events, gaps, and coverage. In this profile, `0.1 + 0.2` equals `3/10`. Checks use the exact sign of the difference and accept equality at the boundary.

## Usage

```sh
node src/cli.mjs check examples/orbital-relay.nsl --exact
node src/cli.mjs render examples/orbital-relay.nsl orbital.svg --exact --time 13/2
node src/cli.mjs compare examples/orbital-relay.nsl orbital.mp4 --exact --edit "set hangar.x = 497" --edit "set releaseGate.x = 609" --edit "set lead_hull.w = 72"
```

The `--exact` flag enables the profile for checking, rendering, and comparing scenes. The compiler validates `set` edits before publishing a new revision. If an edit violates a geometric constraint, the diagnostic includes the exact rational time of the violation. The previous revision remains available.

## Guarantees

- Tracks and events use rational arithmetic. Positions between keys use linear interpolation. `crossing` finds the exact first time a track reaches a level, including crossings between exported frames.
- Supported dynamic dependencies are piecewise affine. The profile supports tracks, addition and subtraction, multiplication by a static number, and division by a nonzero static number. `min` and `max` are allowed in static expressions. The trigonometric functions accept a static zero argument, giving `sin(0)` and `cos(0)`. The compiler reports a diagnostic for unsupported dynamic expressions.
- An accepted scene satisfies the declared geometry checks throughout the specified intervals and maintains positive circle and rectangle dimensions over the entire scene. The [mathematical foundations](NSL-theory.md) prove that segment endpoint checks suffice. The checks apply to the continuous geometry of supported shapes.

Animation frames are evaluated at exact `k/fps` times before the scene's end. Computed fields are rounded to binary64 before SVG output and rasterization. The projection produces `E_NUMBER` if a coordinate exceeds the binary64 range or a positive dimension rounds to zero. Exact coordinates apply to verification results and the rational frame model. Visible pixels depend on scale, rounding, and rendering rules.

## JavaScript API

```js
import { compile } from './src/compiler.mjs';

const scene = compile(source, { exact: true });
const pose = scene.frameExact('13/2');
const release = scene.eventExact('leadRelease');
```

`frameExact` returns time and numeric shape properties as strings containing integers or reduced fractions. `eventExact` returns a named event's time in the same format. Time can be passed as a decimal string, a fraction string, or a JavaScript number. Numbers are interpreted through their short decimal representation. Pass a fraction string to specify an exact numerator and denominator. `frame` returns the numeric projection used for rendering. `durationExact` holds the exact duration, and `duration` provides its numeric projection.

The default `compile(source)` profile and the benchmark's JavaScript interface use the existing evaluation rules. [Numerical witnesses and their checks](theory/witnesses.mjs)
