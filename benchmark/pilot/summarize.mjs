import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { cases } from './cases.mjs';

const root = new URL('./', import.meta.url);
const read = file => readFileSync(new URL(file, root));
const readJSON = file => JSON.parse(read(file));
const methods = { nsl: 'NSL', svg: 'SVG/SMIL', gsap: 'SVG + GSAP', canvas: 'Canvas 2D', d3: 'D3 + SVG' };
const fmt = n => n.toLocaleString('en-US');
const rows = [];
for (const task of cases) for (const [method, label] of Object.entries(methods)) {
  for (const stage of ['base', 'edited']) {
    const prefix = `runs/${task.id}/${method}/${stage}`;
    const receipt = readJSON(prefix + '.usage.json');
    const score = readJSON(prefix + '.score.json');
    if (receipt.model !== 'gpt-6.2-astra' || receipt.effort !== 'high' || receipt.tools.length !== 0 ||
        score.case !== task.id || score.method !== method || score.stage !== stage ||
        !['ok','error'].includes(score.status) || score.checks.length !== 6) throw Error('Invalid receipt: ' + prefix);
    if (score.status === 'ok' && createHash('sha256').update(read(prefix + '.txt')).digest('hex') !== score.sha256)
      throw Error('Scored source has changed: ' + prefix);
    const passed = score.checks.filter(check => check.pass).length;
    const { input_tokens: input, output_tokens: output, cached_input_tokens: cached, reasoning_output_tokens: reasoning } = receipt.usage;
    rows.push({ id: task.id, method, label, stage, prefix, input, output, cached, reasoning, total: input + output,
      passed, ok: score.status === 'ok' && passed === score.checks.length,
      failures: score.checks.filter(c => !c.pass).map(c => c.name), error: receipt.error ?? score.error });
  }
}

const sum = (items, prop) => items.reduce((a, x) => a + x[prop], 0);
const table = (heading, header, body) => [
  '## ' + heading, '', '| ' + header.join(' | ') + ' |', '| ' + header.map(() => '---').join(' | ') + ' |',
  ...body.map(row => '| ' + row.join(' | ') + ' |'), '',
];
const lines = ['# Results of the first NSL pilot', '',
  'The pilot covered three new animations, five methods, 15 initial submissions, and 15 edits. All 30 independent requests used GPT-6.2 Astra with high reasoning effort. Each initial submission and edit had one attempt. [Protocol](protocol.md) · [Tasks and pixel checks](cases.mjs) · [Library versions](package-lock.json).', ''];
lines.push('Git commit `49b1ab2` records the protocol and validation scripts before generation. The original run used Codex CLI 0.171.0-alpha.13.2 and Chrome 158.0.8127.91. The model was specified by its service identifier. The receipt does not provide a separate revision for the model weights.', '');

const totals = [], details = [];
for (const [method, label] of Object.entries(methods)) {
  const cells = rows.filter(r => r.method === method);
  const base = cells.filter(r => r.stage === 'base'), edited = cells.filter(r => r.stage === 'edited');
  const allOK = cells.filter(r => r.ok).length;
  const pairs = base.filter(r => r.ok && edited.some(e => e.id === r.id && e.ok)).length;
  totals.push([label, sum(base, 'passed') + '/18', sum(edited, 'passed') + '/18', pairs + '/3',
    fmt(sum(cells,'input')), fmt(sum(cells,'output')), fmt(sum(cells,'total')),
    allOK ? fmt(Math.round(sum(cells,'total') / allOK)) : '—']);
  details.push([label, fmt(sum(base,'input')), fmt(sum(base,'output')), fmt(sum(edited,'input')),
    fmt(sum(edited,'output')), fmt(sum(cells,'cached')), fmt(sum(cells,'reasoning'))]);
}
lines.push(...table('Totals across the three scenes', ['Method','Initial score','Edit score','Complete pairs','Input','Output','Total','Tokens per successful submission'], totals),
  'A complete pair scores 6/6 both before and after the edit. The last column divides all tokens used by the method, including failed attempts, by the number of fully successful submissions out of six.', '',
  ...table('Token usage by stage', ['Method','Initial input','Initial output','Edit input','Edit output','Cached input','Reasoning tokens reported by the CLI'], details),
  'Token counts come from `turn.completed` events. Input already includes cached tokens and the CLI context. Total is input plus output. Output includes the replacement instructions for edits, even when only a few characters changed. These figures measure token usage rather than billing.', '');
const cell = (id, method, stage) => rows.find(r => r.id === id && r.method === method && r.stage === stage);
const best = [...Object.entries(methods)].sort(([a],[b]) =>
  sum(rows.filter(r => r.method === a),'total') - sum(rows.filter(r => r.method === b),'total'))[0][1];
