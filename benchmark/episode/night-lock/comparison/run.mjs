import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileProject } from '../../../../src/project.mjs';
import { projectSheet } from '../../../../src/project-cli.mjs';
import { renderPng } from '../../../../src/render.mjs';
import { effort, model } from '../../../model-defaults.mjs';
import { nightLock } from '../film.mjs';
import * as nightLockAdapters from './adapters.mjs';
import * as nightLockOracle from './oracle.mjs';

const methods = ['nsl', 'svg-js', 'js-api'];
const timeoutMs = 240_000;
const outputLimits = { draft: 12_000, revision: 12_000, edit: 4_000 };
const sha = value => createHash('sha256').update(value).digest('hex');
const json = (file, value) => writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
const receipt = path => JSON.parse(readFileSync(path, 'utf8'));

function ask(prompt, cwd, image) {
  return new Promise((resolveAsk, reject) => {
    const args = ['exec', '--ignore-user-config', '--ephemeral', '--skip-git-repo-check',
      '-s', 'read-only', '-m', model, '-c', `model_reasoning_effort="${effort}"`, '-C', cwd, '--json'];
    if (image) args.push('-i', image);
    args.push('-');
    const start = Date.now();
    const child = spawn('codex', args, { cwd, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
    const timer = setTimeout(() => child.kill(), timeoutMs);
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8').on('data', chunk => { stdout += chunk; });
    child.stderr.setEncoding('utf8').on('data', chunk => { stderr += chunk; });
    child.once('error', error => { clearTimeout(timer); reject(error); });
    child.once('close', code => {
      clearTimeout(timer);
      try {
        const events = stdout.split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line));
        const done = events.find(event => event.type === 'turn.completed');
        const items = events.filter(event => event.type === 'item.completed').map(event => event.item);
        const reply = items.filter(item => item.type === 'agent_message' && typeof item.text === 'string').at(-1)?.text;
        const tools = items.filter(item => !['reasoning', 'agent_message'].includes(item.type)).map(item => item.type);
        const error = code === 0 && done && reply ? undefined : events.find(event => event.type === 'turn.failed')?.error?.message
          ?? events.find(event => event.type === 'error')?.message ?? (stderr.trim().slice(-600) || `Codex exit ${code}`);
        resolveAsk({ reply, usage: done?.usage, tools, elapsedMs: Date.now() - start, error });
      } catch (error) {
        reject(error);
      }
    });
    child.stdin.on('error', () => {});
    child.stdin.end(prompt, 'utf8');
  });
}

function sourceText(reply) {
  const text = reply.trim().replaceAll('\r\n', '\n');
  return /^```[^\n]*\n([\s\S]*)\n```$/.exec(text)?.[1] ?? text;
}

function responseError(result, limit) {
  if (result.error) return result.error;
  if (result.tools.length) return 'The author used a tool in a sealed response';
  if (!Number.isInteger(result.usage?.output_tokens)) return 'Missing model output token receipt';
  if (result.usage.output_tokens > limit) return `Measured output exceeds the ${limit}-token acceptance budget`;
}

const references = {
  stage: nightLock.assets.environment,
  ride: nightLock.assets.platform,
  first: nightLock.assets.runner,
  second: nightLock.assets.keeper,
  prop: nightLock.assets.lantern,
  beam: nightLock.assets.occluder,
  receiver: nightLock.assets.dockEye,
};
function nightLockBoard() {
  return {
    width: 960, height: 540, fps: 24, duration: 1, events: {},
    assets: references, shots: [{ id: 'assets', start: 0, camera: { x: 290, y: 160, width: 715 } }],
    actors: [
      { id: 'stage', asset: 'stage' },
      { id: 'ride', asset: 'ride', transform: { x: 437, y: 468 } },
      { id: 'receiver', asset: 'receiver', transform: { x: 760, y: 458 } },
      { id: 'first', asset: 'first', transform: { x: 415, y: 384 } },
      { id: 'second', asset: 'second', transform: { x: 728, y: 374, scaleX: -1 } },
      { id: 'prop', asset: 'prop', transform: { x: 586, y: 347, scaleX: 1.4, scaleY: 1.4 } },
      { id: 'beam', asset: 'beam', transform: { x: 912, y: 329 } },
    ],
  };
}

