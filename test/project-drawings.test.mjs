import assert from 'node:assert/strict';
import test from 'node:test';
import { Resvg } from '@resvg/resvg-js';
import { compileProject, patchProject } from '../src/project.mjs';

const drawing = 'parts.hand.drawing';
const red = '#ff0000';
const blue = '#0000ff';
const green = '#00ff00';
const width = 64;

const rect = (x, y, width, height, fill) => ({
  type: 'rect', x, y, width, height, ...(fill === undefined ? {} : { fill }),
});

function fixture() {
  return {
    width, height: width, fps: 8, duration: 4, background: '#ffffff',
    events: { cue: 1 },
    assets: {
      rig: {
        layers: [
          { id: 'upper', transform: { x: 16, y: 16 }, shapes: [] },
          { id: 'hand', parent: 'upper', transform: { x: 8 }, shapes: [rect(0, -4, 12, 8, red)],
            drawings: {
              open: { shapes: [rect(0, -4, 12, 8, blue)] },
              closed: { shapes: [rect(2, -4, 8, 8, green)] },
            },
          },
        ],
        anchors: { tip: { layer: 'hand', x: 6, y: 0 } },
      },
    },
    actors: [{
      id: 'rig', asset: 'rig',
      performance: {
        poses: {
          ready: { x: 0 },
          open: { [drawing]: 'open', x: 8 },
          lean: { x: 16 },
          closed: { [drawing]: 'closed' },
          reset: { [drawing]: 'default' },
        },
        beats: [
          { at: 0, pose: 'ready' },
          { at: { event: 'cue', offset: 0.125 }, pose: 'open', ease: 'linear' },
          { at: 2, pose: 'lean', ease: 'linear' },
          { at: 2.5, pose: 'closed', ease: 'anticipate' },
          { at: 3, pose: 'reset', ease: 'overshoot' },
        ],
        delays: { [drawing]: 0.125 },
      },
    }],
    shots: [{ id: 'wide', start: 0 }],
  };
}

function pixel(svg, x, y) {
  const { pixels } = new Resvg(svg, { font: { loadSystemFonts: false } }).render();
  const start = (width * y + x) * 4;
  return [...pixels.subarray(start, start + 4)];
}

function assertDrawing(scene, time, color) {
  const svg = scene.svg(time);
  for (const candidate of [red, blue, green]) {
    assert.equal(svg.includes(`fill="${candidate}"`), candidate === color, `at ${time}s for ${candidate}`);
  }
}

test('drawing exposures wait for their own delayed beat and hold through sparse poses and easing', () => {
  const project = fixture();
  const scene = compileProject(project);
  for (const [time, color] of [
    [0, red], [1.249, red], [1.25, blue], [2, blue], [2.624, blue],
    [2.625, green], [3.124, green], [3.125, red], [4, red],
  ]) {
    assertDrawing(scene, time, color);
  }
  assert.equal(scene.frame(0.5625).drawn[0][1].rootMatrix.x, 4);
  assert.deepEqual(pixel(scene.svg(2.624), 41, 16), [0, 0, 255, 255]);
  assert.deepEqual(pixel(scene.svg(2.625), 41, 16), [255, 255, 255, 255]);
  assert.deepEqual(pixel(scene.svg(2.625), 43, 16), [0, 255, 0, 255]);
  const revised = patchProject({ revision: 0, project }, {
    revision: 0, ops: [{ op: 'setEvent', id: 'cue', value: 1.5 }],
  }).scene;
  assertDrawing(revised, 1.749, red);
  assertDrawing(revised, 1.75, blue);
  assertDrawing(scene, 1.25, blue);

  project.events.cue = 0.1;
  project.actors[0].performance.beats[1].at.offset = 0.2;
  project.actors[0].performance.delays[drawing] = 0.4;
  const fractional = compileProject(project);
  assertDrawing(fractional, 0.699999, red);
  assertDrawing(fractional, 0.7, blue);
});

