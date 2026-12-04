import assert from 'node:assert/strict';
import { execFile, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { exportScene } from '../../../src/export.mjs';
import { compileProject, patchProject } from '../../../src/project.mjs';
import { rational as q } from '../../../src/rational.mjs';
import { auditPerformance } from './performance-audit.mjs';
import { makePerformanceProject } from './performance.mjs';
import { liftRetake, makeProject } from './scene.mjs';

const script = fileURLToPath(import.meta.url);
const execute = promisify(execFile);
const run = (binary, args) => execFileSync(binary, args, { windowsHide: true, encoding: 'utf8' });
const ffmpeg = args => run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-nostdin', ...args]);
const writeJson = (file, value) => writeFileSync(file, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });

export function assertVideo(file, width, height, fps, count) {
  const { streams, frames } = JSON.parse(run('ffprobe', ['-v', 'error', '-show_frames', '-show_streams',
    '-show_entries', 'stream=codec_type,width,height,time_base,avg_frame_rate:frame=best_effort_timestamp', '-of', 'json', file]));
  assert.equal(streams.length, 1, `Expected a silent video at ${file}`);
  const [video] = streams;
  assert.equal(video.codec_type, 'video');
  assert.equal(video.width, width);
  assert.equal(video.height, height);
  assert.equal(video.avg_frame_rate, `${fps}/1`);
  assert.equal(frames.length, count);
  const scale = q.from(video.time_base);
  for (const [index, frame] of frames.entries()) {
    assert.equal(q.cmp(q.mul(scale, q.from(frame.best_effort_timestamp)), q.from(`${index}/${fps}`)), 0,
      `Unexpected presentation timestamp at frame ${index} in ${file}`);
  }
  return { width, height, fps, frames: count, uniformTimestamps: true };
}

function renderRange(input, output, first, last) {
  const scene = compileProject(JSON.parse(readFileSync(input, 'utf8')).project);
  const begin = q.from(`${first}/${scene.fps}`);
  const length = `${last - first}/${scene.fps}`;
  exportScene(output, { ...scene, durationExact: length }, offset =>
    scene.svg(q.toNumber(q.add(begin, q.from(offset)))));
}

async function build(baseline, output) {
  const source = makeProject();
  const project = makePerformanceProject();
  const original = compileProject(source);
  const revised = compileProject(project);
  const retimed = patchProject({ revision: 0, project }, liftRetake);
  const { width, height, fps, duration } = revised;
  const count = fps * duration;
  assert.ok(Number.isInteger(count) && count % 9 === 0, 'Expected exactly three equal chunks at 24 fps');
  const oldMedia = assertVideo(baseline, width, height, fps, count);
  const movement = auditPerformance(original, revised, retimed.scene);

  mkdirSync(dirname(output), { recursive: true });
  mkdirSync(output);
  const input = join(output, 'performance.json');
  writeJson(input, { revision: 0, project });
  writeJson(join(output, 'retimed.json'), { revision: retimed.revision, project: retimed.project });
  writeJson(join(output, 'movement.json'), movement);
  const chunks = join(output, 'chunks');
  mkdirSync(chunks);
  const parts = ['part-1.mp4', 'part-2.mp4', 'part-3.mp4'];
  const size = count / parts.length;
  console.log(`Rendering ${count} frames in ${parts.length} parallel ranges`);
  const encodes = await Promise.allSettled(parts.map((part, i) =>
    execute(process.execPath, [script, '--frames', input, join(chunks, part),
      String(size * i), String(size * (i + 1))], { windowsHide: true })));
  const failures = encodes.flatMap(result => result.status === 'rejected' ? [result.reason] : []);
  if (failures.length) throw new AggregateError(failures, 'Performance rendering failed');

  const list = join(chunks, 'ranges.txt');
  writeFileSync(list, parts.map(part => `file '${part}'`).join('\n') + '\n', { flag: 'wx' });
  const film = join(output, 'revised.mp4');
  ffmpeg(['-f', 'concat', '-safe', '1', '-i', list, '-c', 'copy', '-movflags', '+faststart', film]);
  const newMedia = assertVideo(film, width, height, fps, count);
  const comparison = join(output, 'comparison.mp4');
  ffmpeg(['-i', baseline, '-i', film, '-filter_complex', 'hstack=inputs=2', '-an', '-c:v', 'libx264', '-crf', '16',
    '-pix_fmt', 'yuv420p', '-movflags', '+faststart', comparison]);
  const compareMedia = assertVideo(comparison, width * 2, height, fps, count);

  const frames = [21, 53, 58, 64];
  const selection = frames.map(frame => `eq(n,${frame})`).join('+');
  ffmpeg(['-i', comparison, '-vf', `select='${selection}',scale=1200:-2,tile=1x${frames.length}`,
    '-frames:v', '1', '-update', '1', join(output, 'sampled-poses.png')]);
  writeJson(join(output, 'media.json'), {
    original: { ...oldMedia, sha256: createHash('sha256').update(readFileSync(baseline)).digest('hex') },
    revised: newMedia, comparison: compareMedia, poseStrip: frames.map(frame => ({ frame, time: frame / fps })),
  });
  console.log(output);
}

if (process.argv[1] && resolve(process.argv[1]) === script) {
  if (process.argv[2] === '--frames') {
    const [, , , input, output, first, last] = process.argv;
    renderRange(input, output, Number(first), Number(last));
  } else {
    if (process.argv.length !== 4) throw new Error('Usage: node render-performance.mjs BASELINE.mp4 NEW_OUTPUT_DIRECTORY');
    const [, , baseline, output] = process.argv;
    await build(resolve(baseline), resolve(output));
  }
}
