import { spawnSync } from 'node:child_process';
import { randomInt } from 'node:crypto';
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { exportScene } from '../../src/export.mjs';
import { compileProject, patchProject } from '../../src/project.mjs';
import film from './nsl/film.mjs';
import { DEFAULT_EVENTS, frame, retime } from './baseline/film.mjs';
import { protectReactions } from './retake.mjs';

if (!process.argv[2]) throw new Error('Provide an output directory');
const output = resolve(process.argv[2]);
const blind = join(output, 'blind');
mkdirSync(blind, { recursive: true });
const scene = compileProject(film);
const samples = [1.0, 3.25, 5.75, 7.5, 9.2, 10.1, 11.4, 12.8, 14.4, 15.6, 17.3, 18.6, 20.0, 21.3, 22.4, 23.5];

function ffmpeg(...args) {
  const run = spawnSync('ffmpeg', ['-nostdin', '-hide_banner', '-loglevel', 'error', '-y', ...args], { windowsHide: true, encoding: 'utf8' });
  if (run.status !== 0) throw new Error(run.error?.message ?? run.stderr);
}

function media(method) {
  return join(output, method + '.mp4');
}

if (!process.argv.includes('--package-only')) {
  exportScene(media('nsl'), scene, t => scene.svg(t));
  exportScene(media('svg'), scene, t => frame(t, DEFAULT_EVENTS));
  const first = patchProject({ revision: 0, project: film }, {
    revision: 0, ops: [{ op: 'setEvent', id: 'gullAlert', value: 12.4 }],
  });
  const revised = patchProject(first, {
    revision: 1, ops: [{ op: 'setEvent', id: 'catch', value: 16.2 }],
  });
  const corrected = protectReactions(revised, 13.26);
  let baseline = DEFAULT_EVENTS;
  for (const patch of [{ gullAlert: 12.4 }, { release: 14 }, { catch: 16.2 }]) {
    try {
      baseline = retime(patch, baseline);
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
    }
  }
  exportScene(media('nsl-automatic'), revised.scene, t => revised.scene.svg(t));
  exportScene(media('nsl-revised'), corrected.scene, t => corrected.scene.svg(t));
  exportScene(media('svg-revised'), scene, t => frame(t, baseline));
}

const order = randomInt(2) ? ['svg', 'nsl'] : ['nsl', 'svg'];
const key = Object.fromEntries(order.map((method, i) => [['A', 'B'][i], method]));
writeFileSync(join(output, 'blind-key.json'), JSON.stringify(key, null, 2) + '\n');
for (const [label, method] of Object.entries(key)) {
  const video = join(blind, `${label}.mp4`);
  copyFileSync(media(method), video);
  for (const [index, time] of samples.entries()) {
    ffmpeg('-ss', String(time), '-i', video, '-frames:v', '1', '-vf', 'scale=480:270:flags=lanczos',
      '-update', '1', join(blind, `${label}-${String(index + 1).padStart(2, '0')}.png`));
  }
  for (const group of [1, 2]) {
    const start = group === 1 ? 1 : 9;
    const pattern = join(blind, `${label}-%02d.png`);
    const sheet = join(blind, `${label}-sequence-${group}.png`);
    ffmpeg('-start_number', String(start), '-framerate', '1', '-i', pattern,
      '-vf', 'tile=2x4:nb_frames=8:padding=5:margin=5:color=0x141921', '-frames:v', '1', '-update', '1', sheet);
  }
}
const comparison = join(blind, 'side-by-side.mp4');
ffmpeg('-i', join(blind, 'A.mp4'), '-i', join(blind, 'B.mp4'), '-filter_complex', '[0:v][1:v]hstack',
  '-an', '-c:v', 'libx264', '-crf', '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', comparison);
writeFileSync(join(blind, 'README.txt'), 'A is on the left. B is on the right.\n\nWhich episode do you prefer, and why?\n');
console.log(blind);
