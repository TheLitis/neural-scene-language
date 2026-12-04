import { spawn } from 'node:child_process';
import { createWriteStream, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { finished } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { artifactTree, fileHash, hash } from './artifacts.mjs';

const directory = fileURLToPath(new URL('.', import.meta.url));
const repository = fileURLToPath(new URL('../../../', import.meta.url));
const model = 'gpt-6.2-sol';
const effort = 'high';
const arms = ['nsl', 'svg-js'];
const imageNames = ['contact.png', 'native.png', 'crop.png'];
const defaults = { touch: 1.65, open: 3.05, release: 3.45, lightDelay: 0.14, handleDx: 0, handleDy: 0 };
const writeJson = (path, data) => writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`, { flag: 'wx' });

function preview(arm) {
  const adapter = arm === 'nsl'
    ? `import { compileProject } from './src/project.mjs';
import { makeProject } from './submission/film.mjs';
const scene = compileProject(makeProject(${JSON.stringify(defaults)}));`
    : `import { createFilm } from './submission/film.mjs';
const scene = createFilm(${JSON.stringify(defaults)});`;
  return `import { Resvg } from '@resvg/resvg-js';
import { writeFileSync } from 'node:fs';
${adapter}

const [output, ...times] = process.argv.slice(2);
if (!output || !times.length || times.some(time => !Number.isFinite(Number(time)))) {
  throw new Error('Usage: node preview.mjs OUTPUT.png SECONDS [SECONDS ...]');
}
const frames = times.map(time => new Resvg(scene.svg(Number(time))).render());
if (frames.length === 1) {
  writeFileSync(output, frames[0].asPng());
} else {
  const width = 384;
  const height = 216;
  const columns = Math.min(3, frames.length);
  const panels = frames.map((frame, index) => {
    const x = index % columns * width;
    const y = Math.floor(index / columns) * height;
    const uri = 'data:image/png;base64,' + frame.asPng().toString('base64');
    return \`<image x="\${x}" y="\${y}" width="\${width}" height="\${height}" href="\${uri}"/>\`;
  }).join('');
  const sheet = \`<svg xmlns="http://www.w3.org/2000/svg" width="\${columns * width}" height="\${Math.ceil(frames.length / columns) * height}">\${panels}</svg>\`;
  writeFileSync(output, new Resvg(sheet).render().asPng());
}
console.log('Wrote', output, 'in time order:', times.join(', '));
`;
}

function authorPrompt(arm, stage, brief, contract) {
  const shared = `${brief.trim()}\n\n${contract.trim()}\n\nYour assigned arm is ${arm}. Follow only the implementation lane specified for your assigned arm. Work offline and use only files supplied in this working directory. Do not inspect other directories, sessions, prior examples, or reports. Put the complete deliverable under submission/. Use original art. The available local preview command is node preview.mjs OUTPUT.png SECONDS [SECONDS ...]. There is no authoring deadline.\n\n`;
  if (stage === 'draft') {
    return `${shared}Create your film from an empty submission. Begin with a rendered still or layout showing the key composition, then build and check a rough motion pass, then finish a complete working film. Inspect your own renders with the local tools as they are available. Save working source early and refine the artwork, motion, and clarity of the action. Supply an inspection crop of your choosing from the native 2.60-second frame as inspection-crop.json in the workspace root, with integer x, y, width, and height in 768 × 432 frame pixels, plus time: 2.6. Frame the keeper's face and pulling action for your visual revision. End with a short report of what you validated and any unresolved issues.\n`;
  }
  return `${shared}A complete draft is already in submission/. Three actual PNG images rendered from this draft accompany this prompt in order: whole-film contact sheet, native-resolution frame at 2.60 seconds, and a crop of that frame. The identical files are also under feedback/. Inspect the images before editing. Make concrete improvements in the face and expression, use of tone, clarity of materials, and full-body movement and readability of the pull and reaction. Diagnose these from the pixels and prioritize what would most improve the film. Preserve the named interfaces, timing relationships, story, and duration. Review the revised result using the local renderer. Save a complete working revision under submission/. End with a short report citing actual image observations, changes made, what you validated, and any unresolved issues.\n`;
}

function workspace(arm, brief, contract, previous, attachments) {
  const cwd = mkdtempSync(join(tmpdir(), 'glasshouse-author-'));
  mkdirSync(join(cwd, 'submission'));
  if (previous) cpSync(previous, join(cwd, 'submission'), { recursive: true });
  const resvg = join(repository, 'node_modules', '@resvg');
  cpSync(resvg, join(cwd, 'node_modules', '@resvg'), { recursive: true });
  if (arm === 'nsl') {
    cpSync(join(repository, 'src'), join(cwd, 'src'), { recursive: true });
    cpSync(join(repository, 'NSL-project.md'), join(cwd, 'NSL-project.md'));
  }
  if (attachments) {
    const feedback = join(cwd, 'feedback');
    mkdirSync(feedback);
    for (const name of imageNames) cpSync(join(attachments, name), join(feedback, name));
  }
  writeFileSync(join(cwd, 'brief.md'), brief);
  writeFileSync(join(cwd, 'contract.md'), contract);
  writeFileSync(join(cwd, 'preview.mjs'), preview(arm));
  return cwd;
}

async function codexTurn(cwd, input, attachments, attempt) {
  const flags = ['exec', '--ignore-user-config', '--ignore-rules', '--ephemeral', '--skip-git-repo-check',
    '--disable', 'plugins', '-c', 'approval_policy="never"', '-c', 'memories.use_memories=false',
    '-c', 'sandbox_workspace_write.network_access=false', '-s', 'workspace-write', '-m', model,
    '-c', `model_reasoning_effort="${effort}"`];
  if (process.platform === 'win32') flags.push('-c', 'windows.sandbox="unelevated"');
  flags.push('-C', cwd, '--json');
  for (const path of attachments) flags.push('--image', path);
  flags.push('--', '-');

  writeFileSync(join(attempt, 'prompt.txt'), input, { flag: 'wx' });
  writeJson(join(attempt, 'invocation.json'), { executable: 'codex', args: flags, cwd });
  const startedAt = new Date();
  const child = spawn('codex', flags, { cwd, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
  const eventsFile = createWriteStream(join(attempt, 'events.jsonl'), { flags: 'wx' });
  const stderrFile = createWriteStream(join(attempt, 'stderr.log'), { flags: 'wx' });
  child.stdout.pipe(eventsFile);
  child.stderr.pipe(stderrFile);
  const flushed = Promise.all([finished(eventsFile), finished(stderrFile)]);
  const completed = [];
  const toolCalls = {};
  let threadId, launchError, malformedLines = 0, turnFailed = false;
  const lines = createInterface({ input: child.stdout });
  lines.on('line', line => {
    if (!line.trim()) return;
    let event;
    try { event = JSON.parse(line); }
    catch { malformedLines++; return; }
    if (event.type === 'thread.started') threadId = event.thread_id;
    if (event.type === 'turn.completed') completed.push(event.usage);
    if (event.type === 'turn.failed') turnFailed = true;
    if (event.type === 'item.completed' && !['reasoning', 'agent_message'].includes(event.item.type)) {
      toolCalls[event.item.type] = (toolCalls[event.item.type] ?? 0) + 1;
    }
  });
  child.stdin.on('error', () => {});
  child.stdin.end(input);
  const status = await new Promise(resolve => {
    child.on('error', error => { launchError = error.message; });
    child.on('close', (exitCode, signal) => resolve({ exitCode, signal }));
  });
  const endedAt = new Date();
  await flushed;
  return { startedAt, endedAt, elapsedMs: endedAt - startedAt, ...status, launchError, threadId,
    turnFailed, malformedLines, completedTurns: completed.length, usage: completed[0] ?? null, toolCalls };
}

function renderFeedback(arm, source, output, crop) {
  const args = [join(directory, 'media.mjs'), '--arm', arm, '--source', source, '--output', output, '--crop', crop];
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, args, { cwd: repository, windowsHide: true, stdio: 'inherit' });
    child.on('error', reject);
    child.on('close', code => code === 0 ? resolve() : reject(new Error(`${arm} feedback render exited ${code}`)));
  });
}

function retryableTransport(attempt, result) {
  if (result.completedTurns || result.toolCalls.command_execution || result.toolCalls.file_change) return false;
  const evidence = readFileSync(join(attempt, 'stderr.log'), 'utf8') + readFileSync(join(attempt, 'events.jsonl'), 'utf8');
  return /(?:connection reset|stream disconnected|temporarily unavailable|timed? out|\b(?:429|502|503|504)\b)/i.test(evidence);
}

async function runStage({ arm, stage, output, brief, contract, previous, feedback }) {
  mkdirSync(output);
  const input = authorPrompt(arm, stage, brief, contract);
  const attempts = [];
  const priorFiles = previous ? artifactTree(previous) : [];
  const attachments = feedback ? imageNames.map(name => ({ path: `feedback/${name}`, sha256: fileHash(join(feedback, name)) })) : [];
  const context = { model, arm, stage, effort, deadlineMs: null, briefSha256: hash(brief), contractSha256: hash(contract),
    promptSha256: hash(input), starterFiles: priorFiles, attachments };
  for (const attemptNumber of [1, 2]) {
    const attemptName = `attempt-${attemptNumber}`;
    const attempt = join(output, attemptName);
    mkdirSync(attempt);
    const cwd = workspace(arm, brief, contract, previous, feedback);
    const imagePaths = attachments.map(attachment => join(cwd, attachment.path));
    console.log(`${arm}/${stage} ${attemptName} started`);
    const result = await codexTurn(cwd, input, imagePaths, attempt);
    const source = join(cwd, 'submission');
    const files = artifactTree(source);
    const film = files.find(file => file.path === 'film.mjs');
    const passed = result.exitCode === 0 && !result.turnFailed && result.completedTurns === 1 && !!result.usage && !!film;
    const receipt = { ...context, attemptNumber, ...result, receivedSubmission: files, passed,
      retryableTransport: !passed && retryableTransport(attempt, result), eventsSha256: fileHash(join(attempt, 'events.jsonl')),
      stderrSha256: fileHash(join(attempt, 'stderr.log')) };
    writeJson(join(attempt, 'receipt.json'), receipt);
    attempts.push({ path: `${attemptName}/receipt.json`, sha256: fileHash(join(attempt, 'receipt.json')), passed });
    if (passed) {
      if (stage === 'draft') {
        const crop = join(cwd, 'inspection-crop.json');
        if (existsSync(crop)) cpSync(crop, join(output, 'inspection-crop.json'));
      }
      const incoming = join(output, '.pending-submission');
      cpSync(source, incoming, { recursive: true, errorOnExist: true, force: false });
      if (JSON.stringify(artifactTree(incoming)) !== JSON.stringify(files)) throw new Error('Frozen source does not match the candidate');
      renameSync(incoming, join(output, 'submission'));
      const frozen = { ...receipt, attempts, files, filmSha256: film.sha256, sourceTreeSha256: hash(JSON.stringify(files)) };
      writeJson(join(output, 'receipt.json'), frozen);
      console.log(`${arm}/${stage} submission frozen`);
      return;
    }
    if (!receipt.retryableTransport) break;
  }
  writeJson(join(output, 'receipt.json'), { ...context, attempts, passed: false });
  throw new Error(`${arm}/${stage} did not complete with usage and a film entry point`);
}

async function verifyFrozen(stage) {
  const receipt = JSON.parse(readFileSync(join(stage, 'receipt.json'), 'utf8'));
  const submission = join(stage, 'submission');
  if (!receipt.passed || hash(JSON.stringify(artifactTree(submission))) !== receipt.sourceTreeSha256) {
    throw new Error(`Source differs from frozen receipt: ${stage}`);
  }
  return submission;
}

async function runArm({ arm, stage, output, brief, contract }) {
  const draft = join(output, 'draft');
  const final = join(output, 'final');
  if (stage !== 'review') await runStage({ arm, stage: 'draft', output: draft, brief, contract });
  if (stage === 'draft') return;
  const previous = await verifyFrozen(draft);
  const feedback = join(draft, 'feedback');
  if (!existsSync(feedback)) {
    const request = join(draft, 'inspection-crop.json');
    const fallback = join(draft, 'default-crop.json');
    if (!existsSync(request) && !existsSync(fallback)) writeJson(fallback, { time: 2.6, x: 96, y: 54, width: 576, height: 324 });
    await renderFeedback(arm, join(previous, 'film.mjs'), feedback, existsSync(request) ? request : fallback);
  }
  await runStage({ arm, stage: 'review', output: final, brief, contract, previous, feedback });
  await verifyFrozen(final);
}

const { values } = parseArgs({ options: { output: { type: 'string' }, stage: { type: 'string', default: 'all' } } });
if (!values.output || !['all', 'draft', 'review'].includes(values.stage)) {
  throw new Error('Usage: node author.mjs --output DIRECTORY [--stage all|draft|review]');
}
const brief = readFileSync(join(directory, 'brief.md'), 'utf8');
const contract = readFileSync(join(directory, 'contract.md'), 'utf8');
const runs = join(resolve(values.output), 'runs');
mkdirSync(runs, { recursive: true });
const results = await Promise.allSettled(arms.map(arm => {
  const output = join(runs, arm);
  mkdirSync(output, { recursive: true });
  return runArm({ arm, stage: values.stage, output, brief, contract });
}));
for (const result of results) {
  if (result.status === 'rejected') {
    console.error(result.reason);
    process.exitCode = 1;
  }
}
