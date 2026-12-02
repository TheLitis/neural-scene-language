import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { renderPng } from './render.mjs';

export function* frameTimes(duration, fps) {
  if (duration === 0) {
    yield 0;
    return;
  }
  for (let k = 0; k / fps < duration; k++) yield k / fps;
}

function encode(framesDir, fps, ext, target) {
  const args = ['-hide_banner', '-loglevel', 'error', '-nostdin', '-framerate', String(fps),
    '-i', join(framesDir, '%08d.png')];
  if (ext === '.gif') {
    args.push('-filter_complex', 'split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=none', '-loop', '0');
  } else {
    args.push('-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
      '-crf', '16', '-movflags', '+faststart');
  }
  const result = spawnSync('ffmpeg', [...args, target], { encoding: 'utf8', windowsHide: true });
  if (result.error) throw new Error(`Cannot start FFmpeg: ${result.error.message}`);
  if (result.status !== 0) throw new Error(`FFmpeg failed: ${result.stderr.trim()}`);
}

// Generate beside the destination so a late frame error or encoder failure
// leaves an existing export intact. Rename is the only publishing step.
export function exportScene(output, scene, svgAt, time) {
  const destination = resolve(output);
  const ext = extname(output).toLowerCase();
  if (!['.svg', '.png', '.gif', '.mp4'].includes(ext)) {
    throw new Error('Output must end in .svg, .png, .gif or .mp4');
  }
  const animated = ext === '.gif' || ext === '.mp4';
  if (animated && time !== undefined) throw new Error('--time is for still frames');
  const dir = dirname(destination);
  mkdirSync(dir, { recursive: true });
  const stage = mkdtempSync(join(dir, '.nsl-'));
  try {
    const target = join(stage, 'export' + ext);
    if (animated) {
      let index = 0;
      for (const t of frameTimes(scene.duration, scene.fps)) {
        const name = String(index++).padStart(8, '0') + '.png';
        writeFileSync(join(stage, name), renderPng(svgAt(t)));
      }
      encode(stage, scene.fps, ext, target);
    } else {
      const svg = svgAt(time ?? 0);
      writeFileSync(target, ext === '.svg' ? svg : renderPng(svg));
    }
    renameSync(target, destination);
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
  return basename(destination);
}
