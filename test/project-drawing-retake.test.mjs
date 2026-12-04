import assert from 'node:assert/strict';
import test from 'node:test';
import { compileProject, patchProject } from '../src/project.mjs';
import { renderProjectReview } from '../src/project-review.mjs';

const rect = (x, y, width, height, style = {}) => ({ type: 'rect', x, y, width, height, ...style });
const channel = 'parts.cel.drawing';
const range = {
  layer: 'cel', drawing: 'retake', start: { event: 'cue', offset: 0.2 },
  end: { between: ['cue', 'late'], fraction: 0.5, offset: 0.1 },
};
const addDrawing = {
  op: 'addDrawing', id: 'rig', layer: 'cel', drawing: 'retake',
  value: { holdOnly: true, clip: rect(3, -4, 8, 8),
    shapes: [{ type: 'circle', cx: 7, cy: 0, r: 5, fill: '#0080ff' }] },
};
const setOverride = (id = 'lead', value = range, override = 'insert') =>
  ({ op: 'setDrawingOverride', id, override, value });

function fixture() {
  const fill = '#aa1428';
  return { revision: 0, project: {
    width: 64, height: 64, fps: 12, duration: 4, background: '#ffffff',
    events: { cue: 1.1, late: 2.7 },
    points: { grip: { x: 24, y: 20 } },
    assets: { rig: {
      layers: [
        { id: 'upper', shapes: [] },
        { id: 'cel', parent: 'upper', transform: { x: 7 }, drawingInterpolation: 'morph',
          shapes: [rect(3, -3, 8, 6, { fill })], drawings: { warm: { shapes: [rect(4, -3, 8, 6, { fill })] } } },
      ],
      anchors: { tip: { layer: 'cel', x: 7, y: 0 } },
    } },
    actors: [
      { id: 'lead', asset: 'rig', transform: { x: 14, y: 14 }, performance: {
        poses: { base: { [channel]: 'default' }, warm: { [channel]: 'warm' } },
        beats: [{ at: 0.5, pose: 'base' }, { at: 3, pose: 'warm', ease: 'linear' }],
      } },
      { id: 'other', asset: 'rig', transform: { x: 30, y: 38 }, exposures: { cel: [
        { at: 0.5, drawing: 'warm' }, { at: 3, drawing: 'default', interpolation: 'morph' },
      ] } },
    ],
    contacts: [{ id: 'hold', actor: 'lead', anchor: 'tip', chain: ['upper', 'cel'], to: 'grip', start: 0.5, end: 3 }],
    visibility: [{ id: 'grip', target: 'lead.tip', start: 1, end: 3, radius: 1, minInk: 0.9 }],
    shots: [{ id: 'wide', start: 0 }],
  } };
}

const selected = (scene, time, actor = 'lead') => scene.frame(time).drawn.find(([id]) => id === actor)[1].drawings?.cel;
const apply = (current, ...ops) => patchProject(current, { revision: current.revision, ops });

test('a drawing override cuts into an actor morph on its exact bounds and preserves contact and nearby samples', () => {
  const input = fixture();
  const original = compileProject(input.project);
  const result = apply(input, setOverride(), addDrawing);
  const { scene } = result;
  assert.equal(result.revision, 1);
  assert.deepEqual(input, fixture());
  assert.deepEqual(scene.inspect().drawingOverrides, [
    { actor: 'lead', layer: 'cel', id: 'insert', drawing: 'retake', start: 1.3, end: 2 },
  ]);
  for (const time of [0, 1.299999999999, 2, 2.001, 4]) {
    assert.deepEqual(selected(scene, time), selected(original, time));
    assert.equal(scene.svg(time), original.svg(time));
  }
  for (const time of [1.3, 1.5, 1.999999999999]) {
    assert.equal(selected(scene, time), 'retake');
    assert.deepEqual(selected(scene, time, 'other'), selected(original, time, 'other'));
    const pose = scene.frame(time).drawn[0][1];
    assert.deepEqual(pose.anchors, original.frame(time).drawn[0][1].anchors);
    assert.ok(Math.hypot(pose.anchors.tip.x - 24, pose.anchors.tip.y - 20) < 1e-10);
    assert.match(scene.svg(time), /<circle[^>]+fill="#0080ff"/);
  }
  assert.deepEqual(scene.inspect().contacts, original.inspect().contacts);
  const [before] = original.inspect().visibility;
  assert.deepEqual(scene.inspect().visibility, [{ ...before, samples: before.samples + 2 }]);
  const { view } = renderProjectReview(scene, { time: 1.5, layer: 'lead.cel', neighbors: { before: 1.25, after: 2 } });
  assert.deepEqual(view.layer.drawing, { kind: 'drawing', id: 'retake' });
  assert.equal(view.layer.clipped, true);
});

