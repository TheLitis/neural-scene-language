import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { Resvg } from '@resvg/resvg-js';
import { compileProject, patchProject } from '../../../../src/project.mjs';
import { renderPng } from '../../../../src/render.mjs';
import { makeProject } from '../nsl/film.mjs';
import { makePerformance } from './film.mjs';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { video: { type: 'boolean' } },
});
assert.equal(positionals.length, 1, 'Usage: node preview.mjs OUTPUT_DIRECTORY [--video]');
const out = resolve(positionals[0]);
mkdirSync(out, { recursive: true });

const stepped = makePerformance({ morph: false });
const morph = makePerformance();
const steppedScene = compileProject(stepped);
const scene = compileProject(morph);
const baseline = compileProject(makeProject());
const cue = morph.events.release;
const movedCue = cue + 0.625;
const edited = patchProject({ revision: 0, project: morph }, {
  revision: 0, ops: [{ op: 'setEvent', id: 'release', value: movedCue }],
});

const normalize = structuredClone(morph);
for (const layer of normalize.assets.moth.layers) delete layer.drawingInterpolation;
assert.deepEqual(normalize, stepped, 'The same artwork, pose curves and cue sheet must drive both versions');
assert.deepEqual(edited.project, { ...morph, events: { ...morph.events, release: movedCue } });
assert.throws(() => patchProject({ revision: 0, project: morph }, {
  revision: 0, ops: [{ op: 'setEvent', id: 'release', value: 5 }],
}), RangeError);

function verify(scene, release) {
  const { fps, duration } = scene;
  const { events, points } = scene.inspect();
  assert.equal(events.release, release);
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const read = time => Object.fromEntries(scene.frame(time).drawn);
  const hand = time => read(time).character.drawings.hand;
  assert.equal(hand(release - 1 / fps), 'closed');
  assert.equal(hand(release), 'open');
  let maxBoot = 0;
  let maxGrasp = 0;
  for (let frame = 0; frame <= duration * fps; frame++) {
    const time = frame / fps;
    const { character, ember } = read(time);
    if (time >= events.brace) maxBoot = Math.max(maxBoot, distance(character.anchors.boot, points.footing));
    if (time >= events.shelter && time < release) {
      maxGrasp = Math.max(maxGrasp, distance(character.anchors.grasp, ember.anchors.point));
    }
  }
  const landing = read(release + 0.5);
  const landingError = distance(landing.ember.anchors.point, landing.lantern.anchors.seat);
  const drop = read(release + 0.25);
  const separation = distance(drop.ember.anchors.point, drop.character.anchors.grasp);
  assert.ok(Math.max(maxBoot, maxGrasp, landingError) < 0.25);
  assert.ok(separation > 20);
  return { release, releaseFrame: release * fps, maxBoot, maxGrasp, landingError, midDropHandSeparation: separation };
}

const report = {
  stepped: verify(steppedScene, cue),
  morph: verify(scene, cue),
  retimed: verify(edited.scene, movedCue),
  sameKeysAndArtwork: true,
  retimeChangesOnlyRelease: true,
  impossibleCueRejected: true,
};
for (const exact of [0, 0.75, 1.25, 1.25 + 2 * 0.22, cue, 4.47]) {
  assert.equal(scene.svg(exact), steppedScene.svg(exact), `Expected A/B drawing agreement at ${exact}s`);
}
assert.notEqual(scene.svg(1), steppedScene.svg(1), 'Expected drawing deformation between pose keys');
writeFileSync(join(out, 'verification.json'), JSON.stringify(report, null, 2) + '\n');

const labelHeight = 32;
const background = '#1c252e';
const gap = 2;
const labelFont = [
  join(process.env.SystemRoot ?? 'C:/Windows', 'Fonts', 'arial.ttf'),
  '/System/Library/Fonts/Supplemental/Arial.ttf',
  '/usr/share/fonts/truetype/liberation2/LiberationSans-Regular.ttf',
  '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
].find(existsSync);
const rasterize = labelFont ? svg => new Resvg(svg, { font: {
  fontFiles: [labelFont], loadSystemFonts: false, defaultFontFamily: 'Arial',
} }).render().asPng() : renderPng;
function panel(scene, t, label, prefix, x, y, width, height, crop) {
  const nested = scene.svg(t, prefix).replace(/^<svg [^>]+>/,
    `<svg x="${x}" y="${y + labelHeight}" width="${width}" height="${height}" viewBox="${crop}">`);
  return `<text x="${x + 12}" y="${y + 22}" fill="#f3e5d6" font-family="Arial" font-size="16">${label}</text>${nested}`;
}

function layout(versions, times, { width = 660, height = 428, crop = '225 128 755 490' } = {}) {
  const wholeWidth = versions.length * (width + gap) - gap;
  const wholeHeight = times.length * (height + labelHeight + gap) - gap;
  const panels = times.flatMap((time, row) => versions.map(({ source, title }, col) =>
    panel(source, time, `${title}   |   ${time.toFixed(3)} s`, `r${row}c${col}`,
      col * (width + gap), row * (height + labelHeight + gap), width, height, crop)));
  return rasterize(`<svg xmlns="http://www.w3.org/2000/svg" width="${wholeWidth}" height="${wholeHeight}">
<rect width="${wholeWidth}" height="${wholeHeight}" fill="${background}"/>${panels.join('')}</svg>`);
}

const authored = { source: scene, title: 'Drawing morph' };
const ab = [{ source: steppedScene, title: 'Stepped drawings' }, authored];
const retime = [{ source: scene, title: 'Release at 3.250 s' }, { source: edited.scene, title: 'Release at 3.875 s' }];
const beforeAfter = [{ source: baseline, title: 'Original performance' }, authored];
const save = (name, data) => writeFileSync(join(out, name), data);
save('acting.png', layout(beforeAfter, [1.25, 1.53, 2.45, 3.25, 3.625, 4.25]));
save('drawing-comparison.png', layout(ab, [0.98, 1.48, 2.12, 2.96, 3.42, 4.10]));
save('retime.png', layout(retime, [3.25, 3.5, 3.875, 4.375]));
save('rooftop.png', renderPng(scene.svg(cue)));

async function encode(name, versions, start, end) {
  const encoder = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-framerate', String(scene.fps),
    '-f', 'image2pipe', '-vcodec', 'png', '-i', 'pipe:0', '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
    '-crf', '17', '-movflags', '+faststart', join(out, name)], { stdio: ['pipe', 'ignore', 'inherit'], windowsHide: true });
  const done = once(encoder, 'close');
  const streamError = once(encoder.stdin, 'error');
  streamError.catch(() => {});
  for (let frame = start; frame < end; frame++) {
    const image = layout(versions, [frame / scene.fps]);
    if (!encoder.stdin.write(image)) await Promise.race([
      once(encoder.stdin, 'drain'),
      streamError.then(([error]) => { throw error; }),
      done.then(([code]) => { throw new Error(`FFmpeg exited early with code ${code}`); }),
    ]);
  }
  encoder.stdin.end();
  const [code] = await done;
  assert.equal(code, 0, `Could not encode ${name}`);
}

if (values.video) {
  await encode('drawing-comparison.mp4', ab, 0, 144);
  await encode('retime.mp4', retime, 60, 120);
  await encode('acting.mp4', beforeAfter, 0, 144);
}
console.log(JSON.stringify(report, null, 2));
