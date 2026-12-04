import assert from 'node:assert/strict';
import { execFile, execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { Resvg } from '@resvg/resvg-js';
import { exportScene } from '../../../src/export.mjs';
import { projectComparisonSvg, projectSheet } from '../../../src/project-cli.mjs';
import { compileProject, patchProject } from '../../../src/project.mjs';
import { rational as q } from '../../../src/rational.mjs';
import { renderPng } from '../../../src/render.mjs';
import { auditMaterialStability } from './material-audit.mjs';
import { beats, focusTime, liftRetake, makeProject } from './scene.mjs';

const script = fileURLToPath(import.meta.url);
const trim = { start: 44, end: 100 };
const executable = promisify(execFile);
const run = (binary, args) => execFileSync(binary, args, { windowsHide: true, encoding: 'utf8' });
const asSvg = (scene, time) => scene.svg(time, 'plate');
const encode = async (input, output, fragment) => {
  const args = [script, '--encode', input, output];
  if (fragment) args.push(String(fragment.start), String(fragment.end));
  await executable(process.execPath, args, { windowsHide: true });
};

function frameWindow(scene, from, to) {
  const start = q.from(`${from}/${scene.fps}`);
  const length = q.format(q.from(`${to - from}/${scene.fps}`));
  return {
    format: { ...scene, durationExact: length },
    frame: t => scene.svg(q.toNumber(q.add(start, q.from(t)))),
  };
}

function checkContacts(scene) {
  const { events, visibility } = scene.inspect();
  const first = events.grip;
  const times = new Set([first, events.lift, events.ignite, scene.duration]);
  for (let i = Math.ceil(first * scene.fps); i / scene.fps < scene.duration; i++) times.add(i / scene.fps);
  let maximumGripError = 0;
  for (const time of times) {
    const poses = new Map(scene.frame(time).drawn);
    const hand = poses.get('arm').anchors.grasp;
    const ring = poses.get('lamp').anchors.grip;
    maximumGripError = Math.max(maximumGripError, Math.hypot(hand.x - ring.x, hand.y - ring.y));
  }
  assert.ok(maximumGripError < 1e-8);
  return { maximumGripError, samples: times.size, visibility };
}

function compareMaterials(before, after, time) {
  const equivalent = scene => {
    const frame = scene.frame(time);
    return {
      viewport: frame.viewport,
      actorPoses: frame.drawn.map(([id, pose]) => [id, pose.anchors, [...pose.matrices], pose.drawings]),
    };
  };
  assert.deepEqual(equivalent(before), equivalent(after));
  const raster = scene => new Resvg(asSvg(scene, time), { font: { loadSystemFonts: false } }).render().pixels;
  const a = raster(before);
  const b = raster(after);
  let colorChangedPixels = 0;
  let alphaChangedPixels = 0;
  for (let i = 0; i < a.length; i += 4) {
    if (Math.max(...[0, 1, 2].map(channel => Math.abs(a[i + channel] - b[i + channel]))) >= 5) colorChangedPixels++;
    if (a[i + 3] !== b[i + 3]) alphaChangedPixels++;
  }
  assert.ok(colorChangedPixels > 20_000);
  assert.equal(alphaChangedPixels, 0);
  return { time, colorChangedPixels, alphaChangedPixels, matchingViewportAndPoses: true };
}

function verifyRetake(before, after, project) {
  const grab = scene => new Map(scene.frame(4.12).drawn).get('lamp').anchors.grip;
  const warm = (scene, time) => new Map(scene.frame(time).drawn).get('lamp').matrices.get('flame').opacity;
  const given = grab(before);
  const updated = grab(after);
  const rise = { x: updated.x - given.x, y: updated.y - given.y };
  assert.ok(Math.abs(rise.x - 10) < 1e-10 && Math.abs(rise.y + 7) < 1e-10);
  assert.ok(warm(before, 3.08) > .75);
  assert.equal(warm(after, 3.08), 0);
  assert.ok(warm(after, 3.64) > .75);
  const original = JSON.stringify(project);
  const frame = before.svg(2.68);
  let refusal;
  assert.throws(() => patchProject({ revision: 0, project }, {
    revision: 0, ops: [{ op: 'setPoint', id: 'liftedGrip', value: { x: 901, y: 180 } }],
  }), error => {
    refusal = error.message;
    return /outside the chain reach/i.test(refusal);
  });
  assert.equal(JSON.stringify(project), original);
  assert.equal(before.svg(2.68), frame);
  return { holdBefore: given, holdAfter: updated, offset: rise, igniteBefore: before.inspect().events.ignite,
    igniteAfter: after.inspect().events.ignite, lightRetimed: true, rejectedConflict: refusal, statePreserved: true };
}

function verifyVideo(file, width, height, fps, count) {
  const { streams, frames } = JSON.parse(run('ffprobe', ['-v', 'error', '-show_frames', '-show_streams',
    '-show_entries', 'stream=codec_type,width,height,time_base,avg_frame_rate:frame=best_effort_timestamp', '-of', 'json', file]));
  assert.equal(streams.length, 1);
  const [video] = streams;
  assert.equal(video.codec_type, 'video');
  assert.equal(video.width, width);
  assert.equal(video.height, height);
  assert.equal(video.avg_frame_rate, `${fps}/1`);
  assert.equal(frames.length, count);
  const units = q.from(video.time_base);
  for (const [index, frame] of frames.entries()) {
    assert.equal(q.cmp(q.mul(units, q.from(frame.best_effort_timestamp)), q.from(`${index}/${fps}`)), 0);
  }
  return { width, height, fps, frames: count, uniformTimestamps: true };
}

async function build(output) {
  mkdirSync(dirname(output), { recursive: true });
  mkdirSync(output);
  const file = name => join(output, name);
  const json = (name, value) => writeFileSync(file(name), JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
  const still = (name, svg) => writeFileSync(file(name), renderPng(svg), { flag: 'wx' });
  const project = makeProject();
  const scene = compileProject(project);
  const retake = patchProject({ revision: 0, project }, liftRetake);
  const smooth = compileProject(makeProject({ pigment: false, edges: false }));
  const report = {
    materials: compareMaterials(smooth, scene, focusTime),
    localPaint: auditMaterialStability(scene, retake.scene),
    originalContact: checkContacts(scene),
    retakeContact: checkContacts(retake.scene),
    retake: verifyRetake(scene, retake.scene, project),
  };
  json('verification.json', report);
  json('project.json', { revision: 0, project });
  json('retake.json', { revision: retake.revision, project: retake.project });
  json('retake-patch.json', liftRetake);

  still('key.png', asSvg(scene, focusTime));
  still('finish-comparison.png', projectComparisonSvg(smooth, scene, focusTime));
  still('beats.png', projectSheet(scene, beats, { rasterPanels: true }));
  still('retake-key.png', projectComparisonSvg(scene, retake.scene, 3.08));
  console.log('Rendering the film and retimed excerpt');
  const work = await Promise.allSettled([
    encode(file('project.json'), file('film.mp4')),
    encode(file('retake.json'), file('retimed-excerpt.mp4'), trim),
  ]);
  const failures = work.filter(result => result.status === 'rejected').map(result => result.reason);
  if (failures.length) throw new AggregateError(failures, 'Tide Lantern rendering failed');

  const fragment = file('retake-comparison.mp4');
  run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-nostdin', '-i', file('film.mp4'), '-i', file('retimed-excerpt.mp4'),
    '-filter_complex', `[0:v]trim=start_frame=${trim.start}:end_frame=${trim.end},setpts=PTS-STARTPTS[original];[original][1:v]hstack=inputs=2`,
    '-an', '-c:v', 'libx264', '-crf', '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', fragment]);
  json('verified-media.json', {
    original: verifyVideo(file('film.mp4'), scene.width, scene.height, scene.fps, scene.duration * scene.fps),
    retime: verifyVideo(file('retimed-excerpt.mp4'), scene.width, scene.height, scene.fps, trim.end - trim.start),
    comparison: verifyVideo(fragment, scene.width * 2, scene.height, scene.fps, trim.end - trim.start),
  });
  console.log(output);
}

if (process.argv[2] === '--encode') {
  const [, , , input, output, from, to] = process.argv;
  const { project } = JSON.parse(readFileSync(input, 'utf8'));
  const scene = compileProject(project);
  const frames = from === undefined ? { format: scene, frame: scene.svg } : frameWindow(scene, Number(from), Number(to));
  exportScene(output, frames.format, frames.frame);
} else {
  if (process.argv.length !== 3) throw new Error('Usage: node render.mjs NEW_OUTPUT_DIRECTORY');
  await build(resolve(process.argv[2]));
}
