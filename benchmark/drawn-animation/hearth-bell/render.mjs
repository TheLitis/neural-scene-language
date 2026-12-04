import assert from 'node:assert/strict';
import { execFile, execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { exportScene } from '../../../src/export.mjs';
import { projectComparisonSvg, projectSheet } from '../../../src/project-cli.mjs';
import { compileProject } from '../../../src/project.mjs';
import { renderPng } from '../../../src/render.mjs';
import { runRetakeSeries } from './retakes.mjs';
import { makeProject } from './scene.mjs';

if (process.argv.length === 5 && process.argv[2] === '--encode') {
  const project = JSON.parse(readFileSync(process.argv[3], 'utf8')).project;
  const scene = compileProject(project);
  exportScene(process.argv[4], scene, time => scene.svg(time));
  process.exit(0);
}
if (process.argv.length !== 3) throw new Error('Usage: node render.mjs NEW_OUTPUT_DIRECTORY');
const output = resolve(process.argv[2]);
mkdirSync(dirname(output), { recursive: true });
mkdirSync(output);
const { initial, localized, final, report } = runRetakeSeries();

function json(filename, data) {
  writeFileSync(join(output, filename), JSON.stringify(data, null, 2) + '\n', { flag: 'wx' });
}
function still(filename, svg) {
  writeFileSync(join(output, filename), renderPng(svg), { flag: 'wx' });
}
const command = (name, args) => execFileSync(name, args, { encoding: 'utf8', windowsHide: true });

for (const [name, state] of [['before', initial], ['local', localized], ['after', final]]) {
  json(name + '.json', { revision: state.revision, project: state.project });
}
json('retakes.json', report);
const { scene: before } = initial;
const { scene: after } = final;
const earlierLighting = compileProject(makeProject({ zones: false }));
const keys = [.32, 1.48, 2.24, 3.06, 3.98, 4.93];
still('storyboard.png', projectSheet(before, keys, { rasterPanels: true }));
still('cold-key.png', before.svg(.32));
still('warm-key.png', before.svg(3.06));
still('sleeve-before-after.png', projectComparisonSvg(before, localized.scene, 2.24));
still('light-before-after.png', projectComparisonSvg(earlierLighting, before, 3.06));

const cli = fileURLToPath(new URL('../../../src/cli.mjs', import.meta.url));
command(process.execPath, [cli, 'project', 'review', join(output, 'local.json'), join(output, 'motion-review'),
  '--range', '1.72,2.5', '--samples', '6', '--crop', '243,125,226,171', '--layer', 'keeper.forearm']);

const encode = promisify(execFile);
console.log('Rendering before.mp4 and after.mp4');
const encoded = await Promise.allSettled(['before', 'after'].map(name =>
  encode(process.execPath, [fileURLToPath(import.meta.url), '--encode',
    join(output, name + '.json'), join(output, name + '.mp4')], { windowsHide: true })));
const failures = encoded.filter(result => result.status === 'rejected').map(result => result.reason);
if (failures.length) throw new AggregateError(failures, 'Film encoding failed');
const comparison = join(output, 'comparison.mp4');
command('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-nostdin', '-i', join(output, 'before.mp4'),
  '-i', join(output, 'after.mp4'), '-filter_complex', 'hstack=inputs=2', '-an', '-c:v', 'libx264', '-crf', '17',
  '-pix_fmt', 'yuv420p', '-movflags', '+faststart', comparison]);

function verify(filename, width, count) {
  const file = join(output, filename);
  const { streams } = JSON.parse(command('ffprobe', ['-v', 'error', '-count_frames', '-show_entries',
    'stream=codec_type,width,height,avg_frame_rate,nb_read_frames,duration', '-of', 'json', file]));
  assert.equal(streams.length, 1);
  const [video] = streams;
  assert.equal(video.codec_type, 'video');
  assert.equal(video.width, width);
  assert.equal(video.height, before.height);
  assert.equal(video.avg_frame_rate, '24/1');
  assert.equal(Number(video.nb_read_frames), count);
  assert.ok(Math.abs(Number(video.duration) - count / 24) < .000001);
  const digests = command('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-nostdin', '-i', file, '-f', 'framemd5', '-'])
    .split(/\r?\n/).filter(line => /^\d/.test(line)).map(line => line.split(',').at(-1).trim());
  assert.equal(digests.length, count);
  const distinctFrames = new Set(digests).size;
  assert.ok(distinctFrames > count / 2);
  return { ...video, distinctFrames };
}
json('media-checks.json', {
  before: verify('before.mp4', before.width, 132), after: verify('after.mp4', before.width, 132),
  comparison: verify('comparison.mp4', 2 * before.width, 132),
  motion: verify('motion-review/clip.mp4', before.width, 19),
});
console.log(output);
