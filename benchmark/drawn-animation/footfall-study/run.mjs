import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { effort, methods, models, outputLimit, prompt } from './protocol.mjs';

const hash = text => createHash('sha256').update(text).digest('hex');
const json = (file, value) => writeFileSync(file, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
const protocolHash = hash(readFileSync(new URL('./protocol.mjs', import.meta.url), 'utf8').replaceAll('\r\n', '\n'));

async function author(model, method, cwd, directory) {
  const input = prompt(method);
  const flags = ['exec', '--ignore-user-config', '--ignore-rules', '--ephemeral', '--skip-git-repo-check',
    '--disable', 'plugins', '--disable', 'shell_tool', '--disable', 'apply_patch_freeform',
    '--disable', 'multi_agent', '--disable', 'sleep_tool', '-c', 'approval_policy="never"',
    '-c', 'memories.use_memories=false', '-c', 'web_search="disabled"', '-s', 'read-only',
    '-m', model, '-c', `model_reasoning_effort="${effort}"`];
  if (process.platform === 'win32') flags.push('-c', 'windows.sandbox="unelevated"');
  flags.push('-C', cwd, '--json', '-');
  writeFileSync(join(directory, 'prompt.txt'), input, { flag: 'wx' });
  const started = Date.now();
  const { stdout, stderr, exitCode, launchError } = await new Promise(finish => {
    const child = spawn('codex', flags, { cwd, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
    let stdout = '', stderr = '', launchError;
    child.stdout.setEncoding('utf8').on('data', data => { stdout += data; });
    child.stderr.setEncoding('utf8').on('data', data => { stderr += data; });
    child.once('error', error => { launchError = error.message; });
    child.once('close', exitCode => finish({ stdout, stderr, exitCode, launchError }));
    child.stdin.on('error', () => {});
    child.stdin.end(input, 'utf8');
  });
  const events = stdout.split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line));
  const items = events.filter(event => event.type === 'item.completed').map(event => event.item);
  const reply = items.filter(item => item.type === 'agent_message' && typeof item.text === 'string').at(-1)?.text;
  const tools = items.filter(item => !['reasoning', 'agent_message'].includes(item.type)).map(item => item.type);
  const usage = events.find(event => event.type === 'turn.completed')?.usage;
  const done = exitCode === 0 && usage && reply;
  const error = done ? undefined : launchError
    ?? events.find(event => event.type === 'turn.failed')?.error?.message
    ?? events.find(event => event.type === 'error')?.message
    ?? (stderr.trim().slice(-600) || `Codex exit ${exitCode}`);
  const source = reply?.trim().replaceAll('\r\n', '\n');
  const extracted = /^\x60\x60\x60[^\n]*\n([\s\S]*)\n\x60\x60\x60$/.exec(source)?.[1] ?? source;
  if (reply) writeFileSync(join(directory, 'reply.txt'), reply, { flag: 'wx' });
  if (extracted) writeFileSync(join(directory, 'source.txt'), extracted, { flag: 'wx' });
  json(join(directory, 'receipt.json'), {
    model, method, effort, authorDeadlineMs: null, acceptanceOutputTokens: outputLimit,
    protocolSha256: protocolHash, promptSha256: hash(input), sourceSha256: extracted && hash(extracted),
    startedAt: new Date(started).toISOString(), elapsedMs: Date.now() - started, exitCode, usage, tools, error,
  });
  console.log(`${model}/${method}: ${error ?? (usage.output_tokens + ' output tokens')}`);
  if (error || tools.length) process.exitCode = 1;
}

const output = resolve(process.argv[2] ?? '');
if (!process.argv[2]) throw new Error('Provide a new receipt directory');
mkdirSync(output);
const context = mkdtempSync(join(tmpdir(), 'graphlang-footfall-author-'));
try {
  const jobs = models.flatMap(model => Object.keys(methods).map(method => {
    const directory = join(output, model, method);
    mkdirSync(directory, { recursive: true });
    console.log(`${model}/${method}: started`);
    return author(model, method, context, directory);
  }));
  for (const result of await Promise.allSettled(jobs)) {
    if (result.status === 'rejected') {
      console.error(result.reason);
      process.exitCode = 1;
    }
  }
} finally {
  rmdirSync(context);
}
