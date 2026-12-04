import assert from 'node:assert/strict';
import test from 'node:test';
import { Resvg } from '@resvg/resvg-js';
import { compilePigment } from '../src/drawing-pigment.mjs';
import { compileProject, patchProject } from '../src/project.mjs';
import { renderProjectReview } from '../src/project-review.mjs';
import { renderPng } from '../src/render.mjs';

const rect = (x, y, width, height, style = {}) => ({ type: 'rect', x, y, width, height, ...style });
const transparent = [0, 0, 0, 0];

function fixture() {
  return {
    width: 96, height: 96, fps: 12, duration: 4, events: { cue: 2 },
    shots: [{ id: 'wide', start: 0 }],
    actors: [{ id: 'hero', asset: 'cel' }],
    palette: { dark: '#182b41', light: '#dca870' },
    assets: { cel: {
      paints: { wash: {
        type: 'pigment', colors: ['$dark', '#715463', '$light'],
        bounds: { x: 5, y: 7, width: 74, height: 72 }, seed: 'wash', grain: 0.4,
      } },
      layers: [{ id: 'face', role: 'color', shapes: [rect(0, 0, 96, 96, { fill: '@wash' })] }],
    } },
  };
}

function svgAt(scene, time = 0, scope) {
  return scene.svgFrame(scene.frame(time), 'art', { background: false, ...scope });
}

function raster(svg) {
  const image = new Resvg(svg, { font: { loadSystemFonts: false } }).render();
  const { pixels, width } = image;
  return {
    pixels,
    pixel(x, y) {
      const index = (y * width + x) * 4;
      return [...pixels.subarray(index, index + 4)];
    },
  };
}

function embeddedPng(svg) {
  return Buffer.from(svg.match(/data:image\/png;base64,([A-Za-z0-9+/=]+)/)[1], 'base64');
}

