import assert from 'node:assert/strict';
import test from 'node:test';
import { Resvg } from '@resvg/resvg-js';
import { compileProject, patchProject } from '../src/project.mjs';

const red = [255, 0, 0, 255];
const green = [0, 255, 0, 255];
const transparent = [0, 0, 0, 0];
const rect = (x, y, width, height, style = {}) => ({ type: 'rect', x, y, width, height, ...style });
const detail = color => ({
  seed: 1, count: 1, kind: 'stipple', bounds: { x: 12, y: 20, width: 0.001, height: 0.001 },
  size: [4, 4], opacity: [1, 1], colors: [color],
});

function projectWith(layers) {
  return {
    width: 64, height: 64, fps: 8, duration: 2, events: {},
    shots: [{ id: 'wide', start: 0 }], actors: [{ id: 'hero', asset: 'cel' }], assets: { cel: { layers } },
  };
}

function exposeDrawing(project, layer) {
  const channel = `parts.${layer}.drawing`;
  project.actors[0].performance = {
    poses: { start: { [channel]: 'default' }, finish: { [channel]: 'next' } },
    beats: [{ at: 0, pose: 'start' }, { at: 2, pose: 'finish', ease: 'linear' }],
  };
}

function raster(scene, time, scope) {
  return new Resvg(scene.svgFrame(scene.frame(time), 'art', scope), { font: { loadSystemFonts: false } }).render();
}

function pixel(image, x, y) {
  const index = (image.width * y + x) * 4;
  return [...image.pixels.subarray(index, index + 4)];
}

test('palette patches resolve slot references in every drawing and material', () => {
  const layer = {
    id: 'drawing', shapes: [
      rect(2, 2, 8, 8, { fill: '$accent', stroke: '$accent', strokeWidth: 2 }),
      rect(14, 2, 8, 8, { fill: '@accent' }),
      { type: 'brush', fill: '$accent', points: [[27, 6, 4], [34, 6, 4]] },
    ],
    details: [detail('$accent')],
  };
  layer.drawings = { next: { shapes: layer.shapes, clip: rect(0, 0, 40, 30) } };
  const project = projectWith([layer]);
  project.palette = { accent: '#ff0000' };
  project.assets.cel.paints = { accent: { type: 'linear', stops: [{ offset: 0, color: '$accent' }, { offset: 1, color: '$accent' }] } };
  exposeDrawing(project, 'drawing');

  const original = compileProject(project);
  const edit = { revision: 3, ops: [{ op: 'setPaletteColor', id: 'accent', value: '#00ff00' }] };
  const { scene, revision, project: patched } = patchProject({ revision: 3, project }, edit);
  assert.equal(revision, 4);
  assert.equal(project.palette.accent, '#ff0000');
  assert.equal(patched.assets.cel.layers[0].drawings.next.shapes[0].fill, '$accent');
  for (const time of [0, 2]) {
    const before = raster(original, time);
    const after = raster(scene, time);
    for (const [x, y] of [[4, 4], [1, 4], [16, 4], [30, 6], [12, 20]]) {
      assert.deepEqual(pixel(before, x, y), red);
      assert.deepEqual(pixel(after, x, y), green);
    }
  }
  for (const [id, value, message] of [['missing', '#000', /Unknown palette slot/], ['accent', 'red', /hex color/]]) {
    assert.throws(() => patchProject({ revision: 3, project }, { ...edit, ops: [{ op: 'setPaletteColor', id, value }] }), message);
  }
  const unknown = structuredClone(project);
  unknown.assets.cel.paints.accent.stops[0].color = '$missing';
  assert.throws(() => compileProject(unknown), /stops\[0\]\.color: unknown palette slot "missing"/);
  assert.throws(() => compileProject({ ...project, palette: { '1bad': '#fff' } }), /Palette slot must be an identifier/);
});

test('layer roles compose with actor, layer and ink selection on a transparent backdrop', () => {
  const project = projectWith([
    { id: 'drawing', role: 'shadow', shapes: [rect(2, 2, 8, 8, { fill: '#f00' })] },
    { id: 'cast', role: 'shadow', shapes: [rect(12, 2, 8, 8, { fill: '#f00' })] },
    { id: 'shadow', role: 'paint', shapes: [rect(22, 2, 8, 8, { fill: '#0f0' })] },
  ]);
  project.actors.push({ id: 'double', asset: 'cel', transform: { y: 20 } });
  const scene = compileProject(project);
  const layer = scene.frame(0).drawn[0][1].compiled.layers[0];
  assert.equal(layer.role, 'shadow');
  const role = raster(scene, 0, { role: 'shadow' });
  assert.deepEqual(pixel(role, 4, 4), red);
  assert.deepEqual(pixel(role, 14, 4), red);
  assert.deepEqual(pixel(role, 4, 24), red);
  assert.deepEqual(pixel(role, 24, 4), transparent);
  assert.deepEqual(pixel(raster(scene, 0, { role: 'shadow', layer: 'cast', actor: 'hero' }), 4, 24), transparent);
  assert.deepEqual(pixel(raster(scene, 0, { role: 'shadow', pass: 'ink' }), 4, 4), transparent);
  assert.deepEqual(pixel(raster(scene, 0, { background: false }), 50, 50), transparent);
  project.assets.cel.layers[0].role = 'invalid role';
  assert.throws(() => compileProject(project), /\.role: expected an identifier/);
});

