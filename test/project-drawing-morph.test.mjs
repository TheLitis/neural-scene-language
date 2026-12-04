import assert from 'node:assert/strict';
import test from 'node:test';
import { Resvg } from '@resvg/resvg-js';
import { compileProject, patchProject } from '../src/project.mjs';

const drawing = 'parts.hand.drawing';
const red = '#ff0000';
const white = [255, 255, 255, 255];
const ink = [255, 0, 0, 255];
const rect = (x, y, width, height, style = {}) => ({ type: 'rect', x, y, width, height, ...style });
const path = d => ({ type: 'path', d, fill: red });

function fixture() {
  const hand = {
    id: 'hand',
    parent: 'upper',
    transform: { x: 8 },
    drawingInterpolation: 'morph',
    shapes: [path('M0 -4 8 -4 8 4 0 4Z')],
    clip: rect(0, -4, 4, 8),
    drawings: {
      extended: {
        shapes: [path('M 16 -4 L 24 -4 L 24 4 L 16 4 Z')],
        clip: rect(16, -4, 4, 8),
      },
    },
  };
  const performance = {
    poses: { base: { [drawing]: 'default' }, reach: { [drawing]: 'extended' } },
    beats: [{ at: 0.5, pose: 'base' }, { at: { event: 'cue', offset: 0.25 }, pose: 'reach', ease: 'linear' }],
  };
  const project = {
    width: 64, height: 64, fps: 8, duration: 4, background: '#ffffff',
    events: { cue: 2.25 },
    assets: {
      rig: {
        layers: [{ id: 'upper', transform: { x: 16, y: 16 }, shapes: [] }, hand],
        anchors: { tip: { layer: 'hand', x: 10, y: 0 } },
      },
    },
    actors: [{ id: 'rig', asset: 'rig', performance }],
    shots: [{ id: 'wide', start: 0 }],
  };
  return { project, hand, performance };
}

function pathCoordinates(scene, time) {
  const svg = scene.svg(time);
  const geometry = [...svg.matchAll(/<path\b[^>]*\bd="([^"]*)"[^>]*>/g)]
    .find(([tag]) => tag.includes(`fill="${red}"`))?.[1];
  assert.ok(geometry, `missing hand path at ${time}s`);
  return svgNumbers(geometry);
}

function svgNumbers(value) {
  return value.match(/[+-]?(?:\d*\.\d+|\d+\.?)(?:e[+-]?\d+)?/gi).map(Number);
}

function pixel(svg, x, y) {
  const { pixels, width } = new Resvg(svg, { font: { loadSystemFonts: false } }).render();
  const start = (width * y + x) * 4;
  return [...pixels.subarray(start, start + 4)];
}

test('drawing geometry and clip morph together in SVG, raster and visibility', () => {
  const { project } = fixture();
  const scene = compileProject(project);
  assert.deepEqual(pathCoordinates(scene, 0), [0, -4, 8, -4, 8, 4, 0, 4]);
  assert.deepEqual(pathCoordinates(scene, 1.5), [8, -4, 16, -4, 16, 4, 8, 4]);
  assert.deepEqual(pathCoordinates(scene, 2.5), [16, -4, 24, -4, 24, 4, 16, 4]);
  assert.deepEqual(pathCoordinates(scene, 4), pathCoordinates(scene, 2.5));

  const midpoint = scene.svg(1.5);
  assert.deepEqual(pixel(midpoint, 26, 16), white);
  assert.deepEqual(pixel(midpoint, 34, 16), ink);
  assert.deepEqual(pixel(midpoint, 37, 16), white);
  assert.deepEqual(pixel(midpoint, 42, 16), white);
  assert.deepEqual(pixel(scene.svg(0), 26, 16), ink);
  assert.deepEqual(pixel(scene.svg(2.5), 42, 16), ink);

  const rule = { id: 'tip', target: 'rig.tip', start: 1.5, minInk: 0.9, radius: 1 };
  project.visibility = [rule];
  assert.equal(compileProject(project).inspect().visibility[0].minInk, 1);
  rule.start = 2.5;
  assert.throws(() => compileProject(project), /target ink.*below/);
});

test('retiming an event moves the drawing blend while the contact keeps the anchor planted', () => {
  const { project } = fixture();
  const target = { x: 26, y: 20 };
  project.points = { handle: target };
  project.contacts = [{
    id: 'grasp', actor: 'rig', anchor: 'tip', chain: ['upper', 'hand'], to: 'handle',
    start: 0.5, end: 3.5, bend: 1,
  }];
  const original = compileProject(project);
  const { scene: revised, revision } = patchProject({ revision: 0, project }, {
    revision: 0, ops: [{ op: 'setEvent', id: 'cue', value: 3.25 }],
  });
  assert.equal(revision, 1);
  assert.equal(pathCoordinates(original, 2)[0], 12);
  assert.equal(pathCoordinates(revised, 2)[0], 8);
  assert.equal(pathCoordinates(revised, 3.5)[0], 16);
  assert.equal(project.events.cue, 2.25);
  for (const scene of [original, revised]) {
    for (const time of [0.5, 1.5, 2, 2.5, 3.5]) {
      const { x, y } = scene.frame(time).drawn[0][1].anchors.tip;
      assert.ok(Math.hypot(x - target.x, y - target.y) < 1e-10);
    }
  }
});

