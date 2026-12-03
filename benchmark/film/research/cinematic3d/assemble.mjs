import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderPng } from '../../../../src/render.mjs';

const [input, output = fileURLToPath(new URL('../../media/cinematic-depot-retime.mp4', import.meta.url))] = process.argv.slice(2);
if (!input) throw new Error('Usage: node assemble.mjs FRAME_DIRECTORY [OUTPUT.mp4]');
const variants = ['original', 'edited'];
const files = readdirSync(input);
const framesFor = name => files.flatMap(file => {
  const match = new RegExp(`^${name}-(\\d{4})\\.png$`).exec(file);
  return match ? [Number(match[1])] : [];
}).sort((a, b) => a - b);
const frames = framesFor('original');
assert.ok(frames.length >= 2, 'No frame sequence');
assert.deepEqual(framesFor('edited'), frames, 'The edit requires the same sample times');
const step = frames[1] - frames[0];
assert.ok(frames.every((frame, i) => frame === frames[0] + i * step), 'Frames must have a constant step');
const imageFrame = (variant, i) => join(input, `${variant}-${String(i).padStart(4, '0')}.png`);

function run(tool, args) {
  return execFileSync(tool, args, { encoding: 'utf8', windowsHide: true });
}

function probe(file) {
  return JSON.parse(run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_streams', '-of', 'json', file])).streams[0];
}

const { width, height } = probe(imageFrame('original', frames[0]));
const temporary = mkdtempSync(join(tmpdir(), 'nsl-cinematic-encode-'));
try {
  const sequences = [];
  for (const variant of variants) {
    const dir = join(temporary, variant);
    mkdirSync(dir);
    for (const [i, frame] of frames.entries()) copyFileSync(imageFrame(variant, frame), join(dir, `${i}.png`));
    sequences.push('-framerate', `24/${step}`, '-i', join(dir, '%d.png'));
  }
  const header = join(temporary, 'header.png');
  writeFileSync(header, renderPng(`<svg xmlns="http://www.w3.org/2000/svg" width="${width * 2}" height="42">
<rect width="100%" height="100%" fill="#12171C"/>
<text x="18" y="28" fill="#E6EBF0" font-size="21" font-family="Arial">Original speed</text>
<text x="${width + 18}" y="28" fill="#E6EBF0" font-size="21" font-family="Arial">Half speed · one NSL edit</text>
</svg>`));
  const destination = resolve(output);
  mkdirSync(dirname(destination), { recursive: true });
  run('ffmpeg', ['-nostdin', '-v', 'error', '-y', ...sequences,
    '-loop', '1', '-framerate', `24/${step}`, '-i', header,
    '-filter_complex', '[0:v][1:v]hstack=inputs=2[panels];[2:v][panels]vstack=inputs=2,pad=ceil(iw/2)*2:ceil(ih/2)*2[out]',
    '-map', '[out]', '-frames:v', String(frames.length), '-c:v', 'libx264', '-crf', '19',
    '-pix_fmt', 'yuv420p', '-movflags', '+faststart', destination]);
  const video = probe(destination);
  assert.equal(Number(video.nb_frames), frames.length);
  assert.equal(Number(video.duration), frames.length * step / 24);
  console.log(`${destination}: ${video.width} × ${video.height}, ${video.nb_frames} frames, ${video.duration} s`);
} finally {
  rmSync(temporary, { recursive: true, force: true });
}
