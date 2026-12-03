import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { compile } from '../../../src/compiler.mjs';
import { exportScene, frameTimes } from '../../../src/export.mjs';
import { rational as q } from '../../../src/rational.mjs';
import { compareSvg } from '../../../src/render.mjs';

const source = readFileSync(new URL('depot-reveal.nsl', import.meta.url), 'utf8');
const original = compile(source, { exact: true });
const slower = compile(source, { exact: true });
const speedEdit = 'set timing.x = 35';
const conflictEdit = 'set timing.y = 10';
const start = q.one;
const epsilon = q.from('1/240');
const observers = [1, 2, 3];
const samples = [...frameTimes(original.duration, original.fps, original.durationExact), original.durationExact];

const shapesAt = (scene, time) => new Map(scene.frameExact(time).shapes.map(shape => [shape.id, shape]));
const bottom = ({ y, h }) => q.add(q.from(y), q.from(h));
const sightY = (x, eye, cue) => q.add(q.from(eye.y), q.div(
  q.mul(q.sub(q.from(cue.y), q.from(eye.y)), q.sub(q.from(x), q.from(eye.x))),
  q.sub(q.from(cue.x), q.from(eye.x)),
));

function verify(scene) {
  const initial = shapesAt(scene, '0');
  const shutter = initial.get('shutter');
  const { x: speed, y: lift } = initial.get('timing');
  assert.equal(q.format(q.sub(bottom(shutter), bottom(shapesAt(scene, scene.durationExact).get('shutter')))), lift);
  for (const time of samples) {
    const shapes = shapesAt(scene, time);
    const hand = shapes.get('hand'), handle = shapes.get('handle');
    assert.deepEqual([hand.x, hand.y], [handle.x, handle.y], `Lost handle contact at ${time}`);
  }
  return observers.map(id => {
    const eye = initial.get(`eye${id}`);
    const intersection = sightY(shutter.x, eye, initial.get('cue'));
    const reveal = q.add(start, q.div(q.sub(bottom(shutter), intersection), q.from(speed)));
    const eventTime = scene.eventExact(`seen${id}`);
    assert.equal(eventTime, q.format(reveal));
    for (const [time, side] of [[q.sub(reveal, epsilon), 1], [reveal, 0], [q.add(reveal, epsilon), -1]]) {
      const state = shapesAt(scene, q.format(time));
      assert.equal(q.cmp(bottom(state.get('shutter')), intersection), side);
      const movement = q.cmp(q.from(state.get(`reaction${id}`).x), q.zero);
      assert.equal(movement, side === -1 ? 1 : 0);
    }
    return { observer: id, sightLineY: q.format(intersection), reveal: eventTime,
      revealSeconds: q.toNumber(reveal), reactionBegins: eventTime };
  });
}

const baseline = verify(original);
slower.applyPatch(speedEdit, 0);
const edited = verify(slower);
for (const [i, row] of baseline.entries()) {
  const delay = q.sub(q.from(row.reveal), start);
  assert.equal(edited[i].reveal, q.format(q.add(start, q.add(delay, delay))));
}
const accepted = samples.map(time => slower.frameExact(time));
let rejection;
assert.throws(() => slower.applyPatch(conflictEdit, 1), error => {
  rejection = { code: error.code, message: error.message };
  return error.code === 'E_EVENT' && /never clears the sight line/.test(error.message);
});
assert.equal(slower.revision, 1);
assert.deepEqual(verify(slower), edited);
for (const [i, time] of samples.entries()) assert.deepEqual(slower.frameExact(time), accepted[i]);

if (process.argv.includes('--export')) {
  const output = fileURLToPath(new URL('../media/depot-reveal-retime.gif', import.meta.url));
  exportScene(output, original, time => {
    const t = q.toNumber(q.from(time));
    const view = t >= 1.125 && t < 5.5 ? { x: 320, y: 168, width: 592, height: 333 } : undefined;
    return compareSvg(original.frame(time), slower.frame(time), 0.58, view);
  });
}

console.log(JSON.stringify({ baseline, speedEdit, edited, contactAndRollbackSamples: samples.length,
  conflictEdit, rejection, acceptedRevision: slower.revision }, null, 2));
