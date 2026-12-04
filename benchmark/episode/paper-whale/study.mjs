import { execFile, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createWriteStream, cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const directory = fileURLToPath(new URL('.', import.meta.url));
const repository = fileURLToPath(new URL('../../../', import.meta.url));
const models = ['gpt-6-luna', 'gpt-6.2-sol'];
const effort = 'medium';
const deadlineMs = 480_000;
const brief = readFileSync(join(directory, 'brief.md'), 'utf8');
const contracts = {
  nsl: 'Use NSL for the scene, timeline, animation, drawing, camera, contact and rendering. JavaScript may construct the serializable project object and vector assets. Read NSL-project.md in this directory. The runtime snapshot lives in src. Export named function makeProject() from submission/film.mjs. The editor will compile this project with compileProject(makeProject()) and render through its svg(t) method.',
  'svg-js': 'Use plain JavaScript with native SVG markup for the scene, timeline, animation, drawing, camera, contact and rendering. Export named function renderFrame(t) from submission/film.mjs, returning a complete 960 × 540 SVG string at time t in seconds. Use self-contained JavaScript and SVG, with loops and helpers as needed. Use no external animation or rendering libraries in the submission.',
};

const hash = data => createHash('sha256').update(data).digest('hex');

function prompt(arm) {
  return `${brief}\n\n${contracts[arm]}\n\nWrite all deliverable files under submission/. Use only local files supplied in this working directory. Work offline. Do not inspect other directories, sessions or prior examples. Write original art from scratch and devote time to visual refinement. You may run node draft.mjs locally to generate a contact sheet in preview.png and inspect it. Keep the source readable and use seeded procedural detail only where it supports the illustration. This is one authoring turn with a ${deadlineMs / 1000}-second wall limit. Save the working film early, then test and refine it. End with a short report of what you validated.`;
}

function preview(arm) {
  const adapter = arm === 'nsl'
    ? "import { compileProject } from './src/project.mjs';\nimport { makeProject } from './submission/film.mjs';\nconst scene = compileProject(makeProject());\nconst frame = t => scene.svg(t);"
    : "import { renderFrame as frame } from './submission/film.mjs';";
  return `import { Resvg } from '@resvg/resvg-js';
import { writeFileSync } from 'node:fs';
${adapter}
const times = [0.25, 1.25, 2, 2.75, 3.75, 5.5];
const panels = times.map((t, i) => {
  const png = new Resvg(frame(t), { fitTo: { mode: 'width', value: 480 } }).render().asPng();
  return '<image x="' + (i % 2 * 480) + '" y="' + (Math.floor(i / 2) * 270) + '" width="480" height="270" href="data:image/png;base64,' + png.toString('base64') + '"/>';
}).join('');
const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="810">' + panels + '</svg>';
writeFileSync('preview.png', new Resvg(svg).render().asPng());
console.log('Wrote preview.png. Panels (seconds):', times);
`;
}

function workspace(arm) {
  const cwd = mkdtempSync(join(tmpdir(), 'paper-whale-'));
  mkdirSync(join(cwd, 'submission'));
  mkdirSync(join(cwd, 'node_modules'));
  cpSync(join(repository, 'node_modules', '@resvg'), join(cwd, 'node_modules', '@resvg'), { recursive: true });
  if (arm === 'nsl') {
    cpSync(join(repository, 'src'), join(cwd, 'src'), { recursive: true });
    cpSync(join(repository, 'NSL-project.md'), join(cwd, 'NSL-project.md'));
  }
  writeFileSync(join(cwd, 'draft.mjs'), preview(arm));
  writeFileSync(join(cwd, 'prompt.txt'), prompt(arm));
  return cwd;
}

function runTurn(cwd, model, input, id) {
  const flags = ['exec', '--ignore-user-config', '--ignore-rules', '--ephemeral', '--skip-git-repo-check',
    '--disable', 'plugins', '-c', 'approval_policy="never"', '-c', 'memories.use_memories=false',
    '-s', 'workspace-write', '-m', model, '-c', `model_reasoning_effort="${effort}"`];
  if (process.platform === 'win32') flags.push('-c', 'windows.sandbox="unelevated"');
  flags.push('-C', cwd, '--json', '-');
  const start = Date.now();
  return new Promise(resolve => {
    const child = spawn('codex', flags, { cwd, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
    child.stdout.pipe(createWriteStream(join(cwd, 'events.jsonl')));
    child.stderr.pipe(createWriteStream(join(cwd, 'stderr.log')));
    let launchError, timedOut = false, unavailable = false, turnFailed = false;
    let malformedLines = 0, usage = null;
    const toolCalls = {};
    function checkModelError(message) {
      if (!unavailable && /(?:model.*(?:not supported|not available|does not exist|not found|unsupported)|unsupported model)/i.test(message)) {
        unavailable = true;
        console.error(id, 'requested model unavailable');
      }
    }
    const lines = createInterface({ input: child.stdout });
    lines.on('line', line => {
      if (!line.trim()) return;
      let event;
      try { event = JSON.parse(line); }
      catch { malformedLines++; return; }
      if (event.type === 'turn.completed') usage = event.usage;
      if (event.type === 'turn.failed') turnFailed = true;
      if (event.type === 'error' || event.type === 'turn.failed') checkModelError(JSON.stringify(event));
      if (event.type === 'item.completed' && !['reasoning', 'agent_message'].includes(event.item.type)) {
        toolCalls[event.item.type] = (toolCalls[event.item.type] ?? 0) + 1;
      }
    });
    child.stderr.setEncoding('utf8').on('data', checkModelError);
    child.stdin.on('error', () => {});
    child.stdin.end(input);
    child.on('spawn', () => console.log(id, 'started in', cwd));
    child.on('error', error => launchError = error.code);
    const timer = setTimeout(() => {
      timedOut = true;
      if (process.platform === 'win32' && child.pid) {
        execFile('taskkill.exe', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true }, error => {
          if (error) child.kill();
        });
      } else child.kill('SIGKILL');
    }, deadlineMs);
    child.on('close', (exitCode, signal) => {
      clearTimeout(timer);
      const end = Date.now();
      resolve({ startedAt: new Date(start).toISOString(), endedAt: new Date(end).toISOString(), elapsedMs: end - start,
        exitCode, signal, timedOut, launchError, unavailable, turnFailed, malformedLines, usage, toolCalls });
    });
  });
}

function sourceFiles(source, relative = '') {
  const files = [];
  for (const entry of readdirSync(join(source, relative), { withFileTypes: true })) {
    const path = relative ? `${relative}/${entry.name}` : entry.name;
    if (entry.isDirectory()) files.push(...sourceFiles(source, path));
    else if (entry.isFile() && /\.(?:mjs|js|json|svg)$/.test(entry.name)) files.push(path);
    else throw new Error(`Unexpected submission file type: ${path}`);
  }
  return files;
}

async function study({ model, arm, cwd, output }) {
  const id = `${model}/${arm}`;
  const input = readFileSync(join(cwd, 'prompt.txt'), 'utf8');
  const result = await runTurn(cwd, model, input, id);
  const receipt = { model, arm, effort, deadlineMs, briefSha256: hash(brief), promptSha256: hash(input), ...result };
  const source = join(cwd, 'submission');
  try {
    const files = sourceFiles(source);
    receipt.files = Object.fromEntries(files.map(path => [path, hash(readFileSync(join(source, path)))]));
    if (files.includes('film.mjs')) {
      const published = join(output, 'submission');
      cpSync(source, published, { recursive: true, errorOnExist: true, force: false });
    }
  } catch (error) {
    receipt.artifactError = error.message;
  }
  writeFileSync(join(output, 'study.json'), JSON.stringify(receipt, null, 2) + '\n', { flag: 'wx' });
  console.log(id, `${result.elapsedMs}ms`, result.usage?.output_tokens ?? 'no recorded usage', result.exitCode,
    result.timedOut ? 'timed out' : '', receipt.files?.['film.mjs'] ? 'film saved' : 'film missing');
  if (!receipt.files?.['film.mjs'] || receipt.artifactError || result.exitCode !== 0 || !result.usage) process.exitCode = 1;
}

const { values } = parseArgs({ options: { output: { type: 'string' } } });
if (!values.output) throw new Error('Usage: node study.mjs --output NEW_DIRECTORY');
const outputRoot = resolve(values.output);
mkdirSync(outputRoot);
const workspaces = models.flatMap(model => {
  mkdirSync(join(outputRoot, model));
  return Object.keys(contracts).map(arm => {
    const output = join(outputRoot, model, arm);
    mkdirSync(output);
    return { model, arm, output, cwd: workspace(arm) };
  });
});
const results = await Promise.allSettled(workspaces.map(study));
for (const result of results.filter(result => result.status === 'rejected')) console.error(result.reason);
if (results.some(result => result.status === 'rejected')) process.exitCode = 1;
