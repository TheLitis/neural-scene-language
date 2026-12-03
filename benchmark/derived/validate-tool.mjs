import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { compile } from '../../src/compiler.mjs';
import { exportScene } from '../../src/export.mjs';
import { renderSvg } from '../../src/render.mjs';
import { createEvaluator, referenceFrame } from '../calibration/evaluate.mjs';
import { logistics } from './cases-logistics.mjs';

const initial = readFileSync(new URL('../../examples/freight-terminal.nsl', import.meta.url), 'utf8');
const task = logistics.find(item => item.id === 'terminal_showcase');
const literal = '-?(?:[0-9]+(?:\\.[0-9]*)?|\\.[0-9]+)';
const changes = [
  [['west.x', 116], ['leadStart', 0.57], ['westWait', 0.78], ['leadSpeed', 91]],
  [['east.x', 173], ['eastWait', 0.72], ['reliefSpeed', 98], ['reliefDelay', 0.39], ['localDelay', 0.51]],
  [['lead.w', 60]],
  [['lead.w', 48], ['west.w', 55], ['signalDelay', 0.33], ['localSpeed', 108]],
];

function revise(source, properties) {
  for (const [name, value] of properties) {
    const [object, field] = name.split('.');
    const pattern = field ? new RegExp(`^(rect ${object} [^\\r\\n]*?\\b${field}=)${literal}(?=\\s|$)`, 'gm')
      : new RegExp(`^(let ${object} = )${literal}(?=\\s*$)`, 'gm');
    let replaced = 0;
    source = source.replace(pattern, (_, prefix) => { replaced++; return prefix + value; });
    assert.equal(replaced, 1, 'Expected one editable literal: ' + name);
  }
  return source;
}

function verifyGeometry(scene, world) {
  const samples = 1 + 40 * world.duration;
  for (let i = 0; i < samples; i++) {
    const time = i / 40;
    const actual = scene.frame(time), expected = referenceFrame(world, time);
    assert.deepEqual(actual.shapes.map(s => s.id), expected.shapes.map(s => s.id));
    for (const [i, shape] of actual.shapes.entries()) {
      for (const [field, value] of Object.entries(expected.shapes[i])) {
        const got = shape[field];
        if (typeof value !== 'number') assert.equal(got, value);
        else assert.ok(Math.abs(value - got) < 0.0001, `t=${time} ${shape.id}.${field}: ${got} ≠ ${value}`);
      }
    }
  }
  return samples;
}

let source = initial, scene = compile(source);
const proofs = [];
const evaluator = await createEvaluator();
try {
  for (let i = 0; i <= task.steps.length; i++) {
    const step = task.steps[i-1];
    const expected = step?.expected ?? task.initial;
    if (step?.conflicts) {
      const before = scene.frame(2.725);
      const revision = scene.revision;
      assert.throws(() => scene.applyPatch('set lead.w = 60', revision), { code:'E_REQUIRE' });
      assert.equal(scene.revision, revision);
      assert.deepEqual(scene.frame(2.725), before);
    } else if (step) {
      source = revise(source, changes[i-1]);
      scene = compile(source);
    }
    const geometrySamples = verifyGeometry(scene, expected);
    const evaluation = await evaluator.check('nsl', source, expected, task.times);
    assert.ok(evaluation.ok, evaluation.failures.join('\n'));
    proofs.push({step:i, geometrySamples, changedLiterals:i ? changes[i-1].length : 0,
      outcome:step?.conflicts ? 'conflict-and-rollback' : 'matched'});
  }
} finally { await evaluator.close(); }

const media = new URL('./media/', import.meta.url);
mkdirSync(media, {recursive:true});
writeFileSync(new URL('native-terminal.json', media), JSON.stringify({
  architecture:'Manually authored NSL program with derived events, verified against the independent terminal oracle',
  scenario:task.id, shapes:task.initial.shapes.length, proofs,
}, null, 2) + '\n');
if (process.argv.includes('--export')) {
  exportScene(fileURLToPath(new URL('native-terminal.mp4', media)), scene, t => renderSvg(scene.frame(t)));
}
console.log(proofs);
