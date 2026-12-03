import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { methods } from './fixtures.mjs';
import { scenarios } from './scenarios.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const { values } = parseArgs({ options: { out: { type: 'string' } } });
const out = resolve(values.out ?? join(root, 'runs'));
const json = file => JSON.parse(readFileSync(file, 'utf8'));
const run = json(join(out, 'metadata.json'));
const names = { nsl: 'NSL', js: 'JavaScript on the NSL engine', gsap: 'SVG + GSAP' };
const fmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const success = result => ['accepted', 'conflict_correct'].includes(result.status);
const chain = (task, method) => task.steps.map((_, i) => json(join(out, task.id, method, (i + 1) + '.json')));
const cases = scenarios.map(task => ({
  ...task,
  results: Object.fromEntries(methods.map(method => [method, chain(task, method)])),
}));
const comparable = cases.filter(task => Object.values(task.results).every(
  steps => steps.every(step => step.status !== 'unavailable')));
const stepLabel = {
  accepted: 'Accepted',
  conflict_correct: 'Conflict identified',
  conflict_wrong: 'Incorrect refusal',
  invalid_reply: 'Invalid format',
  incorrect_edit: 'Requirements violated',
  missed_conflict: 'Conflict missed',
  unavailable: 'Service failure',
};
const truth = (task, method) => task.results[method].every(success);
const fraction = (n, d) => `${n}/${d}`;
const sc = value => String(value).replaceAll('|', '\\|').replaceAll('\n', ' ');
function table(head, rows) {
  return ['| ' + head.join(' | ') + ' |', '| ' + head.map(() => '---').join(' | ') + ' |',
    ...rows.map(row => '| ' + row.map(sc).join(' | ') + ' |'), ''];
}

const fileHash = file => createHash('sha256').update(readFileSync(file)).digest('hex');
for (const task of cases) for (const method of methods) {
  const dir = join(out, task.id, method);
  let accepted = fileHash(join(dir, 'initial.txt'));
  for (const [i, step] of task.results[method].entries()) {
    const prefix = join(dir, String(i + 1));
    if (step.model !== run.model || step.effort !== run.effort ||
        step.scenario !== task.id || step.method !== method || step.step !== i + 1 ||
        step.previousSha256 !== accepted || !Object.hasOwn(stepLabel, step.status)) {
      throw new Error(`Invalid receipt ${prefix}`);
    }
    if (step.status === 'accepted') accepted = fileHash(prefix + '.source.txt');
    if (step.acceptedSha256 !== accepted) throw new Error(`Invalid scene transition ${prefix}`);
  }
}

const pairs = methods.slice(1).map(method => {
  let nslOnly = 0, controlOnly = 0, both = 0, neither = 0;
  for (const task of comparable) {
    const nsl = truth(task, 'nsl'), control = truth(task, method);
    if (nsl && control) both++;
    else if (nsl) nslOnly++;
    else if (control) controlOnly++;
    else neither++;
  }
  const n = comparable.length;
  return { method, n, nslOnly, controlOnly, both, neither,
    differencePoints: n ? 100 * (nslOnly - controlOnly) / n : null,
    disagreement: n ? (nslOnly + controlOnly) / n : null };
});

const totals = methods.map(method => {
  const steps = cases.flatMap(task => task.results[method]);
  const accepted = comparable.flatMap(task => task.results[method]);
  const feasible = accepted.filter(step => step.expected === 'edit');
  const conflicts = accepted.filter(step => step.expected === 'conflict');
  const recover = comparable.flatMap(task => task.results[method].filter((_, i, steps) => steps[i - 1]?.expected === 'conflict'));
  const input = steps.reduce((sum, step) => sum + (step.usage?.input_tokens ?? 0), 0);
  const cached = steps.reduce((sum, step) => sum + (step.usage?.cached_input_tokens ?? 0), 0);
  const output = steps.reduce((sum, step) => sum + (step.usage?.output_tokens ?? 0), 0);
  const elapsed = steps.reduce((sum, step) => sum + step.elapsedMs, 0);
  return {
    method, chains: comparable.filter(task => truth(task, method)).length,
    attempts: steps.length, comparable: comparable.length,
    feasible: [feasible.filter(success).length, feasible.length],
    conflicts: [conflicts.filter(success).length, conflicts.length],
    recovery: [recover.filter(success).length, recover.length],
    correctRecovery: [
      comparable.filter(task => task.results[method].some((step, i, steps) =>
        step.status === 'conflict_correct' && steps[i + 1]?.status === 'accepted')).length, conflicts.length,
    ],
    invalid: accepted.filter(step => step.status === 'invalid_reply').length,
    wrongEdit: accepted.filter(step => step.status === 'incorrect_edit').length,
    unnecessaryRefusal: accepted.filter(step => step.status === 'conflict_wrong' && step.expected === 'edit').length,
    recorded: steps.filter(step => step.usage).length, serviceFailures: steps.filter(step => step.status === 'unavailable').length,
    input, cached, output, total: input + output, elapsed,
  };
});

