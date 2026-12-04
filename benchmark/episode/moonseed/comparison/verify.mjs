import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { compileProject, patchProject } from '../../../../src/project.mjs';
import { moonseed } from '../film.mjs';
import { compileSubmission, methods } from './adapters.mjs';
import { evaluateSubmission, rounds } from './oracle.mjs';

const initial = { revision: 0, project: moonseed, scene: compileProject(moonseed) };
const bloom = patchProject(initial, { revision: 0, ops: [{ op: 'setEvent', id: 'bloom', value: 13.43 }] });
const wind = patchProject(bloom, { revision: 1, ops: [{ op: 'setEvent', id: 'gust', value: 5.86 }] });
assert.ok(evaluateSubmission(initial.scene).ok);
assert.ok(evaluateSubmission(bloom.scene, rounds[0].target).ok);
assert.ok(evaluateSubmission(wind.scene, rounds[2].target).ok);
assert.equal(evaluateSubmission(initial.scene, rounds[0].target).ok, false);
assert.equal(evaluateSubmission(bloom.scene, rounds[2].target).ok, false);
assert.equal(evaluateSubmission(bloom.scene, rounds[1].target).checks.protectedBloomHold, false);

const { assets, ...source } = moonseed;
const expr = value => JSON.stringify(value);
const args = (...values) => values.map(expr).join(',');
const ops = [
  ...Object.entries(source.events).map(([id, value]) => `d.event(${args(id, value)});`),
  ...source.actors.map(({ id, asset, ...fields }) => `d.actor(${args(id, asset, fields)});`),
  ...source.shots.map(({ id, start, camera, ...fields }) => `d.shot(${args(id, start, camera, fields)});`),
  ...source.attachments.map(rule => `d.attachment(${expr(rule)});`),
];
const declarative = compileSubmission('nsl', expr(source));
const imperative = compileSubmission('js-api', `api => { const d = api.direct(); ${ops.join(' ')} return d.finish(); }`);
for (const time of [0, 3.48, 5.94, 6.7, 10.91, 13.42, 16]) {
  assert.equal(imperative.svg(time), declarative.svg(time));
}

for (const method of methods) {
  const file = name => new URL(`./recorded/${method}/${name}`, import.meta.url);
  if (!existsSync(file('authoring.json'))) continue;
  const load = name => readFileSync(file(name), 'utf8').replaceAll('\r\n', '\n');
  const authoring = JSON.parse(load('authoring.json'));
  if (!authoring.selected) continue;
  const start = load('initial.source.txt');
  assert.equal(createHash('sha256').update(start).digest('hex'), authoring.selected.sourceSha256);
  assert.equal(evaluateSubmission(compileSubmission(method, start)).ok, authoring.selected.checks.ok);
  const edits = JSON.parse(load('edits.json'));
  if (!edits.eligible) continue;
  const final = load('final.source.txt');
  assert.equal(createHash('sha256').update(final).digest('hex'), edits.acceptedSourceSha256);
  const last = edits.rows.filter(row => row.passed && row.expected === 'edit').at(-1);
  assert.ok(evaluateSubmission(compileSubmission(method, final), rounds.find(round => round.id === last?.id)?.target).ok);
  if (method === 'nsl' && edits.rows.find(row => row.id === 'delay-gust')?.outcome === 'wrong refusal') {
    const diagnosis = JSON.parse(final);
    diagnosis.events.gust = 5.86;
    assert.throws(() => compileSubmission(method, expr(diagnosis)), /at least 0\.78s/);
    diagnosis.conditions.find(rule => rule.before === 'gust' && rule.after === 'shelter').minGap = 0.76;
    assert.ok(evaluateSubmission(compileSubmission(method, expr(diagnosis)), rounds.at(-1).target).ok);
  }
}
console.log('Shared operations match on Moonseed; real edits pass and no-op edits are rejected.');