export async function runStudy({
  brief, board: boardSpec, previewTimes, adapters, oracle, rasterPanels = false, locksCamera = round => round.id === 'relocate',
  conflictReason = reason => /beam|screen|foreground|occlud/i.test(reason) && /visib|ink|cuff|lantern|glass|cover/i.test(reason),
  runtimeConflict = reason => /visib.*(?:coverage|ink|occlud)/i.test(reason),
}, args = process.argv.slice(2)) {
  const { compileSubmission, methodInstructions } = adapters;
  const { evaluateSubmission, initialTarget, rounds } = oracle;
  const [directory, ...flags] = args;
  if (!directory) throw new Error('Provide a directory for experiment receipts');
  const opts = new Set(flags);
  const output = resolve(directory);
  mkdirSync(output, { recursive: true });

  function inspect(method, source, target) {
    try {
      const scene = compileSubmission(method, source);
      const scored = evaluateSubmission(scene, target);
      return { scene, scored };
    } catch (error) {
      return { error: error.message, scored: { ok: false, failures: [error.message] } };
    }
  }

  const modelContext = method => [
    'Direct an original version of the shared short film. The other versions are sealed. Work only from this message and its attached image. Do not call tools, read files, import modules, or retrieve external material.',
    brief,
    'METHOD REFERENCE',
    methodInstructions[method],
  ].join('\n\n');

  async function call(method, stage, prompt, context, image, limit) {
    const dir = join(output, method);
    mkdirSync(dir, { recursive: true });
    const file = join(dir, stage);
    writeFileSync(file + '.prompt.txt', prompt);
    const response = await ask(prompt, context, image);
    if (response.reply) writeFileSync(file + '.reply.txt', response.reply);
    const { reply, ...details } = response;
    const error = responseError(response, limit);
    const metadata = { ...details, error, budget: { timeoutMs, outputLimit: limit }, promptSha256: sha(prompt) };
    json(file + '.receipt.json', metadata);
    console.log(`${method} ${stage}: output ${metadata.usage?.output_tokens ?? 'unknown'}, reasoning ${metadata.usage?.reasoning_output_tokens ?? 'unknown'}${error ? ' · ' + error : ''}`);
    return { reply, metadata };
  }

  async function authors(context) {
    const board = join(output, 'shared-artwork.png');
    writeFileSync(board, renderPng(compileProject(boardSpec).svg(0)));
    await Promise.all(methods.map(async method => {
      const dir = join(output, method);
      const base = modelContext(method);
      const drafts = [];
      for (const stage of ['draft', 'revision']) {
        const previous = drafts[0];
        const preview = previous?.scene ? join(dir, 'draft-preview.png') : board;
        if (stage === 'revision' && previous?.scene) {
          try {
            writeFileSync(preview, renderPng(projectSheet(previous.scene, previewTimes, { rasterPanels })));
          } catch {
            // Both authoring turns can still report geometry even if a draft cannot be previewed.
          }
        }
        const guidance = stage === 'draft'
          ? 'This is your draft. Return the complete source in the method format, with no additional discussion.'
          : `This is your one revision pass. The attached image is the rendered draft when available. Repair geometric failures, then improve staging and timing. Return the full revised source only.\n\nDRAFT SOURCE\n${previous?.source ?? '[No usable draft]'}\n\nORACLE FEEDBACK\n${JSON.stringify(previous?.scored ?? { failures: [previous?.error ?? 'No usable draft'] })}`;
        let chosenImage = board;
        try { readFileSync(preview); chosenImage = preview; } catch {}
        const result = await call(method, stage, `${base}\n\n${guidance}`, context, chosenImage, outputLimits[stage]);
        if (result.metadata.error) {
          drafts.push({ stage, error: result.metadata.error });
          continue;
        }
        const source = sourceText(result.reply);
        const draft = { stage, source, ...inspect(method, source, initialTarget) };
        drafts.push(draft);
        json(join(dir, stage + '.evaluation.json'), draft.scored);
      }
      const usable = drafts.filter(draft => draft.scene);
      const selected = usable.filter(draft => draft.scored.ok).at(-1) ?? usable.at(-1);
      if (selected) writeFileSync(join(dir, 'initial.source.txt'), selected.source);
      json(join(dir, 'authoring.json'), {
        drafts: drafts.map(({ scene, source, ...summary }) => summary),
        selected: selected ? { stage: selected.stage, checks: selected.scored, sourceSha256: sha(selected.source) } : null,
      });
      console.log(`${method} frozen: ${selected?.stage ?? 'no renderable submission'}, oracle ${selected?.scored.ok ?? false}`);
    }));
  }

  function applyChanges(source, changes) {
    if (!Array.isArray(changes) || changes.length === 0 || changes.length > 10) throw new Error('Expected 1–10 exact replacements');
    for (const { old, next } of changes) {
      if (typeof old !== 'string' || !old || typeof next !== 'string') throw new Error('Invalid replacement');
      const offset = source.indexOf(old);
      if (offset < 0 || source.indexOf(old, offset + 1) >= 0) throw new Error('Replacement text is absent or ambiguous');
      source = source.slice(0, offset) + next + source.slice(offset + old.length);
    }
    return source;
  }

  function preservesCamera(before, candidate) {
    for (let frame = 0; frame <= before.duration * before.fps; frame++) {
      const time = frame / before.fps;
      const a = before.frame(time).viewport;
      const b = candidate.frame(time).viewport;
      if (['x', 'y', 'width'].some(key => Math.abs(a[key] - b[key]) > 1e-8)) return false;
    }
    return true;
  }

  async function edits(context) {
    await Promise.all(methods.map(async method => {
      const dir = join(output, method);
      const authoring = receipt(join(dir, 'authoring.json'));
      if (!authoring.selected?.checks.ok) {
        json(join(dir, 'edits.json'), { eligible: false, reason: 'Baseline failed the common oracle', rows: [] });
        return;
      }
      let source = readFileSync(join(dir, 'initial.source.txt'), 'utf8');
      const rows = [];
      for (const round of rounds) {
        const stem = `edit-${round.id}`;
        const prompt = [
          modelContext(method),
          'Edit the last accepted source for the request below. Preserve all unrelated facts and the shared artwork. Return JSON only: {"kind":"edit","changes":[{"old":"unique verbatim snippet","next":"replacement"}],"reason":""} or {"kind":"conflict","changes":[],"reason":"specific incompatible requirements"}. Replacements run in listed order. If any requested part cannot coexist with the stated constraints, reject the whole request and explain why.',
          `LAST ACCEPTED SOURCE\n${source}`,
          `REQUEST\n${round.request}`,
        ].join('\n\n');
        const result = await call(method, stem, prompt, context, undefined, outputLimits.edit);
        const before = sha(source);
        const row = { id: round.id, expected: round.expected, before };
        try {
          if (result.metadata.error) throw new Error(result.metadata.error);
          const { kind, changes, reason } = JSON.parse(sourceText(result.reply));
          if (kind === 'conflict' && Array.isArray(changes) && changes.length === 0) {
            row.reason = typeof reason === 'string' ? reason : '';
            row.passed = round.expected === 'conflict' && conflictReason(row.reason);
            row.outcome = row.passed ? 'model rejected conflict' : 'wrong refusal';
          } else if (kind === 'edit' && Array.isArray(changes)) {
            const candidate = applyChanges(source, changes);
            writeFileSync(join(dir, stem + '.candidate.txt'), candidate);
            const inspected = inspect(method, candidate, round.target);
            row.evaluation = inspected.scored;
            if (round.expected === 'conflict') {
              const guard = inspected.error ?? inspected.scored.failures.find(failure => failure.startsWith('frames: '));
              row.passed = Boolean(guard && runtimeConflict(guard));
              row.outcome = row.passed ? 'runtime rejected conflict' : 'model missed conflict';
            } else {
              const camera = !locksCamera(round) || !inspected.scored.ok ||
                preservesCamera(compileSubmission(method, source), inspected.scene);
              row.passed = inspected.scored.ok && camera;
              if (!camera) row.evaluation.failures.push('The location edit changed the locked camera');
              row.outcome = row.passed ? 'accepted' : 'incorrect edit';
              if (row.passed) source = candidate;
            }
          } else {
            throw new Error('Invalid edit response');
          }
        } catch (error) {
          row.outcome = 'invalid response';
          row.error = error.message;
          row.passed = false;
        }
        row.after = sha(source);
        rows.push(row);
        console.log(`${method} ${round.id}: ${row.outcome}`);
      }
      const final = join(dir, 'final.source.txt');
      writeFileSync(final, source);
      json(join(dir, 'edits.json'), { eligible: true, rows, acceptedSourceSha256: sha(source) });
    }));
  }

  const protocolFile = join(output, 'protocol.json');
  const protocol = { model, effort, timeoutMs, outputLimits, methods, commonBriefSha256: sha(brief) };
  let recorded;
  try {
    recorded = receipt(protocolFile);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  if (recorded && JSON.stringify(recorded) !== JSON.stringify(protocol)) {
    throw new Error('This directory contains a different experiment protocol. Use a fresh output directory.');
  }
  if (!recorded && opts.has('--edits-only')) throw new Error('Run the authoring stage in this directory first.');
  if (!recorded) json(protocolFile, protocol);
  const context = mkdtempSync(join(tmpdir(), 'nsl-study-model-'));
  try {
    if (!opts.has('--edits-only')) await authors(context);
    if (!opts.has('--author-only')) await edits(context);
  } finally {
    rmdirSync(context);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  await runStudy({
    brief: readFileSync(new URL('./brief.md', import.meta.url), 'utf8'),
    board: nightLockBoard(),
    previewTimes: [0.8, 2.8, 4.4, 5.75, 6, 6.38, 8.4, 10.8],
    adapters: nightLockAdapters,
    oracle: nightLockOracle,
  });
}
