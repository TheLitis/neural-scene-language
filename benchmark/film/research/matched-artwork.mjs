import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { compile } from '../../../src/compiler.mjs';
import { frameTimes } from '../../../src/export.mjs';
import { rational as q } from '../../../src/rational.mjs';

const source = readFileSync(new URL('depot-reveal.nsl', import.meta.url), 'utf8');
const original = compile(source, { exact: true });
const observers = ['reaction1', 'reaction2', 'reaction3'];
const axes = ['lift', ...observers];
const openingY = original.frameExact('0').shapes.find(shape => shape.id === 'shutter').y;

// Freeze the four motion channels and retain the authored drawing and pose bindings.
const trackNames = new Set(['shutter.y', ...observers.map(id => `${id}.x`)]);
const art = source.split(/\r?\n/).filter(line => {
  if (/^\s*event\s/.test(line)) return false;
  const track = /^\s*track\s+(\S+)/.exec(line);
  if (!track || !trackNames.has(track[1])) return true;
  trackNames.delete(track[1]);
  return false;
}).join('\n');
assert.equal(trackNames.size, 0, 'The art extractor expects all four motion tracks');

function freeze(active) {
  const y = active === 'lift' ? q.format(q.sub(q.from(openingY), q.one)) : openingY;
  const controls = [`bind shutter.y = ${y}`, ...observers.map(id => `bind ${id}.x = ${active === id ? 1 : 0}`)];
  return compile([art, ...controls].join('\n'), { exact: true });
}

const fixed = freeze();
const base = fixed.frame(0);
const exactBase = fixed.frameExact('0');
assert.deepEqual(base, original.frame(0));

function axisDelta(axis) {
  const { shapes } = freeze(axis).frameExact('0');
  assert.equal(shapes.length, exactBase.shapes.length);
  const delta = {};
  for (const [i, shape] of shapes.entries()) {
    const initial = exactBase.shapes[i];
    assert.deepEqual(Object.keys(shape), Object.keys(initial));
    const fields = {};
    for (const [property, value] of Object.entries(shape)) {
      if (value === initial[property]) continue;
      assert.equal(typeof base.shapes[i][property], 'number', `${axis} changed ${shape.id}.${property}`);
      fields[property] = q.sub(q.from(value), q.from(initial[property]));
    }
    if (Object.keys(fields).length) delta[shape.id] = fields;
  }
  return delta;
}

const exactDeltas = Object.fromEntries(axes.map(axis => [axis, axisDelta(axis)]));

// Check the inferred affine artwork through the original motion and the final pose.
for (const time of [...frameTimes(original.duration, original.fps, original.durationExact), original.durationExact]) {
  const actual = original.frameExact(time).shapes;
  const byId = new Map(actual.map(shape => [shape.id, shape]));
  const lift = q.sub(q.from(openingY), q.from(byId.get('shutter').y));
  const channelValues = [lift, ...observers.map(id => q.from(byId.get(id).x))];
  const expected = exactBase.shapes.map(shape => {
    const result = { ...shape };
    for (const [index, axis] of axes.entries()) {
      for (const [property, slope] of Object.entries(exactDeltas[axis][shape.id] ?? {})) {
        result[property] = q.format(q.add(q.from(result[property]), q.mul(slope, channelValues[index])));
      }
    }
    return result;
  });
  assert.deepEqual(actual, expected, `The affine artwork differs at ${time}s`);
}

const deltas = {};
for (const [axis, shapes] of Object.entries(exactDeltas)) {
  deltas[axis] = {};
  for (const [id, fields] of Object.entries(shapes)) {
    deltas[axis][id] = Object.fromEntries(
      Object.entries(fields).map(([property, slope]) => [property, q.toNumber(slope)]),
    );
  }
}
const target = new URL('matched-artwork.json', import.meta.url);
writeFileSync(target, JSON.stringify({ base, deltas }, null, 2) + '\n');
console.log(`Extracted ${base.shapes.length} shapes and ${axes.length} motion channels`);
