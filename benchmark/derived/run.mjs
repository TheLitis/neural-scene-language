import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { compileFor, jsInstructions } from '../calibration/controls.mjs';
import { createEvaluator } from '../calibration/evaluate.mjs';
import { fixtureSource, methods } from '../calibration/fixtures.mjs';
import { cases } from './cases.mjs';
import { askStructured, model, effort } from './model.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const hash = data => createHash('sha256').update(data).digest('hex');
const instructions = {
  nsl: `Write NSL 0.1. Header nsl 0.1, then scene W H duration D fps F bg #RRGGBB.
Draw in declaration order. rect id x=N y=N w=N h=N fill=#RRGGBB (top left), circle id x=N y=N r=N fill=#RRGGBB (center), path id d="M x y L x y C x1 y1 x2 y2 x y Z" x=N y=N fill=#RRGGBB. Shape fields are decimal literals; x,y default to zero. Omit a numeric field assigned by a binding or track. Use let name = expression, bind id.prop = expression, event name = constant_time, track id.prop = time:value -> time:value -> ... (linear, holds ends; times and values constant). Expressions accept + - * /, parentheses, sin/cos (radians), names and id.prop. Rectangles/circles expose left,right,top,bottom. place a on b aligns a's bottom with the rectangle b's top. require covered(a,b) at time checks complete cover under a later opaque rectangle. Preserve shape IDs. No implicit clock, loops or groups.`,
  js: jsInstructions,
  gsap: `Write plain JavaScript with function build(svg, gsap) receiving an empty rooted SVG element and GSAP 3. Draw the background and preserve all named foreground rect/circle/path IDs. Groups and axis-aligned transforms are supported. Return a paused timeline, sampled via timeline.time(t,false) including the end. JS helpers and loops are allowed. No HTML wrapper, modules, dependencies or external assets.`,
};
const { values } = parseArgs({options: {
  case: {type:'string', multiple:true}, jobs: {type:'string'}, out: {type:'string'},
  'check-fixtures': {type:'boolean'}, 'check-expected': {type:'boolean'},
}});
const out = resolve(values.out ?? join(root, 'runs'));
const jobs = Number(values.jobs ?? 10);
if (!Number.isInteger(jobs) || jobs < 1 || jobs > 24) throw new Error('--jobs must be 1 through 24');
const tasks = values.case ? cases.filter(task => values.case.includes(task.id)) : cases;
if (values.case && tasks.length !== new Set(values.case).size) throw new Error('Unknown case');

async function save(file, value) {
  const pending = file + '.pending';
  await writeFile(pending, JSON.stringify(value, null, 2) + '\n');
  await rename(pending, file);
}

