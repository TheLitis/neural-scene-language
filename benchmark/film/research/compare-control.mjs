import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { compile } from '../../../src/compiler.mjs';
import { rational } from '../../../src/rational.mjs';
import { renderSvg } from '../../../src/render.mjs';
import { createPlainDepot } from './plain-svg.mjs';

const read = name => readFileSync(new URL(name, import.meta.url), 'utf8');
const nsl = compile(read('depot-reveal.nsl'), { exact: true });
const plain = createPlainDepot(JSON.parse(read('matched-artwork.json')));
const checkPixels = process.argv.includes('--pixels');
const epsilon = 1e-8;
const keys = ['opened', 'seen1', 'seen2', 'seen3'];
const cases = [
  { name: 'Halve opening speed', edits: { 'timing.x': 35 } },
  { name: 'Change two sight anchors in one patch', edits: { 'cue.y': 286, 'eye2.y': 246 } },
  { name: 'Travel cannot clear a sight line', edits: { 'timing.y': 10 }, conflict: 'E_EVENT' },
  { name: 'Retime and shorten the lift after rejection', edits: { 'timing.x': 50, 'timing.y': 96 } },
  { name: 'Opening exceeds the shot duration', edits: { 'timing.x': 12 }, conflict: 'E_TIME' },
  { name: 'Shutter would start outside the sight line', edits: { 'cue.y': 500 }, conflict: 'E_EVENT' },
  { name: 'Reframe a sight anchor and retime after both rejections', edits: { 'eye1.y': 308, 'timing.x': 42 } },
];

let geometrySamples = 0;
let maxCoordinateError = 0;
const pixels = { samples: 0, identicalFrames: 0, comparedPixels: 0, differentPixels: 0, maxChannelDelta: 0 };

function close(actual, expected, context) {
  const error = Math.abs(actual - expected);
  assert.ok(error <= epsilon, `${context}: ${actual} differs from ${expected}`);
  return error;
}

function verifyGeometry(actual, expected) {
  for (const key of ['width', 'height', 'bg', 'time']) assert.equal(actual[key], expected[key]);
  assert.equal(actual.shapes.length, expected.shapes.length);
  for (const [i, shape] of actual.shapes.entries()) {
    const reference = expected.shapes[i];
    assert.deepEqual(Object.keys(shape).sort(), Object.keys(reference).sort());
    for (const [key, value] of Object.entries(shape)) {
      if (typeof value === 'number') {
        assert.equal(typeof reference[key], 'number');
        maxCoordinateError = Math.max(maxCoordinateError, close(value, reference[key], `${shape.id}.${key}`));
      } else {
        assert.equal(value, reference[key]);
      }
    }
  }
  geometrySamples++;
}

function raster(frame) {
  const closeShot = frame.time >= 1.125 && frame.time < 5.5;
  const svg = closeShot
    ? `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="270" viewBox="320 168 592 333">${renderSvg(frame)}</svg>`
    : renderSvg(frame, 0.5);
  return new Resvg(svg, { font: { loadSystemFonts: false } }).render().pixels;
}

function comparePixels(a, b) {
  const left = raster(a), right = raster(b);
  assert.equal(left.length, right.length);
  pixels.samples++;
  pixels.comparedPixels += left.length / 4;
  if (left.equals(right)) {
    pixels.identicalFrames++;
    return;
  }
  for (let i = 0; i < left.length; i += 4) {
    let delta = 0;
    for (let j = 0; j < 4; j++) delta = Math.max(delta, Math.abs(left[i + j] - right[i + j]));
    if (delta) pixels.differentPixels++;
    pixels.maxChannelDelta = Math.max(pixels.maxChannelDelta, delta);
  }
}

function verifyState(previous) {
  assert.equal(plain.revision, nsl.revision);
  for (const key of keys) close(plain.event(key), rational.toNumber(rational.from(nsl.eventExact(key))), key);
  const frames = [];
  for (let i = 0; i <= nsl.duration * nsl.fps; i++) {
    const left = nsl.frame(`${i}/${nsl.fps}`);
    const right = plain.frame(i / nsl.fps);
    verifyGeometry(right, left);
    if (previous) {
      assert.deepEqual(left, previous[i].left);
      assert.deepEqual(right, previous[i].right);
    } else if (checkPixels && i < nsl.duration * nsl.fps) {
      comparePixels(left, right);
    }
    frames.push({ left, right });
  }
  return frames;
}

let frames = verifyState();
const outcome = [];
for (const { name, edits, conflict } of cases) {
  const revision = nsl.revision;
  const patch = Object.entries(edits).map(([field, value]) => `set ${field} = ${value}`).join('\n');
  if (conflict) {
    assert.throws(() => nsl.applyPatch(patch, revision), { code: conflict });
    assert.throws(() => plain.applyPatch(edits, revision), { code: conflict });
    assert.equal(nsl.revision, revision);
    verifyState(frames);
  } else {
    nsl.applyPatch(patch, revision);
    plain.applyPatch(edits, revision);
    assert.equal(nsl.revision, revision + 1);
    frames = verifyState();
  }
  outcome.push({ step: name, edits, result: conflict ?? 'accepted', revision: nsl.revision });
}

console.log(JSON.stringify({ outcome, geometrySamples, maxCoordinateError, tolerance: epsilon,
  ...(checkPixels && { pixels }) }, null, 2));
