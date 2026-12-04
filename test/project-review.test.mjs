import assert from 'node:assert/strict';
import test from 'node:test';
import { Resvg } from '@resvg/resvg-js';
import { compileProject } from '../src/project.mjs';
import { renderProjectMotionReview, renderProjectReview } from '../src/project-review.mjs';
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

test('motion review boards sample the playable frame grid and keep the selected drawing on camera cuts', () => {
  const scene = compileProject(fixture());
  const crop = { x: 16, y: 8, width: 40, height: 24 };
  const { images, view, clip } = renderProjectMotionReview(scene, {
    from: 0.75, to: 1.26, samples: 3, crop, layer: 'hero.face',
  });
  assert.deepEqual(Object.keys(images), ['contact.png', 'detail.png', 'onion.png']);
  assert.equal(view.frameCount, 7);
  assert.equal(view.fps, 12);
  assert.deepEqual(view.frames.map(({ index, time, shot }) => [index, time, shot]), [
    [0, 0.75, 'wide'], [3, 1, 'close'], [6, 1.25, 'close'],
  ]);
  assert.deepEqual(view.frames[1].layer.drawing, { kind: 'morph', from: 'default', to: 'turn', weight: 0.5 });
  assert.equal(clip.svgAt('3/12'), scene.svg(1));
  const detail = readPng(images['detail.png']);
  assert.deepEqual([detail.width, detail.height], [318, 48]);
  assert.throws(() => renderProjectMotionReview(scene, { from: 1, to: 1 }), /range/);
  assert.throws(() => renderProjectMotionReview(scene, { from: 1, to: 2, samples: 13 }), /samples/);
});

test('motion review measures each adjacent anchor position and excludes camera cuts', () => {
  const project = fixture();
  project.assets.cel.anchors = { eye: { layer: 'head', x: 4, y: 1 } };
  project.actors[0].tracks = { x: [{ at: 0, value: 0, ease: 'hold' }, { at: .85, value: 17 }] };
  const scene = compileProject(project);
  const range = { from: .75, to: 1.26, samples: 2 };
  const { view } = renderProjectMotionReview(scene, { ...range, anchor: 'hero.eye' });
  assert.equal(view.motion.anchor, 'hero.eye');
  assert.equal(view.motion.samples, 7);
  assert.equal(view.motion.cutsSkipped, 1);
  for (const step of [view.motion.maxWorldStep, view.motion.maxScreenStep]) {
    assert.equal(step.distance, 17);
    assert.equal(step.from.index, 1);
    assert.equal(step.to.index, 2);
    assert.equal(step.shot, 'wide');
  }
  assert.throws(() => renderProjectMotionReview(scene, { ...range, anchor: 'hero.missing' }), /Unknown motion review anchor/);
});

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

test('onion skins show evaluated drawings and clips registered through the current camera across a cut', () => {
  const drawing = x => ({ shapes: [rect(x, 0, 4, 4, { fill: '#19724c' })], clip: rect(x, 0, 2, 4) });
  const scene = compileProject({
    width: 96, height: 64, fps: 12, duration: 3, background: '#ffffff', events: {},
    assets: { cel: { layers: [
      { id: 'rough', role: 'rough', ...drawing(5), drawings: { now: drawing(15), later: drawing(25) } },
      { id: 'clean', role: 'cleanup', shapes: [rect(0, -6, 48, 32, { fill: '#18024a' })] },
      { id: 'other', role: '__proto__', shapes: [] },
    ] } },
    actors: [{ id: 'hero', asset: 'cel', transform: { y: 12 },
      tracks: { x: [{ at: 0, value: 10 }, { at: 2, value: 10 }, { at: 3, value: 1000 }] }, exposures: {
      rough: [{ at: 1, drawing: 'now' }, { at: 2, drawing: 'later' }],
    } }],
    shots: [{ id: 'before', start: 0, camera: { x: 48, y: 6, width: 48 } },
      { id: 'close', start: 1, camera: { x: 10, y: 6, width: 48 } }],
  });
  const { images, view } = renderProjectReview(scene, { time: 1, layer: 'hero.rough', role: 'rough', neighbors: { before: 0, after: 2 } });
  const onion = readPng(images['onion.png']);
  const rough = readPng(images['role.png']);
  assert.deepEqual([onion.width, onion.height], [96, 64]);
  assert.deepEqual(onion.pixel(31, 14), [25, 114, 76, 255]);
  assert.deepEqual(rough.pixel(31, 14), onion.pixel(31, 14));
  for (const [x, color] of [[11, [226, 83, 98, 115]], [51, [66, 159, 202, 115]]]) {
    // Resvg presents premultiplied pixel samples.
    const premultiplied = color.map((channel, index) => index < 3 ? channel * color[3] / 255 : channel);
    assert.ok(onion.pixel(x, 14).every((channel, index) => Math.abs(channel - premultiplied[index]) <= 2), onion.pixel(x, 14));
    assert.deepEqual(rough.pixel(x, 14), transparent);
    assert.deepEqual(onion.pixel(x + 4, 14), transparent, 'onion silhouettes are clipped like the original drawings');
  }
  assert.deepEqual(onion.pixel(0, 0), transparent);
  assert.equal(view.role, 'rough');
  assert.equal(view.layer.role, 'rough');
  assert.deepEqual(view.roles, { rough: ['hero.rough'], cleanup: ['hero.clean'], ['__proto__']: ['hero.other'] });
  assert.equal(view.onion.registration, 'current-camera');
  assert.deepEqual([view.onion.before.time, view.onion.before.shot, view.onion.before.layer.drawing.id], [0, 'before', 'default']);
  assert.deepEqual([view.onion.after.time, view.onion.after.shot, view.onion.after.layer.drawing.id], [2, 'close', 'later']);
  assert.deepEqual(view.onion.before.layer.localToPixel, view.layer.localToPixel);

  const unscoped = renderProjectReview(scene, { time: 1, role: 'rough', neighbors: { after: 2 } });
  assert.deepEqual(unscoped.images['role.png'], images['role.png']);
  assert.deepEqual(readPng(unscoped.images['onion.png']).pixel(11, 14), transparent);
  const offscreen = renderProjectReview(scene, { time: 1, role: 'rough', neighbors: { after: 3 } });
  assert.deepEqual(offscreen.images['onion.png'], offscreen.images['role.png']);
  assert.throws(() => renderProjectReview(scene, { time: 1, layer: 'hero.rough', role: 'cleanup' }), /unknown review role/i);
});

test('onion skin review requires ordered, finite neighbors within the episode', () => {
  const scene = compileProject(fixture());
  for (const neighbors of [null, [0, 2], { left: 0 }, { before: -1 }, { before: 1 }, { after: 0 },
    { after: Infinity }, { after: 4 }, { after: '2' }]) {
    assert.throws(() => renderProjectReview(scene, { time: 1, neighbors }), /review (neighbors|before|after)/i);
  }
  assert.ok(!Object.hasOwn(renderProjectReview(scene, { time: 1, neighbors: {} }).images, 'onion.png'));
});
