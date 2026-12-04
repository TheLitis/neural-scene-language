import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { effort, model } from '../model-defaults.mjs';
import { cases } from './cases.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const docs = {
  nsl: `Write a complete NSL 0.1 scene, one statement per line. Start with:
nsl 0.1
scene 320 180 duration 3 fps 20 bg #RRGGBB
Shapes paint in declaration order. circle id r=N x=N y=N fill=#RRGGBB (center); rect id w=N h=N x=N y=N fill=#RRGGBB (top left); path id d="M x y L x y C x1 y1 x2 y2 x y Z" x=N y=N fill=#RRGGBB. Path coordinates are local decimal literals, absolute M/L/C commands each explicit, with Z for each subpath. x,y default to zero. Numeric shape fields can instead come from a bind or track by OMITTING the field from the declaration. Each property has exactly one source. Declarations accept decimal literals only (colors always literal); expressions are separate. track obj.prop = time:value -> time:value -> ... with strictly increasing times in [0,3]; linear interpolation, endpoints held. Times and values of keys must be constant expressions. bind obj.prop = expr. let name = expr. event name = constant_time_expr. Arithmetic + - * /, parentheses, sin and cos in radians, dot property references. Circle and rect also have left/right/top/bottom. place a on b computes a.y to rest on rect b. require covered(a,b) at time checks circle/rect a fully covered by later rect b. Forward references allowed, cycles invalid. Names unique and case sensitive; ids may not be keywords or sin/cos. No loops, groups, rotations, or local clock variable. A time signal may use a tracked numeric property. Offscreen helper shapes are allowed. Simple flat fills. Return NSL only.`,
  svg: 'Write a complete self-contained SVG root with width="320" height="180" and native SVG/SMIL animation. Groups, defs, use and animateTransform allowed. No JS or external assets. The host pauses the SVG timeline and seeks to seconds t with setCurrentTime(t), including t=3. Preserve the final pose at t=3. Return only SVG.',
  gsap: 'Write plain JavaScript function build(svg, gsap) where svg is an empty 320x180 SVG DOM element and gsap is GSAP 3. Build the art inside svg, return a paused GSAP timeline. The host seeks with timeline.time(t,false) in seconds from 0 to 3 inclusive. Draw the background as part of the art. No external assets, modules or HTML wrappers. Return only the function and any helper code.',
  canvas: 'Write plain JavaScript function draw(ctx,t) where ctx is a fresh/reset CanvasRenderingContext2D for a 320x180 canvas, t is absolute time in seconds from 0 to 3 inclusive. Paint the entire frame on every call, including the background. No external assets, modules or HTML wrappers. Return only the function and any helper code.',
  d3: 'Write plain JavaScript function draw(svg,d3,t) where svg is an empty 320x180 SVG DOM element, d3 is D3 v7, t is absolute time in seconds from 0 to 3 inclusive. Populate the empty root for this instant using D3, including the background. No live transitions, external assets, modules or HTML wrappers. Return only the function and any helper code.',
};
const rules = 'This is a single-response offline graphics benchmark. Do not use any tools, files or network. Return the requested source or edit directly without commentary or Markdown. Use concise readable code. All motion is deterministic and must be seekable.';

function promptFor(task, method, base) {
  const prompt = [rules, docs[method], 'ORIGINAL BRIEF', task.brief];
  if (base !== undefined) prompt.push('YOUR ORIGINAL SOURCE', base, 'EDIT REQUEST', task.edit,
    'Return only a JSON object {"replace":[["exact unique old substring","new substring"],...]} for compact edits. Each replacement is applied once, in order, and its old text must occur exactly once at that step. Alternatively return the entire updated source starting with a line containing only FULL. Both forms are equally valid.');
  return prompt.join('\n\n');
}

function stripFence(text) {
  const trimmed = text.trim();
  return /^\x60{3}[^\n]*\n([\s\S]*)\n\x60{3}$/.exec(trimmed)?.[1] ?? trimmed;
}

