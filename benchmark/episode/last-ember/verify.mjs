import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { compileProject, patchProject } from '../../../src/project.mjs';
import { renderPng } from '../../../src/render.mjs';
import { film, focusFrames, loadScene, originalRelease, releasePatch } from './media.mjs';

const tolerancePx = 0.25;
const impossibleRelease = 5;
const digest = value => createHash('sha256').update(value).digest('hex');
const frameIndices = Array.from({ length: film.duration * film.fps }, (_, index) => index);
const toTime = frame => frame / film.fps;

function point(value, label) {
  if (!value || !Number.isFinite(value.x) || !Number.isFinite(value.y)) {
    throw new Error('Invalid sample point: ' + label);
  }
  return value;
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function sampleWindow(from, to) {
  return frameIndices.map(toTime).filter(time => time >= from && time <= to);
}

function mechanics(sample, release) {
  const cueFrame = Math.ceil(release * film.fps);
  const lastHeldFrame = toTime(cueFrame - 1);
  const land = release + 0.5;
  const bootEnd = release + 0.45;
  const anchors = time => {
    const actual = sample(time);
    return Object.fromEntries(['grasp', 'boot', 'ember', 'seat'].map(id => [id, point(actual[id], id)]));
  };
  const holdSamples = sampleWindow(0.75, lastHeldFrame).map(time => {
    const { grasp, ember } = anchors(time);
    return distance(grasp, ember);
  });
  const planted = anchors(1.25).boot;
  const bootSamples = [...sampleWindow(1.25, bootEnd), bootEnd]
    .map(time => distance(planted, anchors(time).boot));
  const landing = anchors(land);
  const halfDrop = anchors(release + 0.25);
  const departure = anchors(release);
  const report = {
    cueFrame, lastHeldFrame, land, bootEnd,
    anchorDistanceUnits: 'world-coordinate pixels',
    holdSamples: holdSamples.length,
    bootSamples: bootSamples.length,
    maxHandContactErrorPx: Math.max(...holdSamples),
    maxBootDriftPx: Math.max(...bootSamples),
    landingErrorPx: distance(landing.ember, landing.seat),
    midDropSeparationPx: distance(halfDrop.ember, halfDrop.grasp),
    dropTravelPx: distance(departure.ember, landing.ember),
    aftermathSeconds: film.duration - land,
  };
  report.ok = report.maxHandContactErrorPx <= tolerancePx && report.maxBootDriftPx <= tolerancePx &&
    report.landingErrorPx <= tolerancePx && report.midDropSeparationPx > tolerancePx &&
    report.dropTravelPx > tolerancePx && report.aftermathSeconds >= 0.75;
  return report;
}

function nslSample(scene, time) {
  const { character, ember, lantern } = Object.fromEntries(scene.frame(time).drawn);
  return { grasp: character?.anchors.grasp, boot: character?.anchors.boot, ember: ember?.anchors.point,
    seat: lantern?.anchors.seat };
}

function hand(scene, time) {
  const { character } = Object.fromEntries(scene.frame(time).drawn);
  const value = character.drawings?.hand ?? 'default';
  const layer = character.compiled.layers.find(layer => layer.id === 'hand');
  if (!layer) throw new Error('Missing hand drawing layer');
  const drawing = layer.drawings?.get(value) ?? layer;
  const geometry = drawing.runs.map(run => run.markup
    .replace(/ (?:fill|stroke|opacity|fill-opacity|stroke-opacity|stroke-width)="[^"]*"/g, ''));
  return { value, geometryHash: digest(JSON.stringify(geometry)) };
}

function raster(scene, time) {
  const bytes = renderPng(scene.svg(time));
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  if (width !== film.width || height !== film.height) {
    throw new Error('Source raster dimension mismatch: ' + width + 'x' + height);
  }
  return digest(bytes);
}

export function verifyNsl(scene, release) {
  const report = mechanics(time => nslSample(scene, time), release);
  const firstFrame = toTime(report.cueFrame);
  report.hand = {
    before: hand(scene, report.lastHeldFrame),
    atCue: hand(scene, firstFrame),
    afterTwoFrames: hand(scene, firstFrame + 2 / film.fps),
  };
  report.raster = {
    before: raster(scene, report.lastHeldFrame),
    atCue: raster(scene, firstFrame),
    afterTwoFrames: raster(scene, firstFrame + 2 / film.fps),
  };
  report.handDrawingChanges = report.hand.before.value !== report.hand.atCue.value &&
    report.hand.before.geometryHash !== report.hand.atCue.geometryHash &&
    report.raster.before !== report.raster.atCue;
  const { shots, events } = scene.inspect();
  report.singleShotAndCue = shots.length === 1 && events.release === release;
  report.ok &&= report.handDrawingChanges && report.singleShotAndCue;
  return report;
}

function checkedRejection(operation) {
  try {
    operation();
    return { rejected: false };
  } catch (error) {
    return { rejected: typeof error.message === 'string' && error.message.trim().length > 0, message: error.message };
  }
}

function patchAudit(original, direct, source, release) {
  const current = { revision: 0, project: source };
  const sourceBefore = digest(JSON.stringify(current));
  const patched = patchProject(current, releasePatch(0, release));
  const parameterDifferenceFrames = frameIndices.filter(frame => patched.scene.svg(toTime(frame)) !== direct.svg(toTime(frame))).length;
  const onlyReleaseChanged = JSON.stringify(patched.project) ===
    JSON.stringify({ ...source, events: { ...source.events, release } });
  const openingUnchanged = sampleWindow(0, 0.75).every(time => original.svg(time) === patched.scene.svg(time));
  const cameraUnchanged = frameIndices.every(frame => {
    const time = toTime(frame);
    return JSON.stringify(original.frame(time).viewport) === JSON.stringify(patched.scene.frame(time).viewport);
  });
  const acceptedBefore = digest(JSON.stringify(patched.project));
  const patchedWitness = digest(patched.scene.svg(release));
  const conflict = checkedRejection(() => patchProject(patched, releasePatch(patched.revision, impossibleRelease)));
  const sourceUnchanged = sourceBefore === digest(JSON.stringify(current)) &&
    acceptedBefore === digest(JSON.stringify(patched.project)) && patchedWitness === digest(patched.scene.svg(release));
  return { scene: patched.scene, report: { parameterDifferenceFrames, onlyReleaseChanged,
    openingUnchanged, cameraUnchanged, conflict, sourceUnchanged, revision: patched.revision,
    ok: onlyReleaseChanged && openingUnchanged && cameraUnchanged && conflict.rejected && sourceUnchanged &&
      patched.revision === 1 } };
}

function inspectMedia(filename, width, count) {
  const args = ['-v', 'error', '-show_format', '-show_streams', '-show_frames', '-of', 'json', filename];
  const { streams, frames, format } = JSON.parse(execFileSync('ffprobe', args, { encoding: 'utf8',
    windowsHide: true, maxBuffer: 8 * 1024 * 1024 }));
  const [video] = streams;
  const timeTolerance = 1e-6;
  const clockOK = frames.length === count && frames.every((frame, index) =>
    Math.abs(Number(frame.best_effort_timestamp_time) - toTime(index)) <= timeTolerance);
  const headerOK = streams.length === 1 && video.codec_type === 'video' && video.codec_name === 'h264' &&
    video.pix_fmt === 'yuv420p' && video.width === width && video.height === film.height &&
    video.avg_frame_rate === film.fps + '/1' && Math.abs(Number(video.duration) - toTime(count)) <= timeTolerance &&
    Math.abs(Number(format.duration) - toTime(count)) <= 0.001;
  const anonymousMetadata = [format.tags, video.tags].every(tags => Object.entries(tags ?? {}).every(([key, value]) =>
    !/(?:title|comment|author|artist|description|creation_time)/i.test(key) &&
    !/(?:last.ember|svg-js|graphlang|nsl)/i.test(String(value))));
  return { file: filename, frames: frames.length, duration: Number(format.duration), width: video.width,
    height: video.height, fps: video.avg_frame_rate, clockOK, headerOK, anonymousMetadata,
    ok: clockOK && headerOK && anonymousMetadata };
}

async function imported(filename) {
  return import(pathToFileURL(resolve(filename)).href);
}

export async function verifyStudy({ output, release, nslFilm, svgFilm }) {
  const [nslSource, baseline] = await Promise.all([nslFilm, svgFilm].map(imported));
  const input = nslSource.makeProject(originalRelease);
  const original = compileProject(input);
  const [direct, svgBefore, svgAfter] = await Promise.all([
    loadScene('nsl', nslFilm, release), loadScene('svg', svgFilm, originalRelease), loadScene('svg', svgFilm, release),
  ]);
  const patch = patchAudit(original, direct, input, release);
  const media = [];
  for (const [phase, cue] of [['original', originalRelease], ['retimed', release]]) {
    const { firstFrame, endFrame } = focusFrames(cue);
    for (const [name, widthFactor] of [['A', 1], ['B', 1], ['comparison', 2]]) {
      const suffix = name === 'comparison' ? 'release-comparison' : name + '-release';
      for (const [clip, count] of [[name, frameIndices.length], [suffix, endFrame - firstFrame]]) {
        media.push(inspectMedia(join(output, 'blind', phase + '-' + clip + '.mp4'), widthFactor * film.width, count));
      }
    }
  }
  const editCount = focusFrames(release).endFrame - focusFrames(originalRelease).firstFrame;
  for (const label of ['A', 'B']) {
    media.push(inspectMedia(join(output, 'blind', label + '-before-after-release.mp4'), 2 * film.width, editCount));
  }
  const svgReport = (source, scene, cue) => {
    const report = mechanics(time => source.sample(time, cue), cue);
    report.raster = [report.lastHeldFrame, toTime(report.cueFrame), report.land].map(time => raster(scene, time));
    report.ok &&= new Set(report.raster).size === report.raster.length;
    return report;
  };
  const report = {
    nsl: {
      original: verifyNsl(original, originalRelease),
      retimed: verifyNsl(patch.scene, release),
      patch: patch.report,
      parameterConflict: checkedRejection(() => compileProject(nslSource.makeProject(impossibleRelease))),
    },
    svg: {
      original: svgReport(baseline, svgBefore, originalRelease),
      retimed: svgReport(baseline, svgAfter, release),
      openingUnchanged: sampleWindow(0, 0.75).every(time => raster(svgBefore, time) === raster(svgAfter, time)),
      parameterConflict: checkedRejection(() => baseline.renderFrame(0, impossibleRelease)),
    },
    media,
  };
  report.ok = [report.nsl.original.ok, report.nsl.retimed.ok, report.nsl.patch.ok,
    report.nsl.parameterConflict.rejected, report.svg.original.ok, report.svg.retimed.ok, report.svg.openingUnchanged,
    report.svg.parameterConflict.rejected, ...media.map(item => item.ok)].every(Boolean);
  return report;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  if (args.length !== 4) {
    throw new Error('Usage: verify.mjs <outdir> <retimed release> <nsl-film> <svg-film>');
  }
  const [output, release, nslFilm, svgFilm] = args;
  const report = await verifyStudy({ output: resolve(output), release: Number(release), nslFilm, svgFilm });
  const file = join(output, 'verification.json');
  writeFileSync(file, JSON.stringify(report, null, 2) + '\n');
  console.log(file);
  if (!report.ok) process.exitCode = 1;
}
