import assert from 'node:assert/strict';
import test from 'node:test';
import { Resvg } from '@resvg/resvg-js';
import { compileProject, patchProject } from '../src/project.mjs';
import { renderProjectReview } from '../src/project-review.mjs';

const fill = '#aa1428';
const rect = (x, width, style = {}) => ({ type: 'rect', x, y: 0, width, height: 8, ...style });

function fixture() {
  const drawing = x => ({ shapes: [rect(x, 8, { fill })], clip: rect(x, 4) });
  return {
    width: 64, height: 64, fps: 12, duration: 4, background: '#ffffff', events: { cue: 1.25, late: 3.75 },
    assets: { hand: {
      layers: [{ id: 'cel', ...drawing(0), drawings: {
        reach: drawing(8), grasp: drawing(16),
        release: { shapes: [{ type: 'circle', cx: 28, cy: 4, r: 4, fill }], clip: null },
      } }],
      anchors: { tip: { layer: 'cel', x: 11, y: 2 } },
    } },
    actors: [{ id: 'hand', asset: 'hand', transform: { x: 10, y: 18 }, exposures: { cel: [
      { at: 0.5, drawing: 'reach' },
      { at: { event: 'cue', offset: 0.25 }, drawing: 'grasp', interpolation: 'morph', ease: 'in' },
      { at: { between: ['cue', 'late'], fraction: 0.5 }, drawing: 'release' },
      { at: 4, drawing: 'default' },
    ] } }],
    shots: [{ id: 'wide', start: 0 }],
  };
}

const selected = (scene, time) => scene.frame(time).drawn[0][1].drawings.cel;

function pixel(svg, x, y) {
  const { pixels, width } = new Resvg(svg, { font: { loadSystemFonts: false } }).render();
  const start = (width * y + x) * 4;
  return [...pixels.subarray(start, start + 4)];
}

test('exposure keys hold independent drawings and morph compatible endpoints with clean boundary switches', () => {
  const scene = compileProject(fixture());
  assert.equal(selected(scene, 0), 'default');
  assert.equal(selected(scene, 0.499), 'default');
  assert.equal(selected(scene, 0.5), 'reach');
  assert.deepEqual(selected(scene, 1), { from: 'reach', to: 'grasp', weight: 0.25 });
  assert.equal(selected(scene, 1.5), 'grasp');
  assert.equal(selected(scene, 2.499), 'grasp');
  assert.equal(selected(scene, 2.5), 'release');
  assert.equal(selected(scene, 4), 'default');

  assert.deepEqual(pixel(scene.svg(1), 21, 20), [170, 20, 40, 255]);
  assert.deepEqual(pixel(scene.svg(1), 26, 20), [255, 255, 255, 255], 'the exposed inbetween retains its moving clip');
  assert.deepEqual(pixel(scene.svg(2.5), 38, 22), [170, 20, 40, 255]);

  const [row] = scene.exposureSheet(1);
  assert.deepEqual(row, {
    actor: 'hand', layer: 'cel', keys: [
      { at: 0.5, drawing: 'reach', interpolation: 'hold' },
      { at: 1.5, drawing: 'grasp', interpolation: 'morph', ease: 'in' },
      { at: 2.5, drawing: 'release', interpolation: 'hold' },
      { at: 4, drawing: 'default', interpolation: 'hold' },
    ],
    intervals: [
      { start: 0, end: 0.5, kind: 'hold', drawing: 'default' },
      { start: 0.5, end: 1.5, kind: 'morph', from: 'reach', to: 'grasp', ease: 'in' },
      { start: 1.5, end: 2.5, kind: 'hold', drawing: 'grasp' },
      { start: 2.5, end: 4, kind: 'hold', drawing: 'release' },
      { start: 4, end: 4, kind: 'hold', drawing: 'default' },
    ],
    drawing: { kind: 'morph', from: 'reach', to: 'grasp', weight: 0.25 },
  });
  assert.deepEqual(scene.inspect().exposures, scene.exposureSheet());
  const layer = renderProjectReview(scene, { time: 1, layer: 'hand.cel' }).view.layer;
  assert.deepEqual(layer.drawing, row.drawing);
  assert.equal(layer.clipped, true);
  const replacement = renderProjectReview(scene, { time: 2.5, layer: 'hand.cel' }).view.layer;
  assert.deepEqual(replacement.drawing, { kind: 'drawing', id: 'release' });
  assert.equal(replacement.clipped, false);

  row.intervals[0].drawing = 'corrupt';
  assert.equal(scene.exposureSheet(0)[0].drawing.id, 'default');
  assert.throws(() => scene.exposureSheet(5), /outside the episode/);
});

