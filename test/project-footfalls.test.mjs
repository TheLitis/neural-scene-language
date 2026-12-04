import assert from 'node:assert/strict';
import test from 'node:test';
import { compileProject, patchProject } from '../src/project.mjs';

const start = { x: 25, y: 32 };
const firstLand = { x: 36, y: 34 };
const finalLand = { x: 46, y: 30 };

function fixture() {
  return {
    width: 64, height: 64, fps: 12, duration: 5,
    events: { begin: 1, stepEnd: 2, nextStep: 4, finish: 5 },
    assets: {
      leg: {
        layers: [
          { id: 'upper', transform: { rotation: 30 }, shapes: [] },
          { id: 'lower', parent: 'upper', transform: { y: 12, rotation: -50 }, shapes: [
            { type: 'circle', cx: 0, cy: 12, r: 2, fill: '#394254' },
          ] },
        ],
        anchors: { paw: { layer: 'lower', x: 0, y: 12 } },
      },
      targets: {
        layers: [
          { id: 'target', transform: { x: 100 }, shapes: [] },
          { id: 'fixed', shapes: [] },
        ],
        anchors: {
          mark: { layer: 'target', x: 0, y: 0 },
          fixed: { layer: 'fixed', x: 0, y: 0 },
        },
      },
    },
    actors: [
      { id: 'animal', asset: 'leg', path: [{ at: 0, x: 20, y: 20 }, { at: 5, x: 42, y: 20 }] },
      {
        id: 'guide', asset: 'targets', parts: { target: { y: 100 } },
        tracks: { 'parts.target.rotation': [{ at: 0, value: 15 }, { at: 5, value: 30 }] },
        footfalls: {
          target: {
            start,
            steps: [
              { lift: 'begin', land: { event: 'stepEnd', offset: 0 }, to: firstLand, height: 6 },
              { lift: { between: ['stepEnd', 'nextStep'], fraction: 0.5 }, land: 4, to: finalLand, height: 5 },
            ],
          },
          fixed: { start: { x: 12, y: 34 }, steps: [] },
        },
      },
    ],
    contacts: [
      { id: 'foot', actor: 'animal', anchor: 'paw', chain: ['upper', 'lower'], to: 'guide.mark',
        start: 0, end: 'finish', bend: 1 },
    ],
    shots: [{ id: 'shot', start: 0, camera: { x: 0, y: 0, width: 64 } }],
  };
}

function checkPoint(actual, expected, tolerance = 1e-9) {
  assert.ok(Math.hypot(actual.x - expected.x, actual.y - expected.y) < tolerance,
    `${JSON.stringify(actual)} should equal ${JSON.stringify(expected)}`);
}

function sample(scene, time) {
  const { animal, guide } = Object.fromEntries(scene.frame(time).drawn);
  return { target: guide.anchors.mark, fixed: guide.anchors.fixed, paw: animal.anchors.paw, body: animal.rootMatrix };
}

test('footfalls hold world plants and move an IK paw through analytic swings at arbitrary times', () => {
  const scene = compileProject(fixture());
  const samples = [
    [5, finalLand], [1.5, { x: 30.5, y: 27 }], [0, start], [2, firstLand], [0.367, start],
    [1, start], [2.841, firstLand], [3, firstLand], [3.5, { x: 41, y: 27 }], [4, finalLand], [4.739, finalLand],
    [1.25, { x: 26.71875, y: 29.3125 }],
  ];
  for (const [time, expected] of samples) {
    const { target, fixed, paw } = sample(scene, time);
    assert.deepEqual(target, expected);
    assert.deepEqual(fixed, { x: 12, y: 34 });
    checkPoint(paw, expected);
  }
  assert.notEqual(sample(scene, 0).body.x, sample(scene, 0.9).body.x);
  const offFrame = sample(scene, 1.375);
  checkPoint(offFrame.target, { x: 28.48046875, y: 32.6328125 - 1.5 * (2 + Math.sqrt(2)) });
  checkPoint(offFrame.paw, offFrame.target);
  assert.match(scene.svg(1.37), /<circle[^>]*fill="#394254"/);
});

test('footfall joins approach each plant with zero endpoint velocity', () => {
  const scene = compileProject(fixture());
  const epsilon = 1e-6;
  for (const [time, point] of [[1, start], [2, firstLand], [3, firstLand], [4, finalLand]]) {
    for (const moment of [time - epsilon, time, time + epsilon]) {
      checkPoint(sample(scene, moment).target, point, 1e-9);
    }
  }
});

test('an event patch retimes swing endpoints and phases before solving contacts', () => {
  const project = fixture();
  const prior = compileProject(project);
  const { scene, revision } = patchProject({ project, revision: 0 }, {
    revision: 0,
    ops: [{ op: 'setEvent', id: 'begin', value: 1.4 }, { op: 'setEvent', id: 'stepEnd', value: 2.4 }],
  });
  assert.equal(revision, 1);
  assert.notDeepEqual(sample(prior, 1.3).target, start);
  assert.deepEqual(sample(scene, 1.3).target, start);
  const mid = sample(scene, 1.9);
  checkPoint(mid.target, { x: 30.5, y: 27 });
  checkPoint(mid.paw, mid.target);
  assert.deepEqual(sample(scene, 2.4).target, firstLand);
  assert.deepEqual(sample(scene, 3.1).target, firstLand);
  checkPoint(sample(scene, 3.6).target, { x: 41, y: 27 });
});

test('rejects invalid footfall definitions, conflicting channels and overlapping retimes', () => {
  const cases = [
    [guide => { guide.footfalls.unknown = guide.footfalls.target; }, /unknown layer/],
    [guide => { guide.footfalls.target.start.x = Infinity; }, /finite x and y coordinates/],
    [guide => { guide.footfalls.target.steps[0].height = 0; }, /finite and positive/],
    [guide => { guide.footfalls.target.steps[0].land = 'begin'; }, /land must follow lift/],
    [guide => { guide.footfalls.target.steps[0].land = 5.1; }, /outside the episode/],
    [guide => { guide.footfalls.target.steps[0].to = { x: 1 }; }, /finite x and y coordinates/],
    [guide => { guide.tracks['parts.target.x'] = [{ at: 0, value: 10 }]; }, /footfalls already control parts.target.x/],
    [guide => { guide.performance = { poses: { shift: { 'parts.target.y': 44 } } }; },
      /footfalls already control parts.target.y/],
  ];
  for (const [mutate, error] of cases) {
    const project = structuredClone(fixture());
    mutate(project.actors[1]);
    assert.throws(() => compileProject(project), error);
  }
  const project = fixture();
  project.actors[1].footfalls.target.steps[1].lift = 'nextStep';
  assert.throws(() => patchProject({ project, revision: 0 }, {
    revision: 0, ops: [{ op: 'setEvent', id: 'nextStep', value: 1.8 }],
  }), /lift must be at or after the previous landing/);
  assert.equal(project.events.nextStep, 4);
});
