import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { compileProject, patchProject } from '../src/project.mjs';
import { projectSheet } from '../src/project-cli.mjs';
import { renderPng } from '../src/render.mjs';

function fixture() {
  const source = {
    width: 120, height: 80, fps: 24, duration: 24,
    events: { gullAlert: 9, keeperAlert: 11, catch: 15, release: 19 },
    conditions: [{ before: 'catch', after: 'release', minGap: 0.6 }],
    shots: [
      { id: 'open', start: 0, moveTo: { x: 5, width: 114 } },
      { id: 'gull', start: { event: 'gullAlert', offset: -0.5 }, group: 'reactions' },
      { id: 'keeper', start: { event: 'keeperAlert', offset: -0.5 }, group: 'reactions' },
      { id: 'catch', start: 13.5 }, { id: 'quiet', start: 20 },
    ],
    assets: {
      courier: {
        paints: {
          cloth: { type: 'linear', stops: [{ offset: 0, color: '#b08a5e' }, { offset: 1, color: '#b94f4e' }] },
        },
        layers: [
          { id: 'arm', parent: 'body', transform: { x: 11, y: 6 },
            shapes: [{ type: 'line', x2: 12, stroke: '#665145', strokeWidth: 3 }] },
          { id: 'body', shapes: [{ type: 'rect', width: 16, height: 30, rx: 2, fill: '@cloth' }] },
        ],
        anchors: { hand: { layer: 'arm', x: 12, y: 0 } },
      },
      boat: {
        layers: [{ id: 'paper', shapes: [{ type: 'polygon', points: [[0, 0], [8, 8], [16, 0]], fill: '#f55344' }] }],
        anchors: { grip: { layer: 'paper', x: 8, y: 2 } },
      },
    },
    actors: [
      { id: 'courier', asset: 'courier', transform: { x: 30, y: 35 },
        tracks: { x: [{ at: 0, value: 30 }, { at: 24, value: 77 }],
          'parts.arm.rotation': [{ at: 0, value: 0 }, { at: 24, value: 60 }] } },
      { id: 'boat', asset: 'boat', transform: { rotation: 17, scaleX: -0.8 },
        path: [{ at: 0, x: -18, y: 77 }, { at: 'catch', to: 'courier.hand', anchor: 'grip' },
          { at: 'release', to: 'courier.hand', anchor: 'grip' }, { at: 24, x: 100, y: 45 }],
        tracks: { rotation: [{ at: 0, value: -18 }, { at: 24, value: 44 }] } },
    ],
    attachments: [{ actor: 'boat', anchor: 'grip', to: 'courier.hand', start: 'catch', end: 'release' }],
  };
  return { revision: 0, project: source };
}

const edit = (revision, id, value) => ({ revision, ops: [{ op: 'setEvent', id, value }] });

function gap(scene, time) {
  const { drawn } = scene.frame(time);
  const poses = Object.fromEntries(drawn);
  const { hand } = poses.courier.anchors;
  const { grip } = poses.boat.anchors;
  return Math.hypot(hand.x - grip.x, hand.y - grip.y);
}

test('a project edit moves only the authorized reaction cuts and recalculates its camera', () => {
  const input = fixture();
  const initial = compileProject(input.project);
  assert.equal(initial.frame(9).shot, 'gull');
  assert.deepEqual(initial.frame(4.25).viewport, { x: 2.5, y: 0, width: 117 });
  const first = patchProject(input, edit(0, 'gullAlert', 12.4));
  assert.equal(first.revision, 1);
  assert.deepEqual(first.scene.inspect().shots.map(shot => shot.id), ['open', 'keeper', 'gull', 'catch', 'quiet']);
  assert.equal(first.scene.frame(11).shot, 'keeper');
  assert.equal(first.scene.frame(12).shot, 'gull');
  assert.equal(initial.frame(9).shot, 'gull');
  assert.throws(() => patchProject(first, edit(1, 'gullAlert', 14.5)), /fixed order or minimum duration/);
  assert.throws(() => patchProject(first, edit(0, 'catch', 16.2)), /Revision conflict/);
  assert.throws(() => patchProject(first, edit(1, 'gullAlert', 11.1)), /minimum duration/);
  assert.throws(() => patchProject(first, edit(1, 'release', 14)), /release must follow catch/);
  const second = patchProject(first, edit(1, 'catch', 16.2));
  assert.equal(second.scene.inspect().events.gullAlert, 12.4);
  assert.equal(second.scene.inspect().events.release, 19);
});

test('the same world anchors drive approach, contact, and release after a retime', () => {
  const retimed = patchProject(fixture(), edit(0, 'catch', 16.2));
  const scene = retimed.scene;
  for (let frame = 389; frame <= 456; frame++) assert.ok(gap(scene, frame / 24) < 1e-10);
  for (const time of [16.2, 19, 16.2 - 1e-7, 19 + 1e-7]) assert.ok(gap(scene, time) < 1e-5);
  assert.ok(gap(scene, 14) > 1);
  assert.ok(gap(scene, 20) > 1);
  assert.deepEqual([...renderPng(projectSheet(scene, [2, 9.5, 16.2, 23])).subarray(0, 4)], [137, 80, 78, 71]);
  const broken = fixture();
  broken.project.actors[0].path = [{ at: 0, to: 'boat.grip' }];
  delete broken.project.actors[0].tracks.x;
  assert.throws(() => compileProject(broken.project), /dependency cycle/);
  const detached = fixture();
  detached.project.actors[1].path[2] = { at: 'release', x: 70, y: 40 };
  assert.throws(() => compileProject(detached.project), /matching path anchor key/);
});

