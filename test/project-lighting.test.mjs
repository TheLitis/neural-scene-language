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

function maskedReceiver() {
  return {
    width, height, fps: 12, duration: 2, events: {}, points: { lamp: { x: 52, y: 29 } },
    assets: { panel: { layers: [
      { id: 'rig', transform: { x: 18, y: 16, scaleX: 1.5, scaleY: 0.75 }, shapes: [] },
      { id: 'paper', parent: 'rig', transform: { x: 4, y: 4 },
        clip: { type: 'rect', x: 0, y: 0, width: 40, height: 35 },
        shapes: [{ ...rect(0, 0, 50, 45, '#202080'), opacity: 0.5 }] },
    ] } },
    actors: [{ id: 'panel', asset: 'panel', path: [{ at: 0, x: 0, y: 0 }, { at: 1, x: 25, y: 10 }] }],
    shots: [{ id: 'wide', start: 0, cameraKeys: [{ at: 0, x: 8, y: 6, width }] }],
    lighting: {
      sources: [{ id: 'lamp', position: 'lamp', color: '#ffff00', radius: 150 }],
      receivers: [{ actor: 'panel', layer: 'paper', zones: [
        { id: 'warm', mask: { type: 'rect', x: 10, y: 6, width: 16, height: 20 }, tint: '#ff0000', softness: 2 },
      ] }],
    },
  };
}

test('a feathered light zone follows its posed layer while preserving clipped translucent paint', () => {
  const project = maskedReceiver();
  const scene = compileProject(project);
  const unlit = compileProject({ ...project, lighting: undefined });
  function image(compiled, time) {
    const svg = compiled.svgFrame(compiled.frame(time), 'zones', { background: false });
    return new Resvg(svg, { font: { loadSystemFonts: false } }).render().pixels;
  }
  function pixel(pixels, x, y) {
    const offset = (y * width + x) * 4;
    return [...pixels.subarray(offset, offset + 4)];
  }
  const before = image(unlit, 0);
  const after = image(scene, 0);
  assert.ok(pixel(after, 44, 24)[0] > pixel(before, 44, 24)[0] + 70, 'the zone adds its red tint');
  assert.ok(pixel(after, 44, 24)[1] < pixel(before, 44, 24)[1], 'red tint replaces the yellow source color');
  assert.deepEqual(pixel(after, 20, 24), pixel(before, 20, 24), 'paint outside the zone stays unlit');
  const feather = pixel(after, 30, 24)[0];
  assert.ok(feather > pixel(before, 30, 24)[0] + 10 && feather < pixel(after, 44, 24)[0] - 25);
  for (let index = 3; index < after.length; index += 4) assert.equal(after[index], before[index]);
  const moved = image(scene, 1);
  const movedUnlit = image(unlit, 1);
  assert.ok(pixel(moved, 69, 34)[0] > pixel(movedUnlit, 69, 34)[0] + 60, 'the full layer chain moves the zone');
  assert.deepEqual(pixel(moved, 44, 34), pixel(movedUnlit, 44, 34));
  assert.deepEqual(image(scene, 0), after);
});

test('light zones inherit receiver defaults and validate local mask and light references', () => {
  const project = maskedReceiver();
  const receiver = project.lighting.receivers[0];
  receiver.strength = 0.5;
  receiver.normal = [1, 0];
  const inherited = { ...receiver.zones[0], strength: 0.4 };
  receiver.zones = [inherited, { ...inherited, id: 'back', origin: [24, 13] }, {
    ...inherited, id: 'turned', origin: [24, 13], normal: [-1, 0], lights: ['lamp'],
  }, { ...inherited, id: 'unlit', lights: [] }];

  const effects = compileProject(project).frame(0).lighting.get('panel').get('paper');
  assert.deepEqual(effects.map(({ zone }) => zone.id), ['warm', 'turned']);
  assert.ok(effects.every(effect => effect.strength > 0 && effect.strength <= 0.2));
  for (const [change, message] of [
    [{ id: 'turned' }, /Duplicate lighting zone id turned/],
    [{ mask: { ...inherited.mask, fill: '#fff' } }, /zones\[0\]\.mask: unknown field "fill"/],
    [{ lights: ['absent'] }, /zones\[0\]\.lights references unknown id absent/],
    [{ softness: -1 }, /zones\[0\]\.softness must be nonnegative/],
    [{ normal: [0, 0] }, /zones\[0\]\.normal must be nonzero/],
  ]) {
    receiver.zones[0] = { ...inherited, ...change };
    assert.throws(() => compileProject(project), message);
  }
});

test('a rotated, clipped light zone can move fully out of the viewport', () => {
  const project = maskedReceiver();
  project.assets.panel.layers[0].transform.rotation = 37;
  project.assets.panel.layers[1].transform.rotation = 47;
  project.actors[0].path[1] = { at: 1, x: -2000, y: -2000 };
  project.lighting.sources[0].keys = [{ at: 0, value: 1, ease: 'hold' }, { at: 2, value: 0 }];
  const scene = compileProject(project);
  for (const time of [1, 2]) {
    const svg = scene.svgFrame(scene.frame(time), 'zones', { background: false });
    const { pixels } = new Resvg(svg, { font: { loadSystemFonts: false } }).render();
    assert.ok(pixels.every(value => value === 0));
  }
});

test('zone masks retain holes, blocker shadows, and authored overlap order', () => {
  const project = fixture();
  project.lighting.receivers[0].zones = [{
    id: 'key', tint: '#ff0000',
    mask: { type: 'path', d: 'M10 9H100V60H10Z M60 10H76V26H60Z', fillRule: 'evenodd' },
  }, {
    id: 'rim', tint: '#0000ff', mask: { type: 'rect', x: 20, y: 15, width: 25, height: 13 },
  }];
  const unlit = raster(compileProject({ ...project, lighting: undefined }), 1.5);
  const lit = raster(compileProject(project), 1.5);
  assert.deepEqual(lit(69, 15), unlit(69, 15), 'the path’s even-odd hole stays unlit');
  assert.deepEqual(lit(70, 37), unlit(70, 37), 'the blocker shadows the zone');
  assert.ok(lit(78, 15)[0] > unlit(78, 15)[0] + 30);
  assert.ok(lit(32, 20)[2] > lit(32, 20)[0], 'the later blue zone composites over the red zone');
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
