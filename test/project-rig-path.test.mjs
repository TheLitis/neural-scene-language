import assert from 'node:assert/strict';
import test from 'node:test';
import { Resvg } from '@resvg/resvg-js';
import { compileDrawnAsset, drawDrawnAsset, poseDrawnAsset } from '../src/drawn-art.mjs';
import { compileProject } from '../src/project.mjs';
import { renderProjectReview } from '../src/project-review.mjs';

function fixture() {
  const contour = {
    type: 'rigPath',
    commands: [
      ['M', ['upper', 0, -4]], ['L', ['upper', 12, -4]],
      ['Q', ['lower', 0, -4], ['lower', 8, -4]],
      ['L', ['lower', 12, -4]], ['L', ['lower', 12, 4]],
      ['L', ['lower', 0, 4]], ['L', ['upper', 0, 4]], ['Z'],
    ],
    fill: '#965447',
  };
  return {
    width: 64, height: 64, fps: 12, duration: 2, events: {},
    points: { goal: { x: 32, y: 36 }, lamp: { x: 31, y: 28 } },
    assets: { arm: {
      layers: [
        { id: 'silhouette', role: 'color', shapes: [contour] },
        { id: 'upper', transform: { x: 20, y: 24 }, shapes: [] },
        { id: 'lower', parent: 'upper', transform: { x: 12 }, shapes: [] },
      ],
      anchors: { tip: { layer: 'lower', x: 12, y: 0 }, ink: { layer: 'silhouette', x: 30, y: 26 } },
    } },
    actors: [{ id: 'hero', asset: 'arm' }],
    shots: [{ id: 'wide', start: 0 }],
    contacts: [{ id: 'plant', actor: 'hero', anchor: 'tip', chain: ['upper', 'lower'], to: 'goal',
      start: 0.5, end: 1.5, bend: -1 }],
  };
}

function raster(scene, time, options) {
  const markup = scene.svgFrame(scene.frame(time), 'contour', { background: false, ...options });
  const image = new Resvg(markup, { font: { loadSystemFonts: false } }).render();
  return {
    image, markup,
    pixel(x, y) {
      const offset = (y * image.width + x) * 4;
      return [...image.pixels.subarray(offset, offset + 4)];
    },
  };
}

function transformPoint({ a, b, c, d, x, y }, [u, v]) {
  return [a * u + c * v + x, b * u + d * v + y];
}

function near(actual, expected) {
  assert.ok(Math.hypot(actual[0] - expected[0], actual[1] - expected[1]) < 1e-10,
    `expected ${expected}, got ${actual}`);
}

test('rigPath projects curve controls, endpoints, and blends into the emitting layer', () => {
  const source = fixture().assets.arm;
  const layer = source.layers[0];
  layer.transform = { x: 2, y: -3, rotation: 28, pivotX: -2, scaleX: -1.5, scaleY: 0.8 };
  const shape = layer.shapes[0];
  shape.commands = [
    ['M', ['silhouette', 1, 2]],
    ['C', ['upper', 2, -1], { a: ['upper', 1, 2], b: ['lower', 3, 4], mix: 0.25 }, ['lower', 12, 0]],
    ['Z'],
  ];
  layer.shapes.push({ type: 'path', d: 'M 2 3 L 4 5', stroke: '#123', fill: 'none' });
  const posed = poseDrawnAsset(compileDrawnAsset(source),
    { x: -18, y: 30, rotation: -32, scaleX: 0.6, scaleY: 1.9 },
    { upper: { rotation: -83 }, lower: { rotation: 126, scaleX: -0.75 } });
  const svg = drawDrawnAsset(posed);
  const commands = svg.match(/<path d="([^"]*)" fill="#965447"/)[1].split(' ');
  assert.deepEqual(commands.filter(token => /^[MCZ]$/.test(token)), ['M', 'C', 'Z']);
  const [firstX, firstY, blendX, blendY, tipX, tipY] = commands.slice(4, 10).map(Number);
  const emitter = posed.matrices.get('silhouette');
  const bone = (name, point) => transformPoint(posed.matrices.get(name), point);
  assert.deepEqual(commands.slice(1, 3).map(Number), [1, 2]);
  near(transformPoint(emitter, [firstX, firstY]), bone('upper', [2, -1]));
  const blendA = bone('upper', [1, 2]);
  const blendB = bone('lower', [3, 4]);
  near(transformPoint(emitter, [blendX, blendY]), blendA.map((value, i) => value * 0.75 + blendB[i] * 0.25));
  near(transformPoint(emitter, [tipX, tipY]), [posed.anchors.tip.x, posed.anchors.tip.y]);
  assert.match(svg, /<path d="M 2 3 L 4 5"/);
  assert.doesNotMatch(svg, /__NSL_RIG_PATH/);
});

