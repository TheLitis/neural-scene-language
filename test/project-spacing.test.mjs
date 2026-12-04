import assert from 'node:assert/strict';
import test from 'node:test';
import { compileEasing, compilePerformance } from '../src/project-performance.mjs';
import { compileProject, patchProject } from '../src/project.mjs';
import { rational as q } from '../src/rational.mjs';

const spacing = [[0, 0], [.25, 0], [.5, .75], [1, 1]];

function fixture() {
  const mark = { type: 'circle', cx: 0, cy: 0, r: 2, fill: '#f4bc62' };
  return {
    width: 64, height: 48, fps: 24, duration: 4, events: { lift: 2 },
    assets: {
      prop: { layers: [{ id: 'shell', shapes: [mark] }], anchors: { ring: { layer: 'shell', x: 0, y: 0 } } },
      rig: { layers: [
        { id: 'upper', shapes: [] },
        { id: 'lower', parent: 'upper', transform: { x: 12 }, shapes: [mark] },
      ], anchors: { grip: { layer: 'lower', x: 12, y: 0 } } },
    },
    actors: [
      { id: 'lantern', asset: 'prop', path: [
        { at: 0, x: 10, y: 9, ease: spacing }, { at: 'lift', x: 18, y: 5 },
      ] },
      { id: 'keeper', asset: 'rig' },
    ],
    contacts: [{ id: 'hold', actor: 'keeper', anchor: 'grip', chain: ['upper', 'lower'],
      to: 'lantern.ring', start: 0, end: 4, bend: 1 }],
    shots: [{ id: 'wide', start: 0 }],
  };
}

function anchors(scene, at) {
  const poses = new Map(scene.frame(at).drawn);
  return [poses.get('lantern').anchors.ring, poses.get('keeper').anchors.grip];
}

test('outgoing path spacing scales with its cue and keeps a solved grip through the acceleration', () => {
  const project = fixture();
  const scene = compileProject(project);
  assert.deepEqual(anchors(scene, .5)[0], { x: 10, y: 9 });
  assert.deepEqual(anchors(scene, .75)[0], { x: 13, y: 7.5 });
  assert.deepEqual(anchors(scene, 1)[0], { x: 16, y: 6 });
  assert.deepEqual(anchors(scene, 2)[0], { x: 18, y: 5 });
  const retime = patchProject({ revision: 0, project }, {
    revision: 0, ops: [{ op: 'setEvent', id: 'lift', value: 3 }],
  });
  assert.deepEqual(anchors(retime.scene, .75)[0], { x: 10, y: 9 });
  assert.deepEqual(anchors(retime.scene, 1.5)[0], { x: 16, y: 6 });
  assert.deepEqual(anchors(retime.scene, 3)[0], { x: 18, y: 5 });
  for (const [which, times] of [[scene, [.5, .75, 1, 2]], [retime.scene, [.75, 1.125, 1.5, 3]]]) {
    for (const time of times) {
      const [target, solved] = anchors(which, time);
      assert.ok(Math.hypot(target.x - solved.x, target.y - solved.y) < 1e-10);
    }
  }
});

test('pose spacing applies to the arrival and preserves exact held poses', () => {
  const curve = structuredClone(spacing);
  const at = compilePerformance({
    poses: { brace: { x: -8 }, lift: { x: 12 } },
    beats: [{ at: 0, pose: 'brace' }, { at: 2, pose: 'lift', ease: curve }],
  }, {
    stamp: q.from, duration: 3, property() {},
  });
  curve[2][1] = 0;
  assert.equal(at(.5).pose.x, -8);
  assert.equal(at(.75).pose.x, -.5);
  assert.equal(at(1).pose.x, 7);
  assert.equal(at(2).pose.x, 12);
});

test('spacing curves validate both axes and cannot omit their endpoints', () => {
  assert.throws(() => compileEasing([], 'track'), /at least two/);
  assert.throws(() => compileEasing([[0, 0], [.3, .7], [.3, .8], [1, 1]], 'track'), /increasing time/);
  assert.throws(() => compileEasing([[0, 0], [.3, .8], [.7, .7], [1, 1]], 'track'), /nondecreasing progress/);
  assert.throws(() => compileEasing([[0, 0], [.3, Infinity], [1, 1]], 'track'), /finite values/);
  assert.throws(() => compileEasing([[0, .1], [.9, .8]], 'track'), /start at.*end at/);
});