test('overrides follow both endpoints when events move and can be replaced or removed by id', () => {
  const current = apply(fixture(), addDrawing, setOverride('other'));
  assert.deepEqual(current.scene.exposureSheet(1.3)[0].drawing, { kind: 'drawing', id: 'retake' });
  assert.equal(current.scene.exposureSheet(2)[0].drawing.kind, 'morph');
  const moved = apply(current, { op: 'setEvent', id: 'cue', value: 1.5 });
  assert.deepEqual(moved.scene.inspect().drawingOverrides, [
    { actor: 'other', layer: 'cel', id: 'insert', drawing: 'retake', start: 1.7, end: 2.2 },
  ]);
  assert.equal(moved.scene.exposureSheet(1.3)[0].drawing.kind, 'morph');
  assert.equal(selected(moved.scene, 1.7, 'other'), 'retake');
  assert.deepEqual(selected(moved.scene, 2.2, 'other'), selected(current.scene, 2.2, 'other'));

  const adjacent = apply(moved, setOverride('other', {
    ...range, drawing: 'default', start: 2.2, end: 4,
  }, 'trailing'));
  assert.equal(selected(adjacent.scene, 2.2, 'other'), 'default');
  assert.equal(selected(adjacent.scene, 4, 'other'), 'default');
  const last = apply(adjacent, setOverride('other', { ...range, start: 2.2, end: 4, drawing: 'warm' }, 'trailing'));
  assert.equal(selected(last.scene, 3.99, 'other'), 'warm');
  assert.equal(selected(last.scene, 4, 'other'), 'default');
  const removed = apply(last, { op: 'removeDrawingOverride', id: 'other', override: 'trailing' },
    { op: 'removeDrawingOverride', id: 'other', override: 'insert' });
  assert.equal(removed.scene.inspect().drawingOverrides, undefined);
  assert.equal(removed.project.actors[1].drawingOverrides, undefined);
  const original = compileProject(fixture().project);
  for (const time of [1.3, 1.7, 2.2, 3.99, 4]) {
    assert.equal(removed.scene.svg(time), original.svg(time));
  }
});

