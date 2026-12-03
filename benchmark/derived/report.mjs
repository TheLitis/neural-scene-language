import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { methods } from '../calibration/fixtures.mjs';
import { cases } from './cases.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const out = join(root, 'runs');
const json = file => JSON.parse(readFileSync(file, 'utf8'));
const metadata = json(join(out, 'metadata.json'));
const hash = file => createHash('sha256').update(readFileSync(file)).digest('hex');
const names = { nsl:'NSL 0.1', js:'JavaScript on the NSL engine', gsap:'SVG + GSAP' };
const fmt = new Intl.NumberFormat('en-US', {maximumFractionDigits:2});
const exact = step => step.status === 'accepted' || step.status === 'conflict_correct';
const statuses = {
  accepted:'Accepted', conflict_correct:'Conflict identified', conflict_wrong:'Incorrect refusal',
  invalid_reply:'Invalid format', incorrect_edit:'Requirements violated', missed_conflict:'Conflict missed', unavailable:'Service failure',
};
const load = task => Object.fromEntries(methods.map(method => {
  const dir = join(out, task.id, method);
  let accepted = hash(join(dir, 'initial.txt'));
  const steps = task.steps.map((_, i) => {
    const prefix = join(dir, String(i + 1));
    const receipt = json(prefix + '.json');
    if (receipt.previousSha256 !== accepted || receipt.method !== method || receipt.scenario !== task.id ||
        receipt.step !== i + 1 || receipt.model !== metadata.model || receipt.effort !== metadata.effort ||
        !Object.hasOwn(statuses, receipt.status)) throw new Error('Invalid receipt: ' + prefix);
    if (receipt.status === 'accepted') accepted = hash(prefix + '.source.txt');
    if (receipt.acceptedSha256 !== accepted) throw new Error('Invalid state transition: ' + prefix);
    return receipt;
  });
  return [method, steps];
}));
const all = cases.map(task => ({...task, metrics:load(task)}));
const compared = all.filter(task => Object.values(task.metrics).every(chain => chain.every(step => step.status !== 'unavailable')));
const total = (tasks, method, field) => tasks.flatMap(task => task.metrics[method]).reduce(
  (count, step) => count + (step.usage?.[field] ?? 0), 0);
const full = (task, method) => task.metrics[method].every(exact);
const count = (rows, predicate) => rows.filter(predicate).length;
const fraction = (rows, predicate) => [count(rows, predicate), rows.length];
const table = (labels, rows) => ['| ' + labels.join(' | ') + ' |',
  '| ' + labels.map(() => '---').join(' | ') + ' |', ...rows.map(row =>
    '| ' + row.map(value => String(value).replaceAll('|','\\|').replaceAll('\n',' ')).join(' | ') + ' |'), ''];
const summary = Object.fromEntries(methods.map(method => {
  const steps = compared.flatMap(task => task.metrics[method]);
  const feasible = steps.filter(x => x.expected === 'edit');
  const conflicts = steps.filter(x => x.expected === 'conflict');
  const firstAfterConflict = compared.flatMap(task => task.metrics[method].filter((_, i, chain) => chain[i-1]?.expected === 'conflict'));
  const input = total(all, method, 'input_tokens'), output = total(all, method, 'output_tokens');
  return [method, {
    complete:fraction(compared, task => full(task, method)), feasible:fraction(feasible, exact),
    conflicts:fraction(conflicts, exact), afterConflict:fraction(firstAfterConflict, exact),
    invalid:count(steps, x => x.status === 'invalid_reply'),
    semanticFailures:count(steps, x => x.status === 'incorrect_edit'),
    unavailable:count(all.flatMap(task => task.metrics[method]), x => x.status === 'unavailable'),
    input, output, total:input+output, cached:total(all, method, 'cached_input_tokens'),
  }];
}));
const pairs = methods.slice(1).map(method => {
  const nslOnly = count(compared, task => full(task, 'nsl') && !full(task, method));
  const otherOnly = count(compared, task => !full(task, 'nsl') && full(task, method));
  return {method, nslOnly, otherOnly, differencePoints:compared.length ? 100 * (nslOnly-otherOnly) / compared.length : null};
});

