# Night Lock

Two dock workers transfer a brass lantern across a moving platform. The 12-second scene uses original procedural artwork, two articulated rigs, a moving support, a fixed pier, and four camera shots. The platform worker braces both feet on the moving deck. The keeper braces on the pier, takes the lantern, and settles onto two new supports at the signal socket.

The lantern follows a path through an editable world point. The workers' two arms follow different grips on the same prop. Explicit camera and exposed-ink rules protect both cuffs and the lantern glass during the handoff. The project keeps the same drawing assets, poses, and cameras for the location comparison.

## Results

| Edit | Outcome |
| --- | --- |
| Move the exchange point from `(612, 361)` to `(638, 375)` | Accepted. The lantern moved 29.53 scene units. Both grips and all support windows passed. |
| Place the exchange far beyond the reach of either worker | Rejected by the arm reach check. |
| Restore the exchange point and move a foreground beam across it in one patch | Rejected at 5.65 s. The beam entirely blocked the runner's cuff aperture. The accepted project and rendered exchange SVG retained their hashes. |
| Replay a patch against the prior revision | Rejected by the revision check. |
| Move the exchange from 6.00 s to 6.24 s on the relocated scene | Accepted. The 0.80 s of overlapping grips moved together and all three visibility guards passed. |
| Restore the original exchange point and time | Accepted at revision 3. The exchange SVG matched the original. |

The two hand anchors stayed 34 scene units apart in the overlap, on different sides of the handle. Each of the platform worker's planted feet followed a support that travelled 208.84 scene units. The audit evaluates the six support windows and both grips at frame times and interval boundaries. The largest measured contact separation across all three accepted schedules stayed below `1e-12` scene units. Each visibility guard evaluates a local painted aperture and the declared foreground occluders.

## Reproduce

```sh
node benchmark/episode/night-lock/audit.mjs night-lock-audit.json
node benchmark/episode/night-lock/render.mjs night-lock-media
```

The second command exports the relocated film, a four-second before/after comparison centered on the exchange, a still, and the audit. Animated exports require FFmpeg. Use `--stills-only` for the preview and audit.

The [three-arm Night Lock comparison](comparison/README.md) uses these same illustrated assets as a held-out authoring kit and compares NSL, ordinary SVG + JavaScript, and JavaScript with the same project operations.