test('malformed targets, conflicting ranges and failed visibility reject the complete patch', () => {
  const current = apply(fixture(), addDrawing, setOverride(), setOverride('lead',
    { ...range, drawing: 'default', start: 2, end: 2.4 }, 'trailing'));
  const snapshot = structuredClone(current.project);
  const changeCue = value => ({ op: 'setEvent', id: 'cue', value });
  const failures = [
    [[changeCue(1.5)], /overlaps insert on layer cel/],
    [[setOverride('other', { ...range, start: -0.1 })], /outside the episode/],
    [[setOverride('other', { ...range, end: 4.1 })], /outside the episode/],
    [[setOverride('other', { ...range, end: 1.3 })], /must end after it starts/],
    [[setOverride('other', { ...range, start: 'cue', end: { event: 'cue', offset: 1e-17 } })], /too short for the renderer/],
    [[setOverride('other', { ...range, start: 0.9, end: { event: 'cue', offset: 1e-17 } }, 'first'),
      setOverride('other', { ...range, start: 'cue' }, 'second')], /overlaps first on layer cel/],
    [[setOverride('other', { ...range, layer: 'absent' })], /unknown layer absent/],
    [[setOverride('other', { ...range, drawing: 'constructor' })], /unknown drawing constructor/],
    [[setOverride('other', { ...range, start: { event: 'absent' } })], /Unknown event absent/],
    [[setOverride('other', { ...range, start: { event: 'cue', fraction: 1 } })], /unknown field fraction/],
    [[setOverride('other', { ...range, start: { event: 'cue', offset: null } })], /offset must be a finite number/],
    [[setOverride('other', { ...range, ease: 'linear' })], /unknown field ease/],
    [[setOverride('other', { ...range, id: 'alternate' })], /cannot include an id/],
    [[setOverride('missing')], /Unknown actor missing/],
    [[addDrawing], /already exists/],
    [[{ ...addDrawing, drawing: 'default' }], /reserved/],
    [[{ op: 'removeDrawingOverride', id: 'lead', override: 'missing' }], /Unknown Actor lead drawing override/],
    [[changeCue(1.0), { ...addDrawing, drawing: 'empty', value: { holdOnly: true, shapes: [] } },
      setOverride('lead', { ...range, drawing: 'empty' })], /target ink .* is below/],
  ];
  for (const [ops, error] of failures) {
    assert.throws(() => apply(current, ...ops), error);
    assert.deepEqual(current.project, snapshot);
    assert.equal(selected(current.scene, 1.5), 'retake');
  }
  assert.throws(() => patchProject(current, { revision: 0, ops: [setOverride()] }), /Revision conflict/);
  const invalid = structuredClone(snapshot);
  const [actor] = invalid.actors;
  actor.drawingOverrides.push({ ...actor.drawingOverrides[0], start: 3, end: 4 });
  assert.throws(() => compileProject(invalid), /Duplicate Actor lead drawing override insert/);
});

test('visibility rejects an empty retake entirely between video samples', () => {
  const current = fixture();
  const accepted = JSON.stringify(current.project);
  assert.throws(() => apply(current, { ...addDrawing, drawing: 'empty', value: { holdOnly: true, shapes: [] } },
    setOverride('lead', { ...range, drawing: 'empty', start: 1.021, end: 1.048 })),
  /Visibility grip .* at 1\.021s: target ink/);
  assert.equal(JSON.stringify(current.project), accepted);
});

test('hold-only drawings can use different geometry and clips but cannot participate in a blend', () => {
  const current = apply(fixture(), addDrawing);
  const [lead, other] = current.project.actors;
  const performance = lead.performance;
  const retake = { ...lead, performance: { ...performance,
    poses: { ...performance.poses, hold: { [channel]: 'retake' } },
    beats: [{ at: 0.5, pose: 'base' }, { at: 3, pose: 'hold', ease: 'linear' }],
  } };
  assert.throws(() => apply(current, { op: 'setActor', id: 'lead', value: retake }), /holdOnly drawings cannot be blended/);
  retake.performance.beats[1].ease = 'hold';
  const held = apply(current, { op: 'setActor', id: 'lead', value: retake });
  assert.equal(selected(held.scene, 3), 'retake');

  const exposure = { ...other, exposures: { cel: [
    { at: 0.5, drawing: 'retake' }, { at: 3, drawing: 'default', interpolation: 'morph' },
  ] } };
  assert.throws(() => apply(current, { op: 'setActor', id: 'other', value: exposure }), /holdOnly drawings cannot be blended/);
  exposure.exposures.cel[1].interpolation = 'hold';
  const exposed = apply(current, { op: 'setActor', id: 'other', value: exposure });
  assert.equal(selected(exposed.scene, 1, 'other'), 'retake');
});
