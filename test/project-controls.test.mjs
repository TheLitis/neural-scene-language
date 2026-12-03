import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { compileProject, patchProject } from '../src/project.mjs';

const shape = (x, y, width, height, fill = '#865537') => ({ type: 'rect', x, y, width, height, fill });
const part = (id, x, y, parent) => ({
  id, parent,
  transform: { x, y },
  shapes: [shape(-2, -2, 16, 5)],
});

function project() {
  return {
    width: 100, height: 80, fps: 24, duration: 3,
    events: { pickup: 1, setdown: 2 },
    points: { shelf: { x: 48, y: 27 }, floor: { x: 39, y: 43 } },
    assets: {
      mechanic: {
        layers: [part('shoulder', 30, 20), part('wrist', 12, 0, 'shoulder'),
          part('hip', 25, 38), part('ankle', 10, 0, 'hip')],
        anchors: { hand: { layer: 'wrist', x: 10, y: 0 }, foot: { layer: 'ankle', x: 10, y: 0 } },
      },
      crate: {
        layers: [{ id: 'shell', shapes: [shape(-3, -3, 6, 6, '#567ba2')] }],
        anchors: { latch: { layer: 'shell', x: 0, y: 0 } },
      },
    },
    actors: [
      { id: 'lift', asset: 'mechanic', tracks: {
        x: [{ at: 0, value: 0 }, { at: 3, value: 4 }],
        'parts.wrist.rotation': [{ at: 0, value: 10 }, { at: 3, value: 30 }],
      } },
      { id: 'load', asset: 'crate', path: [
        { at: 0, x: 9, y: 26 },
        { at: 'pickup', to: 'lift.hand', anchor: 'latch' },
        { at: 'setdown', to: 'lift.hand', anchor: 'latch' },
        { at: 3, x: 75, y: 50 },
      ] },
    ],
    shots: [{ id: 'wide', start: 0 }],
    attachments: [{ actor: 'load', anchor: 'latch', to: 'lift.hand', start: 'pickup', end: 'setdown' }],
    contacts: [
      { id: 'brace', actor: 'lift', anchor: 'foot', chain: ['hip', 'ankle'], to: 'floor',
        start: 0.6, end: 1.65, approach: 0.3, release: 0.3, bend: 1 },
      { id: 'take', actor: 'lift', anchor: 'hand', chain: ['shoulder', 'wrist'], to: 'shelf',
        start: 'pickup', end: 1.5, approach: 0.4, release: 0.35, bend: 1 },
    ],
    visibility: [{ id: 'pickupInFrame', target: 'lift.hand', start: 0.9, end: 1.3, margin: 4, minInk: 0.5 }],
  };
}

function positions(scene, time) {
  const { lift, load } = Object.fromEntries(scene.frame(time).drawn);
  return { foot: lift.anchors.foot, hand: lift.anchors.hand, latch: load.anchors.latch };
}