test('softness respects posed clips and the visibility sample uses full-frame rendered alpha', () => {
  const soft = {
    id: 'shadow', role: 'shadow', edgeSoftness: 3, transform: { x: 10, y: 15, opacity: 0.7 },
    shapes: [rect(0, 0, 20, 20, { fill: '#f00', opacity: 0.8 })], clip: rect(3, 3, 16, 16),
  };
  const project = projectWith([
    { id: 'target', shapes: [rect(8, 20, 8, 8, { fill: '#0f0' })] },
    soft,
    { ...soft, id: 'shadow-clip', transform: { x: -1000 } },
  ]);
  project.shots[0].camera = { x: 50, y: 50, width: 64 };
  project.actors[0].transform = { x: 50, y: 50, opacity: 0.8 };
  project.assets.cel.anchors = { edge: { layer: 'shadow', x: 2, y: 8 }, under: { layer: 'target', x: 12, y: 23 } };
  const occlusion = { id: 'cover', target: 'hero.under', start: 0, occluders: ['hero.shadow'], maxCoverage: 0.25 };
  project.visibility = [{ id: 'edge', target: 'hero.edge', start: 0, minInk: 0.1 }, occlusion];
  const scene = compileProject(project);
  const image = raster(scene, 0, { role: 'shadow' });
  const blurredAlpha = pixel(image, 12, 23)[3];
  assert.ok(blurredAlpha > 25 && blurredAlpha < pixel(image, 20, 23)[3]);
  assert.deepEqual(pixel(image, 4, 23), transparent);
  assert.equal(scene.inspect().visibility[0].minInk, blurredAlpha / 255);
  assert.equal(scene.inspect().visibility[1].maxCoverage, blurredAlpha / 255);
  occlusion.maxCoverage = 0.1;
  assert.throws(() => compileProject(project), /foreground coverage.*exceeds/);
  const filterIds = [...scene.svg(0).matchAll(/<(?:clipPath|filter) id="([^"]+)"/g)].map(([, id]) => id);
  assert.equal(filterIds.length, new Set(filterIds).size);

  delete project.visibility;
  for (const invalid of [-1, Infinity, '3']) {
    soft.edgeSoftness = invalid;
    assert.throws(() => compileProject(project), /\.edgeSoftness/);
  }
  soft.edgeSoftness = Number.MAX_VALUE;
  assert.deepEqual(pixel(raster(compileProject(project), 0, { role: 'shadow' }), 20, 23), transparent);
  soft.edgeSoftness = 0;
  assert.deepEqual(pixel(raster(compileProject(project), 0, { role: 'shadow' }), 12, 23), transparent);
  const zero = compileProject(project).svg(0);
  delete soft.edgeSoftness;
  assert.equal(compileProject(project).svg(0), zero);
});

test('drawing-local marks interpolate with drawing geometry and remain inside the posed clip', () => {
  const drawing = {
    id: 'drawing', drawingInterpolation: 'morph', shapes: [rect(8, 16, 14, 8, { fill: 'none' })],
    clip: rect(8, 16, 11, 8), details: [detail('#f00')], detailTransform: { x: 1, y: 1 },
    drawings: { next: {
      shapes: [rect(28, 16, 14, 8, { fill: 'none' })], clip: rect(28, 16, 11, 8), detailTransform: { x: 21 },
    } },
  };
  const project = projectWith([drawing]);
  exposeDrawing(project, 'drawing');
  const scene = compileProject(project);
  for (const [time, x] of [[0, 13], [1, 23], [2, 33]]) {
    const image = raster(scene, time, { pass: 'paint' });
    assert.deepEqual(pixel(image, x, 21), red);
    assert.deepEqual(pixel(image, x + 5, 21), transparent);
  }
  drawing.drawings.next.detailTransform.x = 40;
  assert.deepEqual(pixel(raster(compileProject(project), 2, { pass: 'paint' }), 52, 21), transparent);
  drawing.detailTransform.opacity = 0.5;
  assert.throws(() => compileProject(project), /detailTransform: unknown field "opacity"/);
});
