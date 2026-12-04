import assert from 'node:assert/strict';
import test from 'node:test';
import { Resvg } from '@resvg/resvg-js';
import { compileDrawnAsset, drawDrawnAsset, poseDrawnAsset } from '../src/drawn-art.mjs';
import { compileProject, patchProject } from '../src/project.mjs';

const width = 128;
const height = 80;
const color = '#26354c';
const rect = (x, y, width, height, fill = color) => ({ type: 'rect', x, y, width, height, fill });
const cue = (event, offset) => ({ event, offset });

function fixture() {
  return {
    width, height, fps: 12, duration: 4, background: '#10151d', events: { flare: 1.5 },
    assets: {
      panel: { layers: [{ id: 'slate', shapes: [rect(0, 0, width, height)], clip: { type: 'rect', x: 10, y: 9, width: 105, height: 62 } }] },
      torch: { anchors: { tip: { layer: 'base', x: 0, y: 0 } }, layers: [{ id: 'base', shapes: [] }] },
      block: { layers: [{ id: 'post', shapes: [rect(0, 0, 10, 10, '#121b24')] }] },
    },
    actors: [{ id: 'panel', asset: 'panel' }, {
      id: 'torch', asset: 'torch', path: [{ at: 0, x: 28, y: 36 }, { at: 'flare', x: 32, y: 36 }],
    }, { id: 'block', asset: 'block', transform: { x: 48, y: 32 } }],
    shots: [{ id: 'wide', start: 0 }],
    lighting: {
      sources: [{ id: 'amber', position: 'torch.tip', color: '#ffc074', radius: 88,
        keys: [{ at: 0, value: 0, ease: 'hold' }, { at: 'flare', value: 0.8 }] }],
      receivers: [{ actor: 'panel', layer: 'slate', blockers: ['post'] }],
      blockers: [{ id: 'post', actor: 'block', layer: 'post', outline: [[0, 0], [10, 0], [10, 10], [0, 10]] }],
    },
  };
}

function raster(scene, time) {
  const { pixels } = new Resvg(scene.svg(time)).render();
  return (x, y) => [...pixels.subarray((y * width + x) * 4, (y * width + x) * 4 + 4)];
}

test('event-keyed point light follows a posed anchor and its material respects clip, shadow and paint order', () => {
  const project = fixture();
  const light = compileProject(project);
  const unlit = compileProject({ ...project, lighting: undefined });
  assert.equal(light.svg(1), unlit.svg(1));
  const effect = light.frame(1.5).lighting.get('panel').get('slate')[0];
  assert.deepEqual([effect.x, effect.y], [32, 36]);
  assert.ok(effect.shadows.length);

  const before = raster(unlit, 1.5);
  const after = raster(light, 1.5);
  assert.ok(after(32, 20)[0] > before(32, 20)[0] + 30, 'source brightens the nearby receiver');
  assert.deepEqual(after(5, 36), before(5, 36), 'receiver clip covers the light pass');
  assert.deepEqual(after(70, 37), before(70, 37), 'post removes light in its cast shadow');
  assert.ok(after(69, 15)[0] > before(69, 15)[0] + 10, 'adjacent unoccluded slate stays lit');
  assert.deepEqual(after(52, 36), before(52, 36), 'unlit foreground keeps its own paint');
});

test('retiming the source updates intensity and shadow in the live frame', () => {
  const project = fixture();
  const { scene, revision } = patchProject({ revision: 0, project }, {
    revision: 0, ops: [{ op: 'setEvent', id: 'flare', value: 2 }],
  });
  assert.equal(revision, 1);
  assert.ok(!scene.frame(1.5).lighting.get('panel')?.get('slate')?.length);
  const effect = scene.frame(2).lighting.get('panel').get('slate')[0];
  assert.deepEqual([effect.x, effect.y, effect.strength], [32, 36, 0.8]);
  assert.equal(project.events.flare, 1.5);
});

test('relighting translucent paint preserves alpha in a shifted viewport', () => {
  const layer = '__NSL_PAINT__';
  const art = compileDrawnAsset({ layers: [{ id: layer, shapes: [
    { ...rect(30, 20, 20, 20, '#0000ff'), opacity: 0.5 },
  ] }] });
  const pose = poseDrawnAsset(art);
  const viewport = { x: 20, y: 10, width: 40, height: 40 };
  const sample = lighting => {
    const paint = drawDrawnAsset(pose, layer, viewport, lighting);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="20 10 40 40">${paint}</svg>`;
    const { pixels } = new Resvg(svg).render();
    return (x, y) => [...pixels.subarray((y * 40 + x) * 4, (y * 40 + x) * 4 + 4)];
  };
  const before = sample(undefined);
  const after = sample(new Map([[layer, [{ x: 36, y: 28, color: '#ff0000', radius: 14, strength: 0.8, shadows: [] }]]]));
  assert.equal(after(16, 18)[3], before(16, 18)[3]);
  assert.ok(after(16, 18)[0] > before(16, 18)[0] + 30);
  assert.deepEqual(after(5, 5), before(5, 5));
});

test('camera keys allow a motivated push and hold, with bounded event-relative retiming', () => {
  const project = fixture();
  project.shots = [{ id: 'wide', start: 0, cameraKeys: [
    { at: 0, width: 128, ease: 'hold' }, { at: 'flare', width: 128, ease: 'linear' },
    { at: cue('flare', 0.5), width: 80, x: 24, y: 15 },
  ] }];
  const scene = compileProject(project);
  assert.deepEqual(scene.frame(1.25).viewport, { x: 0, y: 0, width: 128 });
  assert.deepEqual(scene.frame(1.75).viewport, { x: 12, y: 7.5, width: 104 });
  assert.deepEqual(scene.frame(3.75).viewport, { x: 24, y: 15, width: 80 });

  const current = { revision: 0, project };
  const move = value => ({ revision: 0, ops: [{ op: 'setEvent', id: 'flare', value }] });
  const revised = patchProject(current, move(2.5)).scene;
  assert.deepEqual(revised.frame(1.75).viewport, { x: 0, y: 0, width: 128 });
  assert.deepEqual(revised.frame(2.75).viewport, { x: 12, y: 7.5, width: 104 });
  assert.throws(() => patchProject(current, move(3.75)), /cameraKeys.*outside the episode/);
  assert.equal(current.project.events.flare, 1.5);
});
