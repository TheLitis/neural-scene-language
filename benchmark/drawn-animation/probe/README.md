# Drawing-example probe archive

The four original [sources](recorded/) and their [audit](audit.json) preserve the results of the [still-drawing comparison](../model-authoring.md#still-drawing-probe). The exact [prompt](prompt.txt) was common to all four sessions. For the guided condition, the complete [coastal boulder example](worked-example.mjs) was appended as a JavaScript code block under `Runnable still example` in the ordinary [project reference](../../../NSL-project.md). The audit records the runtime revision, CLI version and reference digests. The original source and PNG digests were preserved.

Reproduce the rendered stills from the repository root with the locked dependencies installed. Supply a new directory for the files.

```sh
npm ci
node benchmark/drawn-animation/probe/render.mjs paper-cup-stills
```

The script checks the hashes of the frozen sources and prints the digest of each raster. `A` and `C` are Sol with the guided and ordinary reference, respectively. `B` and `D` are Luna with the ordinary and guided reference, respectively. Each result was initially rendered with NSL at time zero and rasterized with Resvg. The audit preserves the original PNG digests for comparison across renderer environments. [Separate visual input check](visual-input.json)