test('one continuous silhouette follows both links after the project solves a contact', () => {
  const scene = compileProject(fixture());
  const before = raster(scene, 0, { actor: 'hero', layer: 'silhouette' });
  const planted = raster(scene, 1, { actor: 'hero', layer: 'silhouette' });
  const { tip } = scene.frame(1).drawn[0][1].anchors;
  near([tip.x, tip.y], [32, 36]);
  assert.equal(before.pixel(32, 33)[3], 0);
  for (const [x, y] of [[22, 24], [27, 22], [30, 25], [32, 27], [32, 33]]) {
    assert.equal(planted.pixel(x, y)[3], 255, `open gap at ${x},${y}`);
  }
  assert.equal(planted.pixel(42, 24)[3], 0);
  assert.equal(Array.from(planted.markup.matchAll(/<path /g)).length, 1);
});

test('posed contours work with pigment, edge masks, light, layer review, and visibility', () => {
  const project = fixture();
  const asset = project.assets.arm;
  const layer = asset.layers[0];
  asset.paints = { wash: { type: 'pigment', colors: ['#334455', '#596983'],
    bounds: { x: 14, y: 12, width: 42, height: 36 }, seed: 'arm' } };
  Object.assign(layer.shapes[0], { fill: '@wash', opacity: 0.5, stroke: '#421c12', strokeWidth: 1 });
  const clip = { type: 'rect', x: 17, y: 16, width: 29, height: 24 };
  layer.clip = clip;
  layer.edgeZones = [{ id: 'soft', mask: { ...clip, width: 10 }, radius: 2, feather: 1 }];
  project.lighting = { sources: [{ id: 'glow', position: 'lamp', color: '#ffc074', radius: 24,
    keys: [{ at: 0, value: 0.75 }] }], receivers: [{ actor: 'hero', layer: 'silhouette' }] };
  project.visibility = [{ id: 'seen', target: 'hero.ink', start: 1, minInk: 0.4 }];
  const scene = compileProject(project);
  const scope = { actor: 'hero', layer: 'silhouette' };
  const lit = raster(scene, 1, scope);
  const unlit = raster(compileProject({ ...project, lighting: undefined }), 1, scope);
  assert.match(lit.markup, /data:image\/png;base64,/);
  assert.doesNotMatch(lit.markup, /__NSL_RIG_PATH/);
  const litCenter = lit.pixel(30, 26);
  const unlitCenter = unlit.pixel(30, 26);
  assert.equal(litCenter[3], 128);
  assert.equal(unlitCenter[3], 128);
  assert.ok(litCenter[0] > unlitCenter[0] + 10);
  assert.ok(lit.pixel(20, 24)[3] > 0 && lit.pixel(20, 24)[3] < 128);
  assert.equal(lit.pixel(37, 28)[3], 0);
  assert.equal(raster(scene, 1, { ...scope, pass: 'ink' }).pixel(30, 26)[3], 0);
  const review = renderProjectReview(scene, { time: 1, layer: 'hero.silhouette' });
  assert.deepEqual(review.images['layer.png'], lit.image.asPng());
  assert.deepEqual(review.view.layer.pigments, ['wash']);
  assert.equal(review.view.layer.shapeCount, 1);
  assert.ok(scene.inspect().visibility[0].minInk >= 0.4);
});

test('rigPath checks command syntax and bone references and supports held drawings', () => {
  for (const [commands, error] of [
    [[['M', ['missing', 0, 0]]], /commands\[0\]\[1\]: unknown layer "missing"/],
    [[['M', ['upper', 0, Infinity]]], /expected finite coordinates/],
    [[['M', { a: ['upper', 0, 0], b: ['lower', 0, 0], mix: -0.1 }]], /\.mix: expected a number in \[0, 1\]/],
    [[['M', { a: ['upper', 0, 0], b: ['missing', 0, 0], mix: 0 }]], /\.b: unknown layer "missing"/],
    [[['Z']], /must begin with M/],
    [[['M', ['upper', 0, 0]], ['Q', ['lower', 0, 0]]], /expected 2 point\(s\) for Q/],
    [new Array(1025), /expected 1 to 1024 rigPath commands/],
  ]) {
    const source = fixture().assets.arm;
    source.layers[0].shapes[0].commands = commands;
    assert.throws(() => compileDrawnAsset(source), error);
  }
  const source = fixture().assets.arm;
  const layer = source.layers[0];
  layer.drawings = { alternate: { shapes: [{ ...layer.shapes[0], fill: '#567' }] } };
  const pose = poseDrawnAsset(compileDrawnAsset(source));
  pose.drawings = { silhouette: 'alternate' };
  assert.match(drawDrawnAsset(pose), /fill="#567"/);
  layer.drawingInterpolation = 'morph';
  assert.throws(() => compileDrawnAsset(source), /rigPath geometry cannot be morphed/);
});