lines.push('## Pilot findings', '',
  `${rows.filter(r => r.ok).length} of ${rows.length} submissions passed every pose check. ${best} used the fewest total tokens on this set. Every NSL request included a reference sheet for the unfamiliar language. The Codex context accounted for most of the input. A separate preliminary request with the same configuration asked the model to reply READY and used 24,398 input tokens. The tables exclude that preliminary request.`, '',
  `The wave edit used ${cell('wave','nsl','edited').output} output tokens in NSL and ${cell('wave','d3','edited').output} in D3. The submitted NSL code sets the heights of the six indicators with separate tracks. The D3 code computes the movement from the index. Rerouting the airplane in NSL changed coordinates in two tracks and used ${cell('plane','nsl','edited').output} output tokens. [Wave edit in NSL](runs/wave/nsl/edited.reply.txt) · [Wave edit in D3](runs/wave/d3/edited.reply.txt) · [Airplane edit in NSL](runs/plane/nsl/edited.reply.txt).`, '');
const pixelReport = readJSON('pixel-differences.json');
const differences = pixelReport.comparisons.filter(c => c.differentPixelFrames > 0);
lines.push('## Post-experiment frame comparison', '',
  `${pixelReport.comparisons.length - differences.length} of ${pixelReport.comparisons.length} video pairs matched NSL byte for byte. Each comparison covered all ${pixelReport.frames} decoded RGB frames. This additional check measures differences between methods and sits outside the correctness score.`, '');
for (const d of differences) lines.push(
  `- ${cases.find(task => task.id === d.case).title}, ${d.stage === 'base' ? 'initial' : 'edit'}, ${methods[d.method]}. ${fmt(d.differentPixelFrames)} of ${fmt(pixelReport.pixelFrames)} pixels differed across all frames. The maximum channel difference was ${d.maxChannelDelta}/255.`);
lines.push('', '[Pixel comparison results](pixel-differences.json)', '');
for (const task of cases) {
  lines.push('## ' + task.title, '', task.brief, '', '**Edit.** ' + task.edit, '',
    `![${task.title} before and after the edit, with five methods side by side](media/${task.id}.gif)`, '',
    '| Method | Stage | Score | Input | Output | Total | Failed checks |', '|---|---|---:|---:|---:|---:|---|');
  for (const row of rows.filter(r => r.id === task.id)) {
    const link = `[${row.stage === 'base' ? 'Initial' : 'Edit'}](${row.prefix}.score.json)`;
    lines.push(`| ${row.label} | ${link} | ${row.passed}/6 | ${fmt(row.input)} | ${fmt(row.output)} | ${fmt(row.total)} | ${[row.error, ...row.failures].filter(Boolean).join(', ') || '—'} |`);
  }
  lines.push('');
}
lines.push('## Interpretation limits', '',
  'The score measures whether colored regions match the expected geometry and timing at seven sampled poses. Checks within a scene are related. For example, moving a shape can change both its own mask and the background mask. Agreement at sampled poses leaves the intervening poses unverified. The GIF shows all 60 rendered frames. A separate check verifies the final pose at t = 3 s.', '',
  'The pilot uses three flat scenes with fixed coordinates and linear motion. A single model and one generation per condition limit the findings to these runs. SVG + GSAP represents the reproducible approach from MotionGraphicsBench. D3 represents data-driven drawing, and Canvas represents direct frame drawing. Choosing the best method for animation broadly, scoring aesthetics, and comparing against Python on the same engine are outside the pilot scope. [MotionGraphicsBench](https://huggingface.co/datasets/figma-ai/motion-graphics-bench) · [D3](https://d3js.org/)', '',
  '## Reproduction', '',
  'From the repository root, install dependencies with `npm ci` and `npm ci --prefix benchmark/pilot`. The local tools are Chrome or Edge, plus FFmpeg and FFprobe. Rescoring and assembling the gallery use the saved responses without any model calls.', '',
  '```sh','node benchmark/pilot/capture.mjs','node benchmark/pilot/gallery.mjs','node benchmark/pilot/compare-pixels.mjs','node benchmark/pilot/summarize.mjs','```','',
  'For an independent sample, run `node benchmark/pilot/generate.mjs` in a separate checkout with an empty `runs` directory and Codex CLI access to the specified model. The generator skips conditions with an existing receipt. `*.usage.json` files contain token counts and request hashes, and `*.reply.txt` files contain the edit responses. Successful source files are available in `base.txt` and `edited.txt`.', '');
writeFileSync(new URL('results.md', root), lines.join('\n'));
console.log(totals);
