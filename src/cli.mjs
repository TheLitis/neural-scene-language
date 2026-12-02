import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { compile } from './compiler.mjs';
import { exportScene } from './export.mjs';
import { compareSvg, renderSvg } from './render.mjs';

const usage = `node src/cli.mjs check SCENE [--edit "set id.prop = value"]
node src/cli.mjs render SCENE OUTPUT [--time SECONDS] [--scale FACTOR] [--edit "set ..."]
node src/cli.mjs compare SCENE OUTPUT --edit "set ..." [--time SECONDS] [--scale FACTOR]

OUTPUT: .svg/.png (one frame), .gif/.mp4 (animation via FFmpeg).
Multiple --edit commands form one atomic patch.`;

function run() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      help: { type: 'boolean', short: 'h' },
      edit: { type: 'string', multiple: true },
      time: { type: 'string' },
      scale: { type: 'string' },
    },
  });
  if (values.help) return console.log(usage);
  const [action, file, output] = positionals;
  const checking = action === 'check';
  if (!['check', 'render', 'compare'].includes(action) || positionals.length !== (checking ? 2 : 3)) {
    throw new Error(usage);
  }
  if (checking && (values.time !== undefined || values.scale !== undefined)) {
    throw new Error('--time and --scale apply to rendering');
  }
  if (action === 'compare' && !values.edit?.length) throw new Error('compare requires --edit');
  const text = readFileSync(file);
  const scene = compile(text);
  const original = action === 'compare' ? compile(text) : undefined;
  if (values.edit) scene.applyPatch(values.edit.join('\n'), scene.revision);
  if (checking) {
    console.log(`NSL 0.1 OK | ${scene.width} × ${scene.height} | ${scene.duration} s | ${scene.fps} fps | revision ${scene.revision}`);
    return;
  }
  const time = values.time === undefined ? undefined : Number(values.time);
  const scale = Number(values.scale ?? 1);
  if (time !== undefined && (!values.time.trim() || !Number.isFinite(time))) throw new Error('Invalid --time');
  const svgAt = original
    ? t => compareSvg(original.frame(t), scene.frame(t), scale)
    : t => renderSvg(scene.frame(t), scale);
  exportScene(output, scene, svgAt, time);
  console.log(output);
}

try {
  run();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
