import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { renderPng } from '../../src/render.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const methods = [
  ['nsl', 'NSL'], ['svg', 'SVG'], ['gsap', 'SVG + GSAP'],
  ['canvas', 'Canvas 2D'], ['d3', 'D3 + SVG'],
];
const stages = [['base', 'До правки'], ['edited', 'После правки']];
const cellWidth = 320, cellHeight = 180, gap = 8, labelWidth = 150;
const width = labelWidth + methods.length * (cellWidth + gap);
const height = 468;

function text(value, x, y, size, color = '#202A34', align = 'start', weight = 400) {
  const escaped = String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  return `<text x="${x}" y="${y}" text-anchor="${align}" font-family="Arial, sans-serif" font-size="${size}" font-weight="${weight}" fill="${color}">${escaped}</text>`;
}

function run(executable, args) {
  return execFileSync(executable, args, { encoding: 'utf8', windowsHide: true });
}

export function makeGallery(scene, {
  runs = join(here, 'runs'), media = join(here, 'media'),
  frames = process.env.NSL_PILOT_FRAMES ?? join(tmpdir(), 'nsl-pilot-frames'),
} = {}) {
  const elements = [`<rect width="${width}" height="${height}" fill="#FFFFFF"/>`,
    text(scene.title, 14, 30, 25, '#202A34', 'start', 700)];
  const videos = [];
  for (const [row, [stage, stageLabel]] of stages.entries()) {
    const y = 69 + row * 213;
    elements.push(text(stageLabel, 14, y + cellHeight / 2 + 5, 18, '#202A34', 'start', 700));
    for (const [column, [method, methodLabel]] of methods.entries()) {
      const location = join(runs, scene.id, method);
      const scoreFile = join(location, stage + '.score.json');
      if (!existsSync(scoreFile)) throw new Error(`Waiting for result: ${scoreFile}`);
      const score = JSON.parse(readFileSync(scoreFile, 'utf8'));
      const x = labelWidth + column * (cellWidth + gap);
      if (score.status === 'ok') {
        const passed = score.checks.filter(check => check.pass).length;
        const label = `${methodLabel} · ${passed}/${score.checks.length}`;
        elements.push(text(label, x, y - 8, 18, '#202A34', 'start', 700));
        const file = join(frames, scene.id, method, stage + '.mkv');
        if (!existsSync(file)) throw new Error(`Missing scored recording: ${file}`);
        videos.push({ file, x, y });
      } else if (score.status === 'error') {
        elements.push(text(methodLabel, x, y - 8, 18, '#202A34', 'start', 700),
          `<rect x="${x}" y="${y}" width="${cellWidth}" height="${cellHeight}" fill="#F0F2F4"/>`,
          text('Ошибка выполнения', x + cellWidth / 2, y + cellHeight / 2 + 6, 18, '#58616A', 'middle'));
      } else {
        throw new Error(`Unknown status in ${scoreFile}: ${score.status}`);
      }
    }
  }
  mkdirSync(media, { recursive: true });
  const staging = mkdtempSync(join(media, '.gallery-'));
  try {
    const background = join(staging, 'background.png');
    const gif = join(staging, 'comparison.gif');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${elements.join('')}</svg>`;
    writeFileSync(background, renderPng(svg));
    const args = ['-v', 'error', '-nostdin', '-filter_complex_threads', '2',
      '-loop', '1', '-framerate', '20', '-t', '3', '-i', background];
    const filters = ['[0:v]format=rgb24[layout0]'];
    for (const [i, panel] of videos.entries()) {
      args.push('-threads', '1', '-i', panel.file);
      filters.push(`[layout${i}][${i+1}:v]overlay=x=${panel.x}:y=${panel.y}:format=rgb:shortest=1[layout${i+1}]`);
    }
    filters.push(`[layout${videos.length}]split[frames][colors]`,
      '[colors]palettegen=reserve_transparent=0[palette]', '[frames][palette]paletteuse=dither=none[out]');
    run('ffmpeg', [...args, '-filter_complex', filters.join(';'), '-map', '[out]',
      '-frames:v', '60', '-loop', '0', gif]);
    const metadata = JSON.parse(run('ffprobe', ['-v', 'error', '-select_streams', 'v:0',
      '-show_entries', 'stream=width,height,nb_frames,duration', '-of', 'json', gif])).streams[0];
    if (Number(metadata.nb_frames) !== 60 || Number(metadata.duration) !== 3 ||
        metadata.width !== width || metadata.height !== height) {
      throw new Error(`Unexpected gallery dimensions or timing: ${JSON.stringify(metadata)}`);
    }
    const target = join(media, scene.id + '.gif');
    renameSync(gif, target);
    return target;
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const { cases } = await import('./cases.mjs');
  for (const id of process.argv.slice(2).length ? process.argv.slice(2) : cases.map(scene => scene.id)) {
    const scene = cases.find(entry => entry.id === id);
    if (!scene) throw new Error(`Unknown case: ${id}`);
    console.log(makeGallery(scene));
  }
}
