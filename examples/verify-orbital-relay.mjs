import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { compile } from '../src/compiler.mjs';
import { exportScene, frameTimes } from '../src/export.mjs';
import { compareSvg } from '../src/render.mjs';

const source = readFileSync(new URL('./orbital-relay.nsl', import.meta.url), 'utf8');
const acceptedPatch = [
  'set hangar.x = 497',
  'set releaseGate.x = 609',
  'set lead_hull.w = 72',
].join('\n');
const rejectedPatch = 'set releaseGate.x = 162';

const baseline = compile(source);
const scene = compile(source);
assert.ok(scene.frame(0).shapes.length >= 100, 'Complex scene has at least 100 figures');
assert.equal(scene.applyPatch(acceptedPatch, 0), scene);
assert.equal(scene.revision, 1);
const rollbackTimes = [0, scene.duration / 3, 5, scene.duration];
const acceptedFrames = rollbackTimes.map(time => scene.frame(time));
let violation;
assert.throws(() => scene.applyPatch(rejectedPatch, 1), error => {
  violation = error;
  return error.code === 'E_REQUIRE' && Number.isFinite(error.time)
    && error.time > 0 && error.time < scene.duration;
});
assert.equal(scene.revision, 1);
assert.deepEqual(rollbackTimes.map(time => scene.frame(time)), acceptedFrames);

const unguarded = compile(source.split(/\r?\n/).filter(
  line => !/^\s*require\s+(?:gap|covered)\s*\(.*\)\s*(?:>=.*\s+)?from\s+/.test(line),
).join('\n'));
unguarded.applyPatch(acceptedPatch, 0);
unguarded.applyPatch(rejectedPatch, 1);
const checkpoint = baseline.frame(0);
const seen = new Set();
const times = [...frameTimes(scene.duration, scene.fps), scene.duration];
for (const time of times) {
  const before = baseline.frame(time).shapes;
  const after = scene.frame(time).shapes;
  assert.equal(after.length, checkpoint.shapes.length);
  for (const [i, shape] of after.entries()) {
    if (!isDeepStrictEqual(shape, before[i])) seen.add(shape.id);
  }
}
for (const id of ['lead_hull', 'relief_hull', 'service_hull', 'signalA', 'signalB', 'signalC']) {
  assert.ok(seen.has(id), 'Expected the edit to affect ' + id);
}

const pair = /gap\(([\w]+),\s*([\w]+)\)\s*>=\s*([0-9.]+)\s+from/.exec(source);
assert.ok(pair, 'The scene declares a numerical minimum gap');
const [ , leftId, rightId, minimumText ] = pair;
const minimum = Number(minimumText);
function horizontalGap(clip, time) {
  const { shapes } = clip.frame(time);
  const left = shapes.find(x => x.id === leftId);
  const right = shapes.find(x => x.id === rightId);
  assert.equal(left.type, 'rect');
  assert.equal(right.type, 'rect');
  return right.x - (left.x + left.w);
}
const observedGap = horizontalGap(unguarded, violation.time);
assert.ok(observedGap < minimum);
for (const time of [0, scene.duration, violation.time]) assert.ok(horizontalGap(scene, time) >= minimum - 1e-6);
assert.ok(Math.abs(horizontalGap(unguarded, 0) - horizontalGap(scene, 0)) < 1e-6);
assert.ok(Math.abs(horizontalGap(unguarded, scene.duration) - horizontalGap(scene, scene.duration)) < 1e-6);

const proof = {
  shapes: checkpoint.shapes.length,
  componentTypes: [...source.matchAll(/^component\s/gm)].length,
  componentInstances: [...source.matchAll(/^use\s/gm)].length,
  comparisonSamples: times.length,
  changedObjectCount: seen.size,
  changedObjects: [...seen].sort(),
  accepted: { revision: scene.revision, patch: acceptedPatch.split('\n') },
  rejected: { patch: rejectedPatch, code: violation.code, time: violation.time, detail: violation.message },
  gap: { leftId, rightId, minimum, observedWithoutGuard: observedGap,
    start: horizontalGap(unguarded, 0), end: horizontalGap(unguarded, scene.duration) },
};
const json = JSON.stringify(proof, null, 2) + '\n';
if (process.argv.includes('--export')) {
  writeFileSync(new URL('./orbital-relay-proof.json', import.meta.url), json);
  for (const ext of ['gif', 'mp4']) {
    const output = fileURLToPath(new URL('./orbital-relay-comparison.' + ext, import.meta.url));
    exportScene(output, scene, time => compareSvg(baseline.frame(time), scene.frame(time)));
  }
}
console.log(json);
