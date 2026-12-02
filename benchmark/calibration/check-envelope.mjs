import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createEvaluator } from './evaluate.mjs';
import { methods } from './fixtures.mjs';
import { scenarios } from './scenarios.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const read = file => readFileSync(file, 'utf8');

// This audit changes at most one closing bracket in the response envelope.
// The primary first-response receipts and the model's replacement strings stay intact.
function decodeWithBracket(text) {
  const raw = text.trim();
  if (!raw.endsWith('"]}')) return;
  try { JSON.parse(raw); return; } catch { /* Continue only for malformed JSON. */ }
  try {
    const parsed = JSON.parse(raw.slice(0, -1) + ']}');
    if (Array.isArray(parsed.replace) && Object.keys(parsed).length === 1 &&
        parsed.replace.every(pair => Array.isArray(pair) && pair.length === 2 &&
          pair.every(x => typeof x === 'string') && pair[0])) {
      return parsed.replace;
    }
  } catch { /* The one-bracket repair did not recover a valid envelope. */ }
}

function apply(source, changes) {
  for (const [old, next] of changes) {
    const index = source.indexOf(old);
    if (index < 0 || source.indexOf(old, index + 1) >= 0) return null;
    source = source.slice(0, index) + next + source.slice(index + old.length);
  }
  return source;
}

const evaluator = await createEvaluator();
try {
  const audit = [];
  for (const task of scenarios) for (const method of methods) {
    const dir = join(root, 'runs', task.id, method);
    let accepted = read(join(dir, 'initial.txt'));
    for (const [i, step] of task.steps.entries()) {
      const prefix = join(dir, String(i + 1));
      const receipt = JSON.parse(read(prefix + '.json'));
      if (receipt.status === 'accepted') accepted = read(prefix + '.source.txt');
      if (receipt.status !== 'invalid_reply' || step.conflicts || receipt.tools?.length) continue;
      const changes = decodeWithBracket(read(prefix + '.reply.txt'));
      if (!changes) continue;
      const candidate = apply(accepted, changes);
      const evaluation = candidate === null ? {ok: false, failures: ['Edit matches zero or several locations']}
        : await evaluator.check(method, candidate, step.expected, task.times);
      audit.push({scenario: task.id, method, step: i + 1, evaluation});
    }
  }
  writeFileSync(join(root, 'envelope-audit.json'), JSON.stringify(audit, null, 2) + '\n');
  console.log(`${audit.filter(x => x.evaluation.ok).length}/${audit.length} repaired envelopes pass scene checks`);
} finally { await evaluator.close(); }
