import assert from 'node:assert/strict';
import test from 'node:test';
import { compileDrawnAsset, poseDrawnAsset } from '../src/drawn-art.mjs';
import { checkVisibility, compileVisibility } from '../src/project-visibility.mjs';
import { compileProject, patchProject } from '../src/project.mjs';
import { rational as q } from '../src/rational.mjs';

const view = { x: 10, y: 20, width: 50 };
const size = { width: 100, height: 100, fps: 4 };
const rectangle = (x, y, width, height, style = {}) =>
  ({ type: 'rect', x, y, width, height, fill: '#112233', ...style });

function scene(frontShape = rectangle(33, 43, 4, 4), targetShape = rectangle(31, 41, 8, 8)) {
  const asset = compileDrawnAsset({
    anchors: { hand: { layer: 'base', x: 35, y: 45 } },
    layers: [
      { id: 'base', shapes: [targetShape] },
      { id: 'upper', shapes: [frontShape] },
    ],
  });
  const blocker = compileDrawnAsset({ layers: [{ id: 'cover', shapes: [frontShape] }] });
  const actors = new Map([['behind', blocker], ['subject', asset], ['front', blocker]]);
  const compile = rules => compileVisibility(rules, {
    stamp: q.from, actors,
    link: reference => {
      if (reference !== 'subject.hand') throw new RangeError('Unknown anchor');
      return { actor: 'subject', anchor: 'hand' };
    },
    layers: actor => actors.get(actor)?.layerIds,
  });
  const frame = (transform = {}, parts = {}, viewport = view) => ({
    viewport,
    drawn: [['behind', poseDrawnAsset(blocker)], ['subject', poseDrawnAsset(asset, transform, parts)],
      ['front', poseDrawnAsset(blocker, {}, { cover: { x: 0 } })]],
  });
  return { compile, frame };
}

const rule = { id: 'handVisible', target: 'subject.hand', start: 0.1, end: 0.9 };

test('anchor visibility samples global frame times, endpoints, and an instantaneous cue', () => {
  const { compile, frame } = scene();
  const actualTimes = [];
  const checks = compile([{ ...rule, margin: 20, radius: 3, minInk: 0.95 }, {
    id: 'instant', target: 'subject.hand', start: 0.401,
  }]);
  const result = checkVisibility(checks, time => {
    actualTimes.push(time);
    return frame();
  }, size);
  assert.deepEqual(actualTimes, [0.1, 0.25, 0.5, 0.75, 0.9, 0.401]);
  assert.deepEqual(result[0], { id: 'handVisible', target: 'subject.hand', samples: 5, minMargin: 47,
    minOpacity: 1, minInk: 1, maxCoverage: 0 });
});

test('a moving camera or hidden target reports the first offending sample', () => {
  const { compile, frame } = scene();
  assert.throws(() => checkVisibility(compile([rule]), time =>
    frame({}, {}, time < 0.5 ? view : { ...view, x: 100 }), size),
  /Visibility handVisible \(subject\.hand\) at 0\.5s: camera margin/);
  assert.throws(() => checkVisibility(compile([rule]), () =>
    frame({ opacity: 0.1 }, { base: { opacity: 0.2 } }), size), /opacity 0\.020 is below 0\.05/);
});

test('coverage samples foreground vector paint and effective transparency', () => {
  const { compile, frame } = scene(rectangle(33, 43, 4, 4, { fillOpacity: 0.2 }));
  const safe = checkVisibility(compile([{ ...rule, occluders: ['behind', 'subject.base', 'front.cover'] }]),
    () => frame(), size);
  assert.equal(safe[0].maxCoverage, 0.2);
  assert.throws(() => checkVisibility(compile([{ ...rule, occluders: ['front.cover', 'subject.upper'] }]),
    () => frame(), size), /foreground coverage 0\.361 exceeds 0\.25/);
  const behind = checkVisibility(compile([{ ...rule, occluders: ['behind', 'subject.base'] }]),
    () => frame(), size);
  assert.equal(behind[0].maxCoverage, 0);
});

test('an SVG hole exposes the target and a point off the drawn surface has no target ink', () => {
  const { compile, frame } = scene({
    type: 'path', d: 'M 25 35 H 45 V 55 H 25 Z M 34 44 H 36 V 46 H 34 Z',
    fill: '#112233', fillRule: 'evenodd',
  });
  const open = checkVisibility(compile([{ ...rule, occluders: ['front'], minInk: 0.9 }]), () => frame(), size);
  assert.equal(open[0].maxCoverage, 0);
  assert.throws(() => checkVisibility(compile([{ ...rule, occluders: ['front'], radius: 5 }]),
    () => frame(), size), /foreground coverage.*exceeds/);
  assert.throws(() => checkVisibility(compile([{ ...rule, minInk: 0.9, radius: 12 }]),
    () => frame(), size), /target ink.*below/);
});