test('event retiming recompiles exposed keys and rejects ordering or visibility violations', () => {
  const project = fixture();
  const patch = value => ({ revision: 0, ops: [{ op: 'setEvent', id: 'cue', value }] });
  const current = { revision: 0, project };
  const original = compileProject(project);
  const { scene, revision } = patchProject(current, patch(1.75));
  assert.equal(revision, 1);
  assert.deepEqual(scene.exposureSheet()[0].keys.map(key => key.at), [0.5, 2, 2.75, 4]);
  assert.deepEqual(selected(original, 1.25), { from: 'reach', to: 'grasp', weight: 0.5625 });
  assert.deepEqual(selected(scene, 1.25), { from: 'reach', to: 'grasp', weight: 0.25 });
  assert.throws(() => patchProject(current, patch(0.25)), /must increase after resolving events/);
  assert.throws(() => patchProject(current, patch(3.75)), /invalid event span/);

  project.visibility = [{ id: 'tip', target: 'hand.tip', start: 1, minInk: 0.9 }];
  assert.equal(compileProject(project).inspect().visibility[0].minInk, 1);
  assert.throws(() => patchProject(current, patch(1)), /target ink.*below/);
  assert.equal(project.events.cue, 1.25);
});

test('performance can still pose transforms and other instances of an exposure asset', () => {
  const project = fixture();
  project.assets.hand.layers.push({
    id: '__proto__', shapes: [rect(0, 3, { fill })], drawings: { alternate: { shapes: [] } },
  });
  const drawing = 'parts.cel.drawing';
  const performance = {
    poses: { rest: { x: 10 }, turn: { [drawing]: 'reach' } },
    beats: [{ at: 0, pose: 'rest' }],
  };
  project.actors[0].performance = performance;
  project.actors.push({ id: 'other', asset: 'hand', performance: {
    poses: { rest: { [drawing]: 'default' }, reach: { [drawing]: 'reach' } },
    beats: [{ at: 0, pose: 'rest' }, { at: 2, pose: 'reach', ease: 'linear' }],
  } });
  const scene = compileProject(project);
  assert.deepEqual(selected(scene, 1), { from: 'reach', to: 'grasp', weight: 0.25 });
  assert.equal(scene.frame(1).drawn[1][1].drawings.cel, 'default');
  assert.equal(scene.frame(2).drawn[1][1].drawings.cel, 'reach');
  assert.deepEqual(pixel(scene.svg(1), 11, 20), [170, 20, 40, 255], 'the unkeyed layer keeps its base drawing');
  performance.beats.push({ at: 2, pose: 'turn' });
  assert.throws(() => compileProject(project), /cannot combine exposures and performance drawing keys/);
});

test('exposure validation diagnoses unknown layers and drawings, malformed keys and incompatible morphs', () => {
  for (const [edit, error] of [
    [actor => { actor.exposures = { absent: actor.exposures.cel }; }, /unknown layer/],
    [(_actor, keys) => { keys.length = 0; }, /nonempty exposure array/],
    [(_actor, keys) => { keys[0].drawing = 'absent'; }, /unknown drawing/],
    [(_actor, keys) => { keys[0].at = 'absent'; }, /unknown event/i],
    [(_actor, keys) => { keys[0].interpolation = 'crossfade'; }, /must be hold or morph/],
    [(_actor, keys) => { keys[0].interpolation = 'morph'; }, /needs a previous exposure/],
    [(_actor, keys) => { keys[0].ease = 'linear'; }, /ease requires morph/],
    [(_actor, keys) => { keys[1].ease = 'hold'; }, /unknown morph easing/],
    [(_actor, keys) => { keys[1].drawing = 'release'; }, /morph drawings cannot add or remove a clip/],
  ]) {
    const project = fixture();
    const [actor] = project.actors;
    edit(actor, actor.exposures.cel);
    assert.throws(() => compileProject(project), error);
  }
});

test('exposure morphs match authored details independently of the resolved palette', () => {
  const project = fixture();
  project.palette = { first: '#ddb9a2', second: '#ddb9a2' };
  const recipe = color => ({ seed: 1, count: 1, kind: 'stipple', bounds: { x: 10, y: 1, width: 1, height: 1 },
    size: [1, 1], opacity: [1, 1], colors: [color] });
  const { reach, grasp } = project.assets.hand.layers[0].drawings;
  reach.details = [recipe('$first')];
  grasp.details = [recipe('$second')];
  assert.throws(() => compileProject(project), /morph drawings must have matching details/);
  grasp.details = [recipe('$first')];
  const { scene } = patchProject({ revision: 0, project }, {
    revision: 0, ops: [{ op: 'setPaletteColor', id: 'first', value: '#ae3928' }],
  });
  assert.deepEqual(selected(scene, 1), { from: 'reach', to: 'grasp', weight: 0.25 });
});
