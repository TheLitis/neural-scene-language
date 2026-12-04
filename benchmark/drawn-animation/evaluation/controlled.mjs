import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import * as nightLock from '../../episode/night-lock/comparison/adapters.mjs';
import * as nightLockOracle from '../../episode/night-lock/comparison/oracle.mjs';
import { authoringBudget } from '../../episode/night-lock/comparison/run.mjs';
import * as moonseed from '../../episode/moonseed/comparison/adapters.mjs';
import * as moonseedOracle from '../../episode/moonseed/comparison/oracle.mjs';
import { effort, model } from '../../model-defaults.mjs';
import { readJson, requireThat, sha256, writeJson } from './common.mjs';

const repository = fileURLToPath(new URL('../../../', import.meta.url));
const specs = [
  {
    scene: 'night-lock',
    adapters: nightLock,
    oracle: nightLockOracle,
    lockedCamera: 'relocate',
    conflictReason: reason => /beam|screen|foreground|occlud/i.test(reason) && /visib|ink|cuff|lantern|glass|cover/i.test(reason),
    runtimeConflict: /visib.*(?:coverage|ink|occlud)/i,
  },
  {
    scene: 'moonseed',
    adapters: moonseed,
    oracle: moonseedOracle,
    conflictReason: moonseedOracle.matchesConflictReason,
    runtimeConflict: /shot.*(?:after|margin).*bloom|bloom.*(?:hold|duration|window)/i,
  },
];
const receiptFields = {
  input: 'input_tokens',
  cached: 'cached_input_tokens',
  output: 'output_tokens',
  reasoning: 'reasoning_output_tokens',
};
const text = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
const sha = value => /^[\da-f]{64}$/.test(value);
const validDeadline = value => value === null || (Number.isSafeInteger(value) && value > 0);

export function durationWithinBudget(elapsedMs, timeoutMs) {
  return validDeadline(timeoutMs) && Number.isFinite(elapsedMs) && elapsedMs >= 0 &&
    (timeoutMs === null || elapsedMs <= timeoutMs);
}

export function createControlledPlan() {
  const methods = ['nsl', 'svg-js', 'js-api'];
  const sourceFiles = [
    'package-lock.json',
    'benchmark/model-defaults.mjs',
    'benchmark/episode/night-lock/comparison/media.mjs',
    'benchmark/episode/night-lock/environment.mjs',
    'benchmark/episode/night-lock/figures.mjs',
    'benchmark/episode/moonseed/art.mjs',
    ...readdirSync(join(repository, 'src'), { withFileTypes: true })
      .filter(entry => entry.isFile() && entry.name.endsWith('.mjs')).map(entry => `src/${entry.name}`),
  ];
  const scenes = specs.map(({ scene, adapters, oracle }) => {
    const folder = `benchmark/episode/${scene}/comparison`;
    sourceFiles.push(...['brief.md', 'adapters.mjs', 'oracle.mjs', 'run.mjs', 'render-study.mjs']
      .map(file => `${folder}/${file}`), `benchmark/episode/${scene}/film.mjs`);
    requireThat(adapters.methods.join(',') === methods.join(','), `Method list drifted for ${scene}`);
    return {
      scene,
      sharedAssetsSha256: sha256(JSON.stringify(adapters.sharedAssets)),
      orderedEditsSha256: sha256(JSON.stringify(oracle.rounds)),
      orderedEdits: oracle.rounds.map(({ id, expected }) => ({ id, expected })),
      format: adapters.format,
    };
  });
  return {
    version: 1,
    protocol: { model, effort, methods, ...authoringBudget },
    enforcement: 'Post-turn output acceptance including reasoning. Each process can run to completion without a study deadline.',
    sealedTurns: ['draft', 'revision', 'one turn per ordered edit'],
    toolsAllowed: false,
    scenes,
    files: sourceFiles.sort().map(file => ({ file, sha256: sha256(readFileSync(join(repository, file))) })),
  };
}

function receipt(dir, stage, kind, protocol, forward) {
  const record = readJson(join(dir, stage + '.receipt.json'));
  const matches = { timeoutMs: protocol.timeoutMs, outputLimit: protocol.outputLimits[kind] };
  requireThat(record.budget?.timeoutMs === matches.timeoutMs && record.budget.outputLimit === matches.outputLimit,
    `Turn budget differs: ${dir}/${stage}`);
  requireThat(sha(record.promptSha256), `Missing prompt hash: ${dir}/${stage}`);
  const prompt = join(dir, stage + '.prompt.txt');
  requireThat(!forward || existsSync(prompt), `Forward run must retain the sealed prompt: ${dir}/${stage}`);
  if (existsSync(prompt)) {
    requireThat(sha256(text(prompt)) === record.promptSha256 ||
      sha256(readFileSync(prompt)) === record.promptSha256, `Prompt hash differs: ${dir}/${stage}`);
  }
  const usage = Object.fromEntries(Object.entries(receiptFields).map(([field, source]) => [field, record.usage?.[source]]));
  requireThat(Object.values(usage).every(value => Number.isSafeInteger(value) && value >= 0),
    `Unobserved or invalid usage: ${dir}/${stage}`);
  requireThat(usage.cached <= usage.input && usage.reasoning <= usage.output, `Inconsistent usage: ${dir}/${stage}`);
  requireThat(!record.error && Array.isArray(record.tools) && record.tools.length === 0 &&
    durationWithinBudget(record.elapsedMs, matches.timeoutMs) &&
    usage.output <= matches.outputLimit, `Turn did not meet sealed acceptance conditions: ${dir}/${stage}`);
  return { stage, ...usage, elapsedMs: record.elapsedMs, outputLimit: matches.outputLimit };
}

