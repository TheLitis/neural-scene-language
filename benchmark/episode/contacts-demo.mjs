import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { exportScene } from '../../src/export.mjs';
import { projectComparisonSvg } from '../../src/project-cli.mjs';
import { compileProject, patchProject } from '../../src/project.mjs';
import film from './nsl/film.mjs';

const clipStart = 13.75;
const clipDuration = 3;
const atCatch = offset => ({ event: 'catch', offset });
const initialPoint = { x: 1428, y: 425 };
const movedPoint = { x: 1399, y: 443 };
const plantPoint = { x: 1298, y: 410 };
const foreground = ['coveReedLeft', 'coveReedRight'];
const epsilon = 1e-6;

export function contactDemoSource() {
  const project = structuredClone(film);
  project.assets.courier.anchors.supportFoot = { layer: 'nearShin', x: 0, y: 62 };
  project.assets.courier.anchors.wristCue = { layer: 'forearm', x: -2, y: 36 };
  project.points = { catchSite: { ...initialPoint }, footing: { ...plantPoint } };
  project.contacts = [
    { id: 'brace', actor: 'courier', anchor: 'supportFoot', chain: ['nearThigh', 'nearShin'],
      to: 'footing', start: atCatch(-0.35), end: atCatch(0.27), approach: 0.28, release: 0.24 },
    { id: 'reach', actor: 'courier', anchor: 'hand', chain: ['upperArm', 'forearm'],
      to: 'catchSite', start: 'catch', end: 'catch', approach: 0.24, release: 0.26 },
  ];
  project.visibility = [
    // The contacted paper and hand intentionally overlap at the grip.
    // The cuff is a separate witness that should be visible during the action.
    { id: 'wristInView', target: 'courier.wristCue', start: atCatch(-0.16), end: atCatch(0.45),
      margin: 12, occluders: ['boat', ...foreground], radius: 4, maxCoverage: 0.25, minInk: 0.75 },
    { id: 'boatInView', target: 'boat.grip', start: atCatch(-0.16), end: atCatch(0.45),
      margin: 12, occluders: [...foreground], radius: 4, maxCoverage: 0.25, minInk: 0.75 },
  ];
  return project;
}

function stepRange(from, to, fps) {
  const times = new Set([from, to]);
  for (let frame = Math.ceil(from * fps); frame <= Math.floor(to * fps); frame++) times.add(frame / fps);
  return [...times].sort((a, b) => a - b);
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function audit(scene, point) {
  const { catch: caught, release } = scene.inspect().events;
  const atContact = Object.fromEntries(scene.frame(caught).drawn);
  const hand = atContact.courier.anchors.hand;
  const grip = atContact.boat.anchors.grip;
  const plantedSamples = stepRange(caught - 0.35, caught + 0.27, scene.fps);
  const holdSamples = stepRange(caught, release, scene.fps);
  const footSlip = Math.max(...plantedSamples.map(time => {
    const poses = Object.fromEntries(scene.frame(time).drawn);
    return distance(poses.courier.anchors.supportFoot, plantPoint);
  }));
  const gripGap = Math.max(...holdSamples.map(time => {
    const poses = Object.fromEntries(scene.frame(time).drawn);
    return distance(poses.courier.anchors.hand, poses.boat.anchors.grip);
  }));
  assert.ok(distance(hand, point) < epsilon && distance(grip, point) < epsilon, 'Missed the catch point');
  assert.ok(footSlip < epsilon, 'Planted foot moved');
  assert.ok(gripGap < epsilon, 'Hand and boat separated during carry');
  return {
    target: point, handAtCatch: hand, boatAtCatch: grip,
    plantedSamples: plantedSamples.length, maxFootSlip: footSlip,
    gripSamples: holdSamples.length, maxGripGap: gripGap,
    visibility: scene.inspect().visibility,
  };
}

export function buildContactDemo() {
  const project = contactDemoSource();
  const before = compileProject(project);
  const edit = { revision: 0, ops: [{ op: 'setPoint', id: 'catchSite', value: movedPoint }] };
  const result = patchProject({ revision: 0, project }, edit);
  const expected = structuredClone(project);
  expected.points.catchSite = movedPoint;
  assert.deepEqual(result.project, expected);
  const witness = {
    clip: { from: clipStart, to: clipStart + clipDuration, fps: before.fps },
    revision: result.revision, edit, shift: distance(initialPoint, movedPoint),
    before: audit(before, initialPoint), after: audit(result.scene, movedPoint),
  };
  return { before, after: result.scene, witness };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  if (!process.argv[2]) throw new Error('Provide an output directory for the contact demonstration');
  const directory = resolve(process.argv[2]);
  mkdirSync(directory, { recursive: true });
  const { before, after, witness } = buildContactDemo();
  const clip = { fps: before.fps, duration: clipDuration };
  const relativeSvg = time => projectComparisonSvg(before, after, clipStart + time);
  const atContact = before.inspect().events.catch - clipStart;
  if (!process.argv.includes('--audit-only')) {
    exportScene(join(directory, 'paper-passage-before-after.mp4'), clip, relativeSvg);
    exportScene(join(directory, 'paper-passage-catch.png'), clip, relativeSvg, atContact);
  }
  writeFileSync(join(directory, 'paper-passage-contact-audit.json'), JSON.stringify(witness, null, 2) + '\n');
  console.log(directory);
}
