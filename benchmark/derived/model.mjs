import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { setTimeout as wait } from 'node:timers/promises';
import { model, effort } from '../calibration/model.mjs';

const responseSchema = fileURLToPath(new URL('./response.schema.json', import.meta.url));
export { model, effort };

function request(prompt, cwd) {
  return new Promise((resolve, reject) => {
    const process = spawn('codex', ['exec', '--ignore-user-config', '--ephemeral', '--skip-git-repo-check',
      '-s', 'read-only', '-m', model, '-c', `model_reasoning_effort="${effort}"`,
      '--output-schema', responseSchema, '-C', cwd, '--json', '-'], {
      cwd, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'], timeout: 240_000,
    });
    let stdout = '', stderr = '';
    process.stdout.setEncoding('utf8').on('data', chunk => { stdout += chunk; });
    process.stderr.setEncoding('utf8').on('data', chunk => { stderr += chunk; });
    process.once('error', reject);
    process.once('close', code => {
      try {
        const events = stdout.trim().split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line));
        const done = events.find(x => x.type === 'turn.completed');
        const items = events.filter(x => x.type === 'item.completed').map(x => x.item);
        const reply = items.filter(x => x.type === 'agent_message' && typeof x.text === 'string').at(-1)?.text;
        if (code !== 0 || !done) {
          const issue = events.find(x => x.type === 'turn.failed')?.error?.message
            ?? events.find(x => x.type === 'error')?.message ?? stderr.trim().slice(-800);
          const error = new Error(issue || `Codex CLI exited with ${code}`);
          error.firstReplyReceived = reply !== undefined;
          throw error;
        }
        resolve({
          answer: reply ?? '',
          usage: done.usage,
          tools: items.filter(x => !['agent_message', 'reasoning'].includes(x.type)).map(x => x.type),
        });
      } catch (error) { reject(error); }
    });
    process.stdin.on('error', () => {});
    process.stdin.end(prompt, 'utf8');
  });
}

export async function askStructured(prompt, cwd) {
  const infrastructure = [];
  for (let i = 0; i < 3; i++) {
    try { return { ...await request(prompt, cwd), infrastructure }; }
    catch (error) {
      infrastructure.push(error.message);
      if (error.firstReplyReceived || i === 2) return { infrastructure, unavailable: true };
      await wait(1000 * (i + 1));
    }
  }
}
