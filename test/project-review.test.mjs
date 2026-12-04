import assert from 'node:assert/strict';
import test from 'node:test';
import { Resvg } from '@resvg/resvg-js';
import { compileProject } from '../src/project.mjs';
import { renderProjectReview } from '../src/project-review.mjs';
import { renderPng } from '../src/render.mjs';

const transparent = [0, 0, 0, 0];
const rect = (x, y, width, height, style = {}) => ({ type: 'rect', x, y, width, height, ...style });

function fixture() {
  const drawing = x => ({
    shapes: [
      rect(x, 0, 12, 8, { fill: '#0000ff', stroke: '#ff0000', strokeWidth: 2, opacity: 0.5 }),
      { type: 'brush', fill: '#ff00ff', points: [[x + 2, 11, 3], [x + 8, 11, 3]] },
    ],
    clip: rect(x, -1, 9, 14),
  });
  const drawingChannel = 'parts.face.drawing';
  return {
    width: 96, height: 64, fps: 12, duration: 3, background: '#ff0000', events: {},
    points: { lamp: { x: 38, y: 21 } },
    assets: {
      cel: { layers: [
        { id: 'head', transform: { x: 18, y: 12, scaleX: 1.5, opacity: 0.5 },
          shapes: [rect(-2, -2, 3, 3, { fill: '#01d701' })] },
        { id: 'face', parent: 'head', transform: { x: 4, y: 5 }, ...drawing(0), drawingInterpolation: 'morph',
          drawings: { turn: drawing(8) } },
      ] },
      foreground: { layers: [{ id: 'occluder', shapes: [rect(34, 18, 3, 4, { fill: '#00ff00' })] }] },
    },
    actors: [{ id: 'hero', asset: 'cel', transform: { opacity: 0.8 }, performance: {
      poses: { rest: { [drawingChannel]: 'default' }, turn: { [drawingChannel]: 'turn' } },
      beats: [{ at: 0, pose: 'rest' }, { at: 2, pose: 'turn', ease: 'linear' }],
    } }, { id: 'front', asset: 'foreground' }],
    shots: [{ id: 'wide', start: 0 }, { id: 'close', start: 1, camera: { x: 12, y: 8, width: 48 } }],
    lighting: {
      sources: [{ id: 'lamp', position: 'lamp', color: '#ffffff', radius: 32, intensity: 0.8 }],
      receivers: [{ actor: 'hero', layer: 'face' }],
    },
  };
}

function readPng(png) {
  assert.ok(Buffer.isBuffer(png));
  const width = png.readUInt32BE(16);
  const height = png.readUInt32BE(20);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">` +
    `<image width="${width}" height="${height}" href="data:image/png;base64,${png.toString('base64')}"/></svg>`;
  const { pixels } = new Resvg(svg, { font: { loadSystemFonts: false } }).render();
  return { width, height, pixel(x, y) {
    const index = (y * width + x) * 4;
    return [...pixels.subarray(index, index + 4)];
  } };
}

test('project review keeps the composite, crop coordinates, framing and evaluated drawing identity aligned', () => {
  const scene = compileProject(fixture());
  const region = { x: 32, y: 14, width: 38, height: 32 };
  const { images, view } = renderProjectReview(scene, { time: 1, crop: region, layer: 'hero.face' });
  assert.deepEqual(view, {
    time: 1, shot: 'close', dimensions: { width: 96, height: 64 }, viewport: { x: 12, y: 8, width: 48, height: 32 },
    crop: region, thumbnail: { width: 96, height: 64 },
    layer: { actor: 'hero', asset: 'cel', id: 'face', source: 'hero.face', parent: 'head', opacity: 0.4,
      drawing: { kind: 'morph', from: 'default', to: 'turn', weight: 0.5 }, shapeCount: 2, clipped: true,
      localToPixel: [3, 0, -0, 2, 24, 18] },
    actors: [{ id: 'hero', asset: 'cel', layers: ['head', 'face'] }, { id: 'front', asset: 'foreground', layers: ['occluder'] }],
  });
  assert.deepEqual(images['frame.png'], renderPng(scene.svg(1)));
  assert.deepEqual(images['thumbnail.png'], images['frame.png']);
  const full = readPng(images['frame.png']);
  const crop = readPng(images['crop.png']);
  assert.deepEqual([crop.width, crop.height], [region.width, region.height]);
  for (let y = 0; y < crop.height; y++) {
    for (let x = 0; x < crop.width; x++) assert.deepEqual(crop.pixel(x, y), full.pixel(x + region.x, y + region.y));
  }
  assert.deepEqual(full.pixel(46, 22), [0, 255, 0, 255]);
  const values = readPng(images['values.png']);
  assert.deepEqual(values.pixel(0, 0), [54, 54, 54, 255]);
  assert.deepEqual(values.pixel(46, 22), [182, 182, 182, 255]);
});