function near(actual, expected, tolerance = 1e-8) {
  assert.ok(Math.hypot(actual.x - expected.x, actual.y - expected.y) < tolerance,
    `expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

test('one project point edit revises a lift while retaining its foot support and attached load', () => {
  const source = project();
  const before = compileProject(source);
  const point = { x: 42, y: 33 };
  const after = patchProject({ revision: 0, project: source }, {
    revision: 0, ops: [{ op: 'setPoint', id: 'shelf', value: point }],
  });
  assert.deepEqual(after.project, { ...source, points: { ...source.points, shelf: point } });
  const baseline = positions(before, 1);
  near(baseline.hand, source.points.shelf);
  near(baseline.latch, baseline.hand);
  for (let frame = 24; frame <= 36; frame++) {
    const active = positions(after.scene, frame / 24);
    near(active.foot, source.points.floor);
    near(active.hand, point);
    near(active.latch, point);
  }
  near(positions(after.scene, 1 - 1e-8).latch, point, 1e-6);
  near(positions(after.scene, 2 + 1e-8).latch, positions(after.scene, 2).hand, 1e-6);
  near(positions(after.scene, 2.5).hand, positions(before, 2.5).hand);
  assert.equal(after.scene.inspect().visibility[0].id, 'pickupInFrame');
  assert.ok(after.scene.inspect().contacts.every(contact => contact.samples > 20));
});

test('a contact can follow a moving support anchor in a separate actor', () => {
  const source = project();
  source.actors.push({ id: 'platform', asset: 'crate', transform: { y: 43 },
    tracks: { x: [{ at: 0, value: 38 }, { at: 3, value: 41 }] } });
  source.contacts[0].to = 'platform.latch';
  const scene = compileProject(source);
  for (const time of [0.6, 1.2, 1.65]) {
    const { lift, platform } = Object.fromEntries(scene.frame(time).drawn);
    near(lift.anchors.foot, platform.anchors.latch);
  }
});

test('one point can drive a prop path and the hands following that prop', () => {
  const source = project();
  source.attachments = [];
  source.assets.crate.anchors.latch = { layer: 'shell', x: 2, y: 1 };
  source.actors[1].transform = { rotation: 17 };
  source.actors[1].path = [
    { at: 0, x: 43, y: 29 },
    { at: 'pickup', to: 'shelf', anchor: 'latch' },
    { at: 3, x: 45, y: 30 },
  ];
  source.contacts[1].to = 'load.latch';
  const target = { x: 42, y: 33 };
  const { scene } = patchProject({ revision: 0, project: source }, {
    revision: 0, ops: [{ op: 'setPoint', id: 'shelf', value: target }],
  });
  near(positions(scene, 1).latch, target);
  for (const time of [1, 1.25, 1.5]) {
    const { hand, latch } = positions(scene, time);
    near(hand, latch);
  }
});

test('an explicit alternate bend blends away from the authored pose without a snap', () => {
  const source = project();
  const unconstrained = structuredClone(source);
  unconstrained.contacts = [];
  const authored = compileProject(unconstrained);
  const constrained = compileProject(source);
  const time = 0.600001;
  const elbow = scene => Object.fromEntries(scene.frame(time).drawn).lift.matrices.get('wrist');
  near(elbow(constrained), elbow(authored), 1e-7);
  near(positions(constrained, 1).hand, source.points.shelf);
});

test('invalid reach and offscreen patches preserve the accepted project through the CLI', () => {
  const directory = mkdtempSync(join(tmpdir(), 'nsl-contact-test-'));
  try {
    const source = join(directory, 'film.json');
    const state = join(directory, 'project.json');
    const patch = join(directory, 'patch.json');
    const cli = (...args) => spawnSync(process.execPath, ['src/cli.mjs', 'project', ...args], { encoding: 'utf8' });
    writeFileSync(source, JSON.stringify(project()));
    const init = cli('init', source, state);
    assert.equal(init.status, 0, init.stderr);
    const bytes = readFileSync(state);
    for (const [command, diagnostic] of [
      [{ op: 'setPoint', id: 'shelf', value: { x: 82, y: 32 } }, /Contact take.*(?:reach|distance)/i],
      [{ op: 'setShot', id: 'wide', value: { start: 0, camera: { x: -40, y: 0, width: 45 } } }, /pickupInFrame/],
    ]) {
      writeFileSync(patch, JSON.stringify({ revision: 0, ops: [command] }));
      const failed = cli('apply', state, patch);
      assert.equal(failed.status, 1);
      assert.match(failed.stderr, diagnostic);
      assert.deepEqual(readFileSync(state), bytes);
    }
    writeFileSync(patch, JSON.stringify({ revision: 0, ops: [{ op: 'setPoint', id: 'shelf', value: { x: 42, y: 33 } }] }));
    const accepted = cli('apply', state, patch);
    assert.equal(accepted.status, 0, accepted.stderr);
    assert.equal(JSON.parse(accepted.stdout).revision, 1);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test('dependencies and conflicting joint ownership are rejected before pose evaluation', () => {
  const loop = project();
  loop.contacts[1].to = 'load.latch';
  assert.throws(() => compileProject(loop), /dependency cycle/i);
  const ambiguous = project();
  ambiguous.contacts.push({ ...ambiguous.contacts[1], id: 'hold' });
  assert.throws(() => compileProject(ambiguous), /overlaps the joints/);
});
