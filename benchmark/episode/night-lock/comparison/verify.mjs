import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compileSubmission } from './adapters.mjs';
import { evaluateSubmission, rounds } from './oracle.mjs';
import { nightLock } from '../film.mjs';

const { assets, ...source } = nightLock;
const expr = value => JSON.stringify(value);
const args = (...values) => values.map(expr).join(',');
const ops = [
  ...Object.entries(source.events).map(([id, value]) => `d.event(${args(id, value)});`),
  ...Object.entries(source.points).map(([id, point]) => `d.point(${args(id, point.x, point.y)});`),
  ...source.actors.map(({ id, asset, ...fields }) => `d.actor(${args(id, asset, fields)});`),
  ...source.shots.map(({ id, start, camera, ...fields }) => `d.shot(${args(id, start, camera, fields)});`),
  ...source.contacts.map(rule => `d.contact(${expr(rule)});`),
  ...source.conditions.map(({ before, after, minGap }) => `d.order(${args(before, after, minGap)});`),
  ...source.visibility.map(rule => `d.visibility(${expr(rule)});`),
];

const nsl = compileSubmission('nsl', expr(source));
const js = compileSubmission('js-api', `api => { const d = api.direct(); ${ops.join(' ')} return d.finish(); }`);
assert.equal(evaluateSubmission(nsl).ok, true);
assert.equal(evaluateSubmission(js).ok, true);
for (const time of [0, 3.85, 5.75, 6, 6.38, 9.8, 12]) {
  assert.equal(js.svg(time), nsl.svg(time));
}
const result = compileSubmission('svg-js', `api => ({
  frame(t) {
    return api.frame(t,{x:0,y:0,width:960},[{id:'dock',asset:'environment'}]);
  }
})`);
assert.equal(evaluateSubmission(result).ok, false);
assert.match(result.svg(3), /<svg/);
for (const method of ['nsl', 'svg-js', 'js-api']) {
  const load = name => readFileSync(new URL(`./recorded/${method}/${name}`, import.meta.url), 'utf8');
  assert.ok(evaluateSubmission(compileSubmission(method, load('initial.source.txt'))).ok);
  assert.ok(evaluateSubmission(compileSubmission(method, load('final.source.txt')), rounds.at(-1).target).ok);
}
console.log('Shared operations and renderer agree; the independent oracle rejects an incomplete submission.');