test('drawing weights use destination easing and stay in range; stepped drawings remain the default', () => {
  const { project, hand, performance } = fixture();
  const beat = performance.beats[1];
  for (const [ease, time, x] of [
    ['in', 1.5, 4],
    ['anticipate', 1, 0],
    ['overshoot', 2, 16],
    ['hold', 2.499, 0],
    ['hold', 2.5, 16],
  ]) {
    beat.ease = ease;
    assert.equal(pathCoordinates(compileProject(project), time)[0], x, ease);
  }
  delete hand.drawingInterpolation;
  beat.ease = 'linear';
  const stepped = compileProject(project);
  assert.equal(pathCoordinates(stepped, 2.499)[0], 0);
  assert.equal(pathCoordinates(stepped, 2.5)[0], 16);
});

test('named morph keys retain the base before their first delayed beat and blend across sparse poses', () => {
  const { project, hand, performance } = fixture();
  hand.drawings.point = {
    shapes: [path('M 8 -4 L 16 -4 L 16 4 L 8 4 Z')],
  };
  performance.poses.point = { [drawing]: 'point' };
  performance.poses.pause = { x: 0 };
  performance.beats[0].pose = 'point';
  performance.beats.splice(1, 0, { at: 1.75, pose: 'pause', ease: 'hold' });
  performance.delays = { [drawing]: 0.25 };
  const scene = compileProject(project);
  assert.equal(pathCoordinates(scene, 0.749)[0], 0);
  assert.equal(pathCoordinates(scene, 0.75)[0], 8);
  assert.equal(pathCoordinates(scene, 1.75)[0], 12);
  assert.equal(pathCoordinates(scene, 2.75)[0], 16);
});

test('drawing morphs interpolate shape coordinates and point lists with inherited detail paint', () => {
  const { project, hand } = fixture();
  delete hand.clip;
  delete hand.drawings.extended.clip;
  hand.shapes = [
    rect(2, 2, 4, 4, { fill: red }),
    { type: 'polygon', points: [[0, 0], [4, 0], [4, 4]], fill: red },
  ];
  hand.drawings.extended.shapes = [
    rect(10, 4, 8, 6, { fill: red }),
    { type: 'polygon', points: '8 0 16 0 16 8', fill: red },
  ];
  hand.details = [{
    seed: 'ink', kind: 'stipple', count: 1, size: [4, 4], opacity: [1, 1],
    colors: ['#00ff00'], bounds: { x: 4, y: -3, width: 1, height: 1 },
  }];
  const scene = compileProject(project);
  const midpoint = scene.svg(1.5);
  const shape = midpoint.match(/<rect\b[^>]*fill="#ff0000"[^>]*>/)[0];
  assert.match(shape, /\bx="6"/);
  assert.match(shape, /\by="3"/);
  assert.match(shape, /\bwidth="6"/);
  assert.match(shape, /\bheight="5"/);
  assert.deepEqual(svgNumbers(midpoint.match(/<polygon\b[^>]*\bpoints="([^"]*)"/)[1]), [4, 0, 10, 0, 10, 6]);
  for (const time of [0, 1.5, 2.5]) {
    assert.match(scene.svg(time), /fill="#00ff00"/);
  }
});

test('a morph layer rejects incompatible variant geometry, styles, clips and detail overrides', () => {
  for (const [description, change] of [
    ['shape count', (_hand, variant) => variant.shapes.push(path('M0 0 L1 0 Z'))],
    ['shape type', (_hand, variant) => { variant.shapes[0] = rect(16, -4, 8, 8, { fill: red }); }],
    ['missing point coordinate', (_hand, variant) => {
      variant.shapes[0] = { type: 'polygon', points: [[0, 0], [, 4], [4, 0]], fill: red };
    }],
    ['path command', (_hand, variant) => { variant.shapes[0].d = 'M16 -4 H24 V4 H16Z'; }],
    ['path command case', (_hand, variant) => { variant.shapes[0].d = 'M16 -4 l8 0 0 8 -8 0Z'; }],
    ['arc flags', (hand, variant) => {
      hand.shapes[0].d = 'M0 0 A8 8 0 0 1 16 0Z';
      variant.shapes[0].d = 'M0 0 A8 8 0 1 1 16 0Z';
    }],
    ['fill', (_hand, variant) => { variant.shapes[0].fill = '#0000ff'; }],
    ['clip removal', (_hand, variant) => { variant.clip = null; }],
    ['clip addition', hand => { delete hand.clip; }],
    ['clip geometry', (_hand, variant) => { variant.clip = { type: 'circle', cx: 16, cy: 0, r: 4 }; }],
    ['detail override', (_hand, variant) => { variant.details = []; }],
  ]) {
    const { project, hand } = fixture();
    change(hand, hand.drawings.extended);
    assert.throws(() => compileProject(project), /layers\[1\]\.drawings\.extended/, description);
  }
});
