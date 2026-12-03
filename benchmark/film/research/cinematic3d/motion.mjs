import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { compile } from '../../../../src/compiler.mjs';
import { frameTimes } from '../../../../src/export.mjs';
import { rational as q } from '../../../../src/rational.mjs';

const [target] = process.argv.slice(2);
if (!target || process.argv.length !== 3) throw new Error('Usage: node motion.mjs <target-json>');

const source = readFileSync(new URL('../depot-reveal.nsl', import.meta.url));
const original = compile(source, { exact: true });
const edited = compile(source, { exact: true });
const { duration, durationExact, fps } = original;
assert.equal(durationExact, '8');
assert.equal(fps, 24);

const start = q.one;
const epsilon = q.from('1/240');
const openingPlane = q.from(515);
const doorStartY = q.from(80);
const closedBottom = q.from(346);
const baseHeight = q.from('0.12');
const depthScale = q.from('0.026');
const heightScale = q.from('0.014');
const halfAperture = q.from('2.6');
const anchorLocations = [['cue', '-1.60'], ['eye1', '-1.35'], ['eye2', '.45'], ['eye3', '1.45']];
const frames = [...frameTimes(duration, fps, durationExact)];
const times = [...frames, durationExact];

function exactShapes(scene, time) {
  return new Map(scene.frameExact(time).shapes.map(shape => [shape.id, shape]));
}

function anchor(shape, lateralX) {
  return [q.from(lateralX), q.mul(q.sub(q.from(shape.x), openingPlane), depthScale),
    q.add(baseHeight, q.mul(q.sub(closedBottom, q.from(shape.y)), heightScale))];
}

function doorZ(shutter) {
  return q.add(baseHeight, q.mul(q.sub(doorStartY, q.from(shutter.y)), heightScale));
}

const initial = exactShapes(original, '0');
assert.equal(initial.get('shutter').x, q.format(openingPlane));
assert.equal(initial.get('shutter').y, q.format(doorStartY));
assert.equal(q.cmp(q.add(doorStartY, q.from(initial.get('shutter').h)), closedBottom), 0);

const [cue, ...eyes] = anchorLocations.map(([id, x]) => anchor(initial.get(id), x));
const intersections = eyes.map(([x, y, z]) => {
  assert.equal(q.cmp(y, q.zero), 1);
  assert.equal(q.cmp(cue[1], q.zero), -1);
  const blend = q.div(y, q.sub(y, cue[1]));
  const interpolate = (a, b) => q.add(a, q.mul(q.sub(b, a), blend));
  const point = [interpolate(x, cue[0]), q.zero, interpolate(z, cue[2])];
  assert.ok(q.cmp(point[0], q.neg(halfAperture)) > 0);
  assert.ok(q.cmp(point[0], halfAperture) < 0);
  return point;
});

function clip(scene) {
  const speed = q.from(exactShapes(scene, '0').get('timing').x);
  const events = intersections.map((point, index) => {
    const observer = index + 1;
    const time = q.add(start, q.div(q.sub(point[2], baseHeight), q.mul(speed, heightScale)));
    const exact = scene.eventExact(`seen${observer}`);
    assert.equal(q.format(time), exact);
    const at = exactShapes(scene, exact);
    const before = exactShapes(scene, q.format(q.sub(time, epsilon)));
    const after = exactShapes(scene, q.format(q.add(time, epsilon)));
    assert.equal(q.cmp(doorZ(before.get('shutter')), point[2]), -1);
    assert.equal(q.cmp(doorZ(at.get('shutter')), point[2]), 0);
    assert.equal(q.cmp(doorZ(after.get('shutter')), point[2]), 1);
    const reaction = `reaction${observer}`;
    assert.equal(at.get(reaction).x, '0');
    assert.equal(before.get(reaction).x, '0');
    assert.equal(q.cmp(q.from(after.get(reaction).x), q.zero), 1);
    return { observer, time: q.toNumber(time), exact, intersection: point.map(q.toNumber) };
  });

  const sample = times.map(time => {
    const poses = exactShapes(scene, time);
    for (const [id] of anchorLocations) {
      assert.equal(poses.get(id).x, initial.get(id).x);
      assert.equal(poses.get(id).y, initial.get(id).y);
    }
    const hand = poses.get('hand'), handle = poses.get('handle');
    assert.equal(hand.x, handle.x, `Hand x differs from the handle at ${time}s`);
    assert.equal(hand.y, handle.y, `Hand y differs from the handle at ${time}s`);
    const height = doorZ(poses.get('shutter'));
    const rationalTime = q.from(time);
    const turns = intersections.map((point, index) => {
      const offset = q.cmp(rationalTime, q.from(events[index].exact));
      const turn = q.from(poses.get(`reaction${index + 1}`).x);
      assert.equal(q.cmp(height, point[2]) >= 0, offset >= 0);
      assert.equal(q.cmp(turn, q.zero) > 0, offset > 0);
      assert.ok(q.cmp(turn, q.one) <= 0);
      return q.toNumber(turn);
    });
    return { time: q.toNumber(rationalTime), doorZ: q.toNumber(height), turns };
  });

  return { frames: sample.slice(0, -1), events };
}

const normalClip = clip(original);
edited.applyPatch('set timing.x = 35', 0);
const editedClip = clip(edited);
for (const [i, event] of normalClip.events.entries()) {
  const delay = q.sub(q.from(event.exact), start);
  assert.equal(editedClip.events[i].exact, q.format(q.add(start, q.add(delay, delay))));
}

const accepted = times.map(time => edited.frameExact(time));
let rejection;
assert.throws(() => edited.applyPatch('set timing.y = 10', 1), error => {
  rejection = error.message;
  return error.code === 'E_EVENT' && /never clears the sight line/.test(error.message);
});
assert.equal(edited.revision, 1);
assert.deepEqual(editedClip, clip(edited));
for (const [i, time] of times.entries()) assert.deepEqual(edited.frameExact(time), accepted[i]);

const output = { duration, fps, anchors: { cue: cue.map(q.toNumber), eyes: eyes.map(point => point.map(q.toNumber)) },
  clips: { original: normalClip, edited: editedClip } };
writeFileSync(target, `${JSON.stringify(output, null, 2)}\n`);
console.log(JSON.stringify({ output: target, duration, fps, framesPerClip: frames.length,
  checkedPosesPerRevision: times.length, originalEvents: normalClip.events, editedEvents: editedClip.events,
  acceptedRevision: edited.revision, rejection }, null, 2));
