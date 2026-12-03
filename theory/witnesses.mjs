import assert from 'node:assert/strict';
import { compile } from '../src/compiler.mjs';

function family(count) {
  const rows = [
    'nsl 0.1',
    `scene ${6 * count + 5} 32 duration 1 fps 20 bg #FFFFFF`,
    'rect anchor x=0 y=1 w=1 h=1 fill=#000000',
  ];
  for (let i = 1; i <= count; i++) {
    const speed = 1 + i % 2;
    rows.push(
      `rect car${i} y=12 w=1 h=6 fill=#4488AA`,
      `track car${i}.x = 0:${4 * i}+${i}*anchor.x -> 1:${4 * i + speed}+${i}*anchor.x`,
    );
    if (i > 1) rows.push(`require gap(car${i - 1},car${i}) >= 1 from 0 to 1`);
  }
  return rows.join('\n');
}

for (const count of [2, 16, 128]) {
  const scene = compile(family(count));
  const keyframes = () => [0, 1].flatMap(t => scene.frame(t).shapes.slice(1).map(shape => shape.x));
  const before = keyframes();
  scene.applyPatch('set anchor.x = 1', 0);
  const after = keyframes();
  const changed = after.filter((x, i) => x !== before[i]).length;
  assert.equal(changed, 2 * count);
  assert.throws(() => scene.applyPatch('set anchor.x = -3', 1), { code: 'E_REQUIRE' });
  assert.equal(scene.revision, 1);
  assert.deepEqual(keyframes(), after);
  console.log(`n=${count}: 1 input edit, ${changed} changed trajectory key values, rejected edit rolled back`);
}

const cancellationSource = `nsl 0.1
scene 50 20 duration 1 fps 20 bg #FFFFFF
rect left x=10 y=2 w=10 h=10 fill=#333333
rect right y=2 w=10 h=10 fill=#666666
let base = 10000000000000000
bind right.x = 22 - ((base + 1) - base)
require gap(left,right) >= 2 from 0 to 1`;
const cancellation = compile(cancellationSource);

function gap(scene, time) {
  const { shapes } = scene.frame(time);
  const left = shapes.find(x => x.id === 'left');
  const right = shapes.find(x => x.id === 'right');
  return right.x - (left.x + left.w);
}

const exactBase = 10_000_000_000_000_000n;
const exactGap = 22n - ((exactBase + 1n) - exactBase) - 20n;
assert.equal(exactGap, 1n);
assert.equal(gap(cancellation, 0), 2);
assert.throws(() => compile(cancellationSource, { exact: true }), { code: 'E_REQUIRE' });
console.log(`cancellation: exact mode rejects gap ${exactGap}, ordinary mode accepts reported gap ${gap(cancellation, 0)}`);

const amplifiedSource = `nsl 0.1
scene 150 20 duration 1 fps 1000 bg #FFFFFF
rect guide y=2 w=1 h=1 fill=#333333
rect left y=4 w=1 h=10 fill=#333333
rect right x=3 y=4 w=10 h=10 fill=#666666
track guide.x = 0:100 -> 1:100
bind left.x = (guide.x - 100) * 10000000000
require gap(left,right) >= 2 from 0 to 1`;
const amplified = compile(amplifiedSource);
const exactAmplified = compile(amplifiedSource, { exact: true });
assert.equal(gap(amplified, 0), 2);
assert.equal(gap(amplified, 1), 2);
assert.ok(gap(amplified, 0.059) < 2 - 1e-6);
assert.equal(gap(exactAmplified, '59/1000'), 2);
const exactLeft = exactAmplified.frameExact('59/1000').shapes.find(shape => shape.id === 'left');
assert.equal(exactLeft.x, '0');
console.log(`rounding amplified at rendered t=0.059: exact gap 2, ordinary gap ${gap(amplified, 0.059)}`);
