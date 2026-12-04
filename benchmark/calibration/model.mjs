import { spawn } from 'node:child_process';
import { effort, model } from '../model-defaults.mjs';

export { effort, model };

export function askModel(prompt, cwd) {
  return new Promise((resolve, reject) => {
    const child = spawn('codex', ['exec', '--ignore-user-config', '--ephemeral', '--skip-git-repo-check',
      '-s', 'read-only', '-m', model, '-c', `model_reasoning_effort="${effort}"`, '-C', cwd, '--json', '-'], {
      cwd, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'], timeout: 180_000,
    });
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8').on('data', chunk => { stdout += chunk; });
    child.stderr.setEncoding('utf8').on('data', chunk => { stderr += chunk; });
    child.once('error', reject);
    child.once('close', code => {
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
      } catch (error) {
        reject(error);
      }
    });
    child.stdin.on('error', () => {});
    child.stdin.end(prompt, 'utf8');
  });
}
