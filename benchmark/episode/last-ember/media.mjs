import { execFileSync } from 'node:child_process';
import { randomInt } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { exportScene } from '../../../src/export.mjs';
import { compileProject, patchProject } from '../../../src/project.mjs';
import { renderPng } from '../../../src/render.mjs';
import { prepareForResvg } from './resvg-compat.mjs';

export const film = Object.freeze({ width: 1280, height: 720, fps: 24, duration: 6 });
export const originalRelease = 3.25;

export const releasePatch = (revision, value) => ({ revision, ops: [{ op: 'setEvent', id: 'release', value }] });

export async function loadNslRetime(filename, release) {
  const source = await import(pathToFileURL(resolve(filename)).href);
  const project = source.makeProject(originalRelease);
  return patchProject({ revision: 0, project }, releasePatch(0, release)).scene;
}

export async function loadScene(arm, filename, release = originalRelease) {
  const source = await import(pathToFileURL(resolve(filename)).href);
  if (arm === 'nsl') {
    const scene = compileProject(source.makeProject(release));
    for (const [field, expected] of Object.entries(film)) {
      if (scene[field] !== expected) throw new Error(`Expected NSL ${field}=${expected}, got ${scene[field]}`);
    }
    return scene;
  }
  if (arm !== 'svg' && arm !== 'svg-js') throw new Error(`Unknown arm: ${arm}`);
  return { ...film, svg: time => prepareForResvg(source.renderFrame(Number(time), release)) };
}

export function sampleTimes(release) {
  const index = Math.ceil(release * film.fps);
  return [12, 36, index - 1, index, index + 6, index + 12, 126, 140]
    .map(frame => frame / film.fps);
}

function panel(svg, x, y, width, height) {
  const encoded = renderPng(svg).toString('base64');
  return `<image x="${x}" y="${y}" width="${width}" height="${height}" href="data:image/png;base64,${encoded}"/>`;
}

function board(filename, width, height, contents) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#101722"/>${contents}</svg>`;
  mkdirSync(dirname(filename), { recursive: true });
  writeFileSync(filename, renderPng(svg));
}

export function renderDraft(scene, filename, release = originalRelease) {
  const width = 320;
  const height = 180;
  const images = sampleTimes(release).map((time, index) =>
    panel(scene.svg(time), (index % 4) * width, Math.floor(index / 4) * height, width, height));
  board(filename, width * 4, height * 2, images.join(''));
}

export function focusFrames(release) {
  const cueFrame = Math.ceil(release * film.fps);
  const firstFrame = Math.max(0, cueFrame - 12);
  const endFrame = Math.min(film.duration * film.fps, cueFrame + 25);
  return { firstFrame, endFrame };
}

function labelMark(label, y) {
  const outline = label === 'A' ? 'M2 28 L12 2 L22 28 M6 18 H18'
    : 'M3 28 V2 H11 Q22 2 22 8 Q22 14 12 14 H3 M12 14 Q24 14 24 21 Q24 28 12 28 Z';
  return `<path d="${outline}" transform="translate(12 ${y + 61})" stroke="#f8f6f1" stroke-width="2.7" fill="none"/>`;
}

function renderStrip(scenes, filename, release) {
  const cueFrame = Math.ceil(release * film.fps);
  const frames = [cueFrame - 1, cueFrame, cueFrame + 6, cueFrame + 12, cueFrame + 18];
  const images = scenes.map((scene, row) => {
    const y = row * 180;
    return labelMark(row === 0 ? 'A' : 'B', y) + frames.map((frame, column) =>
      panel(scene.svg(frame / film.fps), 48 + column * 320, y, 320, 180)).join('');
  });
  board(filename, 1648, 360, images.join(''));
}

function stack(left, right, filename, range) {
  const filters = range
    ? [0, 1].map(index => `[${index}:v]trim=start_frame=${range.firstFrame}:end_frame=${range.endFrame},setpts=PTS-STARTPTS[v${index}];`).join('')
    : '';
  const input = range ? '[v0][v1]' : '[0:v][1:v]';
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-nostdin', '-y',
    '-i', left, '-i', right, '-filter_complex', filters + input + 'hstack=inputs=2[v]', '-map', '[v]',
    '-an', '-map_metadata', '-1', '-map_chapters', '-1', '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
    '-crf', '16', '-movflags', '+faststart', filename], { windowsHide: true });
}

export async function renderBlind({ output, release, nslFilm, svgFilm }) {
  const directory = join(output, 'blind');
  mkdirSync(directory, { recursive: true });
  const arms = [
    { arm: 'nsl', source: nslFilm },
    { arm: 'svg', source: svgFilm },
  ];
  if (randomInt(2)) arms.reverse();
  const key = { A: arms[0].arm, B: arms[1].arm };
  for (const [phase, cue] of [['original', originalRelease], ['retimed', release]]) {
    const scenes = await Promise.all(arms.map(({ arm, source }) => phase === 'retimed' && arm === 'nsl'
      ? loadNslRetime(source, cue) : loadScene(arm, source, cue)));
    const full = [];
    const detail = [];
    const { firstFrame, endFrame } = focusFrames(cue);
    const focus = { fps: film.fps, duration: (endFrame - firstFrame) / film.fps };
    for (const [index, scene] of scenes.entries()) {
      const label = index === 0 ? 'A' : 'B';
      console.log(`Rendering ${phase} ${label}`);
      full.push(join(directory, `${phase}-${label}.mp4`));
      detail.push(join(directory, `${phase}-${label}-release.mp4`));
      exportScene(full.at(-1), film, time => scene.svg(time));
      exportScene(detail.at(-1), focus, time => scene.svg((firstFrame + Math.round(time * film.fps)) / film.fps));
    }
    stack(...full, join(directory, `${phase}-comparison.mp4`));
    stack(...detail, join(directory, `${phase}-release-comparison.mp4`));
    renderStrip(scenes, join(directory, `${phase}-release-strip.png`), cue);
  }
  const editRange = { ...focusFrames(originalRelease), endFrame: focusFrames(release).endFrame };
  for (const label of ['A', 'B']) {
    stack(join(directory, `original-${label}.mp4`), join(directory, `retimed-${label}.mp4`),
      join(directory, `${label}-before-after-release.mp4`), editRange);
  }
  writeFileSync(join(output, 'blind-key.json'), JSON.stringify(key, null, 2) + '\n');
  return directory;
}

const [command, ...args] = process.argv.slice(2);
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  if (command === 'draft' && (args.length === 3 || args.length === 4)) {
    const [arm, source, output, release = originalRelease] = args;
    renderDraft(await loadScene(arm, source, Number(release)), resolve(output), Number(release));
    console.log(resolve(output));
  } else if (command === 'blind' && args.length === 4) {
    const [output, release, nslFilm, svgFilm] = args;
    console.log(await renderBlind({ output: resolve(output), release: Number(release), nslFilm, svgFilm }));
  } else {
    throw new Error('Usage: media.mjs draft <nsl|svg> <source> <output.png> [release] or blind <outdir> <retimed release> <nsl-film> <svg-film>');
  }
}