test('named pigment produces deterministic raster color pools and supports palette edits', () => {
  const project = fixture();
  const svg = svgAt(compileProject(project));
  assert.equal(svgAt(compileProject(project)), svg);
  assert.match(svg, /<image [^>]+href="data:image\/png;base64,/);
  assert.match(svg, /clipPathUnits="userSpaceOnUse"/);
  assert.equal(embeddedPng(svg).toString('ascii', 1, 4), 'PNG');
  const { pixel } = raster(svg);
  const red = [];
  const poolMeans = [];
  for (const y of [10, 30, 50, 67]) {
    for (const x of [10, 30, 50, 67]) {
      const pool = [];
      for (let dy = 0; dy < 8; dy++) {
        for (let dx = 0; dx < 8; dx++) pool.push(pixel(x + dx, y + dy)[0]);
      }
      red.push(...pool);
      poolMeans.push(pool.reduce((sum, value) => sum + value, 0) / pool.length);
    }
  }
  assert.ok(new Set(red).size > 70);
  assert.ok(Math.max(...poolMeans) - Math.min(...poolMeans) > 85);
  const { scene } = patchProject({ revision: 0, project }, {
    revision: 0, ops: [{ op: 'setPaletteColor', id: 'light', value: '#27f5a1' }],
  });
  assert.notDeepEqual(embeddedPng(svgAt(scene)), embeddedPng(svg));
  project.assets.cel.paints.wash.seed = 'another wash';
  assert.notDeepEqual(embeddedPng(svgAt(compileProject(project))), embeddedPng(svg));
});

test('pigment has directional streaks and independent fine grain', () => {
  const project = fixture();
  const wash = project.assets.cel.paints.wash;
  Object.assign(wash, { colors: ['#000', '#fff'], scale: 2, grain: 0, streak: 1 });
  function averageDifferences(angle) {
    wash.angle = angle;
    const { pixel } = raster(svgAt(compileProject(project)));
    let horizontal = 0;
    let vertical = 0;
    for (let y = 10; y < 72; y++) {
      for (let x = 10; x < 72; x++) {
        const red = pixel(x, y)[0];
        horizontal += Math.abs(red - pixel(x + 2, y)[0]);
        vertical += Math.abs(red - pixel(x, y + 2)[0]);
      }
    }
    return { horizontal, vertical };
  }
  const acrossX = averageDifferences(0);
  const acrossY = averageDifferences(90);
  assert.ok(acrossX.vertical > acrossX.horizontal * 1.15);
  assert.ok(acrossY.horizontal > acrossY.vertical * 1.15);
  wash.variation = 0;
  const even = raster(svgAt(compileProject(project)));
  wash.grain = 1;
  const grain = raster(svgAt(compileProject(project)));
  assert.deepEqual(even.pixel(34, 20), [128, 128, 128, 255]);
  assert.deepEqual(even.pixel(34, 20), even.pixel(35, 20));
  assert.notDeepEqual(grain.pixel(34, 20), grain.pixel(35, 20));
});

test('only the pigment images referenced by the requested layers and passes enter the SVG', () => {
  const project = fixture();
  const { paints, layers } = project.assets.cel;
  paints.brush = { ...paints.wash, seed: 2 };
  paints.unused = { ...paints.wash, seed: 4 };
  layers[0].shapes.push(rect(25, 30, 12, 12, { fill: '@wash' }));
  layers.push({ id: 'line', shapes: [{ type: 'brush', fill: '@brush', points: [[10, 52, 4], [27, 55, 4]] }] });
  const scene = compileProject(project);
  const imageIds = scope => Array.from(svgAt(scene, 0, scope).matchAll(/<image id="p10-art-actor0-([^"]+)"/g), match => match[1]);
  assert.deepEqual(imageIds(), ['wash', 'brush']);
  assert.deepEqual(imageIds({ layer: 'face' }), ['wash']);
  assert.deepEqual(imageIds({ pass: 'paint' }), ['wash']);
  assert.deepEqual(imageIds({ pass: 'ink' }), ['brush']);
  assert.deepEqual(imageIds({ layer: 'line', pass: 'paint' }), []);
  assert.equal(raster(svgAt(scene, 0, { pass: 'ink' })).pixel(18, 53)[3], 255);
});

test('pigment keeps vector holes, layer clips, outline passes and translucent fill', () => {
  const project = fixture();
  const { paints, layers: [layer] } = project.assets.cel;
  paints.wash.colors = ['#22335580', '#a8afc080'];
  layer.clip = rect(2, 0, 62, 96);
  layer.shapes = [{
    type: 'path', d: 'M 2 2 H 85 V 79 H 2 Z M 30 28 H 50 V 51 H 30 Z',
    fill: '@wash', fillRule: 'evenodd', fillOpacity: 0.5,
    stroke: '#f22', strokeWidth: 2,
  }];
  const scene = compileProject(project);
  const all = raster(svgAt(scene));
  const ink = raster(svgAt(scene, 0, { pass: 'ink' }));
  const paint = raster(svgAt(scene, 0, { pass: 'paint' }));
  assert.equal(all.pixel(20, 20)[3], 64);
  for (const [x, y] of [[43, 35], [66, 20], [3, 10], [10, 6]]) {
    assert.deepEqual(all.pixel(x, y), transparent);
  }
  assert.deepEqual(all.pixel(30, 34), [255, 34, 34, 255]);
  assert.deepEqual(ink.pixel(30, 34), all.pixel(30, 34));
  assert.deepEqual(ink.pixel(20, 20), transparent);
  assert.equal(paint.pixel(29, 34)[3], 64);
  assert.deepEqual(paint.pixel(30, 34), transparent);
});

test('pigment follows layer transforms and retains its local coordinates through morphs and retimes', () => {
  const project = fixture();
  const layer = project.assets.cel.layers[0];
  const actor = project.actors[0];
  layer.shapes = [rect(8, 8, 36, 58, { fill: '@wash' })];
  layer.drawingInterpolation = 'morph';
  layer.drawings = { turn: { shapes: [rect(30, 8, 36, 58, { fill: '@wash' })] } };
  actor.performance = {
    poses: { start: { 'parts.face.drawing': 'default' }, finish: { 'parts.face.drawing': 'turn' } },
    beats: [{ at: 0, pose: 'start' }, { at: 'cue', pose: 'finish', ease: 'linear' }],
  };
  const original = compileProject(project);
  const still = raster(svgAt(original));
  const midpoint = raster(svgAt(original, 1));
  assert.deepEqual(midpoint.pixel(12, 21), transparent);
  assert.deepEqual(midpoint.pixel(27, 21), still.pixel(27, 21));
  assert.notDeepEqual(midpoint.pixel(49, 21), transparent);

  const { scene: revised } = patchProject({ revision: 0, project }, {
    revision: 0, ops: [{ op: 'setEvent', id: 'cue', value: 3 }],
  });
  assert.deepEqual(raster(svgAt(revised, 1.5)).pixels, midpoint.pixels);
  assert.equal(raster(svgAt(revised, 1)).pixel(16, 21)[3], 255);
  assert.deepEqual(embeddedPng(svgAt(revised, 1)), embeddedPng(svgAt(original, 1)));

  layer.transform = { x: 75, y: 10, rotation: 90 };
  const rotated = raster(svgAt(compileProject(project), 1));
  for (const [x, y] of [[20, 12], [27, 21], [45, 37]]) {
    const expected = midpoint.pixel(x, y);
    const actual = rotated.pixel(74 - y, 10 + x);
    assert.ok(actual.every((value, channel) => Math.abs(value - expected[channel]) <= 2));
  }
});

test('pigment renders in light, visibility and onion review', () => {
  const project = fixture();
  const asset = project.assets.cel;
  const layer = asset.layers[0];
  asset.anchors = { center: { layer: 'face', x: 27, y: 25 } };
  layer.shapes = [rect(10, 10, 40, 37, { fill: '@wash', opacity: 0.75 })];
  layer.clip = rect(12, 13, 30, 35);
  project.points = { lamp: { x: 26, y: 25 } };
  project.visibility = [{ id: 'ink', target: 'hero.center', start: 1, minInk: 0.7 }];
  project.lighting = {
    sources: [{ id: 'lamp', position: 'lamp', color: '#ffffff', radius: 32, intensity: 0.7 }],
    receivers: [{ actor: 'hero', layer: 'face' }],
  };
  project.actors[0].tracks = { x: [{ at: 0, value: 0 }, { at: 2, value: 16 }] };
  const scene = compileProject(project);
  const unlit = raster(svgAt(compileProject({ ...project, lighting: undefined }), 1));
  const lit = raster(svgAt(scene, 1));
  assert.ok(scene.inspect().visibility[0].minInk > 0.7);
  assert.equal(lit.pixel(30, 25)[3], unlit.pixel(30, 25)[3]);
  assert.ok(lit.pixel(30, 25)[0] > unlit.pixel(30, 25)[0] + 30);
  assert.deepEqual(lit.pixel(12, 12), transparent);
  const { images, view } = renderProjectReview(scene, { time: 1, layer: 'hero.face', neighbors: { before: 0, after: 2 } });
  assert.deepEqual(images['frame.png'], renderPng(scene.svg(1)));
  assert.ok(images['onion.png'].length > 100);
  assert.deepEqual(view.layer.pigments, ['wash']);
});

test('pigment bakes are bounded and reject invalid author input', () => {
  const project = fixture();
  const wash = project.assets.cel.paints.wash;
  wash.bounds = { x: -500_000, y: -500_000, width: 1_000_000, height: 1_000_000 };
  const large = svgAt(compileProject(project));
  const png = embeddedPng(large);
  const width = png.readUInt32BE(16);
  const height = png.readUInt32BE(20);
  assert.ok(width * height <= 160_000);
  assert.ok(width > 1 && height > 1);
  assert.equal(raster(large).pixel(20, 20)[3], 255);

  wash.bounds = { x: 0, y: 0, width: 1_000_000, height: 0.0001 };
  const narrow = embeddedPng(svgAt(compileProject(project)));
  assert.equal(narrow.readUInt32BE(16), 768);
  assert.equal(narrow.readUInt32BE(20), 1);

  const resolveColor = value => value;
  assert.throws(() => compilePigment({ ...wash, colors: ['#000', '#fff'] }, 'wash', resolveColor, 767),
    /pixels per asset/);
  assert.throws(() => compileProject({ ...project, palette: { dark: '#000' } }), /colors\[2\]: unknown palette slot "light"/);
  for (const [key, value] of [
    ['colors', ['red', '#fff']], ['seed', 0.5], ['bounds', { ...wash.bounds, width: 0 }], ['scale', 0],
    ['grain', 1.1], ['streak', -1], ['variation', Infinity], ['angle', NaN],
  ]) {
    const invalid = structuredClone(project);
    invalid.assets.cel.paints.wash[key] = value;
    assert.throws(() => compileProject(invalid), new RegExp(`asset cel.paints.wash\\.${key}`));
  }
  project.assets.cel.layers[0].shapes[0].stroke = '@wash';
  assert.throws(() => compileProject(project), /stroke: pigment paint requires a fill/);
});
