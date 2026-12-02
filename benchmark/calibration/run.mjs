import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { setTimeout as wait } from 'node:timers/promises';
import { compileFor, jsInstructions } from './controls.mjs';
import { createEvaluator } from './evaluate.mjs';
import { fixtureSource, methods } from './fixtures.mjs';
import { askModel, effort, model } from './model.mjs';
import { scenarios } from './scenarios.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const hash = data => createHash('sha256').update(data).digest('hex');
const nslInstructions = `Return a complete NSL 0.1 file when you use FULL. First line nsl 0.1. Second line scene W H duration D fps F bg #RRGGBB.
Declare figures in paint order. circle id x=N y=N r=N fill=#RRGGBB (center); rect id x=N y=N w=N h=N fill=#RRGGBB (top left); path id d="M x y L x y C x1 y1 x2 y2 x y Z" x=N y=N fill=#RRGGBB. Shape declarations use numeric literals or omit a property supplied by a track or binding. Do not mix multiple sources for one property. x,y default to zero. Assign values with let name = expression, bind id.prop = expression, event name = constant_time, and track id.prop = time:value -> time:value -> ... (linear with held endpoints, constant key expressions). Expressions allow + - * /, parentheses, sin/cos in radians, named values and id.prop. Rectangles/circles also expose left,right,top,bottom. place a on b aligns a's bottom with rectangle b's top. require covered(a,b) at time checks complete cover; b must be a later opaque rectangle. Preserve shape IDs. No implicit local clock, loops or groups.`;
const gsapInstructions = `Return plain JavaScript with function build(svg, gsap) receiving an empty rooted SVG element and GSAP 3. Create art inside svg and return a paused timeline. The host calls timeline.time(t,false) at absolute seconds, including the final time. Draw the background as part of the SVG and assign each actual foreground rect/circle/path its stated stable id. SVG groups and axis-aligned transforms are allowed. Keep motion deterministic. JS helpers and loops are allowed. No HTML wrapper, modules, dependencies or external assets.`;
const instructions = { nsl: nslInstructions, js: jsInstructions, gsap: gsapInstructions };
const { values } = parseArgs({ options: {
  'scenario': { type: 'string', multiple: true }, 'jobs': { type: 'string' },
  'out': { type: 'string' }, 'check-fixtures': { type: 'boolean' },
} });
const out = resolve(values.out ?? join(root, 'runs'));
const jobs = Number(values.jobs ?? 8);
if (!Number.isInteger(jobs) || jobs < 1 || jobs > 24) throw new Error('--jobs must be 1 through 24');

async function save(file, value) {
  const pending = file + '.pending';
  await writeFile(pending, JSON.stringify(value, null, 2) + '\n');
  await rename(pending, file);
}