function patch(base, answer) {
  if (answer.startsWith('FULL\n')) return stripFence(answer.slice(5));
  const { replace } = JSON.parse(answer);
  if (!Array.isArray(replace)) throw new Error('Expected replace array');
  for (const pair of replace) {
    if (!Array.isArray(pair) || pair.length !== 2 || !pair.every(x => typeof x === 'string') || !pair[0]) {
      throw new Error('Expected non-empty old substring and string replacement');
    }
    const [old, value] = pair, pos = base.indexOf(old);
    if (pos < 0 || base.indexOf(old, pos + 1) >= 0) throw new Error('Missing or ambiguous edit: ' + old.slice(0, 100));
    base = base.slice(0, pos) + value + base.slice(pos + old.length);
  }
  return base;
}

function request(prompt, cwd) {
  return new Promise((resolve, reject) => {
    const child = spawn('codex', ['exec', '--ignore-user-config', '--ephemeral', '--skip-git-repo-check',
      '-s', 'read-only', '-m', model, '-c', `model_reasoning_effort="${effort}"`, '-C', cwd, '--json', '-'],
      { cwd, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
    let stdout = '', stderr = '';
    child.stdout.setEncoding('utf8').on('data', chunk => stdout += chunk);
    child.stderr.setEncoding('utf8').on('data', chunk => stderr += chunk);
    child.on('error', reject);
    child.on('close', code => {
      try {
        const events = stdout.trim().split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line));
        const done = events.find(x => x.type === 'turn.completed');
        if (code !== 0 || !done) throw new Error(JSON.stringify(events.find(x => x.type === 'error') ?? stderr.slice(-400)));
        const items = events.filter(x => x.type === 'item.completed').map(x => x.item);
        const message = items.filter(x => x.type === 'agent_message').at(-1)?.text;
        if (typeof message !== 'string') throw new Error('Missing assistant message');
        resolve({ answer: message, usage: done.usage,
          tools: items.filter(x => !['agent_message','reasoning'].includes(x.type)).map(x => x.type) });
      } catch (error) { reject(error); }
    });
    child.stdin.on('error', () => {});
    child.stdin.end(prompt, 'utf8');
  });
}

async function generate(task, method, cwd) {
  const dir = join(root, 'runs', task.id, method);
  mkdirSync(dir, { recursive: true });
  let base;
  for (const stage of ['base', 'edited']) {
    const artifact = join(dir, stage + '.txt'), receipt = join(dir, stage + '.usage.json');
    if (existsSync(receipt)) {
      const previous = JSON.parse(readFileSync(receipt, 'utf8'));
      if (previous.model !== model || previous.effort !== effort) {
        throw new Error(`The receipt at ${receipt} uses a different model or reasoning setting. Use a separate checkout with an empty runs directory.`);
      }
      if (!existsSync(artifact)) return;
      if (stage === 'base') base = readFileSync(artifact, 'utf8');
      continue;
    }
    const prompt = promptFor(task, method, base);
    const start = Date.now();
    const { answer, usage, tools } = await request(prompt, cwd);
    const metadata = { model, effort, promptSha256: createHash('sha256').update(prompt).digest('hex'),
      elapsedMs: Date.now() - start, usage, tools };
    const clean = stripFence(answer.replaceAll('\r\n', '\n'));
    if (stage === 'edited' || clean !== answer.trim()) writeFileSync(join(dir, stage + '.reply.txt'), answer);
    try {
      if (tools.length) throw new Error('Tool call outside generation protocol');
      const source = stage === 'base' ? clean : patch(base, clean);
      writeFileSync(artifact, source);
      if (stage === 'base') base = source;
    } catch (error) { metadata.error = error.message; }
    writeFileSync(receipt, JSON.stringify(metadata, null, 2) + '\n');
    console.log(task.id, method, stage, usage.input_tokens, usage.output_tokens, metadata.error ?? 'ok');
    if (metadata.error) break;
  }
}

const jobs = cases.flatMap((task, i) => {
  const methods = Object.keys(docs);
  return methods.map((_, j) => [task, methods[(i + j) % methods.length]]);
});
const cwd = mkdtempSync(join(tmpdir(), 'nsl-pilot-'));
const errors = [];
try {
  await Promise.all(Array.from({ length: 5 }, async () => {
    while (jobs.length) {
      const [task, method] = jobs.shift();
      try { await generate(task, method, cwd); }
      catch (error) { errors.push([task.id, method, error.message]); console.error(task.id, method, error.message); }
    }
  }));
} finally { rmSync(cwd, { force: true, recursive: true }); }
if (errors.length) process.exitCode = 1;