const lines = ['# NSL edit reliability calibration', '',
  `The run used \`${run.model}\` at \`${run.effort}\` reasoning effort. Each step received one response in sequence. ${comparable.length} of ${cases.length} scenarios were comparable. The main comparison uses the full sequence of four edits as its unit.`,
  '', '## Reliability', '',
  ...table(['Method', 'Complete chains', 'Feasible edits', 'Conflicts', 'Step after a conflict', 'Conflict and next step'],
    totals.map(t => [names[t.method], fraction(t.chains, t.comparable), fraction(...t.feasible),
      fraction(...t.conflicts), fraction(...t.recovery), fraction(...t.correctRecovery)])),
  'The last column requires both a correct explanation of the conflict and a successful next edit. All methods retained the last accepted scene after a rejection.',
  '', 'Geometry checks covered specified times, keyframes, and intermediate poses with a tolerance of 0.025 scene units. Images were compared at specified poses. The model received the full list of active requirements at every step.', '',
  ...table(['Failure reason', ...methods.map(m => names[m])], [
    ['Feasible edit violated requirements', ...totals.map(t => t.wrongEdit)],
    ['Invalid response format', ...totals.map(t => t.invalid)],
    ['Feasible edit rejected', ...totals.map(t => t.unnecessaryRefusal)],
    ['Service failure', ...totals.map(t => t.serviceFailures)],
  ]),
  '## Paired comparison on the same scenarios', '',
  ...table(['Baseline', 'NSL only', 'Baseline only', 'Both succeeded', 'Both failed', 'NSL gain (percentage points)', 'Disagreement'],
    pairs.map(p => [names[p.method], p.nslOnly, p.controlOnly, p.both, p.neither,
      p.differencePoints === null ? '—' : fmt.format(p.differencePoints),
      p.disagreement === null ? '—' : fmt.format(100 * p.disagreement) + '%'])),
  'With 16 calibration scenarios, one additional success changes the estimate by 6.25 percentage points. Related variants across the four families and edits within a chain are dependent. The disagreement rate informs planning for a held-out test on new families with a 20-percentage-point target.',
  '', '## Complete chains by scenario family', '',
  ...table(['Family', ...methods.map(m => names[m])],
    Object.entries({ conveyor:'Conveyor', lift:'Freight lift', wave:'Indicator wave', crossing:'Two objects' })
      .map(([family, title]) => {
        const sameFamily = comparable.filter(task => task.family === family);
        return [title, ...methods.map(m => fraction(sameFamily.filter(task => truth(task, m)).length, sameFamily.length))];
      })),
  '', '## Token usage and request time', '',
  ...table(['Method', 'Receipts', 'Input', 'Cached input', 'Output', 'Total', 'Total request time (min)'],
    totals.map(t => [names[t.method], fraction(t.recorded, t.attempts), ...[t.input,t.cached,t.output,t.total,t.elapsed/60000].map(x => fmt.format(x))])),
  'Input includes cached tokens. Total request time sums the duration of independent requests, so it differs from elapsed time for the parallel run.', '',
  '## Scenarios', '',
  ...table(['Scenario', 'Conflict step', ...methods.map(m => names[m])],
    cases.map(task => [
      `[${task.title}](runs/${task.id}/nsl/initial.txt)`,
      task.steps.findIndex(step => step.conflicts) + 1 || '—',
      ...methods.map(method => task.results[method].map(s =>
        `[${stepLabel[s.status]}](runs/${task.id}/${method}/${s.step}.json)`).join(' → ')),
    ])),
  '[Protocol and reproduction](protocol.md) · [Run configuration](runs/metadata.json)', '',
];
if (totals.every(t => t.wrongEdit === 0 && t.unnecessaryRefusal === 0) &&
    totals.slice(1).some(t => t.comparable && t.chains / t.comparable > 0.8)) {
  lines.push('## Calibration decision', '',
    'The validator accepted nearly every response across methods on this set. The strongest baseline completed more than 80% of the chains, so even a 100% success rate for NSL would leave a gap below 20 percentage points on these scenarios.',
    '', 'The held-out test needs scenes where a new edit interacts with several earlier dependencies, and the model must reason about the consequences from the requirements and previous state. A common structured output schema would stabilize the response format across the three methods and reduce the effect of JSON syntax errors on the measurement. The next calibration can check for substantive failures and determine whether the scenario families are diverse enough to estimate sample size.', '');
}
const envelopePath = join(root, 'envelope-audit.json');
if (existsSync(envelopePath)) {
  const audit = json(envelopePath);
  lines.push('## Response format audit', '',
    `The audit added one missing closing delimiter to each affected response. After that change, ${audit.filter(s => s.evaluation.ok).length} of ${audit.length} responses passed the geometry and frame checks. Each replay used the source the model actually received at that step. The main chain scores use the original responses.`,
    '', '[Step-by-step audit results](envelope-audit.json)', '');
}
const examplesPath = join(root, 'media', 'examples.json');
if (existsSync(examplesPath)) {
  const examples = json(examplesPath);
  lines.push('## Visual examples', '');
  if (examples.successful) lines.push('A successful scenario with motion at every step.', '',
    '![Successful edit chain across the three methods](media/successful.gif)', '');
  if (examples.errors) lines.push('A scenario with a representative rejection. The caption marks rejected candidates that can be rendered. Other rejected steps show the last accepted scene.', '',
    '![Edit chain with a rejected edit in one method](media/errors.gif)', '');
}
writeFileSync(join(root, 'results.md'), lines.join('\n'), 'utf8');
writeFileSync(join(root, 'summary.json'), JSON.stringify({ model: run.model, effort: run.effort, totals, pairs }, null, 2) + '\n');
console.log(JSON.stringify({ totals, pairs }, null, 2));