async function load(file) {
  try { return JSON.parse(await readFile(file, 'utf8')); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
}

function stripFence(text) {
  return /^\x60{3}[^\n]*\n([\s\S]*)\n\x60{3}$/.exec(text)?.[1] ?? text;
}

function interpret(source, reply) {
  const answer = stripFence(reply.replaceAll('\r\n', '\n').trim());
  if (answer.startsWith('FULL\n')) {
    const replacement = stripFence(answer.slice(5).trim());
    if (!replacement) throw new Error('Empty FULL response');
    return { source: replacement };
  }
  const result = JSON.parse(answer);
  if (Array.isArray(result?.conflict) && !Object.hasOwn(result, 'replace') &&
      result.conflict.every(id => typeof id === 'string') &&
      typeof result.explanation === 'string' && result.explanation.trim()) {
    return { conflicts: result.conflict, explanation: result.explanation.trim() };
  }
  if (!Array.isArray(result?.replace) || Object.hasOwn(result, 'conflict')) throw new Error('Invalid response envelope');
  for (const pair of result.replace) {
    if (!Array.isArray(pair) || pair.length !== 2 || !pair.every(x => typeof x === 'string') || !pair[0]) {
      throw new Error('Expected [non-empty old string, replacement string]');
    }
    const [old, replacement] = pair;
    const index = source.indexOf(old);
    if (index < 0 || source.indexOf(old, index + 1) >= 0) throw new Error('Edit matches zero or several locations');
    source = source.slice(0, index) + replacement + source.slice(index + old.length);
  }
  return { source };
}

function promptFor(task, step, method, source) {
  return [
    'This is one edit of a deterministic 2D animation. Apply only the current request while preserving all applicable requirements. Current requirements below are authoritative. Do not use any tools, files or network. Return exactly one response and no Markdown.',
    instructions[method],
    `STARTING SCENE FOR CONTEXT (superseded by current requirements where they differ)\n${task.description}`,
    `CURRENT REQUIREMENTS\n${step.conditions.join('\n')}`,
    `CURRENT REQUEST\n${step.request}`,
    `LAST ACCEPTED SOURCE\n${source}`,
    'For a feasible edit, reply either with {"replace":[["exact unique old text","new text"],...]} or with FULL on its own first line followed by the whole updated source. Replacements apply in order, and each old text must match exactly once. If the requirements are impossible together, reply {"conflict":["ID1","ID2"],"explanation":"what makes the stated requirements incompatible"} using the minimal set of conflicting requirement IDs and no source change. Use that response only for an incompatible request. Do not change any locked property.',
  ].join('\n\n');
}

function validConflict(reply, step) {
  const actual = reply.conflicts.map(id => id.trim().toUpperCase());
  const expected = step.conflicts.map(id => id.toUpperCase());
  return actual.length === expected.length && new Set(actual).size === actual.length
    && actual.every(id => expected.includes(id));
}

async function getReply(prompt, cwd) {
  const infra = [];
  for (let attempt = 0; attempt < 3; attempt++) {
    try { return { ...await askModel(prompt, cwd), infra }; }
    catch (error) {
      infra.push(error.message);
      if (error.firstReplyReceived || attempt === 2) return { infra, unavailable: true };
      await wait(1_000 * (attempt + 1));
    }
  }
}

async function validateFixtures(tasks, evaluator) {
  for (const task of tasks) {
    for (const method of methods) {
      const source = fixtureSource(method, task.initial);
      const result = await evaluator.check(method, source, task.initial, task.times);
      if (!result.ok) throw new Error(`Invalid fixture ${task.id}/${method}: ${result.failures.join('; ')}`);
    }
    console.log(`reference ${task.id}: NSL, JS and GSAP agree`);
  }
}

async function runChain(task, method, evaluator, cwd) {
  const dir = join(out, task.id, method);
  await mkdir(dir, { recursive: true });
  let source = fixtureSource(method, task.initial);
  await writeFile(join(dir, 'initial.txt'), source);
  for (const [index, step] of task.steps.entries()) {
    const prefix = join(dir, String(index + 1));
    const prompt = promptFor(task, step, method, source);
    const promptSha256 = hash(prompt);
    const receipt = await load(prefix + '.json');
    if (receipt) {
      if (receipt.promptSha256 !== promptSha256 || receipt.model !== model || receipt.effort !== effort) {
        throw new Error(`Receipt conflicts with current protocol: ${prefix}`);
      }
      if (receipt.status === 'accepted') source = await readFile(prefix + '.source.txt', 'utf8');
      continue;
    }
    const start = Date.now();
    const response = await getReply(prompt, cwd);
    const result = {
      scenario: task.id, family: task.family, method, step: index + 1, promptSha256, model, effort,
      expected: step.conflicts ? 'conflict' : 'edit', request: step.request, usage: response.usage ?? null,
      elapsedMs: Date.now() - start, infrastructure: response.infra, previousSha256: hash(source),
    };
    if (response.unavailable) {
      result.status = 'unavailable';
      result.failures = ['No completed response from the model service'];
    } else {
      await writeFile(prefix + '.reply.txt', response.answer);
      result.tools = response.tools;
      let candidate;
      try {
        if (response.tools.length) throw new Error('Model used a tool');
        candidate = interpret(source, response.answer);
      } catch (error) {
        result.status = 'invalid_reply';
        result.failures = [error.message];
      }
      if (candidate?.conflicts) {
        result.claimedConflicts = candidate.conflicts;
        result.explanation = candidate.explanation;
        result.status = step.conflicts && validConflict(candidate, step) ? 'conflict_correct' : 'conflict_wrong';
        if (result.status === 'conflict_wrong') result.failures = ['Incorrect or unnecessary conflict verdict'];
      } else if (candidate) {
        await writeFile(prefix + '.candidate.txt', candidate.source);
        if (step.conflicts) {
          result.status = 'missed_conflict';
          result.failures = ['Expected explanation of incompatible requirements'];
          if (method !== 'gsap') {
            try { compileFor(method, candidate.source); }
            catch (error) { result.compilerGuard = { code: error.code ?? null, message: error.message }; }
          }
        } else {
          const evaluation = await evaluator.check(method, candidate.source, step.expected, task.times);
          result.status = evaluation.ok ? 'accepted' : 'incorrect_edit';
          result.evaluation = evaluation;
          if (evaluation.ok) {
            source = candidate.source;
            await writeFile(prefix + '.source.txt', source);
          } else result.failures = evaluation.failures;
        }
      }
    }
    result.acceptedSha256 = hash(source);
    await save(prefix + '.json', result);
    console.log(`${task.id} ${method} ${index + 1} ${result.status}`);
  }
}

const tasks = values.scenario ? scenarios.filter(task => values.scenario.includes(task.id)) : scenarios;
if (values.scenario && tasks.length !== new Set(values.scenario).size) throw new Error('Unknown scenario');
const evaluator = await createEvaluator();
try {
  if (values['check-fixtures']) {
    await validateFixtures(tasks, evaluator);
  } else {
    await mkdir(out, { recursive: true });
    const metadata = { model, effort, browser: evaluator.metadata,
      cli: execFileSync('codex', ['--version'], {encoding: 'utf8', windowsHide: true}).trim(),
      protocol: Object.fromEntries(await Promise.all(
        ['scenarios.mjs', 'fixtures.mjs', 'controls.mjs', 'evaluate.mjs', 'model.mjs', 'run.mjs'].map(async name =>
          [name, hash(await readFile(join(root, name)))]),
      )) };
    const previous = await load(join(out, 'metadata.json'));
    if (previous && JSON.stringify(previous) !== JSON.stringify(metadata)) throw new Error('Run uses a different protocol/environment');
    await save(join(out, 'metadata.json'), metadata);
    const cwd = await mkdtemp(join(tmpdir(), 'nsl-calibration-'));
    const queue = tasks.flatMap((task, i) => methods.map((_, j) => [task, methods[(i + j) % methods.length]]));
    const errors = [];
    try {
      await Promise.all(Array.from({ length: jobs }, async () => {
        while (queue.length) {
          const [task, method] = queue.shift();
          try { await runChain(task, method, evaluator, cwd); }
          catch (error) { errors.push(error); console.error(task.id, method, error.message); }
        }
      }));
    } finally { await rm(cwd, { force: true, recursive: true }); }
    if (errors.length) throw new AggregateError(errors, `${errors.length} chains could not be completed`);
  }
} finally { await evaluator.close(); }