test('a contact keeps the same anchor planted while the selected hand geometry changes', () => {
  const project = fixture();
  const performance = project.actors[0].performance;
  performance.poses.open.x = 0;
  performance.poses.lean.x = 0;
  project.points = { handle: { x: 26, y: 20 } };
  project.contacts = [{
    id: 'grasp', actor: 'rig', anchor: 'tip', chain: ['upper', 'hand'], to: 'handle',
    start: 0.5, end: 3.5, bend: 1,
  }];
  const scene = compileProject(project);
  const anchor = time => scene.frame(time).drawn[0][1].anchors.tip;
  for (const [time, color] of [[1.249, red], [1.25, blue], [2.625, green], [3.125, red]]) {
    const { x, y } = anchor(time);
    assert.ok(Math.hypot(x - 26, y - 20) < 1e-10);
    assertDrawing(scene, time, color);
  }
});

test('raster and visibility use the selected shape, clip and detail paint', () => {
  const project = fixture();
  const { layers } = project.assets.rig;
  const hand = layers[1];
  hand.clip = rect(0, -4, 4, 8);
  hand.details = [{
    seed: 'ink', kind: 'stipple', count: 1, size: [10, 10], opacity: [1, 1],
    colors: [green], bounds: { x: 2, y: -0.5, width: 1, height: 1 },
  }];
  hand.drawings.closed = {
    shapes: [rect(0, -4, 12, 8, blue)],
    clip: rect(4, -4, 8, 8),
    details: [],
  };
  project.actors[0].performance = {
    poses: { open: { [drawing]: 'open' }, closed: { [drawing]: 'closed' } },
    beats: [{ at: 1, pose: 'open' }, { at: 2, pose: 'closed' }],
  };
  const scene = compileProject(project);
  assert.deepEqual(pixel(scene.svg(1), 26, 16), [0, 255, 0, 255]);
  assert.deepEqual(pixel(scene.svg(1), 30, 16), [255, 255, 255, 255]);
  assert.deepEqual(pixel(scene.svg(2), 26, 16), [255, 255, 255, 255]);
  assert.deepEqual(pixel(scene.svg(2), 30, 16), [0, 0, 255, 255]);
  const visible = { id: 'tip', target: 'rig.tip', start: 2, minInk: 0.9 };
  project.visibility = [visible];
  assert.equal(compileProject(project).inspect().visibility[0].minInk, 1);
  visible.start = 1;
  assert.throws(() => compileProject(project), /target ink.*below/);

  project.assets.back = {
    layers: [{ id: 'paper', shapes: [rect(26, 12, 8, 8, red)] }],
    anchors: { spot: { layer: 'paper', x: 30, y: 16 } },
  };
  project.actors.unshift({ id: 'back', asset: 'back' });
  project.visibility = [{
    id: 'spot', target: 'back.spot', start: 1, occluders: ['rig.hand'], maxCoverage: 0.25,
  }];
  assert.equal(compileProject(project).inspect().visibility[0].maxCoverage, 0);
  project.visibility[0].start = 2;
  assert.throws(() => compileProject(project), /foreground coverage.*exceeds/);

  project.visibility[0].start = 1;
  hand.drawings.closed.clip = null;
  const unclipped = compileProject(project);
  assert.deepEqual(pixel(unclipped.svg(2), 26, 16), [0, 0, 255, 255]);
});

test('drawing exposures reject unknown selections, malformed drawings and numeric animation mechanisms', () => {
  for (const [change, error] of [
    [project => { project.actors[0].performance.poses.unused = { [drawing]: 'missing' }; }, /missing/],
    [project => { project.actors[0].performance.poses.open[drawing] = 3; }, /drawing/i],
    [project => { project.actors[0].performance.poses.open['parts.unknown.drawing'] = 'open'; },
      /parts\.unknown\.drawing|unknown channel/i],
    [project => { project.assets.rig.layers[1].drawings.default = { shapes: [] }; }, /default/],
    [project => { project.assets.rig.layers[1].drawings.open.shapes = 'bad'; }, /shapes/],
    [project => { project.actors[0].performance.delays[drawing] = 2; }, /duration|beyond|outside/i],
    [project => { project.actors[0].tracks = { [drawing]: [{ at: 0, value: 'open' }] }; }, /drawing/i],
    [project => {
      project.actors[0].performance.secondary = [{ channel: drawing, amplitude: 1, period: 1 }];
    }, /drawing/i],
  ]) {
    const project = fixture();
    change(project);
    assert.throws(() => compileProject(project), error);
  }
});
