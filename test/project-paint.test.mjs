import assert from 'node:assert/strict';
import test from 'node:test';
import { Resvg } from '@resvg/resvg-js';
import { compileDrawnAsset, drawDrawnAsset, poseDrawnAsset } from '../src/drawn-art.mjs';
import { checkVisibility, compileVisibility } from '../src/project-visibility.mjs';

const viewport = { x: 0, y: 0, width: 40, height: 40 };
const size = { width: 40, height: 40, fps: 1 };
const brush = {
  seed: 'paper', count: 250, kind: 'stipple', bounds: { x: 0, y: 0, width: 24, height: 24 },
  size: [4, 6], opacity: [1, 1], colors: ['#ff0000'],
};
const clip = { type: 'rect', x: 2, y: 2, width: 16, height: 16 };
const blue = { type: 'rect', x: 0, y: 0, width: 24, height: 24, fill: '#0000ff' };

function compile(layer) {
  return compileDrawnAsset({
    anchors: { tip: { layer: 'paper', x: 6, y: 6 }, outside: { layer: 'paper', x: 20, y: 20 } },
    layers: [{ id: 'paper', shapes: [], ...layer }],
  });
}

function pixels(markup) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40">${markup}</svg>`;
  return new Resvg(svg, { font: { loadSystemFonts: false } }).render().pixels;
}

function pixel(image, x, y) {
  const start = (40 * y + x) * 4;
  return [...image.subarray(start, start + 4)];
}

test('brush recipes are deterministic, use their seed, and follow the base art in painter order', () => {
  const detail = { ...brush, count: 1, size: [24, 24], bounds: { x: 4, y: 4, width: 1, height: 1 } };
  const layer = { shapes: [blue], details: [detail, { ...detail, colors: ['#00ff00'] }] };
  const render = value => drawDrawnAsset(poseDrawnAsset(compile(value)));
  const markup = render(layer);
  assert.equal(markup, render(layer));
  assert.notEqual(markup, render({ ...layer, details: [{ ...detail, seed: 1 }, layer.details[1]] }));
  assert.deepEqual(pixel(pixels(markup), 4, 4), [0, 255, 0, 255]);
});

test('grain and dash brushes render local marks at bounded angles', () => {
  const asset = compile({ details: [
    { ...brush, kind: 'grain', angle: 12, opacity: [0.2, 0.6] },
    { ...brush, kind: 'dash', angle: [-30, -10], opacity: [0.4, 0.8] },
  ] });
  const markup = drawDrawnAsset(poseDrawnAsset(asset));
  assert.equal((markup.match(/<ellipse /g) ?? []).length, brush.count);
  assert.equal((markup.match(/stroke-linecap="round"/g) ?? []).length, brush.count);
  assert.match(markup, /transform="rotate\(12 /);
  assert.ok(pixels(markup).some(channel => channel > 0));
});

test('clip follows the posed layer and has a unique definition for each actor drawing', () => {
  const asset = compile({ shapes: [blue], clip, details: [brush] });
  const first = drawDrawnAsset(poseDrawnAsset(asset, { x: 4 }), 'actor-a', viewport);
  const second = drawDrawnAsset(poseDrawnAsset(asset, { x: 20 }), 'actor-b', viewport);
  const markup = first + second;
  const ids = [...markup.matchAll(/<clipPath id="([^"]+)"/g)].map(match => match[1]);
  assert.equal(new Set(ids).size, 2);
  assert.ok(ids.every(id => markup.includes(`clip-path="url(#${id})"`)));
  const image = pixels(markup);
  assert.deepEqual(pixel(image, 10, 8), [255, 0, 0, 255]);
  assert.deepEqual(pixel(image, 4, 8), [0, 0, 0, 0]);
  assert.deepEqual(pixel(image, 26, 8), [255, 0, 0, 255]);
  assert.deepEqual(pixel(image, 38, 8), [0, 0, 0, 0]);
});

test('clipped brush ink participates in anchor visibility', () => {
  const asset = compile({ clip, details: [brush] });
  const checks = anchor => compileVisibility([{ id: 'ink', target: `paper.${anchor}`, start: 0, minInk: 0.9 }], {
    stamp: value => value,
    actors: new Map([['paper', asset]]),
    link: () => ({ actor: 'paper', anchor }),
    layers: () => asset.layerIds,
  });
  const frame = () => ({ viewport, drawn: [['paper', poseDrawnAsset(asset)]] });
  assert.equal(checkVisibility(checks('tip'), frame, size)[0].minInk, 1);
  assert.throws(() => checkVisibility(checks('outside'), frame, size), /target ink.*below/);
});

test('off-camera clipped groups preserve raster bounds for shape, layer, and actor opacity', () => {
  const asset = compile({ shapes: [{ ...blue, opacity: 0.5 }], clip, details: [brush] });
  const pose = poseDrawnAsset(asset, { x: -100, opacity: 0.5 }, { paper: { opacity: 0.5 } });
  const image = pixels(drawDrawnAsset(pose, 'actor', viewport));
  assert.ok(image.every(channel => channel === 0));
});

test('recipes reject invalid bounds, seed, sizes, palettes, and budgets', () => {
  const failures = [
    [{ count: 3001 }, /details\[0\]\.count/],
    [{ opacity: [0.8, 0.1] }, /details\[0\]\.opacity/],
    [{ size: [0, 1] }, /details\[0\]\.size/],
    [{ angle: [0, Infinity] }, /details\[0\]\.angle/],
    [{ seed: 2.5 }, /details\[0\]\.seed/],
    [{ colors: ['url(#x)'] }, /details\[0\]\.colors/],
    [{ bounds: { ...brush.bounds, width: Infinity } }, /details\[0\]\.bounds\.width/],
  ];
  for (const [invalid, error] of failures) {
    assert.throws(() => compile({ details: [{ ...brush, ...invalid }] }), error);
  }
  assert.throws(() => compile({ details: Array(5).fill({ ...brush, count: 3000 }) }), /layer brush recipes/);
  assert.throws(() => compile({ clip: { ...clip, width: Infinity } }), /clip\.width/);
});