test('layer and authored component passes preserve clips, opacity, lighting and hierarchy', () => {
  const project = fixture();
  const scene = compileProject(project);
  const { images } = renderProjectReview(scene, { time: 1, layer: 'hero.face' });
  const layer = readPng(images['layer.png']);
  const ink = readPng(images['ink.png']);
  const paint = readPng(images['paint.png']);
  assert.deepEqual([layer.width, layer.height], [96, 64]);
  // The chosen face is present behind the opaque foreground in the composite.
  assert.equal(layer.pixel(46, 22)[3], 51);
  assert.deepEqual(layer.pixel(8, 8), transparent, 'the painted parent contributes its transform and opacity only');
  for (const pass of [layer, ink, paint]) {
    assert.deepEqual(pass.pixel(32, 26), transparent, 'the morph has moved past the base position');
    assert.deepEqual(pass.pixel(66, 26), transparent, 'the interpolated clip removes the far side');
  }
  assert.equal(ink.pixel(43, 18)[3], 51, 'the explicit stroke keeps the shape and hierarchy opacity');
  assert.equal(ink.pixel(50, 40)[3], 102, 'the pressure brush is ink despite using a fill in SVG');
  assert.deepEqual(ink.pixel(54, 26), transparent, 'the fill interior is absent from ink');
  assert.deepEqual(paint.pixel(50, 40), transparent, 'the pressure brush is absent from paint');
  assert.equal(paint.pixel(54, 26)[3], 51);

  const unlit = compileProject({ ...project, lighting: undefined });
  const bare = readPng(renderProjectReview(unlit, { time: 1, layer: 'hero.face' }).images['layer.png']);
  assert.equal(layer.pixel(54, 26)[3], bare.pixel(54, 26)[3]);
  assert.ok(layer.pixel(54, 26)[0] > bare.pixel(54, 26)[0]);
});

test('review validates requested targets and fits even very narrow thumbnails', () => {
  const scene = compileProject(fixture());
  assert.throws(() => renderProjectReview(scene, { time: 4 }), /outside the episode/);
  assert.throws(() => renderProjectReview(scene, { layer: 'cel.face' }), /unknown review layer/i);
  assert.throws(() => renderProjectReview(scene, { layer: 'hero' }), /actor\.layer/);
  for (const crop of [null, { x: 0.5, y: 0, width: 2, height: 1 }, { x: 95, y: 0, width: 2, height: 1 },
    { x: 0, y: 0, width: 0, height: 1 }, { x: 0, y: -1, width: 1, height: 1 }]) {
    assert.throws(() => renderProjectReview(scene, { crop }), /review crop/i);
  }
  const wide = compileProject({
    width: 1024, height: 1, fps: 12, duration: 1, events: {},
    assets: { drawing: { layers: [{ id: 'strip', shapes: [rect(0, 0, 1024, 1, { fill: '#f00' })] }] } },
    actors: [{ id: 'cel', asset: 'drawing' }], shots: [{ id: 'wide', start: 0 }],
  });
  const { images, view } = renderProjectReview(wide);
  const thumbnail = readPng(images['thumbnail.png']);
  assert.deepEqual(view.thumbnail, { width: 320, height: 1 });
  assert.deepEqual([thumbnail.width, thumbnail.height], [320, 1]);
  assert.equal(view.layer, null);
  assert.equal(view.crop, null);
  assert.ok(!Object.hasOwn(images, 'layer.png') && !Object.hasOwn(images, 'crop.png'));
  assert.deepEqual(readPng(images['paint.png']).pixel(10, 0), [255, 0, 0, 255]);
  assert.deepEqual(readPng(images['ink.png']).pixel(10, 0), transparent);
});
