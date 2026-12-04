import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createContext, Script } from 'node:vm';
import { pathToFileURL } from 'node:url';
import { compileProject, patchProject } from '../../../src/project.mjs';
import { duration, effort, feet, methods, models, oracle, outputLimit, prompt, tolerance, variants } from './protocol.mjs';

const hash = data => createHash('sha256').update(data).digest('hex');
const text = location => readFileSync(location, 'utf8').replaceAll('\r\n', '\n');
const protocolHash = hash(text(new URL('./protocol.mjs', import.meta.url)));
const layers = Object.keys(feet);
const target = {
  layers: layers.map(id => ({ id, shapes: [] })),
  anchors: Object.fromEntries(layers.map(id => [id, { layer: id, x: 0, y: 0 }])),
};

function sandbox() {
  return createContext({}, { codeGeneration: { strings: false, wasm: false } });
}

function run(code, context) {
  return new Script(code).runInContext(context, { timeout: 1000 });
}

export function compileSubmission(method, source) {
  const expression = source.replace(/;\s*$/, '');
  if (method === 'svg-js') {
    const context = sandbox();
    run(`const submit = (${expression}\n);`, context);
    return Object.fromEntries(Object.entries(variants).map(([id, events]) => {
      const sample = new Script(`submit(sampleTime, Object.freeze(${JSON.stringify(events)}))`);
      return [id, time => {
        context.sampleTime = time;
        return structuredClone(sample.runInContext(context, { timeout: 1000 }));
      }];
    }));
  }
  const fragment = method === 'nsl' ? JSON.parse(source) : structuredClone(run(`
    let footfalls;
    let calls = 0;
    (${expression}\n)(Object.freeze({footfalls(value) { calls++; footfalls = value; }}));
    if (calls !== 1) throw Error('Call api.footfalls once');
    ({ footfalls });
  `, sandbox()));
  assert.deepEqual(Object.keys(fragment), ['footfalls'], 'Supply only the native footfalls fragment');
  assert.deepEqual(Object.keys(fragment.footfalls).sort(), [...layers].sort(), 'Supply both foot layers');
  const project = {
    width: 240, height: 160, fps: 24, duration, events: variants.original,
    assets: { target }, actors: [{ id: 'target', asset: 'target', footfalls: fragment.footfalls }],
    shots: [{ id: 'shore', start: 0, camera: { x: 0, y: 0, width: 240 } }],
  };
  const original = compileProject(project);
  const { scene: retimed } = patchProject({ project, revision: 0 }, {
    revision: 0, ops: [{ op: 'setEvent', id: 'response', value: variants.retimed.response }],
  });
  return Object.fromEntries(Object.entries({ original, retimed }).map(([id, scene]) =>
    [id, time => scene.frame(time).drawn[0][1].anchors]));
}

export function evaluateSubmission(method, source) {
  const failures = [];
  let samples = 0, maxError = 0;
  try {
    const frames = compileSubmission(method, source);
    for (const [variant, events] of Object.entries(variants)) {
      for (const { foot, phases } of oracle(events)) {
        for (const [phase, checks] of Object.entries(phases)) {
          for (const { t, expected } of checks) {
            samples++;
            const result = frames[variant](t);
            assert.deepEqual(Object.keys(result).sort(), [...layers].sort(), 'Return both foot translations');
            const actual = result[foot];
            assert(Number.isFinite(actual?.x) && Number.isFinite(actual?.y), `Invalid ${foot} translation at ${t}`);
            const error = Math.hypot(actual.x - expected.x, actual.y - expected.y);
            maxError = Math.max(maxError, error);
            if (error > tolerance) failures.push({ variant, foot, phase, seconds: t, expected, actual, error });
          }
        }
      }
    }
  } catch (error) {
    failures.push({ error: error.message });
  }
  return { motionPass: failures.length === 0, samples, maxError, failures };
}

export function readSubmission(directory, model, method) {
  const location = join(directory, model, method);
  const receipt = JSON.parse(readFileSync(join(location, 'receipt.json'), 'utf8'));
  const input = text(join(location, 'prompt.txt'));
  const source = text(join(location, 'source.txt'));
  const reply = text(join(location, 'reply.txt')).trim();
  const extracted = /^\x60\x60\x60[^\n]*\n([\s\S]*)\n\x60\x60\x60$/.exec(reply)?.[1] ?? reply;
  assert.equal(source, extracted);
  assert.deepEqual([receipt.model, receipt.method, receipt.effort], [model, method, effort]);
  assert.equal(receipt.protocolSha256, protocolHash);
  assert.equal(receipt.promptSha256, hash(input));
  assert.equal(receipt.sourceSha256, hash(source));
  assert.equal(input, prompt(method));
  assert.equal(receipt.authorDeadlineMs, null);
  assert.equal(receipt.acceptanceOutputTokens, outputLimit);
  assert.equal(receipt.exitCode, 0);
  assert.equal(receipt.error, undefined);
  assert.deepEqual(receipt.tools, []);
  assert(Number.isInteger(receipt.usage?.output_tokens));
  return { receipt, source };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const [directory, outputFile] = process.argv.slice(2);
  assert(directory, 'Provide a study receipt directory');
  const rows = models.flatMap(model => Object.keys(methods).map(method => {
    const { receipt, source } = readSubmission(directory, model, method);
    const evaluation = evaluateSubmission(method, source);
    return {
      model, method, usage: receipt.usage, sourceBytes: Buffer.byteLength(source), elapsedMs: receipt.elapsedMs,
      ...evaluation, underOutputLimit: receipt.usage.output_tokens <= outputLimit,
      accepted: evaluation.motionPass && receipt.usage.output_tokens <= outputLimit,
    };
  }));
  const report = JSON.stringify({ outputLimit, tolerance, variants, rows }, null, 2) + '\n';
  if (outputFile) writeFileSync(outputFile, report);
  else process.stdout.write(report);
  if (rows.some(row => !row.motionPass)) process.exitCode = 1;
}
