import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { compile } from '../../src/compiler.mjs';
import { exportScene } from '../../src/export.mjs';
import { compareSvg } from '../../src/render.mjs';

const readShot = name => readFileSync(new URL(`nsl/${name}.nsl`, import.meta.url), 'utf8');
const before = compile(readShot('shot-3'));
const after = compile(readShot('shot-3-lighting'));
for (const field of ['width', 'height', 'duration', 'fps', 'bg']) assert.equal(before[field], after[field]);

const unchanged = shape => !/^(?:wire_seg\d+|lampglow\d+|wire|lamp_halo|lamp_core)$/.test(shape.id);
const target = process.argv[2] ?? fileURLToPath(new URL('media/depot-lighting-comparison.gif', import.meta.url));
exportScene(target, after, time => {
  const original = before.frame(time);
  const improved = after.frame(time);
  assert.deepEqual(improved.shapes.filter(unchanged), original.shapes.filter(unchanged));
  const wire = improved.shapes.find(shape => shape.id === 'wire');
  const halo = improved.shapes.find(shape => shape.id === 'lamp_halo');
  const core = improved.shapes.find(shape => shape.id === 'lamp_core');
  const cage = original.shapes.find(shape => shape.id === 'lamp_cage');
  for (const point of [halo, core, cage]) {
    assert.equal(wire.x2, point.x);
    assert.equal(wire.y2, point.y);
  }
  return compareSvg(original, improved, 0.5);
});
console.log(target);
