# Components and Continuous Motion Checks

A component defines shapes, tracks, events, and bindings once. Each instance has its own object names, so you can edit instances independently. Interval checks determine whether an edit preserves the required geometry throughout the motion.

```nsl
nsl 0.1
scene 120 60 duration 3 fps 20 bg #091826

component probe(x, y, ink)
circle hull x=@x y=@y r=7 fill=@ink
circle beacon y=@y r=2 fill=#E5EDF2
bind beacon.x = hull.x + 3
end

use probe as lead (24, 30, #69D9C2)
use probe as relay (67, 30, #EFA85C)
require gap(lead_hull,relay_hull) >= 12 from 0 to 3
```

## Components

Positional arguments correspond to the parameters in the header. NSL substitutes numeric and color literals at parameter references prefixed with `@`. Other declarations follow the ordinary language rules. Use the instance prefix to refer to a local name from the main scene, as in `lead_hull`. Instances expand in `use` order, which determines their drawing order.

A top-level component declaration may follow its first use. References from the component body to objects in the main scene retain their original names. A `set` edit targets an instance. Checks remain part of the compiled scene and run whenever a new revision is proposed.

## Interval Checks

- `require gap(a,b) >= n from start to end` requires the left edge of `b` to be at least `n` units to the right of the right edge of `a` throughout the closed interval. NSL measures the gap along the x-axis.
- `require covered(a,b) from start to end` requires the opaque rectangle `b` to cover shape `a` completely throughout the closed interval. It uses the same drawing-order rule as `covered(a,b) at time`.

Static expressions define the interval endpoints and the minimum gap. The checker collects these endpoints and the key times of the tracks on which the checks depend. Between consecutive times, the positions and the differences being checked vary linearly, so they reach their extrema at the ends of each segment. This covers continuous time, subject to the compiler's numerical tolerance of 0.000001 scene units. Unsupported dynamic expressions produce `E_INTERVAL`. If a condition fails, `E_REQUIRE` reports when the checker found the violation and leaves the previous revision active.

## Orbital Relay Demo

The [orbital scene](examples/orbital-relay.nsl) contains 271 shapes, including 40 instances of five components. A three-edit patch moves the airlock and launch line, enlarges the cargo shuttle, and retimes the wingman's and service craft's departures along with their telemetry. Releasing the wingman too early reduces the gap to 4.82037 units against a minimum of 16. The gaps at the start and end of the scene are 22 and 50 units. The compiler rejects the entire conflicting patch at 4.49074 seconds.

The demo verifies the tool and the behavior of this scene. A comparative model-editing test requires equivalent scenes with the same constraints and starting materials. The JavaScript control uses the same verification graph through `coveredDuring(a,b,start,end)` and `gap(a,b,minimum,start,end)`.
