import assert from 'node:assert/strict';
import test from 'node:test';
import { Resvg } from '@resvg/resvg-js';
import { compileDrawnAsset, drawDrawnAsset, poseDrawnAsset } from '../src/drawn-art.mjs';
import { compileProject, patchProject } from '../src/project.mjs';

const width = 80;
const height = 64;
const brush = (points, fields = {}) => ({ type: 'brush', points, fill: '#e88147', ...fields });
const stroke = brush([[10, 30, 0], [30, 30, 5], [50, 30, 20], [70, 30, 0]]);

function render(body) {
  const { pixels } = new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${body}</svg>`).render();
  return (x, y) => [...pixels.subarray((y * width + x) * 4, (y * width + x) * 4 + 4)];
}

function renderShape(shape) {
  return render(drawDrawnAsset(poseDrawnAsset(compileDrawnAsset({ layers: [{ id: 'ink', shapes: [shape] }] }))));
}

test('a brush produces visible pressure variation, tapered ends and an unfilled closed center', () => {
  const open = renderShape(stroke);
  assert.ok(open(30, 30)[3] > 220);
  assert.equal(open(30, 24)[3], 0);
  assert.ok(open(50, 24)[3] > 220);
  assert.equal(open(8, 30)[3], 0);
  assert.equal(open(72, 30)[3], 0);

  const closed = renderShape(brush([[20, 20, 7], [58, 20, 10], [58, 46, 5], [20, 46, 4]], { closed: true }));
  assert.ok(closed(20, 20)[3] > 220);
  assert.equal(closed(39, 33)[3], 0);
});

test('a brush stays solid at overlaps and sharp turns without applying opacity twice', () => {
  const crossing = renderShape(brush([[15, 15, 12], [50, 45, 12], [15, 45, 12], [50, 15, 12]], { opacity: 0.5 }));
  const reversal = renderShape(brush([[15, 20, 10], [50, 20, 10], [25, 20, 10]]));
  const denseLoop = renderShape(brush([[29, 29, 30], [37, 29, 30], [37, 37, 30], [29, 37, 30]], { closed: true }));
  assert.equal(crossing(32, 30)[3], 128);
  assert.ok(reversal(52, 20)[3] > 220);
  assert.ok(denseLoop(33, 33)[3] > 220);
});

test('brush pressure survives a drawing morph and moves with the named cue', () => {
  const heavy = brush([[10, 30, 0], [30, 30, 19], [50, 30, 20], [70, 30, 0]], { closed: false });
  const project = {
    width, height, fps: 24, duration: 3, events: { press: 1 },
    assets: { drawing: { layers: [{ id: 'ink', shapes: [stroke], drawingInterpolation: 'morph',
      drawings: { heavy: { shapes: [heavy] } } }] } },
    actors: [{ id: 'drawing', asset: 'drawing', performance: {
      poses: { rest: { 'parts.ink.drawing': 'default' }, press: { 'parts.ink.drawing': 'heavy' } },
      beats: [{ at: 0, pose: 'rest' }, { at: 'press', pose: 'press', ease: 'linear' }],
    } }],
    shots: [{ id: 'one', start: 0 }],
  };
  const light = compileProject(project);
  const { scene: delayed } = patchProject({ revision: 0, project }, {
    revision: 0, ops: [{ op: 'setEvent', id: 'press', value: 2 }],
  });
  const red = (scene, time, y) => new Resvg(scene.svg(time)).render().pixels[(y * width + 30) * 4];
  const background = red(light, 0, 24);
  assert.ok(red(light, 0.5, 24) > background + 100);
  assert.equal(red(delayed, 0.5, 24), background);
  assert.equal(light.svg(0.5), delayed.svg(1));
});

test('brush validation diagnoses missing coordinates and negative pressure widths', () => {
  assert.throws(() => renderShape(brush([[0, 0, 2], [40, 0, -2]])), /points|width/);
  assert.throws(() => renderShape(brush([[0, 0, 2], [40, , 2]])), /points|coordinate/);
  assert.throws(() => renderShape(brush([[0, 0, 2], [40, 0, 2]], { closed: true })), /closed|points/);
});
