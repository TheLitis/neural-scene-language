import assert from 'node:assert/strict';
import test from 'node:test';
import { compileDrawnAsset, poseDrawnAsset } from '../src/drawn-art.mjs';
import { compileContactChain, solveContactChain } from '../src/project-contact.mjs';

function layer(id, parent, transform) {
  return { id, parent, transform, shapes: [] };
}

function point(matrix, x = 0, y = 0) {
  return { x: matrix.a * x + matrix.c * y + matrix.x, y: matrix.b * x + matrix.d * y + matrix.y };
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function checkDistance(a, b, expected = 0) {
  assert.ok(Math.abs(distance(a, b) - expected) < 1e-10,
    `distance between ${JSON.stringify(a)} and ${JSON.stringify(b)} should be ${expected}`);
}

function elbowSide(origin, elbow, goal) {
  return Math.sign((goal.x - origin.x) * (elbow.y - origin.y) - (goal.y - origin.y) * (elbow.x - origin.x));
}

function solve(art, root, parts, chain, goal, bend, label) {
  return solveContactChain(poseDrawnAsset(art, root, parts), parts, chain, goal, bend, label);
}

const arm = compileDrawnAsset({
  layers: [
    layer('upper', undefined, { x: 1, y: 2, rotation: 30 }),
    layer('lower', 'upper', { x: 4, rotation: 40 }),
    layer('unrelated', undefined, { y: 7 }),
  ],
  anchors: { hand: { layer: 'lower', x: 3, y: 0 }, misbound: { layer: 'upper', x: 1, y: 1 } },
}, 'arm');
const armChain = compileContactChain(arm, 'hand', ['upper', 'lower']);

test('a contact can choose either elbow branch while preserving both link lengths', () => {
  const target = { x: 4, y: 6 };
  const original = Object.freeze({ unrelated: Object.freeze({ rotation: 127 }) });
  for (const bend of [-1, 1]) {
    const parts = solve(arm, {}, original, armChain, target, bend);
    const pose = poseDrawnAsset(arm, {}, parts);
    const origin = point(pose.matrices.get('upper'));
    const elbow = point(pose.matrices.get('lower'));
    checkDistance(pose.anchors.hand, target);
    checkDistance(origin, elbow, 4);
    checkDistance(elbow, target, 3);
    assert.equal(elbowSide(origin, elbow, target), bend);
    assert.deepEqual(parts.unrelated, original.unrelated);
    assert.equal(original.upper, undefined);
  }
});

test('a foot stays planted as the torso moves and preserves the authored bend by default', () => {
  const leg = compileDrawnAsset({
    layers: [
      layer('pelvis', undefined, { x: 8, y: 3, rotation: -12 }),
      layer('thigh', 'pelvis', { rotation: 35 }),
      layer('shin', 'thigh', { y: 7, rotation: -70 }),
    ],
    anchors: { sole: { layer: 'shin', x: 0, y: 7 } },
  }, 'leg');
  const chain = compileContactChain(leg, 'sole', ['thigh', 'shin']);
  const target = { x: 8, y: 14 };
  for (const x of [-3, 0, 3]) {
    const root = { x };
    const baseline = poseDrawnAsset(leg, root);
    const solved = poseDrawnAsset(leg, root, solveContactChain(baseline, {}, chain, target));
    checkDistance(solved.anchors.sole, target);
    const side = pose => elbowSide(point(pose.matrices.get('thigh')), point(pose.matrices.get('shin')), pose.anchors.sole);
    assert.equal(side(solved), side(baseline));
  }
});

test('reflected inherited frames, pivots, and descendant anchors use the actual drawing transforms', () => {
  const rig = compileDrawnAsset({
    layers: [
      layer('upper', undefined, { x: 3, y: 2, pivotX: 2, pivotY: -1, scaleX: -1.2, scaleY: 1.2 }),
      layer('lower', 'upper', { x: 5, pivotX: 1, pivotY: 3, scaleX: 0.8, scaleY: 1.3 }),
      layer('tip', 'lower', { x: 2, y: 6, rotation: 12 }),
    ],
    anchors: { hand: { layer: 'tip', x: 2, y: -3 } },
  }, 'pivoted');
  const chain = compileContactChain(rig, 'hand', ['upper', 'lower']);
  const root = { x: 50, y: -25, rotation: 41, scaleX: -1.7, scaleY: 0.8, pivotX: 4, pivotY: -2 };
  const before = { upper: { opacity: 0.83, rotation: 28 }, lower: { rotation: -3 } };
  const goal = poseDrawnAsset(rig, root, { upper: { rotation: -38 }, lower: { rotation: 67 } }).anchors.hand;
  for (const bend of [-1, 1]) {
    const solved = solve(rig, root, before, chain, goal, bend);
    const pose = poseDrawnAsset(rig, root, solved);
    checkDistance(pose.anchors.hand, goal);
    const origin = point(pose.matrices.get('upper'), 2, -1);
    const elbow = point(pose.matrices.get('lower'), 1, 3);
    assert.equal(elbowSide(origin, elbow, goal), bend);
    assert.equal(solved.upper.opacity, 0.83);
    assert.equal(before.upper.rotation, 28);
  }
});

test('out-of-reach targets and singular or invalid contact chains fail with the contact identifier', () => {
  assert.throws(() => solve(arm, {}, {}, armChain, { x: 20, y: 2 }, 1, 'grasp'),
    /grasp: target is outside the chain reach/);
  assert.throws(() => solve(arm, {}, {}, armChain, { x: 1, y: 2 }), /outside the chain reach/);
  assert.throws(() => solve(arm, { scaleX: 0 }, {}, armChain, { x: 4, y: 6 }),
    /singular transform/);
  assert.throws(() => solve(arm, {}, { upper: { scaleX: 1.1 } }, armChain, { x: 4, y: 6 }),
    /first joint needs equal/);
  assert.throws(() => compileContactChain(arm, 'misbound', ['upper', 'lower']), /contact anchor must belong/);
  assert.throws(() => compileContactChain(arm, 'hand', ['upper', 'unrelated']), /direct child/);
});

test('an equal-length chain can fold back to its origin without changing the first joint direction', () => {
  const rig = compileDrawnAsset({
    layers: [layer('upper', undefined, { rotation: -37 }), layer('lower', 'upper', { x: 5 })],
    anchors: { end: { layer: 'lower', x: 5, y: 0 } },
  });
  const chain = compileContactChain(rig, 'end', ['upper', 'lower']);
  const parts = solve(rig, {}, {}, chain, { x: 0, y: 0 });
  assert.ok(Math.abs(parts.upper.rotation + 37) < 1e-10);
  checkDistance(poseDrawnAsset(rig, {}, parts).anchors.end, { x: 0, y: 0 });
});