test('a narrow blocker can hide all target ink while covering little of the aperture', () => {
  const strip = rectangle(35, 40, 0.5, 10);
  const { compile, frame } = scene(strip, strip);
  const smallArea = { ...rule, radius: 4, maxCoverage: 0.25 };
  const coverage = checkVisibility(compile([{ ...smallArea, occluders: ['front'] }]), () => frame(), size);
  assert.ok(coverage[0].maxCoverage > 0.15 && coverage[0].maxCoverage < 0.25);
  const visible = checkVisibility(compile([{ ...smallArea, minInk: 0.15 }]), () => frame(), size);
  assert.equal(visible[0].minInk, coverage[0].maxCoverage);
  assert.throws(() => checkVisibility(compile([{ ...smallArea, minInk: 0.15, occluders: ['front'] }]),
    () => frame(), size), /target ink 0\.000 is below 0\.15/);
});

test('visibility rules reject unknown layers, backwards intervals, and duplicate IDs', () => {
  const { compile } = scene();
  assert.throws(() => compile([{ ...rule, occluders: ['front.unknown'] }]), /unknown occluder layer/);
  assert.throws(() => compile([{ ...rule, start: 1 }]), /interval must run forward/);
  assert.throws(() => compile([rule, rule]), /Duplicate visibility rule handVisible/);
});

test('project patches protect visible action without mutating the accepted project', () => {
  const project = {
    width: 100, height: 100, fps: 4, duration: 1,
    events: { cueStart: 0.25, cueEnd: 0.75 },
    assets: {
      subject: {
        layers: [{ id: 'base', shapes: [rectangle(40, 40, 20, 20)] }],
        anchors: { hand: { layer: 'base', x: 50, y: 50 } },
      },
      curtain: { layers: [{ id: 'fabric', shapes: [rectangle(40, 40, 20, 20)] }] },
    },
    actors: [{ id: 'subject', asset: 'subject' },
      { id: 'front', asset: 'curtain', transform: { x: 35 } }],
    shots: [{ id: 'wide', start: 0 }],
    visibility: [{ ...rule, start: 'cueStart', end: 'cueEnd', minInk: 0.9,
      radius: 2, margin: 20, occluders: ['front.fabric'] }],
  };
  const state = { revision: 0, project };
  const scene = compileProject(project);
  assert.equal(scene.inspect().visibility[0].samples, 3);
  const moveShot = x => ({ op: 'setShot', id: 'wide', value: { start: 0, camera: { x } } });
  assert.throws(() => patchProject(state, { revision: 0, ops: [moveShot(75)] }),
    /at 0\.25s: camera margin/);
  assert.throws(() => patchProject(state, {
    revision: 0, ops: [{ op: 'setActor', id: 'front', value: { asset: 'curtain' } }],
  }), /at 0\.25s: foreground coverage/);
  assert.deepEqual(scene.inspect().visibility, compileProject(state.project).inspect().visibility);
  const accepted = patchProject(state, { revision: 0, ops: [moveShot(3)] });
  assert.equal(accepted.revision, 1);
  assert.equal(accepted.scene.inspect().visibility[0].minMargin, 45);
});

test('a shape edit moving clipped paint outside the aperture reports zero ink and rolls back', () => {
  const project = {
    width: 100, height: 100, fps: 4, duration: 1,
    events: {},
    shots: [{ id: 'wide', start: 0 }],
    assets: {
      subject: {
        layers: [{
          id: 'base',
          shapes: [rectangle(-4, -4, 8, 8)],
          clip: { type: 'rect', x: -8, y: -8, width: 40, height: 16 },
        }],
        anchors: { hand: { layer: 'base', x: 0, y: 0 } },
      },
    },
    actors: [{ id: 'subject', asset: 'subject', transform: { x: 50, y: 50, rotation: 30 } }],
    visibility: [{ ...rule, end: rule.start, minInk: 0.9 }],
  };
  const state = { revision: 0, project };
  for (const radius of [0, 1]) {
    project.visibility[0].radius = radius;
    const snapshot = structuredClone(state);
    assert.equal(compileProject(project).inspect().visibility[0].minInk, 1);
    assert.throws(() => patchProject(state, {
      revision: 0,
      ops: [{ op: 'replaceShape', id: 'subject', layer: 'base', index: 0, value: rectangle(16, -4, 8, 8) }],
    }), /target ink 0\.000 is below 0\.9/);
    assert.deepEqual(state, snapshot);
  }
});
