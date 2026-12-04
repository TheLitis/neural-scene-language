import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rounds } from './oracle.mjs';

const methods = ['nsl', 'svg-js', 'js-api'];
const fields = ['input', 'cached', 'uncached', 'output', 'reasoning', 'total'];
const contacts = ['movingBraces', 'pierBraces', 'runnerGrip', 'keeperGrip'];

function readJson(path, required = false) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    if (required || error.code !== 'ENOENT') throw error;
    return null;
  }
}

function count(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : null;
}

function measured(usage) {
  const input = count(usage?.input_tokens);
  const cached = count(usage?.cached_input_tokens);
  const output = count(usage?.output_tokens);
  return {
    input,
    cached,
    uncached: input !== null && cached !== null && cached <= input ? input - cached : null,
    output,
    reasoning: count(usage?.reasoning_output_tokens),
    total: input !== null && output !== null ? input + output : null,
  };
}

function turn(dir, stage, planned = true) {
  const record = readJson(join(dir, stage + '.receipt.json'));
  return {
    stage,
    planned,
    receipt: record !== null,
    usageReceipt: record?.usage != null,
    tokens: measured(record?.usage),
    elapsedMs: count(record?.elapsedMs),
    error: record?.error ?? null,
  };
}

function aggregate(turns) {
  const observations = {};
  const observed = {};
  for (const field of fields) {
    const values = turns.map(row => row.tokens[field]).filter(value => value !== null);
    observations[field] = values.length;
    observed[field] = values.length ? values.reduce((total, value) => total + value, 0) : null;
  }
  const planned = turns.filter(row => row.planned);
  return {
    observed,
    observations,
    receipts: {
      expected: planned.length,
      recorded: turns.filter(row => row.receipt).length,
      withUsage: turns.filter(row => row.usageReceipt).length,
      missing: planned.filter(row => !row.receipt).map(row => row.stage),
      missingUsage: planned.filter(row => !row.usageReceipt).map(row => row.stage),
      skipped: turns.filter(row => !row.planned).map(row => row.stage),
    },
  };
}

function largestContactGap(evaluation, contacts) {
  const gaps = contacts.map(id => evaluation?.metrics?.[id]?.distance).filter(Number.isFinite);
  return gaps.length ? Math.max(...gaps) : null;
}

function editResult(round, row, contacts) {
  return {
    id: round.id,
    expected: round.expected,
    attempted: Boolean(row),
    passed: row?.passed ?? null,
    outcome: row?.outcome ?? null,
    acceptedSourceUnchanged: row?.before && row?.after ? row.before === row.after : null,
    maxContactGap: largestContactGap(row?.evaluation, contacts),
  };
}

function summarizeMethod(dir, rounds, contacts) {
  const authoring = readJson(join(dir, 'authoring.json'));
  const edits = readJson(join(dir, 'edits.json'));
  const authorTurns = ['draft', 'revision'].map(stage => turn(dir, stage));
  const editTurns = rounds.map(round => turn(dir, `edit-${round.id}`, edits?.eligible !== false));
  const editResults = rounds.map(round => editResult(round, edits?.rows?.find(row => row.id === round.id), contacts));
  const attempted = editResults.filter(row => row.attempted);
  const feasible = attempted.filter(row => row.expected === 'edit');
  const conflict = editResults.find(row => row.expected === 'conflict');
  const initial = authoring?.selected?.checks;
  const initialChecks = initial?.checks ? Object.values(initial.checks) : null;
  const initialGap = largestContactGap(initial, contacts);
  const acceptedGaps = feasible.filter(row => row.passed).map(row => row.maxContactGap).filter(Number.isFinite);
  const observedGaps = [initialGap, ...acceptedGaps].filter(Number.isFinite);
  return {
    tokens: {
      authoring: aggregate(authorTurns),
      edits: aggregate(editTurns),
      wholeRun: aggregate([...authorTurns, ...editTurns]),
      turns: [...authorTurns, ...editTurns],
    },
    reliability: {
      selectedStage: authoring?.selected?.stage ?? null,
      initialPassed: initial?.ok ?? null,
      initialChecksPassed: initialChecks?.filter(Boolean).length ?? null,
      initialChecksTotal: initialChecks?.length ?? null,
      editEligibility: edits?.eligible ?? null,
      testsPassed: attempted.filter(row => row.passed).length,
      testsAttempted: attempted.length,
      testsPlanned: editResults.length,
      feasibleEditsAccepted: feasible.filter(row => row.passed).length,
      feasibleEditsAttempted: feasible.length,
      conflictHandledBy: conflict?.passed ? (conflict.outcome === 'runtime rejected conflict' ? 'runtime' : 'model') : null,
      contactGaps: {
        initial: initialGap,
        maxAcceptedEdits: acceptedGaps.length ? Math.max(...acceptedGaps) : null,
        maxObserved: observedGaps.length ? Math.max(...observedGaps) : null,
        unit: 'world units',
      },
      edits: editResults,
    },
  };
}

function reasoningComparison(nsl, baseline) {
  const nslObserved = nsl.observed.reasoning;
  const baselineObserved = baseline.observed.reasoning;
  const nslTurns = nsl.receipts.expected;
  const baselineTurns = baseline.receipts.expected;
  const comparable = nslTurns > 0 && nslTurns === baselineTurns &&
    nsl.observations.reasoning === nslTurns && baseline.observations.reasoning === baselineTurns;
  return {
    nslObserved,
    baselineObserved,
    comparable,
    nslSavingsPercent: comparable && baselineObserved > 0
      ? 100 * (baselineObserved - nslObserved) / baselineObserved
      : null,
  };
}

export function summarizeStudy(directory, { rounds: cases = rounds, contacts: metrics = contacts } = {}) {
  const out = resolve(directory);
  const protocol = readJson(join(out, 'protocol.json'), true);
  const byMethod = Object.fromEntries(methods.map(method => [method, summarizeMethod(join(out, method), cases, metrics)]));
  const phases = ['authoring', 'edits', 'wholeRun'];
  const reasoningComparisons = Object.fromEntries(methods.slice(1).map(method => [
    method,
    Object.fromEntries(phases.map(phase => [
      phase, reasoningComparison(byMethod.nsl.tokens[phase], byMethod[method].tokens[phase]),
    ])),
  ]));
  return { protocol, methods: byMethod, reasoningComparisons };
}

export function writeSummary(directory, options) {
  const summary = summarizeStudy(directory, options);
  writeFileSync(join(directory, 'summary.json'), JSON.stringify(summary, null, 2) + '\n');
  console.table(Object.entries(summary.methods).map(([method, { tokens, reliability }]) => ({
    method,
    authoringReasoning: tokens.authoring.observed.reasoning,
    editReasoning: tokens.edits.observed.reasoning,
    output: tokens.wholeRun.observed.output,
    total: tokens.wholeRun.observed.total,
    usageReceipts: `${tokens.wholeRun.receipts.withUsage}/${tokens.wholeRun.receipts.expected}`,
    editChecks: reliability.editEligibility === false
      ? 'ineligible'
      : `${reliability.testsPassed}/${reliability.testsAttempted}`,
  })));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  if (process.argv.length !== 3) throw new Error('Usage: node summary.mjs OUTPUT_DIR');
  writeSummary(resolve(process.argv[2]));
}
