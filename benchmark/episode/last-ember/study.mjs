import { execFile, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { effort, model } from '../../model-defaults.mjs';

const directory = fileURLToPath(new URL('.', import.meta.url));
const repository = fileURLToPath(new URL('../../../', import.meta.url));
const deadlineMs = 300_000;
const outputTokenBudget = 12_000;
const brief = readFileSync(join(directory, 'brief.md'), 'utf8');
const contracts = {
  nsl: `Use NSL's project profile for the scene, timeline, animation, drawing, camera, contact and rendering; JavaScript may construct the serializable project object and vector assets. Read NSL-project.md in this directory. The runtime snapshot lives in src. Export named function makeProject(release = 3.25) from submission/film.mjs. Use project event release, actor character with world anchors grasp and boot, actor ember with anchor point, and actor lantern with anchor seat. On character's hand layer use named drawing substitutions in addition to animated poses. Declaration: drawings: { closed: { shapes: [...] }, open: { shapes: [...] } } on the layer (base shapes still supported). Pose channel parts.hand.drawing selects the named drawing as a discrete value: for example { 'parts.hand.drawing': 'open' } in a pose. The name 'default' reselects base shapes. The editor will compile this project using the runtime, so use the native mechanisms and include any required timing conditions.`,
  'svg-js': `Use plain JavaScript with native SVG markup for the scene, timeline, animation, drawing, camera, contact and rendering. Export named function renderFrame(t, release = 3.25) from submission/film.mjs, returning a complete 1280 × 720 SVG string at time t in seconds. Also export named function sample(t, release = 3.25), returning { grasp, boot, ember, seat } with each value { x, y } in consistent world coordinates. Use the same positions and logic to render the frame. Implement any needed event constraints, interpolation or attachment in your own JavaScript. Named drawing substitutions on the hand should preserve the connection between the grasp anchor and the visible fingers. Use no external animation or rendering libraries in the submission.`,
};

function prompt(arm, stage, recovery) {
  const task = stage === 'build'
    ? 'Create the complete film. Start with an empty submission directory. Show the default release at 3.25 seconds.'
    : recovery
      ? 'The first turn did not finish a usable film. Finish the film first, then check the production retake at 3.875 seconds with the release parameter. Preserve the default 3.25-second version and confirm the impossible 5-second cue is rejected.'
    : 'Review your existing film in submission/ and make a production retake. Move the release 15 frames later to 3.875 seconds using the release parameter. Preserve the existing design and the default 3.25-second version. Make any necessary in-scope adjustments so the delayed action reads as well, and confirm the impossible 5-second cue is rejected. Keep the existing function contracts. Leave your final source in submission/.';
  return `${task}\n\n${brief}\n\n${contracts[arm]}\n\nWrite all deliverable files under submission/. Use only local files supplied in this working directory. Work offline. Do not inspect other directories, sessions or prior examples. Write original art from scratch and devote time to visual refinement. You may run node draft.mjs [release] locally to generate one preview sheet in preview.png. Keep the source readable and use seeded procedural detail only where it supports the illustration. The time limit is ${deadlineMs / 1000} seconds and measured model output, including reasoning and tool payloads, should stay under ${outputTokenBudget} tokens. Save the working film early, then test and refine it. End with a short report of what you validated.`;
}

function preview(arm) {
  const adapter = arm === 'nsl'
    ? `import { compileProject } from './src/project.mjs';\nimport { makeProject } from './submission/film.mjs';\nconst scene = compileProject(makeProject(release));\nconst frame = t => scene.svg(t);`
    : `import { renderFrame, sample } from './submission/film.mjs';\nconst frame = t => renderFrame(t, release);\nsample(release, release);`;
  return `import { Resvg } from '@resvg/resvg-js';
import { writeFileSync } from 'node:fs';
const release = Number(process.argv[2] ?? 3.25);
${adapter}
const times = [0.2, 1.65, release - 1 / 24, release + 1 / 24, release + 0.5, 5.65];
const panels = times.map((t, i) => {
  const png = new Resvg(frame(t), { fitTo: { mode: 'width', value: 480 } }).render().asPng();
  return '<image x="' + (i % 2 * 480) + '" y="' + (Math.floor(i / 2) * 270) + '" width="480" height="270" href="data:image/png;base64,' + png.toString('base64') + '"/>';
}).join('');
const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="810">' + panels + '</svg>';
writeFileSync('preview.png', new Resvg(svg).render().asPng());
console.log('Wrote preview.png. Panels (seconds):', times);
`;
}

function workspace(arm, stage, predecessor, recovery) {
  const cwd = mkdtempSync(join(tmpdir(), 'last-ember-'));
  if (predecessor) cpSync(join(predecessor, 'submission'), join(cwd, 'submission'), { recursive: true });
  else mkdirSync(join(cwd, 'submission'));
  mkdirSync(join(cwd, 'node_modules'));
  cpSync(join(repository, 'node_modules', '@resvg'), join(cwd, 'node_modules', '@resvg'), { recursive: true });
  if (arm === 'nsl') {
    const runtime = predecessor ?? repository;
    cpSync(join(runtime, 'src'), join(cwd, 'src'), { recursive: true });
    cpSync(join(runtime, 'NSL-project.md'), join(cwd, 'NSL-project.md'));
  }
  writeFileSync(join(cwd, 'draft.mjs'), preview(arm));
  writeFileSync(join(cwd, 'prompt.txt'), prompt(arm, stage, recovery));
  return cwd;
}

function runTurn(cwd, input) {
  const flags = ['exec', '--ignore-user-config', '--ignore-rules', '--ephemeral', '--skip-git-repo-check',
    '--disable', 'plugins', '-c', 'approval_policy="never"', '-c', 'memories.use_memories=false',
    '-s', 'workspace-write', '-m', model, '-c', `model_reasoning_effort="${effort}"`];
  if (process.platform === 'win32') flags.push('-c', 'windows.sandbox="unelevated"');
  flags.push('-C', cwd, '--json', '-');
  const start = Date.now();
  return new Promise(resolve => {
    const child = spawn('codex', flags, { cwd, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
    let stdout = '', stderr = '', launchError, timedOut = false;
    child.stdout.setEncoding('utf8').on('data', chunk => stdout += chunk);
    child.stderr.setEncoding('utf8').on('data', chunk => stderr += chunk);
    child.stdin.on('error', () => {});
    child.stdin.end(input);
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
      writeFileSync(join(cwd, 'events.jsonl'), stdout);
      writeFileSync(join(cwd, 'stderr.log'), stderr);
      let malformedLines = 0;
      const events = stdout.trim().split(/\r?\n/).filter(Boolean).flatMap(line => {
        try { return [JSON.parse(line)]; }
        catch { malformedLines++; return []; }
      });
      const usage = events.find(x => x.type === 'turn.completed')?.usage ?? null;
      const tools = {};
      for (const { item } of events.filter(x => x.type === 'item.completed')) {
        if (['reasoning', 'agent_message'].includes(item.type)) continue;
        tools[item.type] = (tools[item.type] ?? 0) + 1;
      }
      resolve({ elapsedMs: Date.now() - start, exitCode, signal, timedOut, launchError,
        malformedLines, usage, withinBudget: usage ? usage.output_tokens <= outputTokenBudget : null, tools });
    });
  });
}

const hash = data => createHash('sha256').update(data).digest('hex');

function files(cwd) {
  const source = join(cwd, 'submission');
  const listing = readdirSync(source, { withFileTypes: true });
  if (listing.some(file => !file.isFile() || !/^[\w.-]+\.(?:mjs|js|json|svg)$/.test(file.name))) {
    throw new Error('Expected only JavaScript, JSON or SVG source files inside submission/');
  }
  return Object.fromEntries(listing.map(file => [file.name, hash(readFileSync(join(source, file.name)))]));
}

async function study(arm, outputRoot, continueRetake) {
  const output = join(outputRoot, arm);
  const receiptPath = join(output, 'study.json');
  const receipt = continueRetake ? JSON.parse(readFileSync(receiptPath, 'utf8'))
    : { model, effort, deadlineMs, outputTokenBudget, briefSha256: hash(brief), turns: [] };
  if (continueRetake) {
    if (receipt.turns.length !== 1 || receipt.turns[0].stage !== 'build' || receipt.turns[0].files?.['film.mjs'] ||
        receipt.model !== model || receipt.effort !== effort || receipt.deadlineMs !== deadlineMs ||
        receipt.outputTokenBudget !== outputTokenBudget || receipt.briefSha256 !== hash(brief)) {
      throw new Error('Can only continue a recorded build with the same protocol and no film entry point');
    }
  } else mkdirSync(output);
  let base;
  let published = [];
  for (const stage of (continueRetake ? ['retake'] : ['build', 'retake'])) {
    const recovery = stage === 'retake' && !receipt.turns[0].files?.['film.mjs'];
    const cwd = workspace(arm, stage, base, recovery);
    const input = readFileSync(join(cwd, 'prompt.txt'), 'utf8');
    console.log(arm, stage, 'started in', cwd);
    const result = await runTurn(cwd, input);
    const turn = { stage, ...(recovery && { recovery: true }), promptSha256: hash(input), ...result };
    receipt.turns.push(turn);
    try { turn.files = files(cwd); }
    catch (error) { turn.artifactError = error.message; }
    writeFileSync(receiptPath, JSON.stringify(receipt, null, 2) + '\n');
    console.log(arm, stage, `${result.elapsedMs}ms`, result.usage?.output_tokens ?? 'no recorded usage', result.exitCode);
    if (!turn.files?.['film.mjs'] && stage === 'retake') {
      throw new Error(`${arm} ${stage} produced no usable film.mjs; see ${cwd}`);
    }
    base = turn.files ? cwd : undefined;
    if (!turn.files?.['film.mjs']) continue;
    for (const name of Object.keys(turn.files)) cpSync(join(cwd, 'submission', name), join(output, name));
    for (const name of published.filter(name => !Object.hasOwn(turn.files, name))) unlinkSync(join(output, name));
    published = Object.keys(turn.files);
  }
}

const { values, positionals: requested } = parseArgs({
  options: { output: { type: 'string' }, 'continue-retake': { type: 'boolean' } }, allowPositionals: true,
});
const arms = requested.length ? requested : Object.keys(contracts);
if (arms.some(arm => !Object.hasOwn(contracts, arm)) || new Set(arms).size !== arms.length ||
    (values['continue-retake'] && arms.length !== 1)) {
  throw new Error('Usage: node study.mjs [--output DIRECTORY] [nsl|svg-js]');
}
const outputRoot = values.output === undefined ? directory : resolve(values.output);
mkdirSync(outputRoot, { recursive: true });
const results = await Promise.allSettled(arms.map(arm => study(arm, outputRoot, values['continue-retake'])));
for (const result of results.filter(result => result.status === 'rejected')) console.error(result.reason);
if (results.some(result => result.status === 'rejected')) process.exitCode = 1;
