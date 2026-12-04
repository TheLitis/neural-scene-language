import assert from 'node:assert/strict';
import { execFile, execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { compileProject } from '../../../src/project.mjs';
import { renderPng } from '../../../src/render.mjs';
import { makeProject, retake, sceneDetails, styles } from './scene.mjs';

const execute = promisify(execFile);
const cli = fileURLToPath(new URL('../../../src/cli.mjs', import.meta.url));
const read = file => JSON.parse(readFileSync(file, 'utf8'));
const write = (file, value) => writeFileSync(file, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
const run = (...args) => execFileSync(process.execPath, [cli, 'project', ...args], {
  encoding: 'utf8', windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
});
const projectCli = (...args) => execute(process.execPath, [cli, 'project', ...args], { windowsHide: true });
const ff = (tool, args) => execute(tool, args, { windowsHide: true });

function initialize(root, name, project) {
  const source = join(root, `${name}-source.json`);
  const state = join(root, `${name}.json`);
  write(source, project);
  run('init', source, state);
  return state;
}

function styleSheet(manifests, root) {
  const width = 448;
  const height = 252;
  const heading = 26;
  const panels = styles.map((style, index) => {
    const png = readFileSync(join(manifests.get(style), 'frame.png')).toString('base64');
    return `<g transform="translate(${index * width} 0)"><text x="12" y="18" fill="#faf2e5" font-size="15" font-family="Arial">${style}</text>` +
      `<image y="${heading}" width="${width}" height="${height}" href="data:image/png;base64,${png}"/></g>`;
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width * panels.length}" height="${height + heading}">` +
    `<rect width="100%" height="100%" fill="#25272b"/>${panels.join('')}</svg>`;
  writeFileSync(join(root, 'styles.png'), renderPng(svg));
}

function anchorAt(frame, reference) {
  const [actor, anchor] = reference.split('.');
  const pose = frame.drawn.find(([id]) => id === actor)?.[1];
  assert.ok(pose?.anchors[anchor], `Missing anchor ${reference}`);
  return pose.anchors[anchor];
}

function measure(state) {
  const { project, revision } = read(state);
  const scene = compileProject(project);
  const report = scene.inspect();
  const { arrive, release, payoff } = sceneDetails.events;
  const first = report.events[arrive];
  const last = report.events[release];
  const ignition = report.events[payoff.event] + payoff.offset;
  const target = report.points[sceneDetails.point];
  const atContact = new Set([first, last]);
  let maximumGripGap = 0;
  for (let frame = 0; frame / scene.fps <= last; frame++) {
    const time = frame / scene.fps;
    const sample = scene.frame(time);
    const hand = anchorAt(sample, sceneDetails.anchor);
    const prop = anchorAt(sample, sceneDetails.propAnchor);
    maximumGripGap = Math.max(maximumGripGap, Math.hypot(hand.x - prop.x, hand.y - prop.y));
    if (time >= first) atContact.add(time);
  }
  let maximumTargetGap = 0;
  for (const time of atContact) {
    const hand = anchorAt(scene.frame(time), sceneDetails.anchor);
    maximumTargetGap = Math.max(maximumTargetGap, Math.hypot(hand.x - target.x, hand.y - target.y));
  }
  assert.ok(maximumGripGap < 1e-6 && maximumTargetGap < 1e-6, 'The grip drifted during contact');
  assert.ok(report.visibility?.length, 'Expected a declared visibility check');
  assert.ok(scene.exposureSheet().length, 'Expected authored drawing exposures');
  return { revision, events: { arrive: first, release: last, payoff: ignition }, target,
    grip: { maximumGripGap, maximumTargetGap, heldSamples: atContact.size }, visibility: report.visibility };
}

function rejectOutsideReach(state, root) {
  const snapshot = readFileSync(state);
  const { revision, project } = JSON.parse(snapshot);
  const file = join(root, 'impossible-retake.json');
  write(file, { revision, ops: [{ op: 'setPoint', id: sceneDetails.point,
    value: { x: project.width * 4, y: project.height * 2 } }] });
  let failure;
  try { run('apply', state, file); } catch (error) { failure = String(error.stderr).trim(); }
  assert.match(failure ?? '', /contact|reach|visibility/i);
  assert.deepEqual(readFileSync(state), snapshot, 'A rejected retake wrote to the accepted state');
  return failure;
}

async function probeClip(file, { count, width, height, fps }) {
  const { stdout } = await ff('ffprobe', ['-v', 'error', '-count_frames', '-select_streams', 'v:0',
    '-show_entries', 'stream=width,height,avg_frame_rate,nb_read_frames', '-of', 'json', file]);
  const [video] = JSON.parse(stdout).streams;
  assert.equal(Number(video.nb_read_frames), count, file);
  assert.deepEqual([video.width, video.height, video.avg_frame_rate], [width, height, `${fps}/1`], file);
  return video;
}

const destination = process.argv[2];
if (!destination) throw new Error('Provide a new output directory.');
const root = resolve(destination);
mkdirSync(root);
const stateByStyle = new Map();
const reviewByStyle = new Map();
for (const style of styles) {
  const state = initialize(root, style, makeProject(style));
  const review = join(root, `review-${style}`);
  run('review', state, review, '--time', String(sceneDetails.reviewTime), '--crop', sceneDetails.crop.join(','));
  stateByStyle.set(style, state);
  reviewByStyle.set(style, review);
}
styleSheet(reviewByStyle, root);

const original = stateByStyle.get('painted');
const revised = initialize(root, 'retimed', makeProject('painted'));
const patch = join(root, 'retake.json');
write(patch, retake);
run('apply', revised, patch);
const before = measure(original);
const after = measure(revised);
assert.notEqual(before.events.release, after.events.release);
assert.ok(Math.abs((after.events.payoff - before.events.payoff) - (after.events.release - before.events.release)) < 1e-9);
assert.notDeepEqual(before.target, after.target);
const rejection = rejectOutsideReach(revised, root);
const beforeExposure = JSON.parse(run('exposures', original));
const afterExposure = JSON.parse(run('exposures', revised));
assert.notDeepEqual(beforeExposure.exposures, afterExposure.exposures, 'The retake did not move any drawing exposure');
write(join(root, 'exposures-before.json'), beforeExposure);
write(join(root, 'exposures-after.json'), afterExposure);

const onionTime = sceneDetails.beats[2];
run('review', original, join(root, 'pose-review'), '--time', String(onionTime), '--layer', sceneDetails.layer,
  '--neighbors', `${onionTime - 0.2},${onionTime + 0.2}`, '--crop', sceneDetails.crop.join(','));
run('review', original, join(root, 'light-review'), '--time', String(sceneDetails.reviewTime), '--role', sceneDetails.role);
const boardTimes = [...sceneDetails.beats, before.events.release + 0.2, before.events.payoff + 0.04]
  .sort((a, b) => a - b);
run('preview', original, join(root, 'storyboard.png'), '--times', boardTimes.join(','));

const painted = join(root, 'painted.mp4');
const retimed = join(root, 'retimed.mp4');
const pencil = join(root, 'pencil.mp4');
const comparison = join(root, 'before-after.mp4');
await Promise.all([
  projectCli('preview', original, painted), projectCli('preview', revised, retimed),
  projectCli('pencil', stateByStyle.get('wash'), pencil),
]);
await ff('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-nostdin', '-i', painted, '-i', retimed,
  '-filter_complex', '[0:v][1:v]hstack=inputs=2', '-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
  '-crf', '16', '-movflags', '+faststart', comparison]);
const { duration, fps, width, height } = read(original).project;
const count = Math.ceil(duration * fps);
const videos = Object.fromEntries(await Promise.all([painted, retimed, pencil, comparison]
  .map(async file => [file.slice(root.length + 1), await probeClip(file,
    { count, fps, width: file === comparison ? width * 2 : width, height })])));
write(join(root, 'verification.json'), { title: sceneDetails.title, styles, before, after, rejection, videos });
console.log(root);
