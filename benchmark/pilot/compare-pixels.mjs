import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cases } from './cases.mjs';

const root = process.env.NSL_PILOT_FRAMES ?? join(tmpdir(), 'nsl-pilot-frames');
const width = 320, height = 180, frames = 60;
const pixelFrames = width * height * frames;

function decode(scene, method, stage) {
  const file = join(root, scene, method, stage + '.mkv');
  const rgb = execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-i', file, '-map', '0:v:0',
    '-fps_mode', 'passthrough', '-pix_fmt', 'rgb24', '-f', 'rawvideo', 'pipe:1'],
  { maxBuffer: pixelFrames * 3 + 65536, windowsHide: true });
  if (rgb.length !== pixelFrames * 3) throw new Error('Unexpected raw video length in ' + file);
  return rgb;
}

function compare(a, b) {
  let differentPixelFrames = 0, maxChannelDelta = 0;
  for (let i = 0; i < a.length; i += 3) {
    const delta = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2]));
    if (delta > 0) differentPixelFrames++;
    maxChannelDelta = Math.max(maxChannelDelta, delta);
  }
  return { differentPixelFrames, maxChannelDelta };
}

const comparisons = [];
for (const { id } of cases) for (const stage of ['base', 'edited']) {
  const reference = decode(id, 'nsl', stage);
  for (const method of ['svg', 'gsap', 'canvas', 'd3']) {
    comparisons.push({ case: id, stage, method, ...compare(reference, decode(id, method, stage)) });
  }
}
const result = { reference: 'nsl', pixelFormat: 'rgb24', width, height, frames, pixelFrames, comparisons };
writeFileSync(new URL('./pixel-differences.json', import.meta.url), JSON.stringify(result, null, 2) + '\n');