async function load(file) {
  try { return JSON.parse(await readFile(file, 'utf8')); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
}

function promptFor(task, step, method, source) {
  return [
    'You are editing a deterministic 2D animation. The current requirements and request define the target, including when a previous request was rejected. Start from the last accepted scene and preserve every property not changed by those requirements. Derive updated parameters and timing from the stated relationships. Do not call tools, read files, or use external assets. Return one structured response.',
    instructions[method],
    `SCENE DESCRIPTION\n${task.description}`,
    `CURRENT REQUIREMENTS\n${step.conditions.join('\n')}`,
    `CURRENT REQUEST\n${step.request}`,
    `LAST ACCEPTED SOURCE\n${source}`,
    'If feasible, return kind "edit" with the entire revised source, conflicts [] and an empty explanation. If impossible, return kind "conflict" with source "", the minimal incompatible requirement IDs in conflicts, and a short explanation. Do not change any locked property.',
  ].join('\n\n');
}

function interpret(text) {
  const parsed = JSON.parse(text);
  if (typeof parsed.source !== 'string' || typeof parsed.explanation !== 'string' ||
      !Array.isArray(parsed.conflicts) || parsed.conflicts.some(id => typeof id !== 'string')) throw new Error('Invalid response fields');
  if (parsed.kind === 'edit' && parsed.source.trim() && !parsed.conflicts.length) {
    const source = parsed.source.replaceAll('\r\n', '\n').trim();
    return { source: /^\x60{3}[^\n]*\n([\s\S]*)\n\x60{3}$/.exec(source)?.[1] ?? source };
  }
  if (parsed.kind === 'conflict' && !parsed.source.trim() && parsed.conflicts.length && parsed.explanation.trim()) {
    return { conflicts: parsed.conflicts.map(id => id.trim().toUpperCase()), explanation: parsed.explanation.trim() };
  }
  throw new Error('Invalid response contents');
}

function sameConflict(actual, expected) {
  return expected && actual.length === expected.length && new Set(actual).size === actual.length
    && actual.every(id => expected.some(target => target.toUpperCase() === id));
}

async function check(tasks, evaluator, expected) {
  for (const task of tasks) {
    const states = expected ? [task.initial, ...task.steps.map(step => step.expected)] : [task.initial];
    for (const [index, world] of states.entries()) {
      for (const method of methods) {
        const status = await evaluator.check(method, fixtureSource(method, world), world, task.times);
        if (!status.ok) throw new Error(`Fixture ${task.id} step ${index} in ${method}: ${status.failures.join('; ')}`);
      }
    }
    console.log(`reference ${task.id}: NSL, JS and GSAP agree (${states.length} states)`);
  }
}

async function classify(task, step, method, source, answer, prefix, evaluator) {
  let candidate;
  try {
    if (answer.tools.length) throw new Error('Model used a tool');
    candidate = interpret(answer.answer);
  } catch (error) {
    return { status: 'invalid_reply', failures: [error.message] };
  }
  if (candidate.conflicts) {
    const correct = sameConflict(candidate.conflicts, step.conflicts);
    return { status: correct ? 'conflict_correct' : 'conflict_wrong', claimedConflicts: candidate.conflicts,
      explanation: candidate.explanation, failures: correct ? [] : ['Incorrect or unnecessary conflict verdict'] };
  }
  await writeFile(prefix + '.candidate.txt', candidate.source);
  if (step.conflicts) {
    const result = { status:'missed_conflict', failures:['Expected an explanation of incompatible requirements'] };
    if (method !== 'gsap') {
      try { compileFor(method, candidate.source); }
      catch (error) { result.compilerGuard = {code:error.code ?? null, message:error.message}; }
    }
    return result;
  }
  const evaluation = await evaluator.check(method, candidate.source, step.expected, task.times);
  if (evaluation.ok) await writeFile(prefix + '.source.txt', candidate.source);
  return { status: evaluation.ok ? 'accepted' : 'incorrect_edit', failures:evaluation.failures,
    evaluation, acceptedSha256: hash(evaluation.ok ? candidate.source : source) };
}

async function runChain(task, method, evaluator, cwd) {
  const dir = join(out, task.id, method);
  await mkdir(dir, {recursive:true});
  let source = fixtureSource(method, task.initial);
  await writeFile(join(dir, 'initial.txt'), source);
  for (const [index, step] of task.steps.entries()) {
    const prefix = join(dir, String(index + 1));
    const prompt = promptFor(task, step, method, source);
    const promptSha256 = hash(prompt);
    const prior = await load(prefix + '.json');
    if (prior) {
      if (prior.promptSha256 !== promptSha256 || prior.model !== model || prior.effort !== effort) {
        throw new Error(`Receipt conflicts with current protocol: ${prefix}`);
      }
      if (prior.status === 'accepted') source = await readFile(prefix + '.source.txt', 'utf8');
      continue;
    }
    const previousSha256 = hash(source);
    const start = Date.now();
    const answer = await askStructured(prompt, cwd);
    const elapsedMs = Date.now() - start;
    let result;
    if (answer.unavailable) {
      result = {status:'unavailable', failures:['No completed response from the model service']};
    } else {
      await writeFile(prefix + '.reply.txt', answer.answer);
      result = await classify(task, step, method, source, answer, prefix, evaluator);
      if (result.status === 'accepted') source = await readFile(prefix + '.source.txt', 'utf8');
    }
    await save(prefix + '.json', {scenario:task.id, family:task.family, method, model, effort,
      step:index + 1, promptSha256, request:step.request, expected:step.conflicts ? 'conflict' : 'edit',
      expectedConflicts:step.conflicts, usage:answer.usage ?? null, tools:answer.tools ?? [],
      elapsedMs, infrastructure:answer.infrastructure, previousSha256, acceptedSha256:hash(source), ...result});
    console.log(task.id, method, index + 1, result.status);
  }
}

const evaluator = await createEvaluator();
try {
  if (values['check-fixtures'] || values['check-expected']) await check(tasks, evaluator, values['check-expected']);
  else {
    await mkdir(out, {recursive:true});
    const inputs = ['cases.mjs', 'cases-logistics.mjs', 'cases-events.mjs', 'model.mjs', 'response.schema.json', 'run.mjs',
      '../calibration/fixtures.mjs', '../calibration/controls.mjs', '../calibration/evaluate.mjs', '../../src/compiler.mjs'];
    const run = { model, effort, browser:evaluator.metadata,
      cli:execFileSync('codex',['--version'],{encoding:'utf8', windowsHide:true}).trim(),
      protocol:Object.fromEntries(await Promise.all(inputs.map(async name => [name, hash(await readFile(join(root, name)))]))) };
    const previous = await load(join(out, 'metadata.json'));
    if (previous && JSON.stringify(previous) !== JSON.stringify(run)) throw new Error('Different protocol or environment');
    await save(join(out, 'metadata.json'), run);
    const cwd = await mkdtemp(join(tmpdir(), 'nsl-derived-'));
    const queue = tasks.flatMap((task, i) => methods.map((_, j) => [task, methods[(i + j) % methods.length]]));
    const errors = [];
    try {
      await Promise.all(Array.from({length:jobs}, async () => {
        while (queue.length) {
          const [task, method] = queue.shift();
          try { await runChain(task, method, evaluator, cwd); }
          catch (error) { errors.push(error); console.error(task.id, method, error.message); }
        }
      }));
    } finally { await rm(cwd, {force:true,recursive:true}); }
    if (errors.length) throw new AggregateError(errors, `${errors.length} chains could not be completed`);
  }
} finally { await evaluator.close(); }
