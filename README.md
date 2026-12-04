# Neural Scene Language (NSL)

A declarative language and compiler for deterministic 2D animation. Describe a scene with named objects, motion, and constraints, then render it or apply a checked edit. The prototype explores whether this structure helps language models author and revise complex scenes.

[![CI](https://github.com/TheLitis/neural-scene-language/actions/workflows/ci.yml/badge.svg)](https://github.com/TheLitis/neural-scene-language/actions/workflows/ci.yml)

![Two animations of the same wheel rolling behind a post. The right panel follows a single radius edit.](examples/wheel-comparison.gif)

The edit `set wheel.r = 40` changes the wheel's radius. NSL recomputes its rolling path and marker position. A larger radius that exposes the wheel behind the post is rejected, and the last accepted scene remains available.

## Quick start

Use Node.js 20 or later. SVG and PNG exports work locally after dependency installation. GIF and MP4 exports also require FFmpeg on `PATH`.

```sh
git clone https://github.com/TheLitis/neural-scene-language.git
cd neural-scene-language
npm ci
npm test

node src/cli.mjs check examples/wheel.nsl
node src/cli.mjs render examples/wheel.nsl wheel.png --time 2
node src/cli.mjs render examples/wheel.nsl wheel.mp4
node src/cli.mjs compare examples/wheel.nsl comparison.gif --edit "set wheel.r = 40"
```

## How it works

- **Objects and motion.** Use shapes, reusable components, keyframes, and expressions that reference named properties. A derived event can start a track when another track reaches a threshold.
- **Checked edits.** A patch updates literal properties atomically against a scene revision. Spatial constraints can check poses and, for the supported affine fragment, whole time intervals.
- **Deterministic output.** A scene and time determine the ordered draw list. The CLI exports SVG and rasterizes through resvg. The optional [exact profile](NSL-exact.md) uses rational arithmetic for its supported geometry and timing checks.

```js
import { readFileSync } from 'node:fs';
import { compile } from './src/compiler.mjs';
import { renderSvg } from './src/render.mjs';

const scene = compile(readFileSync('examples/wheel.nsl', 'utf8'));
scene.applyPatch('set wheel.r = 40', scene.revision);
const svg = renderSvg(scene.frame(2));
```

## Examples

| Scene | What to look for | Files |
| --- | --- | --- |
| Rolling wheel | One edit updates contact, travel, rotation, and occlusion | [Scene](examples/wheel.nsl) · [Before](examples/wheel-before.mp4) · [After](examples/wheel-after.mp4) |
| Freight terminal | Derived events coordinate three trains, stops, and signals | [Scene](examples/freight-terminal.nsl) · [Video](benchmark/derived/media/native-terminal.mp4) |
| Orbital relay | Components and continuous motion checks in a 271-shape scene | [Scene](examples/orbital-relay.nsl) · [Video](examples/orbital-relay-comparison.mp4) · [Verification](examples/verify-orbital-relay.mjs) |

## Research and evidence

NSL is an experimental 2D prototype. The studies evaluate authoring, edit reliability, token use, and visual direction under different task designs. Early results are mixed. All three methods completed all chains in the derived-motion benchmark. In the short-film comparison, the blind reviewer preferred SVG + JavaScript, and NSL used more reasoning tokens.

| Study | Results |
| --- | --- |
| Animation authoring across NSL, SVG/SMIL, GSAP, Canvas 2D, and D3 | [Animation pilot](benchmark/pilot/results.md) |
| Feasible edits and explicit conflicts | [Edit reliability calibration](benchmark/calibration/results.md) |
| Edits that propagate through derived events | [Derived-motion benchmark](benchmark/derived/results.md) |
| Independent direction of the same short film | [Under the Third Streetlight](benchmark/film/README.md) |
| Continuous handle contact and exact reaction timing under a door retime | [Depot Reveal Study](benchmark/film/research/protocol.md) |
| The same motion and edit with a 3D set, lighting, and camera | [3D depot experiment](benchmark/film/research/cinematic3d/README.md) |
| Story-driven cuts and framing shared across two illustrated looks | [Direction experiment and authoring protocol](benchmark/film/research/direction/quality-protocol.md) |
| Original 24-second illustrated episode, retimed cuts, and a blind visual review | [Paper Passage](benchmark/episode/README.md) |
| Two-person handoff on a moving platform, including an occluding edit and a retime | [Night Lock](benchmark/episode/night-lock/README.md) |
| Original illustrated short using procedural paint and event-relative performances | [Moonseed](benchmark/episode/moonseed/README.md) |
| Drawn character poses, a timed release, and a comparison with plain SVG + JavaScript | [The Last Ember](benchmark/episode/last-ember/README.md) |
| A two-model comparison of NSL and SVG + JavaScript on one new story | [The Paper Whale](benchmark/episode/paper-whale/README.md) |
| Drawn-animation production, original film references, and model use of NSL drawing tools | [Drawn animation research](benchmark/drawn-animation/README.md) |

## Documentation

The [2D project profile](NSL-project.md) adds layered artwork, articulated actors, camera cuts, and revisioned edits over an entire episode. Its [drawing review workflow](NSL-project.md#reviewing-and-refining-a-drawing) exports image views for an author to inspect and accepts patches to individual shapes in a layer.

- [NSL 0.1 language draft](NSL-0.1-draft.md)
- [Components and interval constraints](NSL-components-and-intervals.md)
- [Derived events](NSL-derived-events.md)
- [Mathematical foundations](NSL-theory.md) and [exact rational profile](NSL-exact.md)
