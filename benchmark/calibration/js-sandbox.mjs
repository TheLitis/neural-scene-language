import { readFileSync } from 'node:fs';
import { types } from 'node:util';
import { createContext, Script } from 'node:vm';

// Keep all values and callbacks inside the context. The caller receives a
// JSON string from a short-lived process with a time and memory limit.
const prelude = `(() => {
  'use strict';
  const calls = [];
  const stringify = JSON.stringify;
  const ErrorType = Error;
  const lineOf = stack => Number(/submission\\.js:(\\d+):\\d+/.exec(stack)?.[1]) || 1;
  const api = Object.freeze(Object.fromEntries(
    ['scene', 'circle', 'rect', 'path', 'segment', 'glow', 'bind', 'track', 'value', 'event',
      'place', 'attach', 'covered', 'coveredDuring', 'gap']
      .map(command => [command, (...args) => {
        if (calls.length >= 4096) throw new ErrorType('Too many scene declarations');
        calls[calls.length] = {command, args, line: lineOf(new ErrorType().stack)};
      }])
  ));
  try {
    const run = () => {
`;
const tail = `
      return build(api);
    };
    if (run() !== undefined) throw new ErrorType('build must declare the scene synchronously and return nothing');
    return stringify({calls});
  } catch (error) {
    return stringify({error: String(error?.message ?? error), line: lineOf(error?.stack)});
  }
})()`;

try {
  const source = readFileSync(0, 'utf8');
  const context = createContext(Object.create(null), {
    codeGeneration: { strings: false, wasm: false },
    microtaskMode: 'afterEvaluate',
  });
  const script = new Script(prelude + source + tail, {
    filename: 'submission.js',
    lineOffset: 1 - prelude.split('\n').length,
  });
  process.stdout.write(script.runInContext(context, { timeout: 500 }));
} catch (error) {
  const message = types.isNativeError(error) ? error.message : 'JavaScript execution failed';
  process.stdout.write(JSON.stringify({ error: message, line: 1 }));
}