function editReply(dir, stage) {
  const raw = text(join(dir, stage + '.reply.txt')).trim();
  return JSON.parse(/^\x60{3}[^\n]*\n([\s\S]*)\n\x60{3}$/.exec(raw)?.[1] ?? raw);
}

function applyChanges(source, changes) {
  requireThat(Array.isArray(changes) && changes.length > 0 && changes.length <= 10, 'Invalid number of replacements');
  for (const { old, next } of changes) {
    requireThat(typeof old === 'string' && old.length > 0 && typeof next === 'string', 'Invalid replacement');
    const index = source.indexOf(old);
    requireThat(index !== -1 && source.indexOf(old, index + 1) === -1, 'Replacement is absent or ambiguous');
    source = source.slice(0, index) + next + source.slice(index + old.length);
  }
  return source;
}

function sameCamera(before, after) {
  for (let frame = 0; frame <= before.duration * before.fps; frame++) {
    const time = frame / before.fps;
    const a = before.frame(time).viewport;
    const b = after.frame(time).viewport;
    if (['x', 'y', 'width'].some(key => Math.abs(a[key] - b[key]) > 1e-8)) return false;
  }
  return true;
}

function totals(turns) {
  return Object.fromEntries(Object.keys(receiptFields).map(field =>
    [field, turns.reduce((sum, turn) => sum + turn[field], 0)]));
}

function scoreProposal(method, scene, source, reply, round, spec) {
  if (reply.kind === 'conflict') {
    requireThat(Array.isArray(reply.changes) && reply.changes.length === 0 &&
      typeof reply.reason === 'string' && reply.reason.trim(), 'Missing conflict explanation');
    const passed = round.expected === 'conflict' && spec.conflictReason(reply.reason);
    return { passed, outcome: passed ? 'model rejected conflict' : 'wrong refusal' };
  }
  requireThat(reply.kind === 'edit', 'Unrecognized edit response');
  const candidate = applyChanges(source, reply.changes);
  let next;
  let evaluation;
  let error;
  try {
    next = spec.adapters.compileSubmission(method, candidate);
    evaluation = spec.oracle.evaluateSubmission(next, round.target);
  } catch (issue) {
    error = issue.message;
  }
  if (round.expected === 'conflict') {
    const guard = error ?? evaluation.failures.find(failure => failure.startsWith('frames: '));
    const passed = Boolean(guard && spec.runtimeConflict.test(guard));
    return { passed, outcome: passed ? 'runtime rejected conflict' : 'model missed conflict' };
  }
  const passed = Boolean(evaluation?.ok && (spec.lockedCamera !== round.id || sameCamera(scene, next)));
  if (!passed) return { passed, outcome: 'incorrect edit' };
  requireThat(candidate !== source && !spec.oracle.evaluateSubmission(scene, round.target).ok,
    'Transition did not require a change');
  return { passed, outcome: 'accepted', next, candidate };
}