const lines = ['# Edits with derived consequences', '',
  `The run used \`${metadata.model}\` at \`${metadata.effort}\` reasoning effort. ${compared.length} of ${all.length} chains were comparable. Each method received one attempt at each successive edit.`, '',
  '## Accuracy', '',
  ...table(['Method','Complete chains','Feasible edits','Conflicts','After conflict','Format errors','Scene errors','Service failures'],
    methods.map(m => {
      const s = summary[m];
      return [names[m],...[s.complete,s.feasible,s.conflicts,s.afterConflict].map(x => x.join('/')),s.invalid,s.semanticFailures,s.unavailable];
    })),
  ...table(['Baseline','NSL only succeeded','Baseline only succeeded','Difference (percentage points)'],
    pairs.map(p => [names[p.method],p.nslOnly,p.otherOnly,p.differencePoints === null ? '—' : fmt.format(p.differencePoints)])),
  'Scenarios within a family share elements. The results describe performance on this set. The project target of 20 percentage points applies to the confirmatory test.', '',
  '## Token usage', '',
  ...table(['Method','Input','Cached input','Output','Input + output'], methods.map(m =>
    [names[m], ...['input','cached','output','total'].map(prop => fmt.format(summary[m][prop]))])),
  '## Scenarios and first responses', '',
  ...table(['Scenario','Shapes',...methods.map(m => names[m])], all.map(task => [
    task.title,task.initial.shapes.length,...methods.map(m => task.metrics[m].map(step =>
      `[${statuses[step.status]}](runs/${task.id}/${m}/${step.step}.json)`).join(' → ')),
  ])),
  '[Protocol and reproduction](protocol.md) · [Run configuration](runs/metadata.json)', '',
];
if (methods.every(m => summary[m].complete[0] === compared.length && compared.length > 0)) {
  lines.push('## What the comparison distinguished', '',
    'All three methods reached the accuracy ceiling. Every response passed the geometry, coordination, and response structure checks. The model received the scene rules and active commitments at each step. The ceiling leaves zero headroom for the 20-percentage-point target in this setup.',
    '', 'The next comparison needs more complex dependencies. A suitable scenario spans several parts of the scene, carries constraints across time intervals, and asks for edits that propagate from one part to the others. The model must recover earlier commitments from the accepted project. Every method should have equal access to that information.', '');
}
const visual = join(root, 'media', 'terminal_showcase.gif');
if (existsSync(visual)) lines.push('## The 45-shape terminal', '',
  'The three columns show the initial scene and the final accepted programs from the model. Moving the checkpoint changes where two trains stop, when a third train starts, the panel indicators, and the signal delays.', '',
  ...table(['Method', 'Complete chain', 'Output tokens across four steps'],
    methods.map(m => {
      const task = all.find(x => x.id === 'terminal_showcase');
      return [names[m], full(task,m) ? 'Yes' : 'No', fmt.format(total([task],m,'output_tokens'))];
    })),
  '![Comparison of the terminal implementations](media/terminal_showcase.gif)', '',
  '[MP4 animation](media/terminal_showcase.mp4) · [NSL run receipt](runs/terminal_showcase/nsl/4.json)', '');
const proofPath = join(root, 'media', 'native-terminal.json');
if (existsSync(proofPath)) {
  const proof = json(proofPath);
  lines.push('## Native crossing validation', '',
    `A separate hand-authored implementation of the terminal uses \`crossing\` to compute when trains pass the gates. The checks cover the original source, three feasible edits, and atomic rejection when a train is too wide to pass. Each state was verified at ${proof.proofs[0].geometrySamples} poses. The model comparison above used the original NSL 0.1 profile.`,
    '', '[Hand-authored source](../../examples/freight-terminal.nsl) · [Validation results](media/native-terminal.json) · [Final animation](media/native-terminal.mp4)', '');
}
writeFileSync(join(root, 'results.md'), lines.join('\n'), 'utf8');
writeFileSync(join(root, 'summary.json'), JSON.stringify({model:metadata.model, effort:metadata.effort,
  scenarios:all.length, paired:compared.length, summary, pairs}, null, 2) + '\n');
console.log({summary,pairs});