test('interval-relative keys and cuts stay within the retimed event span', () => {
  const input = fixture();
  const midCarry = { between: ['catch', 'release'], fraction: 0.5 };
  input.project.shots[4].start = midCarry;
  input.project.actors[0].tracks.x = [{ at: 0, value: 30 }, { at: midCarry, value: 60 }, { at: 24, value: 77 }];
  const { scene } = patchProject(input, edit(0, 'catch', 16.2));
  assert.equal(scene.inspect().shots.at(-1).start, 17.6);
  assert.equal(scene.frame(17.6).drawn[0][1].matrices.get('body').x, 60);
});

test('a cue window can reject a reorder that cuts its action too soon', () => {
  const input = fixture();
  input.project.shots[1].cues = [{ event: 'gullAlert', before: 0.4, after: 0.8 }];
  assert.throws(() => patchProject(input, edit(0, 'gullAlert', 12.8)), /gull needs 0.4s before and 0.8s after cue/);
  const update = edit(0, 'gullAlert', 12.8);
  update.ops.push({ op: 'setShot', id: 'catch', value: { start: 13.6 } });
  const result = patchProject(input, update);
  assert.equal(result.scene.inspect().shots.find(shot => shot.id === 'gull').end, 13.6);
});

test('focus follows the posed anchor and maintains its composition after a retime', () => {
  const input = fixture();
  input.project.shots[0] = {
    id: 'open', start: 0, camera: { focus: 'courier.hand', width: 100, screenX: 0.3, screenY: 0.4 },
    moveTo: { width: 80 },
  };
  input.project.events.look = 3;
  input.project.actors[0].performance = {
    poses: { idle: { 'parts.arm.rotation': 0 }, look: { 'parts.arm.rotation': 50 } },
    beats: [{ at: 0, pose: 'idle' }, { at: 'look', pose: 'look' }],
    delays: { 'parts.arm.rotation': 0.2 },
    secondary: [{ channel: 'parts.arm.x', amplitude: 2, period: 1 }],
  };
  const original = compileProject(input.project);
  const revised = patchProject(input, edit(0, 'look', 1.8)).scene;
  const projected = scene => {
    const { viewport, drawn } = scene.frame(2.25);
    const pose = Object.fromEntries(drawn).courier;
    const { x, y } = pose.anchors.hand;
    assert.ok(Math.abs((x - viewport.x) / viewport.width - 0.3) < 1e-12);
    assert.ok(Math.abs((y - viewport.y) / (viewport.width * scene.height / scene.width) - 0.4) < 1e-12);
    assert.ok(Math.abs(pose.matrices.get('arm').x - (pose.rootMatrix.x + 13)) < 1e-12);
    return pose.anchors.hand;
  };
  assert.notDeepEqual(projected(original), projected(revised));
  assert.throws(() => patchProject(input, { revision: 0, ops: [{
    op: 'setShot', id: 'open', value: { start: 0, camera: { focus: 'courier.unknown' } },
  }] }), /Unknown anchor courier.unknown/);
});

test('off-camera opacity groups do not abort the rasterizer or change pixels', () => {
  const onlyFrame = fixture().project;
  const empty = { ...onlyFrame, actors: [], attachments: [] };
  const source = structuredClone(empty);
  source.assets.dust = {
    layers: [{ id: 'dust', transform: { opacity: 0.6 },
      shapes: [{ type: 'rect', width: 4, height: 7, fill: '#f55344', opacity: 0.5 }] }],
  };
  source.actors.push({ id: 'dust', asset: 'dust', transform: { x: 2000, opacity: 0.6 } });
  assert.deepEqual(renderPng(compileProject(source).svg(1)), renderPng(compileProject(empty).svg(1)));
});

test('CLI rejects a mixed patch byte-for-byte and previews the next accepted revision', () => {
  const directory = mkdtempSync(join(tmpdir(), 'nsl-project-test-'));
  try {
    const source = join(directory, 'film.json');
    const project = join(directory, 'project.json');
    const patch = join(directory, 'patch.json');
    const image = join(directory, 'before.png');
    const run = (...args) => spawnSync(process.execPath, ['src/cli.mjs', 'project', ...args], { encoding: 'utf8' });
    writeFileSync(source, JSON.stringify(fixture().project));
    const init = run('init', source, project);
    assert.equal(init.status, 0, init.stderr);
    const first = run('preview', project, image, '--time', '17');
    assert.equal(first.status, 0, first.stderr);
    const bytes = readFileSync(project);
    const firstImage = readFileSync(image);
    writeFileSync(patch, JSON.stringify({ revision: 0, ops: [...edit(0, 'gullAlert', 12.4).ops,
      ...edit(0, 'release', 14).ops] }));
    const failure = run('apply', project, patch);
    assert.equal(failure.status, 1);
    assert.match(failure.stderr, /release must follow catch/);
    assert.deepEqual(readFileSync(project), bytes);
    assert.deepEqual(readFileSync(image), firstImage);
    writeFileSync(patch, JSON.stringify(edit(0, 'catch', 16.2)));
    const accepted = run('apply', project, patch);
    assert.equal(accepted.status, 0, accepted.stderr);
    assert.equal(JSON.parse(accepted.stdout).revision, 1);
    const preview = run('preview', project, image, '--times', '1,17,23');
    assert.equal(preview.status, 0, preview.stderr);
    assert.notDeepEqual(readFileSync(image), firstImage);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
