import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { compile } from './compiler.mjs';
import { exportScene } from './export.mjs';
import { projectUsage, runProjectCli } from './project-cli.mjs';
import { compareSvg, renderSvg } from './render.mjs';

const usage = `node src/cli.mjs check SCENE [--exact] [--edit "set id.prop = value"]
node src/cli.mjs render SCENE OUTPUT [--exact] [--time SECONDS] [--scale FACTOR] [--edit "set ..."]
node src/cli.mjs compare SCENE OUTPUT --edit "set ..." [--exact] [--time SECONDS] [--scale FACTOR]

OUTPUT: .svg/.png (one frame), .gif/.mp4 (animation via FFmpeg).
With --exact, --time also accepts a fraction such as 1/3.
Multiple --edit commands form one atomic patch.`;

function run() {
  if (process.argv[2] === 'project') return runProjectCli(process.argv.slice(3));
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      help: { type: 'boolean', short: 'h' },
      exact: { type: 'boolean' },
      edit: { type: 'string', multiple: true },
      time: { type: 'string' },
      scale: { type: 'string' },
    },
  });
  if (values.help) return console.log(`${usage}\n\n${projectUsage}`);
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
  const options = { exact: values.exact === true };
  const scene = compile(text, options);
  const original = action === 'compare' ? compile(text, options) : undefined;
  if (values.edit) scene.applyPatch(values.edit.join('\n'), scene.revision);
  if (checking) {
    const profile = options.exact ? 'NSL 0.1 exact' : 'NSL 0.1';
    const duration = scene.durationExact ?? scene.duration;
    console.log(`${profile} OK | ${scene.width} × ${scene.height} | ${duration} s | ${scene.fps} fps | revision ${scene.revision}`);
    return;
  }
  const time = values.time === undefined || options.exact ? values.time : Number(values.time);
  const scale = Number(values.scale ?? 1);
  if (time !== undefined && (!values.time.trim() || (!options.exact && !Number.isFinite(time)))) {
    throw new Error('Invalid --time');
  }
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