function runArm(dir, method, protocol, spec, forward) {
  const { compileSubmission } = spec.adapters;
  const { evaluateSubmission, rounds } = spec.oracle;
  const authoring = readJson(join(dir, 'authoring.json'));
  const edits = readJson(join(dir, 'edits.json'));
  const authors = ['draft', 'revision'].map(stage => receipt(dir, stage, stage, protocol, forward));
  const stages = rounds.map(({ id }) => receipt(dir, `edit-${id}`, 'edit', protocol, forward));
  let source = text(join(dir, 'initial.source.txt'));
  let scene = compileSubmission(method, source);
  requireThat(authoring.selected?.checks.ok && ['draft', 'revision'].includes(authoring.selected.stage) &&
    authoring.selected.sourceSha256 === sha256(source) && evaluateSubmission(scene).ok && edits.eligible &&
    edits.rows.length === rounds.length, `Initial source, checks or edit count differ: ${dir}`);
  const chain = [];
  for (const [index, round] of rounds.entries()) {
    const row = edits.rows[index];
    requireThat(row.id === round.id && row.expected === round.expected && row.before === sha256(source),
      `Unexpected source at ${dir}/${round.id}`);
    const reply = editReply(dir, `edit-${round.id}`);
    if (reply.kind === 'conflict') requireThat(reply.reason === row.reason, `Refusal explanation differs: ${dir}/${round.id}`);
    const { passed, outcome, candidate, next } = scoreProposal(method, scene, source, reply, round, spec);
    if (outcome === 'accepted') {
      source = candidate;
      scene = next;
    }
    requireThat(row.passed === passed && row.outcome === outcome && row.after === sha256(source),
      `Outcome or accepted hash differs: ${dir}/${round.id}`);
    chain.push({ id: round.id, expected: round.expected, outcome, passed, before: row.before, after: row.after });
  }
  requireThat(text(join(dir, 'final.source.txt')) === source && edits.acceptedSourceSha256 === sha256(source),
    `Final source differs: ${dir}`);
  return {
    selectedStage: authoring.selected.stage,
    turns: [...authors, ...stages],
    usage: { authoring: totals(authors), edits: totals(stages), all: totals([...authors, ...stages]) },
    chain,
    passedEdits: chain.filter(({ passed }) => passed).length,
  };
}

export function auditControlled(directoryOverrides = {}, plan) {
  const forward = specs.some(({ scene }) => Boolean(directoryOverrides[scene]));
  if (forward) {
    requireThat(specs.every(({ scene }) => directoryOverrides[scene]) &&
      new Set(specs.map(({ scene }) => resolve(directoryOverrides[scene]))).size === specs.length,
    'Provide distinct fresh output directories for both registered scenes');
    requireThat(plan && JSON.stringify(plan) === JSON.stringify(createControlledPlan()),
      'Forward audit requires the sealed plan and matching source, model and settings');
  }
  const scenes = specs.map(spec => {
    const path = new URL(`../../episode/${spec.scene}/comparison/`, import.meta.url);
    const dir = directoryOverrides[spec.scene] ?? fileURLToPath(new URL('recorded/', path));
    const protocol = readJson(join(dir, 'protocol.json'));
    const brief = new URL('brief.md', path);
    requireThat(protocol.methods?.join(',') === spec.adapters.methods.join(',') &&
      [sha256(text(brief)), sha256(readFileSync(brief))].includes(protocol.commonBriefSha256) &&
      typeof protocol.model === 'string' && typeof protocol.effort === 'string' &&
      validDeadline(protocol.timeoutMs) && ['draft', 'revision', 'edit'].map(stage => protocol.outputLimits?.[stage])
        .every(value => Number.isSafeInteger(value) && value > 0), `Invalid common protocol: ${dir}`);
    if (forward) {
      requireThat(Object.entries(plan.protocol).every(([field, value]) => JSON.stringify(protocol[field]) === JSON.stringify(value)),
        `Run settings differ from the sealed plan: ${dir}`);
    }
    const byArm = Object.fromEntries(protocol.methods.map(method =>
      [method, runArm(join(dir, method), method, protocol, spec, forward)]));
    return { scene: spec.scene, protocol, byArm };
  });
  const first = scenes[0].protocol;
  requireThat(scenes.every(({ protocol }) => protocol.model === first.model && protocol.effort === first.effort &&
    protocol.timeoutMs === first.timeoutMs && JSON.stringify(protocol.outputLimits) === JSON.stringify(first.outputLimits)),
  'Scenes use different model settings or acceptance budgets');
  return {
    mode: forward ? 'forward' : 'historical',
    scenes,
    limitations: [
      'The configured output limits are post-turn acceptance checks. They do not enforce a serving-side token cutoff.',
      'The protocol records the model and effort. The historical turn receipts report usage and budgets without repeating model identity.',
      'NSL and the JavaScript director feed one runtime on shared art. Ordinary JavaScript computes performance separately. The comparison measures authoring interfaces including their representation and different method instructions.',
      'Accepted source replacements were replayed and measured by the existing independent scene oracles. Model refusals preserved accepted source; refusal is separate from runtime rejection.',
      'Two scenes and one frozen submission per arm provide pilot evidence. Historical output and reasoning costs vary by scene and do not establish an interface advantage.',
    ],
  };
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({ options: {
    'night-lock': { type: 'string' }, moonseed: { type: 'string' }, output: { type: 'string' },
    plan: { type: 'string' }, 'write-plan': { type: 'boolean' },
  } });
  requireThat(!(values['write-plan'] && (values.plan || values['night-lock'] || values.moonseed)),
    'Generate the plan before running a study');
  requireThat(!values.plan || (values['night-lock'] && values.moonseed), 'Plan verification requires both fresh run directories');
  const result = values['write-plan'] ? createControlledPlan() : auditControlled(values, values.plan && readJson(values.plan));
  if (values.output) writeJson(resolve(values.output), result);
  else console.log(JSON.stringify(result, null, 2));
}
